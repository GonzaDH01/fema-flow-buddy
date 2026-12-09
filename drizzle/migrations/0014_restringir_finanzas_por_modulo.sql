CREATE OR REPLACE FUNCTION public.fema_acceso_finanzas(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(_uid, 'admin'::app_role) OR EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = _uid AND p.aprobado
      AND p.modulos_permitidos && ARRAY['medios','tesoreria','cashflow','compras','facturas','empleados','cuentas','auditoria','alertas','dashboard','exportaciones','creditos','documentos','impuestos','rentabilidad','franco','gonzalo','proveedores','clientes']::text[])
$$;
CREATE OR REPLACE FUNCTION public.fema_acceso_tesoreria(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(_uid, 'admin'::app_role) OR EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = _uid AND p.aprobado
      AND p.modulos_permitidos && ARRAY['medios','tesoreria']::text[])
$$;
REVOKE EXECUTE ON FUNCTION public.fema_acceso_finanzas(uuid), public.fema_acceso_tesoreria(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.fema_acceso_finanzas(uuid), public.fema_acceso_tesoreria(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS movs_shared_select ON public.fema_movimientos_pago;
DROP POLICY IF EXISTS movs_shared_update ON public.fema_movimientos_pago;
DROP POLICY IF EXISTS movs_shared_delete ON public.fema_movimientos_pago;
DROP POLICY IF EXISTS movs_shared_insert ON public.fema_movimientos_pago;
CREATE POLICY movs_shared_select ON public.fema_movimientos_pago FOR SELECT TO authenticated USING ((select public.fema_acceso_finanzas((select auth.uid()))));
CREATE POLICY movs_shared_update ON public.fema_movimientos_pago FOR UPDATE TO authenticated USING ((select public.fema_acceso_finanzas((select auth.uid())))) WITH CHECK ((select public.fema_acceso_finanzas((select auth.uid()))));
CREATE POLICY movs_shared_delete ON public.fema_movimientos_pago FOR DELETE TO authenticated USING ((select public.fema_acceso_finanzas((select auth.uid()))));
CREATE POLICY movs_shared_insert ON public.fema_movimientos_pago FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND (select public.fema_acceso_finanzas((select auth.uid()))));

DROP POLICY IF EXISTS caja_mov_select ON public.fema_caja_mov;
DROP POLICY IF EXISTS caja_mov_update ON public.fema_caja_mov;
DROP POLICY IF EXISTS caja_mov_delete ON public.fema_caja_mov;
DROP POLICY IF EXISTS caja_mov_insert ON public.fema_caja_mov;
CREATE POLICY caja_mov_select ON public.fema_caja_mov FOR SELECT TO authenticated USING ((select public.fema_acceso_finanzas((select auth.uid()))));
CREATE POLICY caja_mov_insert ON public.fema_caja_mov FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND (select public.fema_acceso_finanzas((select auth.uid()))));
CREATE POLICY caja_mov_update ON public.fema_caja_mov FOR UPDATE TO authenticated USING ((select public.fema_acceso_tesoreria((select auth.uid())))) WITH CHECK ((select public.fema_acceso_tesoreria((select auth.uid()))));
CREATE POLICY caja_mov_delete ON public.fema_caja_mov FOR DELETE TO authenticated USING ((select public.fema_acceso_finanzas((select auth.uid()))));

DROP POLICY IF EXISTS cuentas_shared_select ON public.fema_cuentas_bancarias;
DROP POLICY IF EXISTS cuentas_shared_update ON public.fema_cuentas_bancarias;
DROP POLICY IF EXISTS cuentas_shared_delete ON public.fema_cuentas_bancarias;
DROP POLICY IF EXISTS cuentas_shared_insert ON public.fema_cuentas_bancarias;
CREATE POLICY cuentas_shared_select ON public.fema_cuentas_bancarias FOR SELECT TO authenticated USING ((select public.fema_acceso_finanzas((select auth.uid()))));
CREATE POLICY cuentas_shared_insert ON public.fema_cuentas_bancarias FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND (select public.fema_acceso_tesoreria((select auth.uid()))));
CREATE POLICY cuentas_shared_update ON public.fema_cuentas_bancarias FOR UPDATE TO authenticated USING ((select public.fema_acceso_tesoreria((select auth.uid())))) WITH CHECK ((select public.fema_acceso_tesoreria((select auth.uid()))));
CREATE POLICY cuentas_shared_delete ON public.fema_cuentas_bancarias FOR DELETE TO authenticated USING ((select public.fema_acceso_tesoreria((select auth.uid()))));

CREATE OR REPLACE FUNCTION public.fema_guard_registrar_pago()
RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'No autenticado'; END IF;
  IF NOT public.fema_acceso_finanzas(auth.uid()) THEN RAISE EXCEPTION 'No autorizado'; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.fema_guard_registrar_pago() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.fema_guard_registrar_pago() TO authenticated, service_role;

DO $do$
DECLARE v_def text;
BEGIN
  SELECT pg_get_functiondef('public.fema_registrar_pago(uuid[],uuid[],jsonb,jsonb)'::regprocedure) INTO v_def;
  v_def := replace(v_def, $s$IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;$s$, $s$PERFORM public.fema_guard_registrar_pago();$s$);
  IF position('fema_guard_registrar_pago' in v_def) = 0 THEN RAISE EXCEPTION 'guard not injected'; END IF;
  EXECUTE v_def;
  SELECT pg_get_functiondef('public.fema_mover_fondos(uuid,uuid,numeric,date,text)'::regprocedure) INTO v_def;
  v_def := replace(v_def, $s$IF v_uid IS NULL THEN RAISE EXCEPTION 'No autenticado'; END IF;$s$,
    $s$IF v_uid IS NULL THEN RAISE EXCEPTION 'No autenticado'; END IF;
  IF NOT public.fema_acceso_tesoreria(v_uid) THEN RAISE EXCEPTION 'No autorizado'; END IF;$s$);
  IF position('fema_acceso_tesoreria' in v_def) = 0 THEN RAISE EXCEPTION 'guard not injected 2'; END IF;
  EXECUTE v_def;
END $do$;