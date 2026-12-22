import { describe, expect, it } from 'vitest';
import { colorSaldo, extractoEmpleado, type PagoSaldo } from './empleados-saldo';
const emp = { id: 'zarate', frecuencia_pago: 'Por jornal', importe_periodo: 55000 };
const jornadas = ['2026-12-10', '2026-12-11'].map(fecha => ({ empleado_id: emp.id, fecha, horas: 8, referencia: 'Semana 07/12/2026', importe_jornada: 55000 }));
const pago = (monto: number): PagoSaldo => ({ empleado_id: emp.id, fecha: '2026-12-12', monto, tipo_pago: 'pago', estado: 'pagado', periodo_desde: '2026-12-12', periodo_hasta: '2026-12-12' });
describe('cuenta corriente confirmada', () => {
  it('alquiler de Iván resta del sueldo sin sumar un haber adicional', () => {
    const alquiler = { ...pago(390000), tareas: 'Alquiler octubre — pago a cuenta del sueldo de Iván' };
    const lineas = extractoEmpleado(emp, [alquiler], [], [], []);
    expect(lineas[0]?.haber).toBe(0);
    expect(lineas.at(-1)?.saldo).toBe(-390000);
  });
  it('EPE por débito resta del sueldo de Iván como pago diferenciado', () => {
    const epe = { ...pago(260797.36), forma_pago: 'Débito', tareas: 'EPE — débito a cuenta del sueldo de Iván' };
    const lineas = extractoEmpleado(emp, [epe], [], [], []);
    expect(lineas[0]?.comp).toBe('Débito');
    expect(lineas[0]?.haber).toBe(0);
    expect(lineas.at(-1)?.saldo).toBe(-260797.36);
  });
  it('sueldos de Iván transferidos a Claudio restan una vez cada uno', () => {
    const entregas = [63000, 250000, 750000, 550000, 550000].map(pago);
    expect(extractoEmpleado(emp, entregas, [], [], []).at(-1)?.saldo).toBe(-2163000);
  });
  it('la corrección de Cejas conserva pagos y hectáreas y deja 3569,99 adeudados a FEMA', () => {
    const cejas = { id: 'cejas', frecuencia_pago: 'Por jornal', importe_periodo: 55000, valor_hora: 0 };
    const corregidas = Array.from({ length: 11 }, (_, i) => ({ empleado_id: cejas.id, fecha: `2026-11-${String(i + 1).padStart(2, '0')}`, horas: 8, referencia: 'Corrección de carga', importe_jornada: 55000 }));
    const entregas = [300000, 300000, 100000, 300000, 200000, 200000].map(monto => ({ ...pago(monto), empleado_id: cejas.id }));
    const ha = { empleado_id: cejas.id, fecha: '2026-12-14', importe: 791430.01, hectareas: 344.10, valor_ha: 2300, detalle: 'Liquidaciones conservadas', planilla_id: 'p-cejas', categoria: 'pasturas', origen_factura: true };
    const lineas = extractoEmpleado(cejas, entregas, corregidas, [], [], [ha]);
    expect(lineas.filter(l => l.comp === 'Asistencia').map(l => l.haber)).toEqual(Array(11).fill(55000));
    expect(lineas.reduce((total, l) => total + l.debe, 0)).toBe(1400000);
    expect(lineas.at(-1)?.saldo).toBe(-3569.99);
  });
  it('un aumento no recalcula jornadas anteriores incluso si ya fueron pagadas', () => {
    const fijas = jornadas.map(j => ({ ...j, importe_jornada: 55000 }));
    expect(extractoEmpleado({ ...emp, importe_periodo: 65000 }, [pago(110000)], fijas, [], []).at(-1)?.saldo).toBe(0);
  });
  it('el aumento rige desde el día del cambio, conservando el importe de los días anteriores', () => {
    const fijas = [{ ...jornadas[0]!, importe_jornada: 55000 }, { ...jornadas[1]!, fecha: '2026-12-14', importe_jornada: 65000 }];
    const lineas = extractoEmpleado({ ...emp, importe_periodo: 90000 }, [], fijas, [], []);
    expect(lineas.map(l => l.haber)).toEqual([55000, 65000]);
    expect(lineas.at(-1)?.saldo).toBe(120000);
  });
  it('un importe histórico de cero no se reemplaza por la tarifa actual', () => {
    expect(extractoEmpleado(emp, [], [{ ...jornadas[0]!, importe_jornada: 0 }], [], [])[0]?.haber).toBe(0);
  });
  it('la factura genera un haber identificado sin pago y conserva su fecha', () => {
    const h = { empleado_id: emp.id, fecha: '2026-12-13', importe: 71467.10, hectareas: 31.072650, valor_ha: 2300, detalle: 'Factura 20', planilla_id: 'p1', categoria: 'pasturas', origen_factura: true };
    const linea = extractoEmpleado(emp, [], [], [], [], [h])[0];
    expect(linea?.comp).toBe('Factura de venta');
    expect(linea?.fecha).toBe('2026-12-13');
    expect(linea?.haber).toBe(71467.10);
    expect(linea?.debe).toBe(0);
  });
  it('las hectáreas liquidadas conservan su importe aunque cambie la tarifa del empleado', () => {
    const h = { empleado_id: emp.id, fecha: '2026-12-13', importe: 46000, hectareas: 10, valor_ha: 4600, detalle: 'Lote 1', planilla_id: 'p1', categoria: 'maiz_sorgo' };
    const aumentado = { ...emp, valor_hectarea: 9000 };
    expect(extractoEmpleado(aumentado, [], [], [], [], [h]).at(-1)?.saldo).toBe(46000);
  });
  it('las hectáreas son haber sin generar pago ni caja y no duplican las antiguas', () => {
    const h = { empleado_id: emp.id, fecha: '2026-12-13', importe: 23000, hectareas: 10, valor_ha: 2300, detalle: null, planilla_id: 'p1', categoria: 'pasturas' };
    const lineas = extractoEmpleado(emp, [], [], [], [], [h, { ...h, planilla_id: null }]);
    expect(lineas).toHaveLength(1);
    expect(lineas[0]?.debe).toBe(0);
    expect(lineas[0]?.haber).toBe(23000);
  });
  it('dos jornadas a 55000 generan 110000 de haber', () => {
    expect(extractoEmpleado(emp, [], jornadas, [], []).at(-1)?.saldo).toBe(110000);
  });
  it('un pago parcial de 50000 deja 60000 a favor del empleado', () => {
    expect(extractoEmpleado(emp, [pago(50000)], jornadas, [], []).at(-1)?.saldo).toBe(60000);
  });
  it('un pago sin jornadas queda negativo y las jornadas posteriores lo compensan', () => {
    expect(extractoEmpleado(emp, [pago(100000)], [], [], []).at(-1)?.saldo).toBe(-100000);
    expect(extractoEmpleado(emp, [pago(100000)], jornadas, [], []).at(-1)?.saldo).toBe(10000);
  });
  it('no duplica las jornadas ya incluidas en un sueldo histórico', () => {
    const historico = { ...pago(110000), tipo_pago: 'sueldo', estado: 'pendiente', periodo_desde: '2026-12-01', periodo_hasta: '2026-12-31' };
    expect(extractoEmpleado(emp, [historico], jornadas, [], []).length).toBe(1);
    expect(extractoEmpleado(emp, [historico], jornadas, [], []).at(-1)?.saldo).toBe(110000);
  });
  it('guardar o leer de nuevo la misma jornada no duplica haberes', () => {
    expect(extractoEmpleado(emp, [], [...jornadas, ...jornadas], [], []).at(-1)?.saldo).toBe(110000);
  });
  it('el pago programado no genera haber ni entrega efectiva', () => {
    expect(extractoEmpleado(emp, [{ ...pago(50000), estado: 'pendiente' }], jornadas, [], []).at(-1)?.saldo).toBe(110000);
  });
  it('verde significa FEMA debe y rojo significa empleado debe', () => {
    expect(colorSaldo(60000)).toBe('text-empleado-favor');
    expect(colorSaldo(-100000)).toBe('text-destructive');
  });
});