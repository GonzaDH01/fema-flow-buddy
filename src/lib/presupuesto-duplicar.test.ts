import { describe, expect, it } from "vitest";
import { datosPresupuestoDuplicado, itemsPresupuestoDuplicado } from "./presupuesto-duplicar";

describe("duplicar presupuesto", () => {
  const original = { id: "original", numero: "0001-00000001", estado: "Facturado", cliente_id: "viejo", cliente_nombre: "Viejo", cliente_cuit: "123", cliente_domicilio: "Anterior", cliente_localidad: "Anterior", cliente_cond_iva: "Anterior", descuento_pct: 10, observaciones: "Entrega", condicion_pago: "30 días", consideraciones: "Incluye traslado" };
  it("sustituye todos los datos del cliente, número y fechas y vuelve a pendiente sin modificar el original", () => {
    const copia = datosPresupuestoDuplicado(original, { id: "nuevo", nombre: "Nuevo", cuit: null, domicilio: null, localidad: null, condicion_iva: null }, "0001-00000002", "2026-12-14", "2026-12-21");
    expect(copia).toMatchObject({ cliente_id: "nuevo", cliente_nombre: "Nuevo", cliente_cuit: null, cliente_domicilio: null, cliente_localidad: null, cliente_cond_iva: null, numero: "0001-00000002", fecha: "2026-12-14", fecha_vencimiento: "2026-12-21", estado: "Pendiente" });
    expect(original.cliente_id).toBe("viejo");
    expect(original.estado).toBe("Facturado");
  });
  it("conserva descuentos, condiciones y observaciones", () => {
    const copia = datosPresupuestoDuplicado(original, { id: "nuevo", nombre: "Nuevo", cuit: null, domicilio: null, localidad: null, condicion_iva: null }, "2", "2026-12-14", "2026-12-21");
    expect(copia).toMatchObject({ descuento_pct: 10, observaciones: "Entrega", condicion_pago: "30 días", consideraciones: "Incluye traslado" });
  });
  it("copia ítems y deducciones sin reutilizar identificadores del original", () => {
    const items = [{ id: "item-original", presupuesto_id: "original", user_id: "autor", descripcion: "Deducción", cantidad: 1, precio_unitario: -100, subtotal: -100, alicuota_iva: 21 }];
    expect(itemsPresupuestoDuplicado(items)).toEqual([{ descripcion: "Deducción", cantidad: 1, precio_unitario: -100, subtotal: -100, alicuota_iva: 21 }]);
    expect(items[0]?.id).toBe("item-original");
  });
});