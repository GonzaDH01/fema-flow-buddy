-- Reversible integration test: all fixtures roll back; real payments/cash stay unchanged.
DO $test$
DECLARE
 u uuid:='bfa5c083-8425-4f21-b3ed-74635fdef990';
 b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid(); d uuid:=gen_random_uuid(); t uuid:=gen_random_uuid();
 p1 uuid:=gen_random_uuid(); p2 uuid:=gen_random_uuid(); p3 uuid:=gen_random_uuid(); f uuid:=gen_random_uuid(); f2 uuid:=gen_random_uuid();
 caja bigint; pagos bigint; failed boolean;
BEGIN
 BEGIN
 PERFORM set_config('request.jwt.claim.sub',u::text,true);
 SELECT count(*) INTO caja FROM public.fema_caja_mov;
 SELECT count(*) INTO pagos FROM public.fema_pagos_empleado;
 INSERT INTO public.fema_empleados(id,user_id,nombre,valor_hectarea) VALUES
 (b,u,'TEST bolsero '||b,4600),(c,u,'TEST picador '||c,6000),(d,u,'TEST chofer '||d,3200),(t,u,'TEST tercero '||t,8000);
 INSERT INTO public.fema_planillas_bolsero(id,user_id,fecha,cultivo,bolsero_empleado_id,picador_empleado_id,total_metros) VALUES
 (p1,u,'2026-12-12','Maíz',b,c,55),(p2,u,'2026-12-13','Maíz',b,c,62),(p3,u,'2026-12-13','Maíz',b,NULL,10);
 INSERT INTO public.fema_planilla_equipos(user_id,planilla_id,equipo_nombre,chofer_empleado_id,es_tercero,viajes) VALUES
 (u,p1,'TEST propio',d,false,1),(u,p1,'TEST repetido',d,false,1),(u,p1,'TEST tercero',t,true,1);
 INSERT INTO public.fema_facturas_venta(id,user_id,fecha,numero,tipo,tipo_comprobante,hectareas,cultivo) VALUES
 (f,u,'2026-12-13','TEST-HA','A','Factura',66.1,'Alfalfa');
 PERFORM public.fema_ha_asociar_planillas(f,ARRAY[p1,p2]);
 IF (SELECT sum(hectareas) FROM public.fema_ha_reparto_factura(f))<>66.1 THEN RAISE EXCEPTION 'TEST total hectáreas'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.fema_liquidacion_ha WHERE planilla_id=p1 AND empleado_id=b AND hectareas=31.072650 AND valor_ha=2300 AND fecha='2026-12-13' AND origen_factura) THEN RAISE EXCEPTION 'TEST reparto por metros y cultivo de factura'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.fema_liquidacion_ha WHERE planilla_id=p2 AND empleado_id=c AND hectareas=35.027350 AND valor_ha=3000) THEN RAISE EXCEPTION 'TEST segunda planilla y tarifa individual'; END IF;
 IF (SELECT count(*) FROM public.fema_liquidacion_ha WHERE factura_venta_id=f)<>5 OR EXISTS(SELECT 1 FROM public.fema_liquidacion_ha WHERE factura_venta_id=f AND empleado_id=t) THEN RAISE EXCEPTION 'TEST participantes, deduplicación o tercero'; END IF;
 PERFORM public.fema_ha_asociar_planillas(f,ARRAY[p1,p2]);
 IF (SELECT count(*) FROM public.fema_liquidacion_ha WHERE factura_venta_id=f)<>5 THEN RAISE EXCEPTION 'TEST repetición duplicada'; END IF;
 UPDATE public.fema_empleados SET valor_hectarea=9900 WHERE id=b;
 IF NOT EXISTS(SELECT 1 FROM public.fema_liquidacion_ha WHERE factura_venta_id=f AND empleado_id=b AND valor_ha=2300) THEN RAISE EXCEPTION 'TEST historial tarifa'; END IF;
 failed:=false;
 BEGIN UPDATE public.fema_facturas_venta SET hectareas=70 WHERE id=f; EXCEPTION WHEN OTHERS THEN failed:=true; END;
 IF NOT failed THEN RAISE EXCEPTION 'TEST factura liquidada editable'; END IF;
 failed:=false;
 BEGIN PERFORM public.fema_ha_asociar_planillas(f,ARRAY[p3]); EXCEPTION WHEN OTHERS THEN failed:=true; END;
 IF NOT failed THEN RAISE EXCEPTION 'TEST ampliación altera historial'; END IF;
 failed:=false;
 BEGIN
  PERFORM public.fema_ha_guardar_factura(jsonb_build_object('fecha','2026-12-13','numero','TEST-INVALID','tipo','A','tipo_comprobante','Factura','estado','pendiente','total',0,'hectareas',10,'cultivo','Maíz'),ARRAY[p3]);
 EXCEPTION WHEN OTHERS THEN IF SQLERRM NOT LIKE 'Identifique bolsero y picador%' THEN RAISE; END IF; failed:=true; END;
 IF NOT failed OR EXISTS(SELECT 1 FROM public.fema_facturas_venta WHERE numero='TEST-INVALID') OR EXISTS(SELECT 1 FROM public.fema_liquidacion_ha WHERE planilla_id=p3) THEN RAISE EXCEPTION 'TEST atomicidad factura'; END IF;
 UPDATE public.fema_planillas_bolsero SET picador_empleado_id=c WHERE id=p3;
 f2:=public.fema_ha_guardar_factura(jsonb_build_object('fecha','2026-12-13','numero','TEST-MAIZ','tipo','A','tipo_comprobante','Factura','estado','pendiente','total',0,'hectareas',10,'cultivo','Maíz'),ARRAY[p3]);
 IF NOT EXISTS(SELECT 1 FROM public.fema_liquidacion_ha WHERE factura_venta_id=f2 AND empleado_id=c AND importe=60000 AND valor_ha=6000) THEN RAISE EXCEPTION 'TEST maíz y asociación 1 a 1'; END IF;
 SET CONSTRAINTS ALL IMMEDIATE;
 IF (SELECT count(*) FROM public.fema_caja_mov)<>caja OR (SELECT count(*) FROM public.fema_pagos_empleado)<>pagos THEN RAISE EXCEPTION 'TEST pagos o caja alterados'; END IF;
 RAISE EXCEPTION USING ERRCODE='P9001',MESSAGE='Tests passed; roll back fixtures';
 EXCEPTION WHEN SQLSTATE 'P9001' THEN RAISE NOTICE 'OK: reparto, tarifas, categoría factura, participantes, repetición, historial, atomicidad, sin pagos/caja. Fixtures rolled back.';
 END;
END $test$;
