export type IdentidadOCR = { id: string; nombre: string; cuit?: string | null };

export const digitosCuit = (value?: string | null) => (value ?? '').replace(/[^0-9]/g, '');

/** Validates structure and checksum, not registration with ARCA. */
export function cuitValido(value: string): boolean {
  const cuit = digitosCuit(value);
  if (!/^\d{11}$/.test(cuit) || /^0+$/.test(cuit)) return false;
  const pesos = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  const suma = pesos.reduce((total, peso, i) => total + Number(cuit[i]) * peso, 0);
  const resto = 11 - suma % 11;
  const verificador = resto === 11 ? 0 : resto === 10 ? 9 : resto;
  return verificador === Number(cuit[10]);
}

export function normalizarNombreOCR(value?: string | null): string {
  return (value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ')
    .replace(/\b(sociedad anonima|sociedad de responsabilidad limitada|s a s|s a|s r l|s h|sa|srl|sas|sh)\b/g, ' ')
    .replace(/\s+/g, '').trim();
}

export function similitudNombreOCR(a: string, b: string): number {
  const left = normalizarNombreOCR(a), right = normalizarNombreOCR(b);
  if (!left || !right) return 0;
  let fila = Array.from({ length: right.length + 1 }, (_, i) => i);
  for (let i = 1; i <= left.length; i++) {
    const siguiente = [i];
    for (let j = 1; j <= right.length; j++) {
      siguiente[j] = Math.min((siguiente[j - 1] ?? 0) + 1, (fila[j] ?? 0) + 1,
        (fila[j - 1] ?? 0) + (left[i - 1] === right[j - 1] ? 0 : 1));
    }
    fila = siguiente;
  }
  return 1 - (fila[right.length] ?? 0) / Math.max(left.length, right.length);
}

export function encontrarIdentidadOCR<T extends IdentidadOCR>(nombre: string, cuitRaw: string | null, catalogo: T[]): T | null {
  const cuit = digitosCuit(cuitRaw);
  if (cuitRaw?.trim() && !cuitValido(cuitRaw)) {
    throw new Error('El CUIT/CUIL leído no tiene un dígito verificador válido. Corregilo antes de guardar.');
  }
  if (cuit) {
    const fiscales = catalogo.filter(row => digitosCuit(row.cuit) === cuit);
    if (fiscales.length > 1) throw new Error('Hay más de una ficha con el mismo CUIT. No se guardó para evitar una vinculación incorrecta.');
    if (fiscales[0]) return fiscales[0];
  }
  const coincidencias = catalogo.map(row => ({ row, score: similitudNombreOCR(nombre, row.nombre) }))
    .filter(item => item.score >= 0.8).sort((a, b) => b.score - a.score);
  const mejor = coincidencias[0];
  if (!mejor) return null;
  const segundo = coincidencias[1];
  if (segundo && mejor.score - segundo.score < 0.1) {
    throw new Error('El nombre coincide con más de una ficha. Corregí el nombre o completá el CUIT antes de guardar.');
  }
  if (cuit && digitosCuit(mejor.row.cuit) && digitosCuit(mejor.row.cuit) !== cuit) {
    throw new Error('El nombre coincide con una ficha que tiene otro CUIT. Revisá el nombre y el CUIT antes de guardar.');
  }
  return mejor.row;
}