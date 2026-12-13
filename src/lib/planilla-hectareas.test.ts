import { describe, expect, it } from 'vitest';
import { cantidadHectareas, puedeConfirmarHectareas } from './planilla-hectareas';

describe('hectáreas digitales de planillas', () => {
  it('solo la cuenta de Franco puede accionar el candado', () => {
    expect(puedeConfirmarHectareas('bfa5c083-8425-4f21-b3ed-74635fdef990')).toBe(true);
    expect(puedeConfirmarHectareas('00000000-0000-0000-0000-000000000001')).toBe(false);
    expect(puedeConfirmarHectareas(null)).toBe(false);
  });
  it('acepta cantidades decimales con coma o punto y conserva una celda vacía', () => {
    expect(cantidadHectareas('12,5')).toBe(12.5);
    expect(cantidadHectareas('12.5')).toBe(12.5);
    expect(cantidadHectareas('')).toBeNull();
    expect(cantidadHectareas('0')).toBe(0);
  });
  it('rechaza cantidades negativas o no finitas', () => {
    expect(() => cantidadHectareas('-1')).toThrow();
    expect(() => cantidadHectareas('abc')).toThrow();
    expect(() => cantidadHectareas('Infinity')).toThrow();
  });
});