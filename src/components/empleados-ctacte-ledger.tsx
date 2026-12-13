import { extractoEmpleado, colorSaldo, type PagoSaldo, type JornadaSaldo, type HectareasSaldo } from "@/lib/empleados-saldo";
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


function useDatosSaldo() {
  const pagos = useQuery({ queryKey: ["fema_pagos_empleado", "saldo"], queryFn: async () => {
    const { data, error } = await supabase.from("fema_pagos_empleado").select("empleado_id,fecha,monto,tipo_pago,modalidad,estado,forma_pago,periodo_desde,periodo_hasta,tareas");
    if (error) throw error;
    return (data ?? []) as PagoSaldo[];
  }});
  const horas = useQuery({ queryKey: ["fema_horas", "saldo"], queryFn: async () => {
    const { data, error } = await supabase.from("fema_horas_trabajadas").select("empleado_id,fecha,horas,referencia");
    if (error) throw error;
    return (data ?? []) as JornadaSaldo[];
  }});
  const hectareas = useQuery({ queryKey: ["fema_liquidacion_ha", "saldo"], queryFn: async () => {
    const { data, error } = await supabase.from("fema_liquidacion_ha").select("empleado_id,fecha,importe,hectareas,valor_ha,detalle,planilla_id,categoria").not("planilla_id", "is", null);
    if (error) throw error;
    return (data ?? []) as HectareasSaldo[];
  }});
  return { pagos: pagos.data ?? [], horas: horas.data ?? [], hectareas: hectareas.data ?? [], cargando: pagos.isPending || horas.isPending || hectareas.isPending, error: pagos.error ?? horas.error ?? hectareas.error };
}
function calcularExtracto(emp: any, pagos: PagoSaldo[], horas: JornadaSaldo[], prestamos: Prestamo[], movs: any[], hectareas: HectareasSaldo[]) {
  const cargos = prestamos.filter(p => p.empleado_id === emp.id && !(p.concepto === "Adelanto de sueldo" && pagos.some(x => x.empleado_id === emp.id && x.tipo_pago === "adelanto" && x.estado !== "anulado" && x.fecha === p.fecha && Number(x.monto) === Number(p.monto))));
  return extractoEmpleado(emp, pagos, horas, cargos, movs.filter(m => m.empleado_id === emp.id), hectareas);
}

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
      const { data, error } = await supabase.from("fema_empleados").select("id,nombre,cuil,activo,funcion,frecuencia_pago,importe_periodo,sueldo_bruto,valor_hora").order("nombre");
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
  const { pagos, horas, hectareas, cargando, error } = useDatosSaldo();
  const visibles = empleados.filter(e => verInactivos || e.activo !== false || e.id === empId);
  const emp = empleados.find(e => e.id === empId);
  const lineas = useMemo(() => emp ? calcularExtracto(emp, pagos, horas, prestamos, movs, hectareas) : [], [emp, pagos, horas, prestamos, movs, hectareas]);

  const qc = useQueryClient();
  const abiertas = prestamos.filter((p) => p.empleado_id === empId).map((p) => {
    const devuelto = movs.filter((m: any) => m.prestamo_id === p.id).reduce((a, m) => a + Number(m.monto || 0), 0);
    return { ...p, resta: Math.round((Number(p.monto || 0) - devuelto) * 100) / 100 };
  }).filter((p) => p.resta > 0.009);
  const neto = lineas.at(-1)?.saldo ?? 0;
  const adeuda = Math.max(0, -neto);
  const aPagar = Math.max(0, neto);
  const totDebe = lineas.reduce((a, x) => a + x.debe, 0);
  const totHaber = lineas.reduce((a, x) => a + x.haber, 0);
  const toggleDescontable = async (id: string, v: boolean) => {
    const { error } = await supabase.from("fema_empleado_prestamos").update({ descontable: v }).eq("id", id);
    if (error) return toast.error(error.message);
    invalidarPrestamos(qc);
  };

  return (
    <div className="space-y-4">
      {cargando && <p>Cargando cuenta corriente…</p>}
      {error && <p role="alert">No se pudieron cargar los saldos. Volvé a intentar.</p>}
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
              <Kpi label="A pagar (saldo a favor)" v={formatPesos(aPagar)} tone="pos" />
              <Kpi label="Adeuda a FEMA" v={formatPesos(adeuda)} tone="neg" />
              <Kpi label={neto >= 0 ? "Saldo neto · FEMA le debe" : "Saldo neto · adeuda a FEMA"} v={formatPesos(neto)} tone={neto < 0 ? "neg" : neto > 0 ? "pos" : undefined} />
            </div>
            <div className="flex flex-wrap gap-2">
              <NuevoPagoDialog key={`pago-${empId}`} empleadoId={empId} label="Orden de pago" directo saldoSugerido={aPagar} />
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
                      <TableCell className="text-right text-destructive">{x.debe ? formatPesos(x.debe) : ""}</TableCell>
                      <TableCell className="text-right text-empleado-favor">{x.haber ? formatPesos(x.haber) : ""}</TableCell>
                      <TableCell className={`text-right font-medium ${colorSaldo(x.saldo)}`}>{formatPesos(x.saldo)}</TableCell>
                    </TableRow>
                  ))}
                  {lineas.length > 0 && (
                    <TableRow className="font-semibold">
                      <TableCell colSpan={4}>Totales</TableCell>
                      <TableCell className="text-right text-destructive">{formatPesos(totDebe)}</TableCell>
                      <TableCell className="text-right text-empleado-favor">{formatPesos(totHaber)}</TableCell>
                      <TableCell className={`text-right ${colorSaldo(neto)}`}>{formatPesos(neto)}</TableCell>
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
                      <span className="text-destructive">falta {formatPesos(d.resta)} de {formatPesos(Number(d.monto))}</span>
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
  const c = tone === "neg" ? "text-destructive" : tone === "pos" ? "text-empleado-favor" : "";
  return <div className="rounded-md border p-3"><div className="text-xs text-muted-foreground">{label}</div><div className={`text-lg font-semibold ${c}`}>{v}</div></div>;
}

type Prest = { id: string; empleado_id: string; monto: number | string | null };
type Mov = { prestamo_id: string; empleado_id: string; fecha: string; tipo: string; monto: number | string | null };

/** Vista general: saldos duales por empleado (lo que FEMA debe pagar y lo que cada empleado debe). */
function ResumenCtaCte({ empleados, prestamos, movs, onElegir }: {
  empleados: any[]; prestamos: Prest[]; movs: Mov[]; onElegir: (id: string) => void;
}) {
  const [buscar, setBuscar] = useState("");
  const [verInactivos, setVerInactivos] = useState(false);
  const { pagos, horas, hectareas, cargando, error } = useDatosSaldo();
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
    return empleados
      .filter(e => (verInactivos || e.activo !== false) && e.nombre.toLowerCase().includes(buscar.toLowerCase()))
      .map(e => {
        const saldo = calcularExtracto(e, pagos, horas, prestamos as Prestamo[], movs, hectareas).at(-1)?.saldo ?? 0;
        return { e, adeuda: Math.max(0, -saldo), aPagar: Math.max(0, saldo) };
      });
  }, [empleados, prestamos, movs, pagos, horas, hectareas, buscar, verInactivos]);
  const totPagar = filas.reduce((a, f) => a + f.aPagar, 0);
  const totAdeuda = filas.reduce((a, f) => a + f.adeuda, 0);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        <Kpi label="La empresa debe pagar" v={formatPesos(totPagar)} tone="pos" />
        <Kpi label="Los empleados deben" v={formatPesos(totAdeuda)} tone="neg" />
        <Kpi label="Saldo neto (FEMA debe − empleados deben)" v={formatPesos(Math.round((totPagar - totAdeuda) * 100) / 100)} tone={totPagar >= totAdeuda ? "pos" : "neg"} />
        <Kpi label="Carnets vencidos / por vencer (≤30 días)" v={String(carnetsAlerta)} />
      </div>
      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Saldos por empleado</CardTitle>
            {cargando && <span>Cargando saldos…</span>}
            {error && <span role="alert">No se pudieron cargar los saldos.</span>}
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
                  <TableCell className="text-right text-empleado-favor">{aPagar ? formatPesos(aPagar) : "—"}</TableCell>
                  <TableCell className={`text-right ${adeuda ? "font-semibold text-destructive" : ""}`}>{adeuda ? formatPesos(adeuda) : "—"}</TableCell>
                  <TableCell className={`text-right font-semibold ${aPagar - adeuda < 0 ? "text-destructive" : aPagar - adeuda > 0 ? "text-empleado-favor" : "text-muted-foreground"}`}>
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
