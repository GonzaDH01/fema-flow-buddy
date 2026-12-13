import { describe, expect, it } from 'vitest';
import { tarifaHectarea } from './empleados-tarifa-ha';
describe('tarifas de hectáreas confirmadas', () => {
  it('maíz conserva la tarifa base de 4600', () => expect(tarifaHectarea(4600, 'maiz_sorgo')).toBe(4600));
  it('pasturas y alfalfa cuestan 50% menos: 2300', () => expect(tarifaHectarea(4600, 'pasturas')).toBe(2300));
  it('no permite tarifas negativas ni inválidas', () => {
    expect(() => tarifaHectarea(-1, 'maiz_sorgo')).toThrow();
    expect(() => tarifaHectarea(NaN, 'pasturas')).toThrow();
  });
});