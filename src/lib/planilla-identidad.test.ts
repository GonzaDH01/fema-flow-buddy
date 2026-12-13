import { describe, expect, it } from 'vitest';
import { nombreClientePlanilla, nombreEmpleadoPlanilla, resolverBolseroPlanilla, resolverClientePlanilla, tituloPlanilla } from './planilla-identidad';
import { encontrarIdentidadOCR } from './ocr-identidad';

describe('integridad de Planilla Bolsero', () => {
  const ayrton = { id: 'ayrton', nombre: 'AYRTON EMANUEL Barrera' };
  it('unifica variantes y orden de nombres al mismo empleado', () => {
    for (const nombre of ['AYRTON', 'Ayrton Barrera', 'BARRERA AYRTON']) {
      expect(resolverBolseroPlanilla(nombre, [ayrton])?.id).toBe('ayrton');
    }
    expect(nombreEmpleadoPlanilla(ayrton.nombre)).toBe('Ayrton Barrera');
  });
  it('no adivina empleados ambiguos ni inexistentes', () => {
    expect(() => resolverBolseroPlanilla('Ayrton', [ayrton, { id: 'otro', nombre: 'Ayrton Perez' }])).toThrow('más de un');
    expect(resolverBolseroPlanilla('Desconocido', [ayrton])).toBeNull();
  });
  it('vincula Liombal a Lionbal manteniendo la ficha fiscal intacta', () => {
    const cliente = { id: 'lionbal', nombre: 'Lionbal s.a.', cuit: '30710449682' };
    expect(encontrarIdentidadOCR('Liombal', null, [cliente])?.id).toBe('lionbal');
    expect(nombreClientePlanilla(cliente)).toBe('Lionbal');
    expect(cliente.nombre).toBe('Lionbal s.a.');
  });
  it('abrevia personas sin cortar apellidos compuestos ni empresas', () => {
    expect(nombreClientePlanilla({ id: 'g', nombre: 'GARESI GUSTAVO CEFERINO', cuit: '20203750243' })).toBe('Gustavo Garesi');
    expect(nombreClientePlanilla({ id: 'z', nombre: 'ZBRUN ESPERANTE JOSE DELMIRO', cuit: '20214231132' })).toBe('Jose Zbrun Esperante');
    expect(nombreClientePlanilla({ id: 's', nombre: 'SAN SANTIAGO AGROPECUARIA S.R.L', cuit: '30717928837' })).toBe('San Santiago Agropecuaria');
  });
  it('normaliza cultivo, zona, establecimiento y lote conservando contenido', () => {
    expect(tituloPlanilla('  MAÍZ  ')).toBe('Maíz');
    expect(tituloPlanilla('COLONIA   ROSA')).toBe('Colonia Rosa');
    expect(tituloPlanilla('EL AMIGO')).toBe('El Amigo');
    expect(tituloPlanilla('LOTE 2')).toBe('Lote 2');
  });
  it('resuelve nombres cortos de clientes sin confundir homónimos', () => {
    const jose = { id: 'jose', nombre: 'ZBRUN ESPERANTE JOSE DELMIRO' };
    expect(resolverClientePlanilla('Zbrun Jose', [jose])?.id).toBe('jose');
    expect(() => resolverClientePlanilla('Jose Zbrun', [jose, { id: 'otro', nombre: 'Zbrun Jose Alberto' }])).toThrow('más de una');
  });
});