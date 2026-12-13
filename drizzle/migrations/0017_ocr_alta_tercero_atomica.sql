CREATE OR REPLACE FUNCTION public.fema_ocr_nombre(_nombre text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
 SELECT regexp_replace(regexp_replace(regexp_replace(lower(translate(coalesce(_nombre,''),'áéíóúüñÁÉÍÓÚÜÑ','aeiouunAEIOUUN')),'[^a-z0-9]+',' ','g'),'\m(sociedad anonima|sociedad de responsabilidad limitada|s a s|s a|s r l|s h|sa|srl|sas|sh)\M',' ','g'),'\s+','','g');
$$;
CREATE OR REPLACE FUNCTION public.fema_ocr_similitud(_a text,_b text) RETURNS double precision LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE a text := public.fema_ocr_nombre(_a); b text := public.fema_ocr_nombre(_b); anterior integer[]; siguiente integer[]; i integer; j integer; costo integer;
BEGIN
 IF length(a)=0 OR length(b)=0 THEN RETURN 0; END IF;
 anterior := ARRAY(SELECT generate_series(0,length(b)));
 FOR i IN 1..length(a) LOOP
  siguiente := ARRAY[i];
  FOR j IN 1..length(b) LOOP
   costo := CASE WHEN substr(a,i,1)=substr(b,j,1) THEN 0 ELSE 1 END;
   siguiente := array_append(siguiente,least(siguiente[j]+1,anterior[j+1]+1,anterior[j]+costo));
  END LOOP;
  anterior := siguiente;
 END LOOP;
 RETURN 1 - anterior[length(b)+1]::double precision / greatest(length(a),length(b));
END;
$$;
CREATE OR REPLACE FUNCTION public.fema_ocr_resolver_tercero(_tabla text,_nombre text,_cuit text DEFAULT NULL,_categoria text DEFAULT 'Otro') RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE cuit text := regexp_replace(coalesce(_cuit,''),'[^0-9]','','g'); pesos integer[] := ARRAY[5,4,3,2,7,6,5,4,3,2]; suma integer := 0; digito integer; i integer; fila record; encontrados integer := 0; mejor jsonb; segundo double precision := -1; score double precision := -1; resultado jsonb; nuevo_id uuid;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sesión requerida'; END IF;
 IF _tabla NOT IN ('fema_clientes','fema_proveedores') THEN RAISE EXCEPTION 'Tabla no permitida'; END IF;
 IF length(coalesce(_nombre,''))>500 THEN RAISE EXCEPTION 'Nombre demasiado largo'; END IF;
 IF coalesce(trim(_cuit),'')<>'' THEN
  IF length(cuit)<>11 OR cuit='00000000000' THEN RAISE EXCEPTION 'CUIT/CUIL inválido'; END IF;
  FOR i IN 1..10 LOOP suma := suma + substr(cuit,i,1)::integer*pesos[i]; END LOOP;
  digito := 11 - suma%11;
  IF digito=11 THEN digito:=0; ELSIF digito=10 THEN digito:=9; END IF;
  IF digito<>substr(cuit,11,1)::integer THEN RAISE EXCEPTION 'CUIT/CUIL con dígito verificador inválido'; END IF;
 END IF;
 -- The lock lasts until commit; all OCR creations re-read after acquiring it.
 PERFORM pg_advisory_xact_lock(hashtext('fema_ocr_tercero'),hashtext(_tabla));
 IF cuit<>'' THEN
  FOR fila IN EXECUTE format('SELECT id,nombre,cuit FROM public.%I WHERE regexp_replace(cuit,''[^0-9]'','''',''g'')=$1',_tabla) USING cuit LOOP
   encontrados:=encontrados+1; resultado:=to_jsonb(fila);
  END LOOP;
  IF encontrados>1 THEN RAISE EXCEPTION 'Hay más de una ficha con el mismo CUIT'; END IF;
  IF encontrados=1 THEN RETURN resultado || jsonb_build_object('creado',false); END IF;
 END IF;
 FOR fila IN EXECUTE format('SELECT id,nombre,cuit,public.fema_ocr_similitud(nombre,$1) similitud FROM public.%I WHERE public.fema_ocr_similitud(nombre,$1)>=0.8 ORDER BY similitud DESC,id LIMIT 2',_tabla) USING _nombre LOOP
  IF mejor IS NULL THEN mejor:=to_jsonb(fila); score:=fila.similitud; ELSE segundo:=fila.similitud; END IF;
 END LOOP;
 IF mejor IS NOT NULL THEN
  IF segundo>=0 AND score-segundo<0.1 THEN RAISE EXCEPTION 'El nombre coincide con más de una ficha. Corregí el nombre o completá el CUIT'; END IF;
  IF cuit<>'' AND regexp_replace(coalesce(mejor->>'cuit',''),'[^0-9]','','g')<>'' AND regexp_replace(mejor->>'cuit','[^0-9]','','g')<>cuit THEN RAISE EXCEPTION 'El nombre coincide con una ficha que tiene otro CUIT'; END IF;
  IF cuit<>'' AND coalesce(mejor->>'cuit','')='' THEN
   EXECUTE format('UPDATE public.%I SET cuit=$1 WHERE id=$2',_tabla) USING cuit,(mejor->>'id')::uuid;
   mejor:=jsonb_set(mejor,'{cuit}',to_jsonb(cuit));
  END IF;
  RETURN (mejor-'similitud') || jsonb_build_object('creado',false);
 END IF;
 IF trim(coalesce(_nombre,''))='' THEN RAISE EXCEPTION 'Falta el nombre del tercero'; END IF;
 IF _tabla='fema_proveedores' THEN
  INSERT INTO public.fema_proveedores(user_id,nombre,cuit,categoria) VALUES(auth.uid(),trim(_nombre),nullif(cuit,''),_categoria::public.categoria_compra) RETURNING id INTO nuevo_id;
 ELSE
  INSERT INTO public.fema_clientes(user_id,nombre,cuit) VALUES(auth.uid(),trim(_nombre),nullif(cuit,'')) RETURNING id INTO nuevo_id;
 END IF;
 RETURN jsonb_build_object('id',nuevo_id,'nombre',trim(_nombre),'cuit',nullif(cuit,''),'creado',true);
END;
$$;
REVOKE ALL ON FUNCTION public.fema_ocr_resolver_tercero(text,text,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.fema_ocr_resolver_tercero(text,text,text,text) TO authenticated;