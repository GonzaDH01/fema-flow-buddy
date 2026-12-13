import { describe, expect, it } from 'vitest';
import { cuitValido, encontrarIdentidadOCR, normalizarNombreOCR, similitudNombreOCR } from './ocr-identidad';

const lionbal = { id: 'lionbal', nombre: 'Lionbal s.a.', cuit: '30710449682' };
describe('identidad automática de OCR', () => {
  it('vincula Liombal a Lionbal sin crear otra identidad', () => {
    expect(encontrarIdentidadOCR('Liombal', null, [lionbal])?.id).toBe('lionbal');
    expect(similitudNombreOCR('Liombal', lionbal.nombre)).toBeCloseTo(6 / 7);
  });
  it('normaliza tildes, signos y formas societarias', () => {
    expect(normalizarNombreOCR('Ágro Servicios S.R.L.')).toBe(normalizarNombreOCR('AGROSERVICIOS Sociedad de Responsabilidad Limitada'));
    expect(normalizarNombreOCR('Lionbal Sociedad Anónima')).toBe('lionbal');
  });
  it('el CUIT manda aunque el nombre sea totalmente distinto', () => {
    expect(encontrarIdentidadOCR('Nombre de fantasía', '30-71044968-2', [lionbal])).toEqual(lionbal);
  });
  it('valida el dígito de control y rechaza errores de lectura', () => {
    expect(cuitValido(lionbal.cuit)).toBe(true);
    expect(cuitValido('30710449683')).toBe(false);
    expect(cuitValido('00000000000')).toBe(false);
    expect(cuitValido('307104')).toBe(false);
    expect(() => encontrarIdentidadOCR('Lionbal', '30710449683', [lionbal])).toThrow('verificador');
  });
  it('no vincula automáticamente nombres ambiguos', () => {
    expect(() => encontrarIdentidadOCR('Liombal', null, [lionbal, { id: 'otro', nombre: 'Liozbal SA' }])).toThrow('más de una');
  });
  it('no mezcla empresas con CUIT diferentes', () => {
    expect(() => encontrarIdentidadOCR('Lionbal', '30719148146', [lionbal])).toThrow('otro CUIT');
  });
  it('no inventa coincidencias y detecta CUIT históricos duplicados', () => {
    expect(encontrarIdentidadOCR('Empresa totalmente distinta', null, [lionbal])).toBeNull();
    expect(() => encontrarIdentidadOCR('Lionbal', lionbal.cuit, [lionbal, { ...lionbal, id: 'duplicado' }])).toThrow('mismo CUIT');
  });
});