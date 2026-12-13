export type PagoSaldo = {
  empleado_id: string | null; fecha: string; monto: number | string | null;
  tipo_pago: string | null; estado: string | null; modalidad?: string | null;
  periodo_desde: string | null; periodo_hasta: string | null;
  forma_pago?: string | null; tareas?: string | null;
};
export type JornadaSaldo = { empleado_id: string | null; fecha: string; horas: number | string; referencia: string | null };
export type EmpleadoSaldo = { id: string; frecuencia_pago?: string | null; importe_periodo?: number | null; sueldo_bruto?: number | null; valor_hora?: number | null };
export type HectareasSaldo = { empleado_id: string | null; fecha: string | null; importe: number; hectareas: number; valor_ha: number; detalle: string | null; planilla_id: string | null; categoria: string | null; origen_factura?: boolean };
export type LineaSaldo = { fecha: string; concepto: string; comp: string; estado: string; debe: number; haber: number; saldo: number };
const redondear = (v: number) => Math.round(v * 100) / 100;

/** Historical salary periods already carry their earned amount; attendance must not add it twice. */
export function extractoEmpleado(emp: EmpleadoSaldo, pagos: PagoSaldo[], jornadas: JornadaSaldo[], cargos: { fecha: string; concepto: string; monto: number | string | null }[], devoluciones: { fecha: string; monto: number | string | null; tipo: string }[], hectareas: HectareasSaldo[] = []): LineaSaldo[] {
  const propios = pagos.filter(p => p.empleado_id === emp.id && p.estado !== 'anulado');
  const lineas: Omit<LineaSaldo, 'saldo'>[] = propios.map(p => ({
    fecha: p.fecha, concepto: p.tipo_pago === 'pago' ? `Orden de pago${p.tareas ? ` — ${p.tareas}` : ''}` : `${p.tipo_pago ?? p.modalidad ?? 'Haber'}${p.tareas ? ` — ${p.tareas}` : ''}`,
    comp: p.forma_pago ?? '—', estado: p.estado === 'pagado' ? 'Pagado' : 'Pendiente',
    debe: p.estado === 'pagado' ? Number(p.monto ?? 0) : 0,
    haber: ['pago', 'adelanto'].includes(p.tipo_pago ?? '') ? 0 : Number(p.monto ?? 0),
  }));
  const dias = new Map<string, JornadaSaldo>();
  for (const j of jornadas) {
    if (j.empleado_id !== emp.id || Number(j.horas) <= 0) continue;
    const cubierto = propios.some(p => p.tipo_pago !== 'pago' && p.tipo_pago !== 'adelanto' &&
      (p.tipo_pago === 'sueldo' || ['mensual', 'quincenal', 'semanal'].includes(p.modalidad ?? '')) &&
      p.periodo_desde && p.periodo_hasta && j.fecha >= p.periodo_desde && j.fecha <= p.periodo_hasta);
    if (!cubierto && !dias.has(j.fecha)) dias.set(j.fecha, j);
  }
  const f = (emp.frecuencia_pago ?? 'Mensual').toLowerCase();
  const base = f.startsWith('semanal') ? 6 : f.startsWith('quincenal') ? 13 : f.includes('jornal') ? 1 : 26;
  const importe = Number(emp.importe_periodo ?? 0) || Number(emp.sueldo_bruto ?? 0);
  for (const j of dias.values()) {
    const haber = f.startsWith('por hora') || !importe ? Number(j.horas) * Number(emp.valor_hora ?? 0) : importe / base;
    lineas.push({ fecha: j.fecha, concepto: `Jornada trabajada${j.referencia ? ` · ${j.referencia}` : ''}`, comp: 'Asistencia', estado: 'Devengado', debe: 0, haber: redondear(haber) });
  }
  for (const c of cargos) lineas.push({ fecha: c.fecha, concepto: c.concepto, comp: 'Cargo', estado: '—', debe: Number(c.monto ?? 0), haber: 0 });
  for (const h of hectareas) {
    if (h.empleado_id !== emp.id || !h.planilla_id || !h.fecha) continue;
    lineas.push({ fecha: h.fecha, concepto: `Hectáreas · ${h.categoria === 'pasturas' ? 'Pasturas / Alfalfa' : 'Maíz / Sorgo'} · ${h.hectareas} ha × $${h.valor_ha}${h.detalle ? ` · ${h.detalle}` : ''}`, comp: h.origen_factura ? 'Factura de venta' : 'Planilla bolsero', estado: 'Liquidado', debe: 0, haber: Number(h.importe) });
  }
  for (const d of devoluciones) lineas.push({ fecha: d.fecha, concepto: `Devolución · ${d.tipo}`, comp: 'Devolución', estado: '—', debe: 0, haber: Number(d.monto ?? 0) });
  let saldo = 0;
  return lineas.sort((a,b) => a.fecha.localeCompare(b.fecha)).map(l => ({ ...l, saldo: (saldo = redondear(saldo + l.haber - l.debe)) }));
}

export function colorSaldo(saldo: number) {
  return saldo > 0.009 ? 'text-empleado-favor' : saldo < -0.009 ? 'text-destructive' : 'text-muted-foreground';
}