CREATE OR REPLACE FUNCTION public.fema_planilla_guardar_ha() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF TG_OP='DELETE' THEN IF EXISTS(SELECT 1 FROM public.fema_liquidacion_ha WHERE planilla_id=OLD.id) OR OLD.hectareas_confirmadas_at IS NOT NULL THEN RAISE EXCEPTION 'No se puede eliminar una planilla con haberes históricos.'; END IF; RETURN OLD; END IF;
IF TG_OP='INSERT' AND (NEW.hectareas_confirmadas_at IS NOT NULL OR NEW.hectareas_confirmadas_por IS NOT NULL) THEN RAISE EXCEPTION 'Las hectáreas ahora se liquidan desde la factura.'; END IF;
IF TG_OP='UPDATE' THEN
 IF (NEW.hectareas,NEW.hectareas_confirmadas_at,NEW.hectareas_confirmadas_por) IS DISTINCT FROM (OLD.hectareas,OLD.hectareas_confirmadas_at,OLD.hectareas_confirmadas_por) THEN RAISE EXCEPTION 'Las hectáreas ahora se liquidan desde la factura; el historial no se modifica.'; END IF;
 IF EXISTS(SELECT 1 FROM public.fema_liquidacion_ha WHERE planilla_id=OLD.id) AND (NEW.bolsero_empleado_id,NEW.bolsero_nombre,NEW.picador_empleado_id,NEW.total_metros,NEW.fecha,NEW.cultivo) IS DISTINCT FROM (OLD.bolsero_empleado_id,OLD.bolsero_nombre,OLD.picador_empleado_id,OLD.total_metros,OLD.fecha,OLD.cultivo) THEN RAISE EXCEPTION 'Los participantes y metros conservan los haberes históricos.'; END IF;
END IF; RETURN NEW; END $$;
CREATE OR REPLACE FUNCTION public.fema_planilla_facturada_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF OLD.factura_venta_id IS NOT NULL AND auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(),'admin'::public.app_role) THEN
 IF TG_OP='UPDATE' AND auth.uid()='bfa5c083-8425-4f21-b3ed-74635fdef990'::uuid AND public.is_approved(auth.uid()) AND NOT EXISTS(SELECT 1 FROM public.fema_liquidacion_ha WHERE planilla_id=OLD.id) AND (to_jsonb(NEW)-ARRAY['bolsero_empleado_id','bolsero_nombre','picador_empleado_id','updated_at'])=(to_jsonb(OLD)-ARRAY['bolsero_empleado_id','bolsero_nombre','picador_empleado_id','updated_at']) THEN RETURN NEW; END IF;
 RAISE EXCEPTION 'La planilla ya está facturada. Solo un administrador puede modificarla.';
END IF; IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW; END $$;