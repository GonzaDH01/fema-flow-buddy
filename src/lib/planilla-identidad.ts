import { encontrarIdentidadOCR, normalizarNombreOCR, type IdentidadOCR } from './ocr-identidad';

export function tituloPlanilla(value?: string | null): string {
  return (value ?? '').trim().toLocaleLowerCase('es-AR').replace(/\s+/g, ' ')
    .replace(/(^|[\s/-])(\p{L})/gu, (_, inicio: string, letra: string) => inicio + letra.toLocaleUpperCase('es-AR'));
}

/** Employee records use given names followed by surname; keep the full record untouched. */
export function nombreEmpleadoPlanilla(value: string): string {
  const partes = tituloPlanilla(value).split(' ').filter(Boolean);
  return partes.length > 2 ? `${partes[0]} ${partes[partes.length - 1]}` : partes.join(' ');
}

/** Fiscal personal names are surname-first; compound surnames remain intact. */
export function nombreClientePlanilla(cliente: IdentidadOCR): string {
  const nombre = tituloPlanilla(cliente.nombre);
  const cuit = (cliente.cuit ?? '').replace(/\D/g, '');
  if (/^(20|23|24|27)/.test(cuit)) {
    const partes = nombre.split(' ').filter(Boolean);
    if (partes.length === 4) return `${partes[2]} ${partes[0]} ${partes[1]}`;
    if (partes.length >= 2 && partes.length <= 3) return `${partes[1]} ${partes[0]}`;
    return nombre;
  }
  // Only hide the legal suffix, never abbreviate a business into a person's name.
  return nombre.replace(/\s+(s\.?\s*a\.?\s*s\.?|s\.?\s*r\.?\s*l\.?|s\.?\s*a\.?|s\.?\s*h\.?)$/i, '').trim();
}

export function resolverBolseroPlanilla<T extends IdentidadOCR>(nombre: string, empleados: T[]): T | null {
  const tokens = (value: string) => tituloPlanilla(value).split(' ').map(normalizarNombreOCR).filter(Boolean);
  const entrada = tokens(nombre);
  if (!entrada.length) return null;
  const exactos = empleados.filter(e => entrada.every(token => tokens(e.nombre).includes(token)));
  if (exactos.length > 1) throw new Error('El bolsero coincide con más de un empleado. Completá nombre y apellido.');
  if (exactos[0]) return exactos[0];
  const encontrado = encontrarIdentidadOCR(nombre, null, empleados.map(e => ({ ...e, nombre: nombreEmpleadoPlanilla(e.nombre) })));
  return encontrado ? empleados.find(e => e.id === encontrado.id) ?? null : null;
}

export function resolverClientePlanilla<T extends IdentidadOCR>(nombre: string, clientes: T[]): T | null {
  const tokens = tituloPlanilla(nombre).split(' ').map(normalizarNombreOCR).filter(Boolean);
  if (tokens.length >= 2) {
    const candidatos = clientes.filter(c => {
      const oficiales = tituloPlanilla(c.nombre).split(' ').map(normalizarNombreOCR);
      return tokens.every(token => oficiales.includes(token));
    });
    if (candidatos.length > 1) throw new Error('El cliente coincide con más de una ficha. Completá el nombre antes de guardar.');
    if (candidatos[0]) return candidatos[0];
  }
  return encontrarIdentidadOCR(nombre, null, clientes);
}