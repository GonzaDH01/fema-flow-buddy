import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Printer, Wallet, Search, Link2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { NuevoPagoDialog } from "@/components/empleados-pagos";
import { NuevoPrestamoDialog, CobroPrestamoDialog, type Prestamo } from "@/components/empleados-prestamos";
import { FacturasEmpleadoPanel } from "@/components/empleados-ctacte-facturas";
import { LiquidarHectareasDialog } from "@/components/empleados-hectareas";
import { supabase } from "@/integrations/supabase/client";
import { formatPesos, formatFecha } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { usePrestamos, usePrestamoMovs, invalidarPrestamos } from "@/components/empleados-prestamos";


const TIPO_DEV: Record<string, string> = {
  descuento: "Devolución por descuento de sueldo",
  efectivo: "Devolución en efectivo / transferencia",
  otro: "Devolución / compensación",
};

type Pago = {
  id: string; fecha: string; monto: number | string | null; tipo_pago: string | null; estado: string | null;
  forma_pago: string | null; periodo_desde: string | null; periodo_hasta: string | null; tareas: string | null;
};
type Linea = { fecha: string; concepto: string; comp: string; estado: string; debe: number; haber: number };

const TIPO_PAGO: Record<string, string> = {
  sueldo: "Sueldo", adelanto: "Adelanto de sueldo", extra: "Extra", hectareas: "Liquidación por hectáreas",
  aguinaldo: "Aguinaldo", vacaciones: "Vacaciones", bono: "Bono",
};

/** Solapa «Empleados»: listado general con saldo neto. Tocar un empleado abre su cuenta corriente. */
export function EmpleadosSaldosTab({ onElegir }: { onElegir: (id: string) => void }) {
  const { data: prestamos = [] } = usePrestamos();
  const { data: movs = [] } = usePrestamoMovs();
  const { data: empleados = [] } = useEmpleadosLedger();
  return <ResumenCtaCte empleados={empleados as any[]} prestamos={prestamos} movs={movs} onElegir={onElegir} />;
}

function useEmpleadosLedger() {
  return useQuery({
    queryKey: ["fema_empleados_ledger"],
    queryFn: async () => {
      const { data, error } = await supabase.from("fema_empleados").select("id,nombre,cuil,activo,funcion,frecuencia_pago").order("nombre");
      if (error) throw error;
      return data ?? [];
    },
  });
}

/**
 * Solapa «Cuenta Corriente»: botonera de empleados activos y extracto unificado.
 * Saldo = lo que FEMA le debe al empleado (positivo) o lo que el empleado debe a FEMA (negativo).
 * Haber: haberes liquidados y devoluciones. Debe: pagos efectuados, adelantos, compras y préstamos.
 */
export function CuentaCorrienteTab({ empId, setEmpId }: { empId: string; setEmpId: (id: string) => void }) {
  const [devolver, setDevolver] = useState<{ p: Prestamo; resta: number } | null>(null);
  const [verInactivos, setVerInactivos] = useState(false);
  const { data: prestamos = [] } = usePrestamos();
  const { data: movs = [] } = usePrestamoMovs();
  const { data: empleados = [] } = useEmpleadosLedger();
  const { data: pagos = [] } = useQuery({
    queryKey: ["fema_pagos_empleado_ledger", empId],
    enabled: !!empId,
    queryFn: async () => {
      const { data, error } = await supabase.from("fema_pagos_empleado")
        .select("id,fecha,monto,tipo_pago,estado,forma_pago,periodo_desde,periodo_hasta,tareas").eq("empleado_id", empId);
      if (error) throw error;
      return (data ?? []) as Pago[];
    },
  });

  const visibles = (empleados as any[]).filter((e) => verInactivos || e.activo !== false || e.id === empId);
  const emp = (empleados as any[]).find((e) => e.id === empId);

  const lineas = useMemo(() => {
    const l: Linea[] = [];
    for (const p of pagos) {
      if (p.estado === "anulado") continue;
      const m = Number(p.monto || 0);
      const tipo = TIPO_PAGO[p.tipo_pago ?? "sueldo"] ?? (p.tipo_pago ?? "Pago");
      const periodo = p.periodo_desde && p.periodo_hasta && p.periodo_desde !== p.periodo_hasta
        ? ` ${formatFecha(p.periodo_desde)} → ${formatFecha(p.periodo_hasta)}` : "";
      const pagado = p.estado === "pagado";
      l.push({
        fecha: p.fecha, concepto: `${tipo}${periodo}`, comp: p.forma_pago ?? "—",
        estado: pagado ? "Pagado" : "Pendiente",
        // Un adelanto no genera haber: su deuda la registra el préstamo asociado.
        haber: (p.tipo_pago === "adelanto") ? 0 : m,
        debe: pagado ? m : 0,
      });
    }
    for (const p of prestamos.filter((x) => x.empleado_id === empId)) {
      if (p.concepto === "Adelanto de sueldo" && pagos.some((x) => x.tipo_pago === "adelanto" && x.fecha === p.fecha && Number(x.monto) === Number(p.monto))) {
        // El adelanto ya figura como pago efectuado (Debe); su préstamo espejo no se duplica.
        continue;
      }
      const tipo = p.factura_compra_id ? "Compra de la empresa" : "Préstamo / descuento";
      l.push({ fecha: p.fecha, concepto: `${tipo}: ${p.concepto}${p.detalle ? ` — ${p.detalle}` : ""}`, comp: "Cargo", estado: "—", debe: Number(p.monto || 0), haber: 0 });
    }
    for (const m of movs.filter((x) => x.empleado_id === empId)) {
      l.push({ fecha: m.fecha, concepto: `${TIPO_DEV[m.tipo] ?? "Devolución"}${m.observaciones ? ` — ${m.observaciones}` : ""}`, comp: "Devolución", estado: "—", debe: 0, haber: Number(m.monto || 0) });
    }
    l.sort((a, b) => a.fecha.localeCompare(b.fecha));
    let s = 0;
    return l.map((x) => ({ ...x, saldo: Math.round((s += x.haber - x.debe) * 100) / 100 }));
  }, [prestamos, movs, pagos, empId]);

  const qc = useQueryClient();
  const abiertas = prestamos.filter((p) => p.empleado_id === empId).map((p) => {
    const devuelto = movs.filter((m: any) => m.prestamo_id === p.id).reduce((a, m) => a + Number(m.monto || 0), 0);
    return { ...p, resta: Math.round((Number(p.monto || 0) - devuelto) * 100) / 100 };
  }).filter((p) => p.resta > 0.009);
  const adeuda = abiertas.reduce((a, p) => a + p.resta, 0);
  const aPagar = pagos.filter((p) => p.estado === "pendiente" || p.estado === "programado").reduce((a, p) => a + Number(p.monto || 0), 0);
  const neto = Math.round((aPagar - adeuda) * 100) / 100;
  const totDebe = lineas.reduce((a, x) => a + x.debe, 0);
  const totHaber = lineas.reduce((a, x) => a + x.haber, 0);
  const toggleDescontable = async (id: string, v: boolean) => {
    const { error } = await supabase.from("fema_empleado_prestamos").update({ descontable: v }).eq("id", id);
    if (error) return toast.error(error.message);
    invalidarPrestamos(qc);
  };

  return (
    <div className="space-y-4">
      <Card className="print:hidden">
        <CardContent className="space-y-2 p-3">
          <div className="flex flex-wrap gap-2">
            {visibles.map((e) => (
              <Button key={e.id} size="sm" variant={e.id === empId ? "default" : "outline"} onClick={() => setEmpId(e.id)}>
                {e.nombre}{e.activo === false ? " (inactivo)" : ""}
              </Button>
            ))}
          </div>
          <label className="flex items-center gap-1 text-xs text-muted-foreground">
            <input type="checkbox" checked={verInactivos} onChange={(e) => setVerInactivos(e.target.checked)} />Mostrar inactivos
          </label>
        </CardContent>
      </Card>

      {!empId && <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">Elegí un empleado para ver su cuenta corriente.</p>}

      {empId && (
        <Card>
          <CardHeader className="space-y-3 print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>{emp?.nombre}</CardTitle>
                <p className="text-xs text-muted-foreground">{emp?.funcion ?? "—"}{emp?.cuil ? ` · CUIL ${emp.cuil}` : ""}</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => window.print()}><Printer className="mr-1 h-4 w-4" />Imprimir</Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Kpi label="A pagar (sueldos pendientes)" v={formatPesos(aPagar)} />
              <Kpi label="Adeuda (préstamos / adelantos)" v={formatPesos(adeuda)} />
              <Kpi label={neto >= 0 ? "Saldo neto · FEMA le debe" : "Saldo neto · adeuda a FEMA"} v={formatPesos(neto)} tone={neto < 0 ? "neg" : neto > 0 ? "pos" : undefined} />
            </div>
            <div className="flex flex-wrap gap-2">
              <NuevoPagoDialog key={`pago-${empId}`} empleadoId={empId} label="Pago sueldo" />
              <NuevoPagoDialog key={`adel-${empId}`} empleadoId={empId} label="Adelanto" tipoInicial="adelanto" />
              <NuevoPrestamoDialog key={`cargo-${empId}`} empleadoId={empId} label="Descuento / Compra" />
              <Button size="sm" variant="outline" disabled={abiertas.length === 0}
                onClick={() => { const d = abiertas[0]; if (d) setDevolver({ p: d, resta: d.resta }); }}>
                <Wallet className="mr-1 h-4 w-4" />Devolución
              </Button>
              <Button size="sm" variant="outline" onClick={() => document.getElementById("ctacte-facturas")?.scrollIntoView({ behavior: "smooth" })}>
                <Link2 className="mr-1 h-4 w-4" />Asociar factura
              </Button>
            </div>
          </CardHeader>
          {devolver && <CobroPrestamoDialog prestamo={devolver.p} saldo={devolver.resta} onClose={() => setDevolver(null)} />}
          <CardContent className="space-y-4 ctacte-print">
            <div className="hidden print:block border-b pb-2">
              <div className="text-lg font-bold">FEMA AGRONEGOCIOS S.A.S. — CUIT 30-71914814-6</div>
              <div>Cuenta corriente de {emp?.nombre}{emp?.cuil ? ` — CUIL ${emp.cuil}` : ""}</div>
              <div className="text-xs">Emitido el {formatFecha(new Date().toLocaleDateString("en-CA"))} · Saldo neto {formatPesos(neto)}</div>
            </div>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Fecha</TableHead><TableHead>Concepto / Detalle</TableHead><TableHead>Comp.</TableHead><TableHead>Estado</TableHead>
                  <TableHead className="text-right">Debe</TableHead><TableHead className="text-right">Haber</TableHead><TableHead className="text-right">Saldo</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {lineas.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">Sin movimientos</TableCell></TableRow>}
                  {[...lineas].reverse().map((x, i) => (
                    <TableRow key={i}>
                      <TableCell>{formatFecha(x.fecha)}</TableCell><TableCell>{x.concepto}</TableCell>
                      <TableCell className="text-xs">{x.comp}</TableCell><TableCell className="text-xs">{x.estado}</TableCell>
                      <TableCell className="text-right">{x.debe ? formatPesos(x.debe) : ""}</TableCell>
                      <TableCell className="text-right">{x.haber ? formatPesos(x.haber) : ""}</TableCell>
                      <TableCell className={`text-right font-medium ${x.saldo < 0 ? "text-destructive" : ""}`}>{formatPesos(x.saldo)}</TableCell>
                    </TableRow>
                  ))}
                  {lineas.length > 0 && (
                    <TableRow className="font-semibold">
                      <TableCell colSpan={4}>Totales</TableCell>
                      <TableCell className="text-right">{formatPesos(totDebe)}</TableCell>
                      <TableCell className="text-right">{formatPesos(totHaber)}</TableCell>
                      <TableCell className="text-right">{formatPesos(totHaber - totDebe)}</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
            {abiertas.length > 0 && (
              <div className="rounded-md border p-3 space-y-2">
                <div className="font-medium text-sm">Deudas abiertas</div>
                {abiertas.map((d: any) => (
                  <div key={d.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 text-sm sm:flex sm:justify-between">
                    <div className="min-w-0">
                      <span className="truncate">{formatFecha(d.fecha)} · {d.concepto}</span>{" "}
                      <span className="text-muted-foreground">falta {formatPesos(d.resta)} de {formatPesos(Number(d.monto))}</span>
                    </div>
                    <label className="flex shrink-0 items-center gap-2 print:hidden">
                      <input type="checkbox" checked={d.descontable !== false} onChange={(e) => toggleDescontable(d.id, e.target.checked)} />
                      Descontable del sueldo
                    </label>
                    <Button size="sm" variant="ghost" className="shrink-0 print:hidden" onClick={() => setDevolver({ p: d, resta: d.resta })}>Registrar devolución</Button>
                  </div>
                ))}
              </div>
            )}
            <div id="ctacte-facturas"><FacturasEmpleadoPanel empId={empId} empNombre={emp?.nombre ?? null} /></div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Kpi({ label, v, tone }: { label: string; v: string; tone?: "pos" | "neg" | undefined }) {
  const c = tone === "neg" ? "text-destructive" : tone === "pos" ? "text-primary" : "";
  return <div className="rounded-md border p-3"><div className="text-xs text-muted-foreground">{label}</div><div className={`text-lg font-semibold ${c}`}>{v}</div></div>;
}

type Prest = { id: string; empleado_id: string; monto: number | string | null };
type Mov = { prestamo_id: string; monto: number | string | null };

/** Vista general: saldos duales por empleado (lo que FEMA debe pagar y lo que cada empleado debe). */
function ResumenCtaCte({ empleados, prestamos, movs, onElegir }: {
  empleados: any[]; prestamos: Prest[]; movs: Mov[]; onElegir: (id: string) => void;
}) {
  const [buscar, setBuscar] = useState("");
  const [verInactivos, setVerInactivos] = useState(false);
  const { data: pend = [] } = useQuery({
    queryKey: ["fema_pagos_empleado_pendientes_resumen"],
    queryFn: async () => {
      const { data, error } = await supabase.from("fema_pagos_empleado").select("empleado_id,monto,estado").in("estado", ["pendiente", "programado"]);
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: carnets = [] } = useQuery({
    queryKey: ["fema_empleado_carnets_resumen"],
    queryFn: async () => {
      const { data, error } = await supabase.from("fema_empleado_carnets").select("empleado_id,fecha_vencimiento");
      if (error) throw error;
      return data ?? [];
    },
  });
  const hoy = new Date().toLocaleDateString("en-CA");
  const limite = (() => { const d = new Date(`${hoy}T00:00:00`); d.setDate(d.getDate() + 30); return d.toLocaleDateString("en-CA"); })();
  const carnetsAlerta = carnets.filter((c: any) => c.fecha_vencimiento && c.fecha_vencimiento <= limite).length;

  const filas = useMemo(() => {
    const devuelto: Record<string, number> = {};
    for (const m of movs) devuelto[m.prestamo_id] = (devuelto[m.prestamo_id] ?? 0) + Number(m.monto ?? 0);
    return empleados
      .filter((e) => (verInactivos || e.activo !== false) && e.nombre.toLowerCase().includes(buscar.toLowerCase()))
      .map((e) => {
        const adeuda = prestamos.filter((p) => p.empleado_id === e.id)
          .reduce((a, p) => a + Math.max(0, Number(p.monto ?? 0) - (devuelto[p.id] ?? 0)), 0);
        const aPagar = pend.filter((p: any) => p.empleado_id === e.id).reduce((a: number, p: any) => a + Number(p.monto ?? 0), 0);
        return { e, adeuda: Math.round(adeuda * 100) / 100, aPagar };
      });
  }, [empleados, prestamos, movs, pend, buscar, verInactivos]);
  const totPagar = filas.reduce((a, f) => a + f.aPagar, 0);
  const totAdeuda = filas.reduce((a, f) => a + f.adeuda, 0);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        <Kpi label="La empresa debe pagar" v={formatPesos(totPagar)} />
        <Kpi label="Los empleados deben" v={formatPesos(totAdeuda)} />
        <Kpi label="Saldo neto (FEMA debe − empleados deben)" v={formatPesos(Math.round((totPagar - totAdeuda) * 100) / 100)} />
        <Kpi label="Carnets vencidos / por vencer (≤30 días)" v={String(carnetsAlerta)} />
      </div>
      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Saldos por empleado</CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input className="w-56 pl-8" placeholder="Buscar empleado..." value={buscar} onChange={(e) => setBuscar(e.target.value)} />
              </div>
              <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={verInactivos} onChange={(e) => setVerInactivos(e.target.checked)} />Inactivos</label>
              <LiquidarHectareasDialog />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">Saldo neto positivo: FEMA le debe al empleado. Negativo: el empleado adeuda a FEMA. Tocá un empleado para abrir su cuenta corriente.</p>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Empleado</TableHead><TableHead>Función</TableHead><TableHead>Frecuencia</TableHead>
              <TableHead className="text-right">A pagar</TableHead><TableHead className="text-right">Adeuda</TableHead><TableHead className="text-right">Saldo neto</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {filas.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">Sin empleados</TableCell></TableRow>}
              {filas.map(({ e, aPagar, adeuda }) => (
                <TableRow key={e.id} className="cursor-pointer" onClick={() => onElegir(e.id)}>
                  <TableCell className="font-medium">{e.nombre}{e.activo === false && <Badge variant="outline" className="ml-2">inactivo</Badge>}</TableCell>
                  <TableCell className="text-muted-foreground">{e.funcion ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{e.frecuencia_pago ?? "—"}</TableCell>
                  <TableCell className="text-right">{aPagar ? formatPesos(aPagar) : "—"}</TableCell>
                  <TableCell className={`text-right ${adeuda ? "font-semibold text-destructive" : ""}`}>{adeuda ? formatPesos(adeuda) : "—"}</TableCell>
                  <TableCell className={`text-right font-semibold ${aPagar - adeuda < 0 ? "text-destructive" : aPagar - adeuda > 0 ? "text-primary" : "text-muted-foreground"}`}>
                    {Math.abs(aPagar - adeuda) < 0.01 ? "Al día" : formatPesos(Math.round((aPagar - adeuda) * 100) / 100)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
