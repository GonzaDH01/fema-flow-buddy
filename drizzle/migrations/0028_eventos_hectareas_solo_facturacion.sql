CREATE OR REPLACE FUNCTION public.fema_ha_evento_factura() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF TG_TABLE_NAME='fema_facturas_venta' THEN
 IF NEW.tipo_comprobante IS DISTINCT FROM 'Factura' THEN RETURN NEW; END IF;
 IF TG_OP='UPDATE' AND (NEW.hectareas,NEW.cultivo) IS NOT DISTINCT FROM (OLD.hectareas,OLD.cultivo) THEN RETURN NEW; END IF;
 PERFORM public.fema_ha_postear_factura(NEW.id);
ELSE
 IF TG_OP='UPDATE' AND NEW.factura_venta_id IS NOT DISTINCT FROM OLD.factura_venta_id THEN RETURN NEW; END IF;
 IF NEW.factura_venta_id IS NOT NULL AND EXISTS(SELECT 1 FROM public.fema_facturas_venta WHERE id=NEW.factura_venta_id AND tipo_comprobante='Factura') THEN PERFORM public.fema_ha_postear_factura(NEW.factura_venta_id); END IF;
END IF; RETURN NEW; END $$;
CREATE OR REPLACE FUNCTION public.fema_ha_asociar_planillas(_factura uuid,_planillas uuid[]) RETURNS void LANGUAGE plpgsql SET search_path=public AS $$ DECLARE n integer; f public.fema_facturas_venta; BEGIN
SELECT * INTO f FROM public.fema_facturas_venta WHERE id=_factura FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Factura no disponible.'; END IF;
IF auth.uid() IS NULL OR NOT public.is_approved(auth.uid()) THEN RAISE EXCEPTION 'Debe iniciar sesión con acceso aprobado.'; END IF;
IF f.tipo_comprobante IS DISTINCT FROM 'Factura' THEN RAISE EXCEPTION 'Seleccione una factura de venta, no un recibo ni una nota.'; END IF;
SELECT count(DISTINCT id) INTO n FROM public.fema_planillas_bolsero WHERE id=ANY(_planillas);
IF n<>cardinality(_planillas) OR n=0 THEN RAISE EXCEPTION 'Seleccione el conjunto completo de planillas disponibles.'; END IF;
IF EXISTS(SELECT 1 FROM public.fema_planillas_bolsero WHERE id=ANY(_planillas) AND cliente_id IS NOT NULL AND cliente_id IS DISTINCT FROM f.cliente_id) THEN RAISE EXCEPTION 'Las planillas identificadas deben pertenecer al cliente de la factura.'; END IF;
IF EXISTS(SELECT 1 FROM public.fema_planillas_bolsero WHERE id=ANY(_planillas) AND factura_venta_id IS NOT NULL AND factura_venta_id<>_factura) THEN RAISE EXCEPTION 'Una planilla pertenece a otra factura.'; END IF;
UPDATE public.fema_planillas_bolsero SET factura_venta_id=_factura,estado='Facturado' WHERE id=ANY(_planillas) AND factura_venta_id IS NULL;
PERFORM public.fema_ha_postear_factura(_factura);
END $$;