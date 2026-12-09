CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
    and (auth.uid() is null or _user_id = auth.uid()
         or exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin'))
$$;
CREATE OR REPLACE FUNCTION public.is_approved(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT aprobado FROM public.profiles WHERE id = _uid), false)
    AND (auth.uid() IS NULL OR _uid = auth.uid()
         OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'))
$$;
CREATE OR REPLACE FUNCTION public.fema_periodo_cerrado(_fecha date)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT (auth.uid() IS NULL OR public.is_approved(auth.uid()) OR public.has_role(auth.uid(), 'admin'::app_role))
    AND EXISTS (SELECT 1 FROM public.fema_periodos_cierre
     WHERE anio = EXTRACT(YEAR FROM _fecha)::int AND mes = EXTRACT(MONTH FROM _fecha)::int)
$$;

CREATE OR REPLACE FUNCTION public.fema_planilla_facturada_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF OLD.factura_venta_id IS NOT NULL AND auth.uid() IS NOT NULL
     AND NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'La planilla ya está facturada. Solo un administrador puede modificarla.';
  END IF;
  RETURN COALESCE(NEW, OLD);
END $$;
DROP TRIGGER IF EXISTS trg_planilla_facturada_guard ON public.fema_planillas_bolsero;
CREATE TRIGGER trg_planilla_facturada_guard BEFORE UPDATE OR DELETE ON public.fema_planillas_bolsero
  FOR EACH ROW EXECUTE FUNCTION public.fema_planilla_facturada_guard();

DROP POLICY IF EXISTS "approved insert cuotas" ON public.fema_creditos_cuotas;
DROP POLICY IF EXISTS "approved update cuotas" ON public.fema_creditos_cuotas;
DROP POLICY IF EXISTS "approved delete cuotas" ON public.fema_creditos_cuotas;
CREATE POLICY "approved insert cuotas" ON public.fema_creditos_cuotas FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND (select public.fema_acceso_finanzas((select auth.uid()))));
CREATE POLICY "approved update cuotas" ON public.fema_creditos_cuotas FOR UPDATE TO authenticated USING ((select public.fema_acceso_finanzas((select auth.uid())))) WITH CHECK ((select public.fema_acceso_finanzas((select auth.uid()))));
CREATE POLICY "approved delete cuotas" ON public.fema_creditos_cuotas FOR DELETE TO authenticated USING ((select public.fema_acceso_finanzas((select auth.uid()))));

DROP POLICY IF EXISTS doc_cuotas_insert ON public.fema_doc_compra_cuotas;
DROP POLICY IF EXISTS doc_cuotas_update ON public.fema_doc_compra_cuotas;
DROP POLICY IF EXISTS doc_cuotas_delete ON public.fema_doc_compra_cuotas;
CREATE POLICY doc_cuotas_insert ON public.fema_doc_compra_cuotas FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND (select public.fema_acceso_finanzas((select auth.uid()))));
CREATE POLICY doc_cuotas_update ON public.fema_doc_compra_cuotas FOR UPDATE TO authenticated USING ((select public.fema_acceso_finanzas((select auth.uid())))) WITH CHECK ((select public.fema_acceso_finanzas((select auth.uid()))));
CREATE POLICY doc_cuotas_delete ON public.fema_doc_compra_cuotas FOR DELETE TO authenticated USING ((select public.fema_acceso_finanzas((select auth.uid()))));

DROP POLICY IF EXISTS "aprobados crean prestamo mov" ON public.fema_empleado_prestamo_mov;
DROP POLICY IF EXISTS "aprobados editan prestamo mov" ON public.fema_empleado_prestamo_mov;
DROP POLICY IF EXISTS "aprobados borran prestamo mov" ON public.fema_empleado_prestamo_mov;
CREATE POLICY "aprobados crean prestamo mov" ON public.fema_empleado_prestamo_mov FOR INSERT TO authenticated WITH CHECK ((select public.fema_acceso_finanzas((select auth.uid()))));
CREATE POLICY "aprobados editan prestamo mov" ON public.fema_empleado_prestamo_mov FOR UPDATE TO authenticated USING ((select public.fema_acceso_finanzas((select auth.uid())))) WITH CHECK ((select public.fema_acceso_finanzas((select auth.uid()))));
CREATE POLICY "aprobados borran prestamo mov" ON public.fema_empleado_prestamo_mov FOR DELETE TO authenticated USING ((select public.fema_acceso_finanzas((select auth.uid()))));

DROP POLICY IF EXISTS "Aprobados crean bonos" ON public.fema_bonos_campana;
DROP POLICY IF EXISTS "Aprobados editan bonos" ON public.fema_bonos_campana;
DROP POLICY IF EXISTS "Aprobados borran bonos" ON public.fema_bonos_campana;
CREATE POLICY "Aprobados crean bonos" ON public.fema_bonos_campana FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND (select public.fema_acceso_finanzas((select auth.uid()))));
CREATE POLICY "Aprobados editan bonos" ON public.fema_bonos_campana FOR UPDATE TO authenticated USING ((select public.fema_acceso_finanzas((select auth.uid())))) WITH CHECK ((select public.fema_acceso_finanzas((select auth.uid()))));
CREATE POLICY "Aprobados borran bonos" ON public.fema_bonos_campana FOR DELETE TO authenticated USING ((select public.fema_acceso_finanzas((select auth.uid()))));