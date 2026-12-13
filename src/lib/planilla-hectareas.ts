/** Stable identity of the account authorised by the owner to confirm hectares. */
export const CONFIRMADOR_HECTAREAS_ID = 'bfa5c083-8425-4f21-b3ed-74635fdef990';

export function puedeConfirmarHectareas(userId: string | null | undefined) {
  return userId === CONFIRMADOR_HECTAREAS_ID;
}

export function cantidadHectareas(texto: string): number | null {
  if (!texto.trim()) return null;
  const cantidad = Number(texto.trim().replace(',', '.'));
  if (!Number.isFinite(cantidad) || cantidad < 0) throw new Error('Ingrese una cantidad de hectáreas válida, mayor o igual a cero.');
  return cantidad;
}