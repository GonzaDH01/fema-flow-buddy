type ClienteDuplicado = {
  id: string; nombre: string; cuit: string | null; domicilio: string | null;
  localidad: string | null; condicion_iva: string | null;
};

// Keep commercial fields, but replace every client field and the document lifecycle.
export function datosPresupuestoDuplicado<T extends object>(original: T, cliente: ClienteDuplicado, numero: string, fecha: string, vencimiento: string) {
  return {
    ...original, numero, fecha, fecha_vencimiento: vencimiento, estado: "Pendiente",
    cliente_id: cliente.id, cliente_nombre: cliente.nombre, cliente_cuit: cliente.cuit,
    cliente_domicilio: cliente.domicilio, cliente_localidad: cliente.localidad,
    cliente_cond_iva: cliente.condicion_iva,
  };
}

export function itemsPresupuestoDuplicado<T extends { id?: string; presupuesto_id?: string; user_id?: string }>(items: T[]) {
  return items.map(({ id, presupuesto_id, user_id, ...item }) => item);
}