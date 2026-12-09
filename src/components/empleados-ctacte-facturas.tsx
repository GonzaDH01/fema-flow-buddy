import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatPesos, formatFecha } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { imputarPagoAFactura } from "@/components/empleados-pagos";

type Fac = { id: string; fecha: string; numero: string | null; total: number; estado: string | null; propia?: boolean; parecida?: boolean; observaciones?: string | null };
type Pago = { id: string; fecha: string; monto: number; tipo_pago: string; factura_compra_id: string | null; forma_pago: string | null; estado: string | null };

/** Facturas ARCA del empleado: cuánto cubren los pagos asociados y qué pagos faltan respaldar. */
export function FacturasEmpleadoPanel({ empId, empNombre }: { empId: string; empNombre: string | null }) {
  const qc = useQueryClient();
  const [facSel, setFacSel] = useState("");
  const [sel, setSel] = useState<Record<string, boolean>>({});
  const [guardando, setGuardando] = useState(false);

  const { data: facturas = [] } = useQuery({
    queryKey: ["ctacte_facturas_emp", empId],
    queryFn: async () => {
      const { data, error } = await supabase.from("fema_facturas_compra")
        .select("id,fecha,numero,total,estado,empleado_id,empleados_ids,observaciones")
        .or(`empleado_id.eq.${empId},empleados_ids.cs.{${empId}},estado.eq.pendiente`)
        .order("fecha", { ascending: false });
      if (error) throw error;
      // Propias del empleado primero; luego las pendientes cuyo proveedor comparte apellido.
      const apellido = (empNombre ?? "").trim().split(/\s+/).pop()?.toUpperCase() ?? "";
      const propia = (f: any) => f.empleado_id === empId || (f.empleados_ids ?? []).includes(empId);
      const parecida = (f: any) => apellido.length > 2 && String(f.observaciones ?? "").toUpperCase().includes(apellido);
      return ((data ?? []) as any[])
        .map((f) => ({ ...f, propia: propia(f), parecida: parecida(f) }))
        .sort((a, b) => Number(b.propia) - Number(a.propia) || Number(b.parecida) - Number(a.parecida)) as Fac[];
    },
  });
  const { data: pagos = [] } = useQuery({
    queryKey: ["ctacte_pagos_emp", empId],
    queryFn: async () => {
      const { data, error } = await supabase.from("fema_pagos_empleado")
        .select("id,fecha,monto,tipo_pago,factura_compra_id,forma_pago,estado")
        .eq("empleado_id", empId).neq("estado", "anulado").order("fecha", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Pago[];
    },
  });

  const { data: cubiertos = {} } = useQuery({
    queryKey: ["ctacte_facturas_cubierto", facturas.filter((f) => !f.propia).map((f) => f.id).join(",")],
    enabled: facturas.length > 0,
    queryFn: async () => {
      const ids = facturas.map((f) => f.id);
      const { data } = await supabase.from("fema_movimientos_pago").select("factura_compra_id,monto,estado").in("factura_compra_id", ids);
      const m: Record<string, number> = {};
      for (const r of data ?? []) if (r.estado === "pagado" || r.estado === "cedido") m[r.factura_compra_id!] = (m[r.factura_compra_id!] ?? 0) + Number(r.monto ?? 0);
      return m;
    },
  });

  const filas = useMemo(() => facturas.map((f) => {
    const propios = pagos.filter((p) => p.factura_compra_id === f.id).reduce((a, p) => a + Number(p.monto || 0), 0);
    const asociado = f.propia ? propios : Number((cubiertos as Record<string, number>)[f.id] ?? 0);
    return { ...f, asociado, falta: Math.round((Number(f.total || 0) - asociado) * 100) / 100 };
  }), [facturas, pagos, cubiertos]);
  const sinFactura = pagos.filter((p) => !p.factura_compra_id && p.tipo_pago !== "alquiler");
  const elegidos = sinFactura.filter((p) => sel[p.id]);
  const sumaSel = elegidos.reduce((a, p) => a + Number(p.monto || 0), 0);
  const facElegida = filas.find((f) => f.id === facSel);

  const asociar = async () => {
    if (!facElegida || elegidos.length === 0) return;
    setGuardando(true);
    try {
      for (const p of [...elegidos].sort((a, b) => a.fecha.localeCompare(b.fecha))) {
        const { error } = await supabase.from("fema_pagos_empleado").update({ factura_compra_id: facElegida.id }).eq("id", p.id);
        if (error) throw error;
        await descontarCuotasDesdeElFinal(facElegida.id, Number(p.monto || 0), p.fecha);
        await imputarPagoAFactura(facElegida.id, p.fecha, Number(p.monto || 0), p.forma_pago, empNombre);
      }
      toast.success(`${elegidos.length} pago(s) asociados a la factura ${facElegida.numero ?? ""}`);
      setSel({});
      for (const k of ["ctacte_facturas_cubierto", "ctacte_facturas_emp", "ctacte_pagos_emp", "fema_pagos_empleado", "facturas_compra_asociar", "fema_facturas_compra"]) qc.invalidateQueries({ queryKey: [k] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo asociar");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="rounded-md border p-3 space-y-3 print:hidden">
      <div className="font-medium text-sm">Facturas del empleado (ARCA)</div>
      {filas.filter((f) => f.propia).length === 0 ? (
        <p className="text-sm text-muted-foreground">No hay facturas cargadas para este empleado. Cargala en Compras con su CUIT y aparece acá.</p>
      ) : (
        <div className="space-y-1">
          {filas.filter((f) => f.propia).map((f) => (
            <div key={f.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-sm">
              <div className="min-w-0 truncate">
                {formatFecha(f.fecha)} · Nº {f.numero ?? "s/n"} · total {formatPesos(Number(f.total))} · respaldado {formatPesos(f.asociado)}
              </div>
              {f.falta > 0.01
                ? <Badge variant="outline">Faltan {formatPesos(f.falta)}</Badge>
                : <Badge variant="secondary">Completa</Badge>}
            </div>
          ))}
        </div>
      )}
      {sinFactura.length > 0 && (
        <div className="space-y-2 border-t pt-2">
          <div className="text-sm">Pagos sin factura: <b>{formatPesos(sinFactura.reduce((a, p) => a + Number(p.monto || 0), 0))}</b>. Marcá los que cubre una factura:</div>
          <div className="max-h-48 overflow-y-auto space-y-1">
            {sinFactura.map((p) => (
              <label key={p.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={!!sel[p.id]} onChange={(e) => setSel((s) => ({ ...s, [p.id]: e.target.checked }))} />
                <span>{formatFecha(p.fecha)} · {p.tipo_pago} · {formatPesos(Number(p.monto))}</span>
              </label>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={facSel} onValueChange={setFacSel}>
              <SelectTrigger className="w-72"><SelectValue placeholder="Elegir factura" /></SelectTrigger>
              <SelectContent>
                {filas.filter((f) => f.falta > 0.01).map((f) => (
                  <SelectItem key={f.id} value={f.id}>{String(f.observaciones ?? "").replace(/^OCR:\s*/, "").split(" - ")[0].slice(0, 30)} · Nº {f.numero ?? "s/n"} · faltan {formatPesos(f.falta)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" disabled={!facElegida || elegidos.length === 0 || guardando} onClick={asociar}>
              Asociar {elegidos.length ? formatPesos(sumaSel) : ""}
            </Button>
          </div>
          {facElegida && elegidos.length > 0 && (
            <p className="text-xs text-muted-foreground">
              {sumaSel > facElegida.falta + 0.01
                ? `Los pagos elegidos superan lo que falta en ${formatPesos(sumaSel - facElegida.falta)}; la factura queda completa y el excedente sigue sin respaldo.`
                : `Después de asociar faltarán ${formatPesos(facElegida.falta - sumaSel)} para completar la factura.`}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Si la factura tiene cuotas programadas (en cartera), descuenta el pago empezando por la última
 * y nunca toca la cuota más próxima, para que siga recordándose su vencimiento.
 */
async function descontarCuotasDesdeElFinal(facturaId: string, monto: number, fecha: string) {
  const { data, error } = await supabase.from("fema_movimientos_pago")
    .select("id,monto,vencimiento,observaciones")
    .eq("factura_compra_id", facturaId).eq("estado", "en_cartera").eq("direccion", "pago")
    .order("vencimiento", { ascending: false });
  if (error) throw error;
  const cuotas = (data ?? []).slice(0, -1); // la más próxima queda pendiente
  let resta = Math.round(monto * 100) / 100;
  for (const c of cuotas) {
    if (resta <= 0.01) break;
    const m = Number(c.monto ?? 0);
    if (resta >= m - 0.01) {
      const { error: e } = await supabase.from("fema_movimientos_pago").delete().eq("id", c.id);
      if (e) throw e;
      resta = Math.round((resta - m) * 100) / 100;
    } else {
      const { error: e } = await supabase.from("fema_movimientos_pago").update({
        monto: Math.round((m - resta) * 100) / 100,
        observaciones: `${c.observaciones ?? ""} · reducida por pago a empleado del ${fecha}`.trim(),
      }).eq("id", c.id);
      if (e) throw e;
      resta = 0;
    }
  }
}
