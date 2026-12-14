DO $$
DECLARE e uuid; j uuid; p uuid; hoy date := (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date; uid uuid := '2f2da1f3-2e1f-45bc-9c0c-16cf8a30796d'; h uuid;
BEGIN
  BEGIN
    INSERT INTO public.fema_empleados(user_id,nombre,frecuencia_pago,importe_periodo) VALUES(uid,'Prueba transaccional jornal','Por jornal',55000) RETURNING id INTO e;
    INSERT INTO public.fema_empleado_tarifas_historial(empleado_id,vigente_desde,motivo,nuevo) VALUES(e,hoy-10,'Tarifa anterior de prueba',jsonb_build_object('frecuencia_pago','Por jornal','importe_periodo',55000,'sueldo_bruto',0,'valor_hora',0));
    INSERT INTO public.fema_horas_trabajadas(user_id,empleado_id,fecha,horas) VALUES(uid,e,hoy-1,8) RETURNING id INTO j;
    PERFORM set_config('request.jwt.claim.sub',uid::text,true);
    BEGIN
      UPDATE public.fema_empleados SET importe_periodo=65000 WHERE id=e;
      RAISE EXCEPTION 'Aceptó un aumento sin motivo';
    EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Indique el motivo del cambio de sueldo o jornal.' THEN RAISE; END IF; END;
    UPDATE public.fema_empleados SET importe_periodo=65000,motivo_cambio_tarifa='Aumento acordado de prueba' WHERE id=e;
    IF (SELECT importe_jornada FROM public.fema_horas_trabajadas WHERE id=j)<>55000 THEN RAISE EXCEPTION 'Recalculó la jornada anterior'; END IF;
    IF NOT EXISTS(SELECT 1 FROM public.fema_empleado_tarifas_historial WHERE empleado_id=e AND vigente_desde=hoy AND user_id=uid AND motivo='Aumento acordado de prueba' AND anterior->>'importe_periodo'='55000' AND nuevo->>'importe_periodo'='65000') THEN RAISE EXCEPTION 'Historial incompleto'; END IF;
    INSERT INTO public.fema_horas_trabajadas(user_id,empleado_id,fecha,horas) VALUES(uid,e,hoy,8);
    INSERT INTO public.fema_horas_trabajadas(user_id,empleado_id,fecha,horas) VALUES(uid,e,hoy-2,8);
    IF NOT EXISTS(SELECT 1 FROM public.fema_horas_trabajadas WHERE empleado_id=e AND fecha=hoy AND importe_jornada=65000) OR NOT EXISTS(SELECT 1 FROM public.fema_horas_trabajadas WHERE empleado_id=e AND fecha=hoy-2 AND importe_jornada=55000) THEN RAISE EXCEPTION 'Vigencia incorrecta'; END IF;
    BEGIN
      UPDATE public.fema_horas_trabajadas SET importe_jornada=90000 WHERE id=j;
      RAISE EXCEPTION 'Aceptó cambiar un haber fijo';
    EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'El importe de la jornada ya está fijado y no se puede modificar.' THEN RAISE; END IF; END;
    INSERT INTO public.fema_pagos_empleado(user_id,empleado_id,fecha,monto,estado,tipo_pago,modalidad) VALUES(uid,e,hoy,55000,'pagado','sueldo','semanal') RETURNING id INTO p;
    BEGIN
      UPDATE public.fema_pagos_empleado SET monto=65000 WHERE id=p;
      RAISE EXCEPTION 'Aceptó cambiar un pago abonado';
    EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'El importe y período de un pago abonado no se pueden modificar.' THEN RAISE; END IF; END;
    BEGIN
      DELETE FROM public.fema_pagos_empleado WHERE id=p;
      RAISE EXCEPTION 'Aceptó borrar un pago abonado';
    EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Un pago abonado no se puede borrar.' THEN RAISE; END IF; END;
    BEGIN
      INSERT INTO public.fema_empleado_tarifas_historial(empleado_id,user_id,motivo,nuevo) VALUES(e,uid,'Intento directo','{}');
      RAISE EXCEPTION 'Aceptó fabricar historial';
    EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'El historial solo se genera al guardar un cambio en la ficha del empleado.' THEN RAISE; END IF; END;
    SELECT id INTO h FROM public.fema_empleado_tarifas_historial WHERE empleado_id=e LIMIT 1;
    BEGIN
      UPDATE public.fema_empleado_tarifas_historial SET motivo='Cambio' WHERE id=h;
      RAISE EXCEPTION 'Aceptó alterar historial';
    EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'El historial salarial no se puede modificar ni borrar.' THEN RAISE; END IF; END;
    INSERT INTO public.fema_pagos_empleado(user_id,empleado_id,fecha,monto,estado,tipo_pago,modalidad) VALUES(uid,e,hoy,55000,'pendiente','pago','mensual') RETURNING id INTO p;
    DELETE FROM public.fema_pagos_empleado WHERE id=p;
    IF EXISTS(SELECT 1 FROM public.fema_pagos_empleado WHERE id=p) THEN RAISE EXCEPTION 'Bloqueó el borrado de un pago pendiente'; END IF;
    RAISE EXCEPTION USING ERRCODE='Z0001',MESSAGE='Revertir solo datos de prueba';
  EXCEPTION WHEN SQLSTATE 'Z0001' THEN NULL;
  END;
END $$;
