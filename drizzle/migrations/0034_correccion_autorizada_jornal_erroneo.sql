CREATE OR REPLACE FUNCTION public.fema_jornada_fijar() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $function$
DECLARE t jsonb;
BEGIN
IF TG_OP='DELETE' THEN IF OLD.importe_jornada IS NOT NULL THEN RAISE EXCEPTION 'La jornada ya tiene un haber fijo y no se puede borrar.'; END IF; RETURN OLD; END IF;
IF TG_OP='UPDATE' AND OLD.importe_jornada IS NOT NULL THEN
 IF (NEW.empleado_id,NEW.fecha,NEW.horas,NEW.importe_jornada,NEW.tarifa_aplicada) IS DISTINCT FROM (OLD.empleado_id,OLD.fecha,OLD.horas,OLD.importe_jornada,OLD.tarifa_aplicada) THEN
  IF current_setting('fema.correccion_jornada',true)=OLD.id::text
   AND current_user=pg_get_userbyid((SELECT proowner FROM pg_proc WHERE oid='public.fema_corregir_jornal_carga(uuid,numeric,text)'::regprocedure))
   AND auth.uid() IS NOT NULL AND public.has_role(auth.uid(),'admin')
   AND (NEW.empleado_id,NEW.fecha,NEW.horas) IS NOT DISTINCT FROM (OLD.empleado_id,OLD.fecha,OLD.horas)
   AND NEW.importe_jornada=public.fema_importe_jornada(NEW.tarifa_aplicada,NEW.horas)
  THEN RETURN NEW; END IF;
  RAISE EXCEPTION 'El importe de la jornada ya está fijado y no se puede modificar.';
 END IF; RETURN NEW;
END IF;
SELECT nuevo INTO t FROM public.fema_empleado_tarifas_historial WHERE empleado_id=NEW.empleado_id AND vigente_desde<=NEW.fecha ORDER BY vigente_desde DESC,registrado_at DESC,id DESC LIMIT 1;
IF t IS NULL THEN IF TG_OP='INSERT' THEN RAISE EXCEPTION 'Falta confirmar la tarifa histórica para esta fecha.'; END IF; RETURN NEW; END IF;
NEW.tarifa_aplicada=t; NEW.importe_jornada=public.fema_importe_jornada(t,NEW.horas); RETURN NEW;
END $function$;
CREATE OR REPLACE FUNCTION public.fema_corregir_jornal_carga(_jornada uuid,_jornal numeric,_motivo text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE a public.fema_horas_trabajadas; n public.fema_horas_trabajadas; t jsonb; anterior_contexto text;
BEGIN
IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Solo un administrador autenticado puede corregir una jornada.'; END IF;
IF nullif(trim(_motivo),'') IS NULL THEN RAISE EXCEPTION 'Indique el motivo de la corrección.'; END IF;
IF _jornal IS NULL OR _jornal<=0 THEN RAISE EXCEPTION 'El jornal corregido debe ser mayor que cero.'; END IF;
SELECT * INTO a FROM public.fema_horas_trabajadas WHERE id=_jornada FOR UPDATE;
IF NOT FOUND OR a.importe_jornada IS NULL OR a.horas<=0 THEN RAISE EXCEPTION 'No se encontró una jornada fijada para corregir.'; END IF;
t=jsonb_build_object('frecuencia_pago','Por jornal','importe_periodo',_jornal,'sueldo_bruto',0,'valor_hora',0);
anterior_contexto=current_setting('fema.correccion_jornada',true);
PERFORM set_config('fema.correccion_jornada',a.id::text,true);
UPDATE public.fema_horas_trabajadas SET tarifa_aplicada=t,importe_jornada=public.fema_importe_jornada(t,a.horas),observaciones=concat_ws(E'\n',nullif(a.observaciones,''),'Corrección de carga: '||trim(_motivo)) WHERE id=a.id RETURNING * INTO n;
PERFORM set_config('fema.correccion_jornada',coalesce(anterior_contexto,''),true);
INSERT INTO public.fema_auditoria(user_id,tabla,operacion,registro_id,datos_anteriores,datos_nuevos) VALUES(auth.uid(),'fema_horas_trabajadas','CORRECCION_JORNAL',a.id,to_jsonb(a),to_jsonb(n));
RETURN jsonb_build_object('id',n.id,'importe_anterior',a.importe_jornada,'importe_nuevo',n.importe_jornada);
END $function$;
REVOKE ALL ON FUNCTION public.fema_corregir_jornal_carga(uuid,numeric,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.fema_corregir_jornal_carga(uuid,numeric,text) TO authenticated;
COMMENT ON FUNCTION public.fema_corregir_jornal_carga(uuid,numeric,text) IS 'Admin-only audited correction of a wrongly entered earned daily rate; never edits payments or cash.';