/** Pasturas always earns half the employee's maize rate; posted amounts are snapshots, not recalculated. */
export function tarifaHectarea(base: number, categoria: 'maiz_sorgo' | 'pasturas') {
  if (!Number.isFinite(base) || base < 0) throw new Error('La tarifa debe ser un importe válido y no negativo.');
  return Math.round(base * (categoria === 'pasturas' ? 0.5 : 1) * 100) / 100;
}