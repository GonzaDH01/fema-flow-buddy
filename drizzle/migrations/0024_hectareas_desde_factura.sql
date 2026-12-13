COMMENT ON COLUMN public.fema_planillas_bolsero.hectareas IS 'DEPRECATED: new earnings use invoice hectares allocated by planilla meters; historical values preserved';
COMMENT ON COLUMN public.fema_planillas_bolsero.hectareas_confirmadas_at IS 'DEPRECATED: invoice posting replaces manual lock; historical confirmations preserved';
COMMENT ON COLUMN public.fema_planillas_bolsero.hectareas_confirmadas_por IS 'DEPRECATED: invoice posting replaces manual confirmation';
ALTER TABLE public.fema_liquidacion_ha ADD COLUMN IF NOT EXISTS origen_factura boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS fema_ha_factura_idx ON public.fema_liquidacion_ha(factura_venta_id);
CREATE INDEX IF NOT EXISTS fema_planilla_factura_idx ON public.fema_planillas_bolsero(factura_venta_id);
DROP TRIGGER IF EXISTS trg_ha_postear_confirmacion ON public.fema_planillas_bolsero;
CREATE OR REPLACE FUNCTION public.fema_ha_reparto_factura(_factura uuid)
RETURNS TABLE(planilla_id uuid, hectareas numeric) LANGUAGE sql STABLE SET search_path=public AS $$
WITH base AS (SELECT p.id,p.total_metros::numeric AS metros,f.hectareas AS total,sum(p.total_metros) OVER()::numeric AS suma,row_number() OVER(ORDER BY p.fecha,p.id) AS n,count(*) OVER() AS cantidad FROM public.fema_planillas_bolsero p JOIN public.fema_facturas_venta f ON f.id=p.factura_venta_id WHERE f.id=_factura), reparto AS (SELECT *,round(total*metros/nullif(suma,0),6) AS ha FROM base)
SELECT id,CASE WHEN n=cantidad THEN total-coalesce(sum(ha) OVER(ORDER BY n ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING),0) ELSE ha END FROM reparto $$;
CREATE OR REPLACE FUNCTION public.fema_ha_validar_participante() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
IF NEW.planilla_id IS NOT NULL THEN
 IF NEW.origen_factura THEN
  IF NOT EXISTS(SELECT 1 FROM public.fema_ha_reparto_factura(NEW.factura_venta_id) r JOIN public.fema_planillas_bolsero p ON p.id=r.planilla_id JOIN public.fema_facturas_venta f ON f.id=p.factura_venta_id WHERE p.id=NEW.planilla_id AND r.hectareas=NEW.hectareas AND NEW.fecha=f.fecha AND NEW.categoria=CASE WHEN lower(f.cultivo) ~ 'ma[ií]z|sorgo' THEN 'maiz_sorgo' ELSE 'pasturas' END) THEN RAISE EXCEPTION 'Las hectáreas deben provenir del reparto de la factura vinculada.'; END IF;
 ELSE
  IF NOT EXISTS(SELECT 1 FROM public.fema_planillas_bolsero p WHERE p.id=NEW.planilla_id AND p.hectareas_confirmadas_at IS NOT NULL AND p.hectareas=NEW.hectareas AND p.fecha=NEW.fecha AND NEW.categoria=CASE WHEN lower(p.cultivo) ~ 'ma[ií]z|sorgo' THEN 'maiz_sorgo' ELSE 'pasturas' END) THEN RAISE EXCEPTION 'No se permite confirmar hectáreas manualmente.'; END IF;
 END IF;
 IF NOT EXISTS(SELECT 1 FROM public.fema_ha_participantes(NEW.planilla_id) WHERE empleado_id=NEW.empleado_id) THEN RAISE EXCEPTION 'El empleado no participa en la planilla.'; END IF;
END IF; RETURN NEW; END $$;
CREATE OR REPLACE FUNCTION public.fema_ha_postear_factura(_factura uuid) RETURNS void LANGUAGE plpgsql SET search_path=public AS $$
DECLARE f public.fema_facturas_venta; p public.fema_planillas_bolsero; r record; emp uuid; previo public.fema_liquidacion_ha; cat text;
BEGIN
SELECT * INTO f FROM public.fema_facturas_venta WHERE id=_factura FOR UPDATE;
IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM public.fema_planillas_bolsero WHERE factura_venta_id=_factura) THEN RETURN; END IF;
IF auth.uid() IS NULL OR NOT public.is_approved(auth.uid()) THEN RAISE EXCEPTION 'Debe iniciar sesión con acceso aprobado para facturar.'; END IF;
IF f.hectareas IS NULL OR f.hectareas<=0 THEN RETURN; END IF;
IF f.hectareas::text IN ('NaN','Infinity','-Infinity') OR nullif(trim(f.cultivo),'') IS NULL THEN RAISE EXCEPTION 'La factura necesita hectáreas válidas y cultivo.'; END IF;
IF EXISTS(SELECT 1 FROM public.fema_planillas_bolsero WHERE factura_venta_id=_factura AND total_metros<=0) THEN RAISE EXCEPTION 'Todas las planillas de la factura necesitan metros positivos para repartir las hectáreas.'; END IF;
cat:=CASE WHEN lower(f.cultivo) ~ 'ma[ií]z|sorgo' THEN 'maiz_sorgo' ELSE 'pasturas' END;
FOR r IN SELECT * FROM public.fema_ha_reparto_factura(_factura) LOOP
 SELECT * INTO p FROM public.fema_planillas_bolsero WHERE id=r.planilla_id FOR UPDATE;
 IF coalesce(p.bolsero_empleado_id,public.fema_ha_empleado_nombre(p.bolsero_nombre)) IS NULL OR p.picador_empleado_id IS NULL THEN RAISE EXCEPTION 'Identifique bolsero y picador en la planilla del % antes de facturar.',p.fecha; END IF;
 IF EXISTS(SELECT 1 FROM public.fema_planilla_equipos e WHERE e.planilla_id=p.id AND NOT e.es_tercero AND coalesce(e.chofer_empleado_id,public.fema_ha_empleado_nombre(e.chofer)) IS NULL) THEN RAISE EXCEPTION 'Identifique los conductores propios en la planilla del % antes de facturar.',p.fecha; END IF;
 FOR emp IN SELECT empleado_id FROM public.fema_ha_participantes(p.id) WHERE empleado_id IS NOT NULL LOOP
  SELECT * INTO previo FROM public.fema_liquidacion_ha WHERE planilla_id=p.id AND empleado_id=emp;
  IF FOUND THEN
   IF previo.hectareas IS DISTINCT FROM r.hectareas OR previo.categoria IS DISTINCT FROM cat THEN RAISE EXCEPTION 'Existe una liquidación histórica incompatible; no se recalculará ni duplicará.'; END IF;
  ELSE
   IF EXISTS(SELECT 1 FROM public.fema_liquidacion_ha WHERE factura_venta_id=f.id AND empleado_id=emp AND planilla_id IS NULL) THEN RAISE EXCEPTION 'Este empleado ya tiene hectáreas históricas de la factura; revise antes de acreditar otra vez.'; END IF;
   INSERT INTO public.fema_liquidacion_ha(user_id,planilla_id,factura_venta_id,empleado_id,hectareas,categoria,fecha,confirmacion_mail,detalle,origen_factura) VALUES(auth.uid(),p.id,f.id,emp,r.hectareas,cat,f.fecha,'Factura '||coalesce(f.numero,f.id::text),concat_ws(' · ','Factura '||coalesce(f.numero,'s/n'),'Planilla '||p.fecha,p.cliente_nombre,f.cultivo),true);
  END IF;
 END LOOP;
END LOOP; END $$;
REVOKE ALL ON FUNCTION public.fema_ha_postear_factura(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.fema_ha_postear_factura(uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.fema_ha_evento_factura() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF TG_TABLE_NAME='fema_facturas_venta' THEN PERFORM public.fema_ha_postear_factura(NEW.id);
ELSE IF NEW.factura_venta_id IS NOT NULL THEN PERFORM public.fema_ha_postear_factura(NEW.factura_venta_id); END IF; END IF; RETURN NEW; END $$;
CREATE CONSTRAINT TRIGGER fema_ha_factura_evento AFTER INSERT OR UPDATE ON public.fema_facturas_venta DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.fema_ha_evento_factura();
CREATE CONSTRAINT TRIGGER fema_ha_vinculo_evento AFTER INSERT OR UPDATE ON public.fema_planillas_bolsero DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.fema_ha_evento_factura();
CREATE OR REPLACE FUNCTION public.fema_ha_proteger_factura() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF EXISTS(SELECT 1 FROM public.fema_liquidacion_ha h WHERE h.factura_venta_id=OLD.id AND h.planilla_id IS NOT NULL) THEN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'La factura tiene haberes históricos de empleados y no se puede eliminar.'; END IF;
 IF (NEW.hectareas,NEW.cultivo,NEW.fecha) IS DISTINCT FROM (OLD.hectareas,OLD.cultivo,OLD.fecha) THEN RAISE EXCEPTION 'Las hectáreas, cultivo y fecha de una factura liquidada conservan su historial.'; END IF;
END IF; IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW; END $$;
CREATE TRIGGER fema_ha_factura_historica BEFORE UPDATE OR DELETE ON public.fema_facturas_venta FOR EACH ROW EXECUTE FUNCTION public.fema_ha_proteger_factura();
CREATE OR REPLACE FUNCTION public.fema_ha_proteger_vinculo() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF TG_OP='UPDATE' AND NEW.factura_venta_id IS NOT DISTINCT FROM OLD.factura_venta_id THEN RETURN NEW; END IF;
IF (TG_OP<>'INSERT' AND EXISTS(SELECT 1 FROM public.fema_liquidacion_ha WHERE planilla_id=OLD.id)) OR (TG_OP<>'DELETE' AND EXISTS(SELECT 1 FROM public.fema_liquidacion_ha WHERE factura_venta_id=NEW.factura_venta_id AND planilla_id IS NOT NULL)) THEN RAISE EXCEPTION 'No se puede cambiar el conjunto de planillas de una factura con haberes históricos.'; END IF;
IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW; END $$;
CREATE TRIGGER fema_ha_vinculo_historico BEFORE INSERT OR UPDATE OR DELETE ON public.fema_planillas_bolsero FOR EACH ROW EXECUTE FUNCTION public.fema_ha_proteger_vinculo();
CREATE OR REPLACE FUNCTION public.fema_ha_guardar_equipo() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ DECLARE pid uuid; BEGIN
IF TG_OP<>'INSERT' THEN pid:=OLD.planilla_id; PERFORM 1 FROM public.fema_planillas_bolsero WHERE id=pid FOR UPDATE; IF EXISTS(SELECT 1 FROM public.fema_liquidacion_ha WHERE planilla_id=pid) THEN RAISE EXCEPTION 'No se pueden cambiar los equipos de una planilla con haberes históricos.'; END IF; END IF;
IF TG_OP<>'DELETE' THEN pid:=NEW.planilla_id; PERFORM 1 FROM public.fema_planillas_bolsero WHERE id=pid FOR UPDATE; IF EXISTS(SELECT 1 FROM public.fema_liquidacion_ha WHERE planilla_id=pid) THEN RAISE EXCEPTION 'No se pueden cambiar los equipos de una planilla con haberes históricos.'; END IF; RETURN NEW; END IF; RETURN OLD; END $$;
CREATE OR REPLACE FUNCTION public.fema_ha_asociar_planillas(_factura uuid,_planillas uuid[]) RETURNS void LANGUAGE plpgsql SET search_path=public AS $$ DECLARE n integer; BEGIN
PERFORM 1 FROM public.fema_facturas_venta WHERE id=_factura FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Factura no disponible.'; END IF;
IF auth.uid() IS NULL OR NOT public.is_approved(auth.uid()) THEN RAISE EXCEPTION 'Debe iniciar sesión con acceso aprobado.'; END IF;
SELECT count(DISTINCT id) INTO n FROM public.fema_planillas_bolsero WHERE id=ANY(_planillas);
IF n<>cardinality(_planillas) OR n=0 THEN RAISE EXCEPTION 'Seleccione el conjunto completo de planillas disponibles.'; END IF;
IF EXISTS(SELECT 1 FROM public.fema_planillas_bolsero WHERE id=ANY(_planillas) AND factura_venta_id IS NOT NULL AND factura_venta_id<>_factura) THEN RAISE EXCEPTION 'Una planilla pertenece a otra factura.'; END IF;
UPDATE public.fema_planillas_bolsero SET factura_venta_id=_factura,estado='Facturado' WHERE id=ANY(_planillas) AND factura_venta_id IS NULL;
PERFORM public.fema_ha_postear_factura(_factura);
END $$;
REVOKE ALL ON FUNCTION public.fema_ha_asociar_planillas(uuid,uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.fema_ha_asociar_planillas(uuid,uuid[]) TO authenticated;