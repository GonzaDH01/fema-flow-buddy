import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatPesos, formatFecha } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { imputarPagoAFactura } from "@/components/empleados-pagos";

type Fac = { id: string; fecha: string; numero: string | null; total: number; estado: string | null };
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
        .select("id,fecha,numero,total,estado")
        .or(`empleado_id.eq.${empId},empleados_ids.cs.{${empId}}`)
        .order("fecha", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Fac[];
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

  const filas = useMemo(() => facturas.map((f) => {
    const asociado = pagos.filter((p) => p.factura_compra_id === f.id).reduce((a, p) => a + Number(p.monto || 0), 0);
    return { ...f, asociado, falta: Math.round((Number(f.total || 0) - asociado) * 100) / 100 };
  }), [facturas, pagos]);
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
        await imputarPagoAFactura(facElegida.id, p.fecha, Number(p.monto || 0), p.forma_pago, empNombre);
      }
      toast.success(`${elegidos.length} pago(s) asociados a la factura ${facElegida.numero ?? ""}`);
      setSel({});
      for (const k of ["ctacte_facturas_emp", "ctacte_pagos_emp", "fema_pagos_empleado", "facturas_compra_asociar", "fema_facturas_compra"]) qc.invalidateQueries({ queryKey: [k] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo asociar");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="rounded-md border p-3 space-y-3 print:hidden">
      <div className="font-medium text-sm">Facturas del empleado (ARCA)</div>
      {filas.length === 0 ? (
        <p className="text-sm text-muted-foreground">No hay facturas cargadas para este empleado. Cargala en Compras con su CUIT y aparece acá.</p>
      ) : (
        <div className="space-y-1">
          {filas.map((f) => (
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
                  <SelectItem key={f.id} value={f.id}>Nº {f.numero ?? "s/n"} · faltan {formatPesos(f.falta)}</SelectItem>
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
