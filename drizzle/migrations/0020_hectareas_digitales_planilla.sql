ALTER TABLE public.fema_planillas_bolsero ADD COLUMN hectareas numeric, ADD COLUMN hectareas_confirmadas_at timestamptz, ADD COLUMN hectareas_confirmadas_por uuid;
ALTER TABLE public.fema_planillas_bolsero ADD CONSTRAINT fema_planilla_ha_valida CHECK (hectareas IS NULL OR (hectareas >= 0 AND hectareas < 'Infinity'::numeric)), ADD CONSTRAINT fema_planilla_ha_confirmada CHECK ((hectareas_confirmadas_at IS NULL AND hectareas_confirmadas_por IS NULL) OR (hectareas_confirmadas_at IS NOT NULL AND hectareas_confirmadas_por IS NOT NULL AND hectareas > 0));
CREATE OR REPLACE FUNCTION public.fema_planilla_guardar_ha() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF TG_OP='DELETE' THEN
  IF OLD.hectareas_confirmadas_at IS NOT NULL THEN RAISE EXCEPTION 'No se puede eliminar una planilla con hectáreas confirmadas.'; END IF;
  RETURN OLD;
 END IF;
 IF TG_OP='UPDATE' AND OLD.hectareas_confirmadas_at IS NOT NULL AND (NEW.hectareas IS DISTINCT FROM OLD.hectareas OR NEW.hectareas_confirmadas_at IS DISTINCT FROM OLD.hectareas_confirmadas_at OR NEW.hectareas_confirmadas_por IS DISTINCT FROM OLD.hectareas_confirmadas_por) THEN
  RAISE EXCEPTION 'Las hectáreas confirmadas no se pueden modificar.';
 END IF;
 IF (TG_OP='INSERT' AND (NEW.hectareas_confirmadas_at IS NOT NULL OR NEW.hectareas_confirmadas_por IS NOT NULL)) OR (TG_OP='UPDATE' AND OLD.hectareas_confirmadas_at IS NULL AND (NEW.hectareas_confirmadas_at IS NOT NULL OR NEW.hectareas_confirmadas_por IS NOT NULL)) THEN
  IF auth.uid() IS DISTINCT FROM 'bfa5c083-8425-4f21-b3ed-74635fdef990'::uuid THEN RAISE EXCEPTION 'Solo Franco Lione puede confirmar las hectáreas.'; END IF;
  NEW.hectareas_confirmadas_at := now(); NEW.hectareas_confirmadas_por := auth.uid();
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER trg_planilla_guardar_ha BEFORE INSERT OR UPDATE OR DELETE ON public.fema_planillas_bolsero FOR EACH ROW EXECUTE FUNCTION public.fema_planilla_guardar_ha();