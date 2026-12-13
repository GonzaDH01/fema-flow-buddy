-- All fixtures and assertions run in an exception subtransaction and are rolled back.
-- No real employee, planilla, salary payment or cash movement is changed.
DO $test$
DECLARE
 franco uuid := 'bfa5c083-8425-4f21-b3ed-74635fdef990';
 bolsero uuid := gen_random_uuid(); picador uuid := gen_random_uuid(); chofer uuid := gen_random_uuid(); tercero uuid := gen_random_uuid();
 p uuid := gen_random_uuid(); pastura uuid := gen_random_uuid(); invalida uuid := gen_random_uuid();
 caja bigint; pagos bigint; fallo boolean;
BEGIN
 BEGIN
  PERFORM set_config('request.jwt.claim.sub',franco::text,true);
  INSERT INTO public.fema_empleados(id,user_id,nombre,valor_hectarea) VALUES
   (bolsero,franco,'PRUEBA BOLSERO '||bolsero,4600),(picador,franco,'PRUEBA PICADOR '||picador,6000),
   (chofer,franco,'PRUEBA CHOFER '||chofer,3200),(tercero,franco,'PRUEBA TERCERO '||tercero,8000);
  SELECT count(*) INTO caja FROM public.fema_caja_mov;
  SELECT count(*) INTO pagos FROM public.fema_pagos_empleado;
  INSERT INTO public.fema_planillas_bolsero(id,user_id,fecha,cultivo,bolsero_empleado_id,picador_empleado_id,hectareas) VALUES
    (p,franco,'2026-12-13','Maíz',bolsero,picador,20),
    (pastura,franco,'2026-12-13','Alfalfa',bolsero,picador,20),
    (invalida,franco,'2026-12-13','Sorgo',bolsero,picador,20);
  INSERT INTO public.fema_planilla_equipos(user_id,planilla_id,equipo_nombre,chofer_empleado_id,es_tercero,viajes) VALUES
    (franco,p,'Tractor',chofer,false,0),(franco,p,'Otro tractor',chofer,false,3),
    (franco,p,'Bolsera',bolsero,false,1),(franco,p,'Flete tercero',tercero,true,3);
  PERFORM set_config('request.jwt.claim.sub',tercero::text,true);
  fallo:=false;
  BEGIN UPDATE public.fema_planillas_bolsero SET hectareas_confirmadas_at=now() WHERE id=p;
  EXCEPTION WHEN OTHERS THEN IF SQLERRM NOT LIKE 'Solo Franco%' THEN RAISE; END IF; fallo:=true; END;
  IF NOT fallo THEN RAISE EXCEPTION 'TEST: otra cuenta pudo confirmar'; END IF;
  PERFORM set_config('request.jwt.claim.sub',franco::text,true);
  UPDATE public.fema_planillas_bolsero SET hectareas_confirmadas_at=now() WHERE id=p;
  IF (SELECT count(*) FROM public.fema_liquidacion_ha WHERE planilla_id=p)<>3 THEN RAISE EXCEPTION 'TEST: participantes duplicados, tercero incluido o chofer sin viajes excluido'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.fema_liquidacion_ha WHERE planilla_id=p AND empleado_id=bolsero AND importe=92000 AND valor_ha=4600)
    OR NOT EXISTS(SELECT 1 FROM public.fema_liquidacion_ha WHERE planilla_id=p AND empleado_id=picador AND importe=120000 AND valor_ha=6000)
    OR NOT EXISTS(SELECT 1 FROM public.fema_liquidacion_ha WHERE planilla_id=p AND empleado_id=chofer AND importe=64000 AND valor_ha=3200)
    THEN RAISE EXCEPTION 'TEST: no usó tarifas individuales'; END IF;
  UPDATE public.fema_planillas_bolsero SET hectareas=20 WHERE id=p;
  IF (SELECT count(*) FROM public.fema_liquidacion_ha WHERE planilla_id=p)<>3 THEN RAISE EXCEPTION 'TEST: repetición duplicó'; END IF;
  UPDATE public.fema_planillas_bolsero SET hectareas_confirmadas_at=now() WHERE id=pastura;
  IF NOT EXISTS(SELECT 1 FROM public.fema_liquidacion_ha WHERE planilla_id=pastura AND empleado_id=picador AND importe=60000 AND valor_ha=3000) THEN RAISE EXCEPTION 'TEST: pasturas no usa 50 por ciento individual'; END IF;
  UPDATE public.fema_empleados SET valor_hectarea=9900 WHERE id=bolsero;
  IF NOT EXISTS(SELECT 1 FROM public.fema_liquidacion_ha WHERE planilla_id=p AND empleado_id=bolsero AND importe=92000 AND valor_ha=4600) THEN RAISE EXCEPTION 'TEST: tarifa posterior modificó historial'; END IF;
  fallo:=false;
  BEGIN UPDATE public.fema_planillas_bolsero SET hectareas=21 WHERE id=p;
  EXCEPTION WHEN OTHERS THEN IF SQLERRM NOT LIKE 'Las hectáreas y participantes%' THEN RAISE; END IF; fallo:=true; END;
  IF NOT fallo THEN RAISE EXCEPTION 'TEST: cantidad confirmada editable'; END IF;
  fallo:=false;
  BEGIN UPDATE public.fema_planilla_equipos SET chofer_empleado_id=picador WHERE planilla_id=p;
  EXCEPTION WHEN OTHERS THEN IF SQLERRM NOT LIKE 'No se pueden cambiar los equipos%' THEN RAISE; END IF; fallo:=true; END;
  IF NOT fallo THEN RAISE EXCEPTION 'TEST: participantes confirmados editables'; END IF;
  UPDATE public.fema_empleados SET valor_hectarea=0 WHERE id=picador;
  fallo:=false;
  BEGIN UPDATE public.fema_planillas_bolsero SET hectareas_confirmadas_at=now() WHERE id=invalida;
  EXCEPTION WHEN OTHERS THEN IF SQLERRM NOT LIKE 'Configure la tarifa%' THEN RAISE; END IF; fallo:=true; END;
  IF NOT fallo OR EXISTS(SELECT 1 FROM public.fema_liquidacion_ha WHERE planilla_id=invalida) OR EXISTS(SELECT 1 FROM public.fema_planillas_bolsero WHERE id=invalida AND hectareas_confirmadas_at IS NOT NULL) THEN RAISE EXCEPTION 'TEST: liquidación parcial, candado cerrado tras error o tarifa cero aceptada'; END IF;
  IF (SELECT count(*) FROM public.fema_caja_mov)<>caja OR (SELECT count(*) FROM public.fema_pagos_empleado)<>pagos THEN RAISE EXCEPTION 'TEST: generó pagos o caja'; END IF;
  RAISE EXCEPTION USING ERRCODE='P9001', MESSAGE='All hectare confirmation assertions passed; rollback fixtures';
 EXCEPTION WHEN SQLSTATE 'P9001' THEN RAISE NOTICE 'OK: participantes, tarifas individuales, 50%% pasturas, historial fijo, candado autorizado, repetición, atomicidad, sin pagos/caja. Fixtures rolled back.';
 END;
END $test$;
