import { supabase } from '@/integrations/supabase/client';
import { z } from 'zod';
import { encontrarIdentidadOCR, type IdentidadOCR } from './ocr-identidad';
import { resolverClientePlanilla } from './planilla-identidad';

export async function buscarTerceroOCR(tabla: 'fema_clientes' | 'fema_proveedores', nombre: string, cuit: string | null, esPlanilla = false): Promise<IdentidadOCR | null> {
  // Read every visible page; never resolve against a silently truncated catalog.
  const catalogo: IdentidadOCR[] = [];
  for (let desde = 0; ; desde += 500) {
    const { data, error } = await supabase.from(tabla).select('id,nombre,cuit').order('id').range(desde, desde + 499);
    if (error) throw error;
    catalogo.push(...(data ?? []));
    if ((data?.length ?? 0) < 500) break;
  }
  return esPlanilla && !cuit ? resolverClientePlanilla(nombre, catalogo) : encontrarIdentidadOCR(nombre, cuit, catalogo);
}

/** Resolve and create under one database lock; RLS still applies to the caller. */
export async function registrarTerceroOCR(tabla: 'fema_clientes' | 'fema_proveedores', nombre: string, cuit: string | null, categoria: string) {
  const { data, error } = await supabase.rpc('fema_ocr_resolver_tercero', {
    _tabla: tabla, _nombre: nombre, _cuit: cuit ?? '', _categoria: categoria,
  });
  if (error) throw error;
  return z.object({ id: z.string().uuid(), nombre: z.string(), cuit: z.string().nullable(), creado: z.boolean() }).parse(data);
}