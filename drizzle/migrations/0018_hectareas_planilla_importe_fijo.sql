ALTER TABLE public.fema_liquidacion_ha ADD COLUMN planilla_id uuid REFERENCES public.fema_planillas_bolsero(id) ON DELETE RESTRICT, ADD COLUMN fecha date, ADD COLUMN categoria text CHECK (categoria IN ('maiz_sorgo','pasturas')), ADD COLUMN confirmacion_mail text;
CREATE UNIQUE INDEX fema_liquidacion_ha_planilla_empleado_uidx ON public.fema_liquidacion_ha(planilla_id,empleado_id) WHERE planilla_id IS NOT NULL;
CREATE INDEX fema_liquidacion_ha_empleado_fecha_idx ON public.fema_liquidacion_ha(empleado_id,fecha);
CREATE OR REPLACE FUNCTION public.fema_ha_fijar_importe() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE tarifa numeric;
BEGIN
 IF TG_OP='DELETE' THEN
  IF OLD.planilla_id IS NOT NULL THEN RAISE EXCEPTION 'La liquidación de hectáreas conserva su importe histórico y no se puede eliminar.'; END IF;
  RETURN OLD;
 END IF;
 IF TG_OP='UPDATE' AND OLD.planilla_id IS NOT NULL THEN
  RAISE EXCEPTION 'La liquidación de hectáreas conserva su importe histórico y no se puede modificar.';
 END IF;
 IF NEW.planilla_id IS NOT NULL THEN
  IF TG_OP<>'INSERT' THEN RAISE EXCEPTION 'No se puede convertir una liquidación histórica.'; END IF;
  IF NEW.empleado_id IS NULL OR NEW.fecha IS NULL OR NEW.categoria IS NULL OR NEW.hectareas IS NULL OR NEW.hectareas<=0 OR NEW.hectareas='NaN'::numeric OR nullif(trim(NEW.confirmacion_mail),'') IS NULL OR NEW.pago_id IS NOT NULL THEN
   RAISE EXCEPTION 'Indique empleado, fecha, categoría, hectáreas positivas y referencia de confirmación por mail.';
  END IF;
  SELECT valor_hectarea INTO tarifa FROM public.fema_empleados WHERE id=NEW.empleado_id;
  IF tarifa IS NULL OR tarifa<=0 OR tarifa='NaN'::numeric THEN RAISE EXCEPTION 'Configure primero la tarifa de maíz en la ficha del empleado.'; END IF;
  NEW.valor_ha:=round(tarifa * CASE WHEN NEW.categoria='pasturas' THEN 0.5 ELSE 1 END,2);
  NEW.importe:=round(NEW.hectareas*NEW.valor_ha,2);
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER fema_ha_importe_historico BEFORE INSERT OR UPDATE OR DELETE ON public.fema_liquidacion_ha FOR EACH ROW EXECUTE FUNCTION public.fema_ha_fijar_importe();
CREATE OR REPLACE FUNCTION public.fema_liquidar_ha_planilla(_planilla uuid,_empleado uuid,_hectareas numeric,_categoria text,_fecha date,_confirmacion text) RETURNS public.fema_liquidacion_ha LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE registro public.fema_liquidacion_ha; p public.fema_planillas_bolsero;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_approved(auth.uid()) THEN RAISE EXCEPTION 'Acceso no autorizado'; END IF;
 SELECT * INTO p FROM public.fema_planillas_bolsero WHERE id=_planilla FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Planilla no disponible'; END IF;
 SELECT * INTO registro FROM public.fema_liquidacion_ha WHERE planilla_id=_planilla AND empleado_id=_empleado;
 IF FOUND THEN
  IF registro.hectareas IS DISTINCT FROM _hectareas OR registro.categoria IS DISTINCT FROM _categoria OR registro.fecha IS DISTINCT FROM _fecha OR registro.confirmacion_mail IS DISTINCT FROM trim(_confirmacion) THEN RAISE EXCEPTION 'Esta planilla ya fue liquidada para el empleado con otros datos.'; END IF;
  RETURN registro;
 END IF;
 INSERT INTO public.fema_liquidacion_ha(user_id,planilla_id,empleado_id,hectareas,categoria,fecha,confirmacion_mail,detalle)
 VALUES(auth.uid(),_planilla,_empleado,_hectareas,_categoria,_fecha,trim(_confirmacion),concat_ws(' · ','Planilla bolsero',p.cliente_nombre,p.establecimiento,p.lote,p.cultivo)) RETURNING * INTO registro;
 RETURN registro;
END $$;
REVOKE ALL ON FUNCTION public.fema_liquidar_ha_planilla(uuid,uuid,numeric,text,date,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.fema_liquidar_ha_planilla(uuid,uuid,numeric,text,date,text) TO authenticated;
COMMENT ON COLUMN public.fema_liquidacion_ha.valor_ha IS 'Tarifa histórica fija al liquidar; las nuevas liquidaciones por planilla no se recalculan con cambios de ficha.';