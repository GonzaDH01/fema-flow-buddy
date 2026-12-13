CREATE OR REPLACE FUNCTION public.fema_ha_guardar_factura(_datos jsonb,_planillas uuid[]) RETURNS uuid LANGUAGE plpgsql SET search_path=public AS $$
DECLARE f public.fema_facturas_venta; fid uuid;
BEGIN
IF auth.uid() IS NULL OR NOT public.is_approved(auth.uid()) THEN RAISE EXCEPTION 'Debe iniciar sesión con acceso aprobado.'; END IF;
f:=jsonb_populate_record(NULL::public.fema_facturas_venta,_datos);
IF f.tipo_comprobante IS DISTINCT FROM 'Factura' THEN RAISE EXCEPTION 'Para liquidar planillas debe emitir una factura de venta.'; END IF;
INSERT INTO public.fema_facturas_venta(user_id,fecha,cliente_id,numero,tipo,tipo_comprobante,trabajo,categoria,cultivo,hectareas,precio_ha,metros_bolsa,precio_metro,neto,iva_21,iva_105,percepciones,total,estado,fecha_cobro,forma_cobro,observaciones,condicion_pago)
VALUES(auth.uid(),f.fecha,f.cliente_id,f.numero,f.tipo,f.tipo_comprobante,f.trabajo,f.categoria,f.cultivo,f.hectareas,f.precio_ha,f.metros_bolsa,f.precio_metro,f.neto,f.iva_21,f.iva_105,f.percepciones,f.total,f.estado,f.fecha_cobro,f.forma_cobro,f.observaciones,f.condicion_pago) RETURNING id INTO fid;
PERFORM public.fema_ha_asociar_planillas(fid,_planillas);
RETURN fid; END $$;
REVOKE ALL ON FUNCTION public.fema_ha_guardar_factura(jsonb,uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.fema_ha_guardar_factura(jsonb,uuid[]) TO authenticated;