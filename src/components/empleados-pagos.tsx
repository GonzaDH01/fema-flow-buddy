import { writePrintHTML } from "@/lib/fema-doc";
import { useState, useMemo, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Trash2, Check, FileText, Link2, Printer, Pencil } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useYear } from "@/lib/year-context";
import { formatPesos, formatFecha, MESES_LARGOS } from "@/lib/format";
import {
  femaPrintCSS, femaHeaderHTML, femaClientHTML, femaWatermarkHTML,
  absoluteAssetUrl, femaLogoUrl, femaWatermarkUrl,
} from "@/lib/fema-doc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { usePrestamos, usePrestamoMovs, invalidarPrestamos } from "@/components/empleados-prestamos";

export type PagoEmpleado = {
  id: string; empleado_id: string | null; fecha: string;
  periodo_desde: string | null; periodo_hasta: string | null;
  modalidad: string; tareas: string | null; horas: number; monto: number;
  estado: string; forma_pago: string | null; observaciones: string | null;
  solicitud_id: string | null; anio: number | null; mes: number | null;
  tipo_pago: string; factura_compra_id: string | null;
};

export type SolicitudFactura = {
  id: string; empleado_id: string | null; fecha: string;
  periodo_desde: string | null; periodo_hasta: string | null;
  total: number; estado: string; factura_compra_id: string | null;
  observaciones: string | null;
};

const FORMAS = ["Transferencia", "Efectivo", "Cheque", "Echeq", "Otro"];

const TIPOS = [
  { v: "sueldo", label: "Sueldo / Período" },
  { v: "adelanto", label: "Adelanto" },
  { v: "extra", label: "Extra / Bono" },
  { v: "hectareas", label: "Hectáreas" },
  { v: "alquiler", label: "Alquiler (a cargo FEMA)" },
];

type Partepago = { forma: string; cuenta: string; monto: string; afectaCaja: boolean };
type ParteState = Partepago[];

/** Busca (o crea) la cuenta "Caja Efectivo" de la empresa. */
async function cuentaCajaEfectivo(userId: string) {
  const { data } = await supabase.from("fema_cuentas_bancarias").select("id,saldo").eq("tipo_cuenta", "efectivo").limit(1).maybeSingle();
  if (data) return data;
  const { data: nueva } = await supabase.from("fema_cuentas_bancarias")
    .insert({ user_id: userId, banco: "Caja", alias: "Caja Efectivo", tipo_cuenta: "efectivo", saldo: 0, activa: true })
    .select("id,saldo").maybeSingle();
  return nueva;
}
const TIPO_LABEL: Record<string, string> = {
  pago: "Pago", sueldo: "Sueldo", adelanto: "Adelanto", extra: "Extra", hectareas: "Hectáreas", alquiler: "Alquiler",
};


const PERIODOS = [
  { v: "mes", label: "Mes completo" },
  { v: "q1", label: "1ª quincena" },
  { v: "q2", label: "2ª quincena" },
];

type EmpleadoMin = {
  id: string; nombre: string; tipo_contratacion: string | null;
  sueldo_bruto: number; valor_hora: number; importe_periodo: number | null;
  frecuencia_pago: string | null; banco: string | null; cbu: string | null; alias_cbu: string | null;
};

function useEmpleadosMin() {
  return useQuery({
    queryKey: ["fema_empleados_min"],
    queryFn: async () => {
      const { data } = await supabase
        .from("fema_empleados")
        .select("id,nombre,tipo_contratacion,sueldo_bruto,valor_hora,importe_periodo,frecuencia_pago,banco,cbu,alias_cbu")
        .order("nombre");
      return (data ?? []) as EmpleadoMin[];
    },
  });
}

export type FacturaCompraMin = {
  id: string; fecha: string; numero: string | null; total: number;
  estado: string | null; categoria: string | null; empleado_id: string | null;
  empleados_ids?: string[] | null;
  descripcion: string | null; proveedor_id: string | null;
  fema_proveedores: { nombre: string } | null;
};

/** Todas las facturas de compra (con proveedor y detalle) para asociar al pago. */
function useFacturasCompraAsociar() {
  return useQuery({
    queryKey: ["facturas_compra_asociar"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("fema_facturas_compra")
        .select("id,fecha,numero,total,estado,categoria,empleado_id,empleados_ids,descripcion,proveedor_id,fema_proveedores(nombre)")
        .order("fecha", { ascending: false })
        .limit(500);
      if (error) throw error;
      return (data ?? []) as unknown as FacturaCompraMin[];
    },
  });
}


function rangoPeriodo(anio: number, mes: number, tramo: string) {
  const ultimo = new Date(anio, mes, 0).getDate();
  const mm = String(mes).padStart(2, "0");
  if (tramo === "q1") return { desde: `${anio}-${mm}-01`, hasta: `${anio}-${mm}-15` };
  if (tramo === "q2") return { desde: `${anio}-${mm}-16`, hasta: `${anio}-${mm}-${ultimo}` };
  return { desde: `${anio}-${mm}-01`, hasta: `${anio}-${mm}-${String(ultimo).padStart(2, "0")}` };
}

function imprimirRecibo(p: {
  empleado: string; fecha: string; tipo: string; detalle: string;
  periodo: string; monto: number; forma: string;
}) {
  const logo = absoluteAssetUrl(femaLogoUrl);
  const wm = absoluteAssetUrl(femaWatermarkUrl);
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Orden de pago ${p.empleado}</title>
<style>${femaPrintCSS}</style></head><body>
<div class="fema-page">
  ${femaWatermarkHTML(wm)}
  <div class="fema-content">
    ${femaHeaderHTML("ORDEN DE PAGO", [
      { label: "Fecha:", value: formatFecha(p.fecha) },
      { label: "Concepto:", value: p.tipo },
    ], logo)}
    ${femaClientHTML([
      { label: "Empleado:", value: p.empleado },
      { label: "Período:", value: p.periodo || "—" },
      { label: "Forma de pago:", value: p.forma || "—" },
    ])}
    <table class="fema">
      <thead><tr><th>Detalle</th><th class="right">Importe</th></tr></thead>
      <tbody><tr><td>${p.detalle || p.tipo}</td><td class="right">${formatPesos(p.monto)}</td></tr></tbody>
    </table>
    <div class="fema-spacer"></div>
    <div class="fema-bottom">
      <div class="fema-obs"><div class="t">OBSERVACIONES:</div>Pago registrado desde el módulo Empleados.</div>
      <div class="fema-tot"><div class="row total"><span>Total abonado</span><span>${formatPesos(p.monto)}</span></div></div>
    </div>
    <div class="fema-sign"><div>Firma de la empresa</div><div>Firma del empleado</div></div>
  </div>
</div>
</body></html>`;
  const w = window.open("", "_blank", "width=900,height=1000");
  if (!w) return toast.error("El navegador bloqueó la ventana de impresión");
  writePrintHTML(w, html);
  setTimeout(() => { w.focus(); w.print(); }, 300);
}

function invalidarPagos(qc: ReturnType<typeof useQueryClient>) {
  for (const k of ["fema_pagos_empleado", "fema_pagos_empleado_ledger", "fema_pagos_empleado_pendientes_resumen", "facturas_empleado", "facturas_compra_asociar", "fema_facturas_compra", "fema_movimientos_pago", "dashboard", "cashflow-matrix"]) {
    qc.invalidateQueries({ queryKey: [k] });
  }
}

const INSTRUMENTO: Record<string, string> = {
  Transferencia: "transferencia", Efectivo: "efectivo", Cheque: "cheque_fisico", Echeq: "echeq", Otro: "otro",
};

/**
 * Al asociar una factura de empleado a un pago ya realizado, la factura de compra
 * queda abonada: se registra el pago (transferencia por defecto) por el saldo pendiente.
 */
/** Una factura puede cubrir a varios empleados. */
function facturaLibrePara(f: { empleado_id: string | null; empleados_ids?: string[] | null }, empId?: string | null) {
  // Siempre visible: una factura ya asignada a un empleado puede sumarse a otro.
  void f; void empId;
  return true;
}
async function sumarEmpleadoAFactura(facturaId: string, empId: string) {
  const { data } = await supabase.from("fema_facturas_compra").select("empleado_id,empleados_ids").eq("id", facturaId).single();
  const ids = new Set<string>(data?.empleados_ids ?? []);
  if (data?.empleado_id) ids.add(data.empleado_id);
  ids.add(empId);
  await supabase.from("fema_facturas_compra")
    .update({ empleado_id: data?.empleado_id ?? empId, empleados_ids: [...ids] }).eq("id", facturaId);
}

async function marcarFacturaAbonada(facturaId: string, fecha: string, forma: string | null, contraparte: string | null) {
  const { data: fac } = await supabase.from("fema_facturas_compra").select("total").eq("id", facturaId).maybeSingle();
  if (!fac) return;
  const { data: movs } = await supabase
    .from("fema_movimientos_pago").select("monto,estado,direccion").eq("factura_compra_id", facturaId);
  const cubierto = (movs ?? [])
    .filter((m) => ["pagado", "cedido"].includes(m.estado) || (m.estado === "en_cartera" && m.direccion === "pago"))
    .reduce((a, m) => a + Number(m.monto ?? 0), 0);
  const saldo = Math.round((Number(fac.total ?? 0) - cubierto) * 100) / 100;
  if (saldo <= 0.01) return;
  const { error } = await supabase.rpc("fema_registrar_pago", {
    _borrar: [], _ceder: [], _updates: [],
    _inserts: [{
      instrumento: INSTRUMENTO[forma ?? ""] ?? "transferencia",
      direccion: "pago", tipo_movimiento: "pago_proveedor",
      fecha_emision: fecha, vencimiento: fecha,
      contraparte, monto: saldo, estado: "pagado",
      observaciones: "Pago a empleado (asociado desde Empleados)",
      factura_compra_id: facturaId,
    }],
  });
  if (error) toast.error("La factura se asoció pero no se pudo marcar como abonada: " + error.message);
}

/** Imputa un pago a la factura por su importe (sin pasar el saldo), para que varios pagos la completen. */
export async function imputarPagoAFactura(facturaId: string, fecha: string, monto: number, forma: string | null, contraparte: string | null) {
  const { data: fac } = await supabase.from("fema_facturas_compra").select("total").eq("id", facturaId).maybeSingle();
  if (!fac) return;
  const { data: movs } = await supabase
    .from("fema_movimientos_pago").select("monto,estado,direccion").eq("factura_compra_id", facturaId);
  const cubierto = (movs ?? [])
    .filter((m) => ["pagado", "cedido"].includes(m.estado) || (m.estado === "en_cartera" && m.direccion === "pago"))
    .reduce((a, m) => a + Number(m.monto ?? 0), 0);
  const aplicar = Math.round(Math.min(monto, Number(fac.total ?? 0) - cubierto) * 100) / 100;
  if (aplicar <= 0.01) return;
  const { error } = await supabase.rpc("fema_registrar_pago", {
    _borrar: [], _ceder: [], _updates: [],
    _inserts: [{
      instrumento: INSTRUMENTO[forma ?? ""] ?? "transferencia",
      direccion: "pago", tipo_movimiento: "pago_proveedor",
      fecha_emision: fecha, vencimiento: fecha,
      contraparte, monto: aplicar, estado: "pagado",
      observaciones: "Pago a empleado (asociado desde cuenta corriente)",
      factura_compra_id: facturaId,
    }],
  });
  if (error) throw new Error("No se pudo imputar el pago a la factura: " + error.message);
}

export const ADELANTO_CONCEPTO = "Adelanto de sueldo";

function detectarTramo(desde: string | null, hasta: string | null) {
  if (!desde || !hasta) return "mes";
  if (desde.slice(8) === "16") return "q2";
  if (hasta.slice(8) === "15") return "q1";
  return "mes";
}

// ============ NUEVO / EDITAR PAGO ============
export function NuevoPagoDialog({ pago, onClose, empleadoId, label = "Orden de pago", tipoInicial = "sueldo", directo = !pago || pago.tipo_pago === "pago", saldoSugerido = 0 }: { directo?: boolean; saldoSugerido?: number; pago?: PagoEmpleado; onClose?: () => void; empleadoId?: string; label?: string; tipoInicial?: string } = {}) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [openState, setOpenState] = useState(false);
  const open = pago ? true : openState;
  const setOpen = (o: boolean) => { if (pago) { if (!o) onClose?.(); } else { if (o && directo) { setV(s => ({ ...s, tipo: "pago", monto: saldoSugerido > 0 ? String(saldoSugerido) : "", descontar: "", factura_id: "none" })); setProgramado(false); setPartes([]); } setOpenState(o); } };
  const hoy = new Date();
  const hoyIso = hoy.toLocaleDateString("en-CA");
  const [v, setV] = useState(() => pago ? {
    empleado_id: pago.empleado_id ?? "", tipo: pago.tipo_pago ?? "sueldo", fecha: pago.fecha,
    mes: String(Number((pago.periodo_desde ?? pago.fecha).slice(5, 7))),
    anio: (pago.periodo_desde ?? pago.fecha).slice(0, 4),
    tramo: detectarTramo(pago.periodo_desde, pago.periodo_hasta),
    monto: String(pago.monto ?? ""), detalle: pago.tareas ?? "", forma_pago: pago.forma_pago ?? "Transferencia",
    factura_id: pago.factura_compra_id ?? "none", descontar: "",
  } : {
    empleado_id: empleadoId ?? "", tipo: directo ? "pago" : tipoInicial, fecha: hoyIso,
    mes: String(hoy.getMonth() + 1), anio: String(hoy.getFullYear()), tramo: "mes",
    monto: directo && saldoSugerido > 0 ? String(saldoSugerido) : "", detalle: "", forma_pago: "Transferencia",
    factura_id: "none", descontar: "",
  });
  const [cuentaIdState, setCuentaId] = useState<string>("");
  const [programado, setProgramado] = useState(false);
  const [ha, setHa] = useState({ hectareas: "", tarifa: "" });
  const [cubre, setCubre] = useState("");
  const [partes, setPartes] = useState<ParteState>([]);
  const set = (k: keyof typeof v | "cuenta_id", val: string) => {
    if (k === "cuenta_id") return setCuentaId(val);
    setV((s) => ({ ...s, [k]: val }));
  };
  const { data: empleados } = useEmpleadosMin();
  const { data: facturas } = useFacturasCompraAsociar();
  const { data: prestamos } = usePrestamos();
  const { data: prestamoMovs } = usePrestamoMovs();
  const { data: cuentas } = useQuery({
    queryKey: ["fema_cuentas_bancarias", "vista"],
    queryFn: async () => {
      const { data } = await supabase.from("fema_cuentas_bancarias")
        .select("id,banco,alias,saldo,tipo_cuenta").eq("activa", true).neq("tipo_cuenta", "fondo");
      return data ?? [];
    },
  });
  const cuentaSel = cuentaIdState || (v.forma_pago === "Efectivo" ? "none" : cuentas?.[0]?.id ?? "none");

  // Deuda pendiente del empleado (compras a cuenta / préstamos) para descontar del pago.
  const prestamosEmp = useMemo(() => {
    const devuelto: Record<string, number> = {};
    for (const m of prestamoMovs ?? []) devuelto[m.prestamo_id] = (devuelto[m.prestamo_id] ?? 0) + Number(m.monto ?? 0);
    return (prestamos ?? [])
      .filter((p) => p.empleado_id === v.empleado_id && p.descontable !== false)
      .map((p) => ({ p, saldo: Number(p.monto ?? 0) - (devuelto[p.id] ?? 0) }))
      .filter((x) => x.saldo > 0.01)
      .sort((a, b) => a.p.fecha.localeCompare(b.p.fecha));
  }, [prestamos, prestamoMovs, v.empleado_id]);
  const deudaTotal = prestamosEmp.reduce((a, x) => a + x.saldo, 0);
  const cuotaSugerida = prestamosEmp.length
    ? Math.min(prestamosEmp[0].saldo, Number(prestamosEmp[0].p.valor_cuota || prestamosEmp[0].saldo))
    : 0;

  const adelantosPend = prestamosEmp.filter((x) => x.p.concepto === ADELANTO_CONCEPTO).reduce((a, x) => a + x.saldo, 0);
  const autoDesc = useRef("");
  useEffect(() => {
    if (pago || directo) return;
    const k = `${v.empleado_id}|${v.tipo}|${adelantosPend}`;
    if (autoDesc.current === k) return;
    autoDesc.current = k;
    if (v.tipo === "sueldo" && adelantosPend > 0.01) setV((s) => ({ ...s, descontar: String(Math.round(adelantosPend * 100) / 100) }));
    else if (v.tipo !== "sueldo") setV((s) => ({ ...s, descontar: "" }));
  }, [pago, directo, v.empleado_id, v.tipo, adelantosPend]);

  const emp = (empleados ?? []).find((e) => e.id === v.empleado_id);
  const facturasEmp = useMemo(
    () => (facturas ?? []).filter((f) => facturaLibrePara(f, v.empleado_id)),
    [facturas, v.empleado_id],
  );

  const elegirEmpleado = (id: string) => {
    const e = (empleados ?? []).find((x) => x.id === id);
    const base = Number(e?.importe_periodo ?? 0) || Number(e?.sueldo_bruto ?? 0);
    setV((s) => ({
      ...s,
      empleado_id: id,
      monto: !directo && s.tipo === "sueldo" && base > 0 ? String(base) : s.monto,
      factura_id: "none",
    }));
  };

  const netoUI = Math.round((Number(v.monto || 0) - Number(v.descontar || 0)) * 100) / 100;
  const cuentaDefault = (cuentas ?? []).find((c) => c.tipo_cuenta !== "efectivo")?.id ?? "none";
  // Con una sola forma, su importe sigue al neto a pagar.
  const partesEf: ParteState = partes.length === 0
    ? [{ forma: "Transferencia", cuenta: cuentaDefault, monto: netoUI > 0 ? String(netoUI) : "", afectaCaja: true }]
    : partes;
  const sumaPartes = partesEf.reduce((a, x) => a + Number(x.monto || 0), 0);

  const [guardandoPago, setGuardandoPago] = useState(false);
  const onSubmit = async () => {
    if (guardandoPago) return;
    setGuardandoPago(true);
    try {
    if (!v.empleado_id) return toast.error("Seleccioná un empleado");
    const monto = Number(v.monto || 0);
    if (!Number.isFinite(monto) || monto <= 0) return toast.error("Ingresá el importe del pago");
    const netoPagar = Math.round((monto - Number(v.descontar || 0)) * 100) / 100;
    const lineas = partesEf;
    if (!pago && !programado) {
      const suma = lineas.reduce((a, x) => a + Number(x.monto || 0), 0);
      if (Math.abs(suma - netoPagar) > 0.01) return toast.error(`Las formas de pago suman ${formatPesos(suma)} y el neto a pagar es ${formatPesos(netoPagar)}`);
    }
    const formaTxt = !pago && !programado
      ? [...new Set(lineas.filter((x) => Number(x.monto) > 0).map((x) => x.forma))].join(" + ")
      : v.forma_pago;
    const detalleTxt = [
      v.tipo === "hectareas" && Number(ha.hectareas) > 0 ? `${ha.hectareas} ha × ${formatPesos(Number(ha.tarifa || 0))}` : "",
      v.tipo === "alquiler" ? `Alquiler a cargo de FEMA${cubre ? ` — cubre: ${cubre}` : ""}` : "",
      v.detalle,
    ].filter(Boolean).join(" · ");
    const per = v.tipo === "sueldo"
      ? rangoPeriodo(Number(v.anio), Number(v.mes), v.tramo)
      : { desde: v.fecha, hasta: v.fecha };
    const d = new Date(v.fecha + "T00:00:00");
    const payload = {
      empleado_id: v.empleado_id,
      fecha: v.fecha,
      tipo_pago: v.tipo,
      modalidad: v.tipo === "sueldo" ? (v.tramo === "mes" ? "mensual" : "quincenal") : v.tipo,
      periodo_desde: per.desde,
      periodo_hasta: per.hasta,
      monto,
      tareas: detalleTxt || null,
      forma_pago: formaTxt || null,
      factura_compra_id: v.factura_id === "none" ? null : v.factura_id,
      anio: d.getFullYear(),
      mes: d.getMonth() + 1,
    };
    const res = pago
      ? await supabase.from("fema_pagos_empleado").update(payload).eq("id", pago.id).select("id").maybeSingle()
      : await supabase.from("fema_pagos_empleado").insert({ ...payload, user_id: user!.id, horas: 0, estado: programado ? "pendiente" : "pagado" }).select("id").maybeSingle();
    const error = res.error;
    if (error) return toast.error(error.message);
    const pagoId = res.data?.id ?? pago?.id ?? null;

    // Un adelanto queda como deuda a compensar en el próximo sueldo.
    if (!pago && v.tipo === "adelanto") {
      const { error: eAd } = await supabase.from("fema_empleado_prestamos").insert({
        user_id: user!.id, empleado_id: v.empleado_id, fecha: v.fecha,
        concepto: ADELANTO_CONCEPTO, detalle: v.detalle || null, monto,
        cuotas: 1, valor_cuota: monto, estado: "pendiente", descontable: true,
        observaciones: pagoId ? `Pago ${pagoId}` : null,
        anio: d.getFullYear(), mes: d.getMonth() + 1,
      });
      if (eAd) toast.error("El adelanto se guardó pero no quedó para descontar: " + eAd.message);
      invalidarPrestamos(qc);
    }

    // Descuento de cuota de préstamo: se imputa a las deudas más antiguas.
    let restante = Number(v.descontar || 0);
    if (restante > 0) {
      for (const { p, saldo } of prestamosEmp) {
        if (restante <= 0.01) break;
        const aplicar = Math.min(restante, saldo);
        await supabase.from("fema_empleado_prestamo_mov").insert({
          user_id: user!.id, prestamo_id: p.id, empleado_id: v.empleado_id,
          fecha: v.fecha, monto: aplicar, tipo: "descuento", pago_id: pagoId,
          observaciones: "Descontado de la liquidación",
        });
        if (aplicar >= saldo - 0.01) {
          await supabase.from("fema_empleado_prestamos").update({ estado: "cancelado" }).eq("id", p.id);
        }
        restante -= aplicar;
      }
      invalidarPrestamos(qc);
    }
    // Cada forma de pago mueve (o no) su cuenta. Programado no mueve nada hasta «Pagar».
    if (!pago && !programado) {
      const sinMover: string[] = [];
      for (const l of lineas) {
        const m = Number(l.monto || 0);
        if (m <= 0) continue;
        let cta: { id: string; saldo: number } | null = null;
        if (l.forma === "Efectivo") {
          if (l.afectaCaja) cta = await cuentaCajaEfectivo(user!.id);
        } else if (l.cuenta !== "none") {
          const { data } = await supabase.from("fema_cuentas_bancarias").select("id,saldo").eq("id", l.cuenta).maybeSingle();
          cta = data;
        }
        if (!cta) { sinMover.push(`${l.forma} ${formatPesos(m)}`); continue; }
        const nuevo = Math.round((Number(cta.saldo || 0) - m) * 100) / 100;
        await supabase.from("fema_cuentas_bancarias").update({ saldo: nuevo }).eq("id", cta.id);
        await supabase.from("fema_caja_mov").insert({
          user_id: user!.id, fecha: v.fecha, cuenta_id: cta.id, tipo: "egreso", monto: m,
          concepto: `${TIPO_LABEL[v.tipo]} empleado (${l.forma}) — ${emp?.nombre ?? ""}`, saldo_resultante: nuevo,
        });
      }
      if (sinMover.length && pagoId) {
        await supabase.from("fema_pagos_empleado").update({ observaciones: `Sin mover caja/banco: ${sinMover.join(", ")}` }).eq("id", pagoId);
      }
      for (const k of ["fema_cuentas_bancarias", "fema_caja_mov", "cashflow-matrix"]) qc.invalidateQueries({ queryKey: [k] });
    }
    if (v.factura_id !== "none") {
      await sumarEmpleadoAFactura(v.factura_id, v.empleado_id);
      await marcarFacturaAbonada(v.factura_id, v.fecha, v.forma_pago, emp?.nombre ?? null);
    }
    toast.success(pago ? "Pago actualizado" : `${TIPO_LABEL[v.tipo]} registrado por ${formatPesos(monto)}`);
    invalidarPagos(qc);
    setOpen(false);
    if (!pago) { setV((s) => ({ ...s, monto: "", detalle: "", factura_id: "none", descontar: "" })); setPartes([]); setHa({ hectareas: "", tarifa: "" }); setCubre(""); }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar el pago");
    } finally { setGuardandoPago(false); }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!pago && (
        <DialogTrigger asChild>
          <Button size="sm"><Plus className="size-4 mr-1" /> {label}</Button>
        </DialogTrigger>
      )}
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{pago ? "Editar pago a empleado" : directo ? "Orden de pago" : "Registrar pago a empleado"}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Empleado</Label>
            <Select value={v.empleado_id} onValueChange={elegirEmpleado}>
              <SelectTrigger><SelectValue placeholder="Seleccionar empleado..." /></SelectTrigger>
              <SelectContent>
                {(empleados ?? []).map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.nombre}{e.tipo_contratacion ? ` — ${e.tipo_contratacion}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {emp && (emp.cbu || emp.alias_cbu) && (
              <p className="text-xs text-muted-foreground">
                {emp.banco ? `${emp.banco} · ` : ""}{emp.alias_cbu ?? emp.cbu}
              </p>
            )}
          </div>

          {!directo && <div className="space-y-1.5">
            <Label>Tipo de pago</Label>
            <div className="grid grid-cols-2 gap-2">
              {TIPOS.map((t) => (
                <Button
                  key={t.v}
                  type="button"
                  variant={v.tipo === t.v ? "default" : "outline"}
                  className="h-9 text-xs"
                  onClick={() => setV((s) => ({
                    ...s,
                    tipo: t.v,
                    monto: t.v === "sueldo" && emp
                      ? String(Number(emp.importe_periodo ?? 0) || Number(emp.sueldo_bruto ?? 0) || "")
                      : s.monto,
                  }))}
                >
                  {t.label}
                </Button>
              ))}
            </div>
          </div>}

          {!directo && v.tipo === "sueldo" && (
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Mes</Label>
                <Select value={v.mes} onValueChange={(x) => set("mes", x)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {MESES_LARGOS.map((m, i) => <SelectItem key={m} value={String(i + 1)}>{m}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Año</Label>
                <Input value={v.anio} onChange={(e) => set("anio", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Período</Label>
                <Select value={v.tramo} onValueChange={(x) => set("tramo", x)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PERIODOS.map((p) => <SelectItem key={p.v} value={p.v}>{p.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {v.tipo === "hectareas" && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Hectáreas</Label>
                <Input type="number" step="0.01" value={ha.hectareas} onChange={(e) => {
                  const h = { ...ha, hectareas: e.target.value }; setHa(h);
                  const t = Number(h.hectareas || 0) * Number(h.tarifa || 0); if (t > 0) set("monto", String(Math.round(t * 100) / 100));
                }} />
              </div>
              <div className="space-y-1.5">
                <Label>Tarifa por hectárea ($)</Label>
                <Input type="number" step="0.01" value={ha.tarifa} onChange={(e) => {
                  const h = { ...ha, tarifa: e.target.value }; setHa(h);
                  const t = Number(h.hectareas || 0) * Number(h.tarifa || 0); if (t > 0) set("monto", String(Math.round(t * 100) / 100));
                }} />
              </div>
            </div>
          )}
          {v.tipo === "alquiler" && (
            <div className="space-y-1.5">
              <Label>Meses / período que cubre</Label>
              <Input value={cubre} placeholder="Ej.: Diciembre, Enero y Febrero" onChange={(e) => setCubre(e.target.value)} />
              <p className="text-xs text-muted-foreground">Lo paga FEMA como parte del sueldo. No genera deuda del empleado.</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Importe ($)</Label>
              <Input type="number" step="0.01" value={v.monto} placeholder="0,00" onChange={(e) => set("monto", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Fecha de pago</Label>
              <Input type="date" value={v.fecha} onChange={(e) => set("fecha", e.target.value)} />
            </div>
          </div>

          {!pago && !directo && (
            <div className="space-y-1.5">
              <Label>Estado</Label>
              <Select value={programado ? "pendiente" : "pagado"} onValueChange={(x) => setProgramado(x === "pendiente")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pagado">Pagado (ya se abonó)</SelectItem>
                  <SelectItem value="pendiente">Programado / pendiente de pago</SelectItem>
                </SelectContent>
              </Select>
              {programado && <p className="text-xs text-muted-foreground">Figura en Cash Flow como egreso pendiente. El banco se mueve recién al tocar «Pagar».</p>}
            </div>
          )}

          {!pago && !programado && (
            <div className="space-y-2 rounded-md border p-3">
              <div className="flex items-center justify-between">
                <Label>Formas de pago</Label>
                <Button type="button" size="sm" variant="outline" className="h-7 text-xs"
                  onClick={() => setPartes([...partesEf, { forma: "Efectivo", cuenta: "none", monto: "", afectaCaja: true }])}>
                  <Plus className="size-3 mr-1" /> Agregar forma
                </Button>
              </div>
              {partesEf.map((l, i) => {
                const upd = (patch: Partial<ParteState[number]>) => setPartes(partesEf.map((x, j) => (j === i ? { ...x, ...patch } : x)));
                return (
                  <div key={i} className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-4">
                      <Select value={l.forma} onValueChange={(x) => upd({ forma: x })}>
                        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>{FORMAS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="col-span-4">
                      {l.forma === "Efectivo" ? (
                        <label className="flex items-center gap-2 text-xs">
                          <Checkbox checked={l.afectaCaja} onCheckedChange={(c) => upd({ afectaCaja: !!c })} />
                          Afecta Caja efectivo
                        </label>
                      ) : (
                        <Select value={l.cuenta} onValueChange={(x) => upd({ cuenta: x })}>
                          <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {(cuentas ?? []).filter((c) => c.tipo_cuenta !== "efectivo").map((c) => (
                              <SelectItem key={c.id} value={c.id}>{c.banco} {c.alias ?? ""}</SelectItem>
                            ))}
                            <SelectItem value="none">No mover banco</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                    <div className="col-span-3">
                      <Input type="number" step="0.01" className="h-9" value={l.monto} placeholder="0,00" onChange={(e) => upd({ monto: e.target.value })} />
                    </div>
                    <div className="col-span-1">
                      {partesEf.length > 1 && (
                        <Button type="button" size="icon" variant="ghost" className="h-8 w-8" onClick={() => setPartes(partesEf.filter((_, j) => j !== i))}>
                          <Trash2 className="size-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
              <p className={`text-xs ${Math.abs(sumaPartes - netoUI) > 0.01 ? "text-destructive" : "text-muted-foreground"}`}>
                Suma {formatPesos(sumaPartes)} de {formatPesos(netoUI)} a pagar.
                {" "}Efectivo sin tildar «Afecta Caja» deja al empleado pagado sin descontar la caja.
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5" hidden={!pago && !programado}>
              <Label>Forma de pago</Label>
              <Select value={v.forma_pago} onValueChange={(x) => set("forma_pago", x)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{FORMAS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5" hidden={directo}>
              <Label>Factura del empleado</Label>
              <Select value={v.factura_id} onValueChange={(x) => set("factura_id", x)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Pendiente de factura</SelectItem>
                  {facturasEmp.map((f) => (
                    <SelectItem key={f.id} value={f.id}>
                      {(f.numero ?? "s/n")} · {formatFecha(f.fecha)} · {formatPesos(f.total)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {!directo && deudaTotal > 0.01 && (
            <div className="rounded-md border p-3 space-y-2">
              <p className="text-sm">
                Este empleado debe <b>{formatPesos(deudaTotal)}</b> a la empresa
                {adelantosPend > 0.01 ? <> ({formatPesos(adelantosPend)} en adelantos de sueldo)</> : null}.
              </p>
              {v.tipo === "sueldo" && Number(v.monto || 0) > 0 && (
                <div className="rounded bg-muted p-2 text-sm space-y-0.5">
                  <div className="flex justify-between"><span>Haberes del período</span><span>{formatPesos(Number(v.monto || 0))}</span></div>
                  <div className="flex justify-between"><span>Descuentos (adelantos / deudas)</span><span>−{formatPesos(Number(v.descontar || 0))}</span></div>
                  <div className="flex justify-between font-semibold"><span>Neto a pagar</span><span>{formatPesos(netoUI)}</span></div>
                </div>
              )}
              <div className="flex items-end gap-2">
                <div className="space-y-1.5 flex-1">
                  <Label>Descontar de este pago ($)</Label>
                  <Input type="number" step="0.01" value={v.descontar} placeholder="0,00"
                    onChange={(e) => set("descontar", e.target.value)} />
                </div>
                <Button type="button" variant="outline" className="h-9"
                  onClick={() => set("descontar", String(cuotaSugerida))}>
                  Cuota {formatPesos(cuotaSugerida)}
                </Button>
              </div>
              {Number(v.descontar || 0) > 0 && (
                <p className="text-xs text-muted-foreground">
                  Neto a entregar: <b>{formatPesos(Number(v.monto || 0) - Number(v.descontar || 0))}</b>
                </p>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Detalle (opcional)</Label>
            <Textarea rows={2} value={v.detalle} onChange={(e) => set("detalle", e.target.value)} placeholder="Adelanto campaña, horas extra picado lote 4..." />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
          <Button onClick={onSubmit} disabled={guardandoPago}>{guardandoPago ? "Guardando…" : "Guardar pago"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============ PAGOS ============
export function PagosEmpleadoTab() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const { year } = useYear();
  const [empF, setEmpF] = useState("all");
  const [mesF, setMesF] = useState("all");
  const [tipoF, setTipoF] = useState("all");
  const [sel, setSel] = useState<Record<string, boolean>>({});
  const [asociar, setAsociar] = useState<PagoEmpleado | null>(null);
  const [busca, setBusca] = useState("");
  const [soloMO, setSoloMO] = useState(true);
  const [editar, setEditar] = useState<PagoEmpleado | null>(null);

  const { data: pagos } = useQuery({
    queryKey: ["fema_pagos_empleado", year],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("fema_pagos_empleado").select("*").order("fecha", { ascending: false });
      if (error) throw error;
      return (data ?? []) as PagoEmpleado[];
    },
  });
  const { data: empleados } = useEmpleadosMin();
  const empMap = useMemo(() => Object.fromEntries((empleados ?? []).map((e) => [e.id, e.nombre])), [empleados]);
  const { data: facturas } = useFacturasCompraAsociar();
  const facMap = useMemo(() => Object.fromEntries((facturas ?? []).map((f) => [f.id, f])), [facturas]);

  const rows = useMemo(() => {
    let list = (pagos ?? []).filter((p) => (p.anio ?? new Date(p.fecha).getFullYear()) === year);
    if (empF !== "all") list = list.filter((p) => p.empleado_id === empF);
    if (mesF !== "all") list = list.filter((p) => String(p.mes ?? new Date(p.fecha).getMonth() + 1) === mesF);
    if (tipoF !== "all") list = list.filter((p) => (p.tipo_pago ?? "sueldo") === tipoF);
    return list;
  }, [pagos, empF, mesF, tipoF, year]);

  const totalRows = rows.reduce((a, r) => a + Number(r.monto), 0);
  const sinFactura = rows.filter((r) => !r.factura_compra_id).length;

  const seleccionados = rows.filter((r) => sel[r.id] && !r.solicitud_id);
  const totalSel = seleccionados.reduce((a, r) => a + Number(r.monto), 0);
  const empleadosSel = new Set(seleccionados.map((r) => r.empleado_id));

  const [pagarRow, setPagarRow] = useState<any>(null);
  const [pagarCuenta, setPagarCuenta] = useState("none");
  const [pagarFecha, setPagarFecha] = useState(new Date().toLocaleDateString("en-CA"));
  const { data: cuentasPago } = useQuery({
    queryKey: ["fema_cuentas_bancarias", "vista"],
    queryFn: async () => {
      const { data } = await supabase.from("fema_cuentas_bancarias")
        .select("id,banco,alias,saldo,tipo_cuenta").eq("activa", true).neq("tipo_cuenta", "fondo");
      return data ?? [];
    },
  });
  const marcarPagado = (id: string) => {
    setPagarRow(rows.find((r) => r.id === id) ?? null);
    setPagarCuenta(cuentasPago?.[0]?.id ?? "none");
    setPagarFecha(new Date().toLocaleDateString("en-CA"));
  };
  const confirmarPago = async () => {
    const r = pagarRow; if (!r) return;
    const d = new Date(pagarFecha + "T00:00:00");
    const { error } = await supabase.from("fema_pagos_empleado").update({
      estado: "pagado", fecha: pagarFecha, anio: d.getFullYear(), mes: d.getMonth() + 1,
      observaciones: pagarCuenta === "none" ? "Pago sin mover banco (efectivo)" : r.observaciones,
    }).eq("id", r.id).eq("estado", "pendiente");
    if (error) return toast.error(error.message);
    if (pagarCuenta !== "none") {
      const { data: cta } = await supabase.from("fema_cuentas_bancarias").select("id,saldo").eq("id", pagarCuenta).maybeSingle();
      if (cta) {
        const { data: u } = await supabase.auth.getUser();
        const nuevo = Math.round((Number(cta.saldo || 0) - Number(r.monto)) * 100) / 100;
        await supabase.from("fema_cuentas_bancarias").update({ saldo: nuevo }).eq("id", cta.id);
        await supabase.from("fema_caja_mov").insert({
          user_id: u.user!.id, fecha: pagarFecha, cuenta_id: cta.id, tipo: "egreso", monto: Number(r.monto),
          concepto: `${TIPO_LABEL[r.tipo_pago ?? "sueldo"] ?? "Pago"} empleado — ${(r.empleado_id ? empMap[r.empleado_id] : "") ?? ""}`, saldo_resultante: nuevo,
        });
      }
    }
    toast.success("Pago confirmado");
    setPagarRow(null);
    for (const k of ["fema_pagos_empleado", "fema_cuentas_bancarias", "fema_caja_mov", "cashflow-matrix", "dashboard"]) qc.invalidateQueries({ queryKey: [k] });
  };
  const eliminar = async (id: string) => {
    const { error } = await supabase.from("fema_pagos_empleado").delete().eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["fema_pagos_empleado"] });
  };

  const asociarFactura = async (facturaId: string) => {
    if (!asociar) return;
    const { error } = await supabase
      .from("fema_pagos_empleado").update({ factura_compra_id: facturaId }).eq("id", asociar.id);
    if (error) return toast.error(error.message);
    if (asociar.empleado_id) {
      await sumarEmpleadoAFactura(facturaId, asociar.empleado_id);
    }
    await marcarFacturaAbonada(facturaId, asociar.fecha, asociar.forma_pago, asociar.empleado_id ? empMap[asociar.empleado_id] ?? null : null);
    toast.success("Factura asociada y marcada como abonada");
    setAsociar(null);
    invalidarPagos(qc);
  };

  const quitarFactura = async (p: PagoEmpleado) => {
    const { error } = await supabase
      .from("fema_pagos_empleado").update({ factura_compra_id: null }).eq("id", p.id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["fema_pagos_empleado"] });
  };

  const solicitarFactura = async () => {
    if (seleccionados.length === 0) return toast.error("Seleccioná al menos un pago");
    if (empleadosSel.size > 1) return toast.error("Los pagos deben ser de un mismo empleado");
    const empleadoId = seleccionados[0].empleado_id;
    const fechas = seleccionados.map((p) => p.periodo_desde ?? p.fecha).sort();
    const hastas = seleccionados.map((p) => p.periodo_hasta ?? p.fecha).sort();
    const hoy = new Date();
    const { data: sol, error } = await supabase
      .from("fema_solicitudes_factura_empleado")
      .insert({
        user_id: user!.id,
        empleado_id: empleadoId,
        fecha: hoy.toISOString().slice(0, 10),
        periodo_desde: fechas[0],
        periodo_hasta: hastas[hastas.length - 1],
        total: totalSel,
        estado: "pendiente",
        anio: hoy.getFullYear(),
        mes: hoy.getMonth() + 1,
        observaciones: `${seleccionados.length} pago(s) agrupados`,
      })
      .select("id")
      .single();
    if (error) return toast.error(error.message);
    const { error: e2 } = await supabase
      .from("fema_pagos_empleado")
      .update({ solicitud_id: sol!.id })
      .in("id", seleccionados.map((p) => p.id));
    if (e2) return toast.error(e2.message);
    toast.success(`Solicitud de factura creada por ${formatPesos(totalSel)}`);
    setSel({});
    qc.invalidateQueries({ queryKey: ["fema_pagos_empleado"] });
    qc.invalidateQueries({ queryKey: ["fema_solicitudes_empleado"] });
  };

  const empNombreAsociar = asociar?.empleado_id ? (empMap[asociar.empleado_id] ?? "") : "";
  const coincideEmpleado = (f: FacturaCompraMin) => {
    if (asociar?.empleado_id && (f.empleado_id === asociar.empleado_id || (f.empleados_ids ?? []).includes(asociar.empleado_id))) return true;
    const prov = (f.fema_proveedores?.nombre ?? "").toLowerCase();
    if (!prov || !empNombreAsociar) return false;
    const palabras = empNombreAsociar.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
    return palabras.some((w) => prov.includes(w));
  };

  const facturasDelPago = useMemo(() => {
    let list = (facturas ?? []).filter((f) => facturaLibrePara(f, asociar?.empleado_id));
    if (soloMO) list = list.filter((f) => f.categoria === "Mano_de_Obra" || f.categoria === "Honorarios" || f.categoria === "Mecanicos" || coincideEmpleado(f));
    const q = busca.trim().toLowerCase();
    if (q) {
      list = list.filter((f) =>
        [f.numero, f.descripcion, f.fema_proveedores?.nombre, f.categoria, String(f.total), f.fecha]
          .some((x) => (x ?? "").toString().toLowerCase().includes(q)),
      );
    }
    return [...list].sort((a, b) => Number(coincideEmpleado(b)) - Number(coincideEmpleado(a)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facturas, asociar, soloMO, busca, empNombreAsociar]);


  return (
    <div className="rounded-lg border bg-card">
      <Dialog open={!!pagarRow} onOpenChange={(o) => !o && setPagarRow(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Confirmar pago programado</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <p className="text-sm">{pagarRow?.empleado_id ? empMap[pagarRow.empleado_id] : ""} · {formatPesos(Number(pagarRow?.monto ?? 0))}</p>
            <div className="space-y-1.5">
              <Label>Fecha real de pago</Label>
              <Input type="date" value={pagarFecha} onChange={(e) => setPagarFecha(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>¿De dónde sale el dinero?</Label>
              <Select value={pagarCuenta} onValueChange={setPagarCuenta}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(cuentasPago ?? []).map((c) => (
                    <SelectItem key={c.id} value={c.id}>Cuenta empresa — {c.banco} {c.alias ?? ""} ({formatPesos(Number(c.saldo ?? 0))})</SelectItem>
                  ))}
                  <SelectItem value="none">Efectivo / sin mover banco</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPagarRow(null)}>Cancelar</Button>
              <Button onClick={confirmarPago}>Confirmar pago</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b p-4">
        <div>
          <h3 className="font-medium">Pagos a empleados</h3>
          <p className="text-xs text-muted-foreground">
            Sueldos, adelantos y extras. Total del filtro: <b className="text-foreground">{formatPesos(totalRows)}</b>
            {sinFactura > 0 && <> · {sinFactura} sin factura</>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={tipoF} onValueChange={setTipoF}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los tipos</SelectItem>
              {TIPOS.map((t) => <SelectItem key={t.v} value={t.v}>{t.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={empF} onValueChange={setEmpF}>
            <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los empleados</SelectItem>
              {(empleados ?? []).map((e) => <SelectItem key={e.id} value={e.id}>{e.nombre}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={mesF} onValueChange={setMesF}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los meses</SelectItem>
              {MESES_LARGOS.map((m, i) => <SelectItem key={m} value={String(i + 1)}>{m}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button size="sm" variant="outline" disabled={seleccionados.length === 0} onClick={solicitarFactura}>
            <FileText className="size-4 mr-1" /> Solicitar factura ({seleccionados.length})
            {seleccionados.length > 0 && <span className="ml-1 font-semibold">· {formatPesos(totalSel)}</span>}
          </Button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8" />
              <TableHead>Fecha</TableHead><TableHead>Empleado</TableHead>
              <TableHead>Tipo</TableHead><TableHead>Período / Detalle</TableHead>
              <TableHead className="text-right">Importe</TableHead>
              <TableHead>Medio</TableHead>
              <TableHead>Estado</TableHead><TableHead>Factura</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow><TableCell colSpan={10} className="py-8 text-center text-muted-foreground">Sin pagos registrados</TableCell></TableRow>
            )}
            {rows.map((r) => {
              const tipo = r.tipo_pago ?? "sueldo";
              const fac = r.factura_compra_id ? facMap[r.factura_compra_id] : null;
              return (
                <TableRow key={r.id}>
                  <TableCell>
                    <Checkbox
                      checked={!!sel[r.id]}
                      disabled={!!r.solicitud_id}
                      onCheckedChange={(c) => setSel((s) => ({ ...s, [r.id]: !!c }))}
                    />
                  </TableCell>
                  <TableCell>{formatFecha(r.fecha)}</TableCell>
                  <TableCell className="font-medium">{r.empleado_id ? empMap[r.empleado_id] ?? "—" : "—"}</TableCell>
                  <TableCell>
                    <Badge variant={tipo === "sueldo" ? "secondary" : "outline"}>{TIPO_LABEL[tipo] ?? tipo}</Badge>
                  </TableCell>
                  <TableCell className="max-w-[260px] text-xs text-muted-foreground">
                    {r.periodo_desde && tipo === "sueldo"
                      ? `${formatFecha(r.periodo_desde)} → ${formatFecha(r.periodo_hasta)}`
                      : r.tareas ?? "—"}
                  </TableCell>
                  <TableCell className="text-right font-semibold">{formatPesos(r.monto)}</TableCell>
                  <TableCell className="text-xs">{r.forma_pago ?? "—"}</TableCell>
                  <TableCell>
                    {r.estado === "pagado"
                      ? <Badge variant="secondary">● Pagado</Badge>
                      : <Badge variant="outline" className="border-empleado-favor text-empleado-favor">● Pendiente</Badge>}
                  </TableCell>
                  <TableCell className="text-xs">
                    {fac ? (
                      <button className="text-primary underline-offset-2 hover:underline" onClick={() => quitarFactura(r)}>
                        {fac.numero ?? "s/n"} · {formatPesos(fac.total)}
                      </button>
                    ) : (
                      <Button size="sm" variant="outline" className="h-7" onClick={() => setAsociar(r)}>
                        <Link2 className="size-3 mr-1" /> Asociar
                      </Button>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {r.estado !== "pagado" && (
                        <Button size="sm" variant="outline" className="h-7 border-primary/40 text-primary" onClick={() => marcarPagado(r.id)}>
                          <Check className="size-3 mr-1" /> Pagar
                        </Button>
                      )}
                      <Button
                        size="icon" variant="outline" className="h-7 w-7"
                        title="Imprimir orden de pago"
                        onClick={() => imprimirRecibo({
                          empleado: (r.empleado_id ? empMap[r.empleado_id] : "") ?? "—",
                          fecha: r.fecha,
                          tipo: TIPO_LABEL[r.tipo_pago ?? "sueldo"] ?? "Pago",
                          detalle: r.tareas ?? "",
                          periodo: r.periodo_desde ? `${formatFecha(r.periodo_desde)} al ${formatFecha(r.periodo_hasta)}` : "",
                          monto: Number(r.monto),
                          forma: r.forma_pago ?? "",
                        })}
                      >
                        <Printer className="size-3" />
                      </Button>
                      <Button size="icon" variant="outline" className="h-7 w-7" title="Editar pago" aria-label="Editar pago" disabled={r.estado === "pagado"} onClick={() => setEditar(r)}>
                        <Pencil className="size-3" />
                      </Button>
                      <Button size="icon" variant="outline" className="h-7 w-7 text-destructive" aria-label="Eliminar pago" disabled={r.estado === "pagado"} onClick={() => eliminar(r.id)}>
                        <Trash2 className="size-3" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {editar && <NuevoPagoDialog key={editar.id} pago={editar} onClose={() => setEditar(null)} />}
      <Dialog open={!!asociar} onOpenChange={(o) => { if (!o) { setAsociar(null); setBusca(""); setSoloMO(true); } }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Asociar factura del empleado</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            Elegí la factura que emitió {asociar?.empleado_id ? empMap[asociar.empleado_id] : "el empleado"} por este pago
            {asociar ? ` de ${formatPesos(asociar.monto)}` : ""}.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              autoFocus
              placeholder="Buscar por número, proveedor, detalle o importe…"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="min-w-[240px] flex-1"
            />
            <Select value={soloMO ? "mo" : "todas"} onValueChange={(x) => setSoloMO(x === "mo")}>
              <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="mo">Mano de obra / Honorarios</SelectItem>
                <SelectItem value="todas">Todas las compras</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <p className="text-xs text-muted-foreground">{facturasDelPago.length} factura(s) encontradas</p>
          <div className="max-h-[360px] space-y-2 overflow-y-auto">
            {facturasDelPago.length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No se encontraron facturas. Probá con «Todas las compras» o cargala desde Compras.
              </p>
            )}
            {facturasDelPago.map((f) => (
              <button
                key={f.id}
                onClick={() => asociarFactura(f.id)}
                className="flex w-full items-start justify-between gap-3 rounded-md border p-3 text-left text-sm hover:bg-muted/50"
              >
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{f.fema_proveedores?.nombre ?? "Sin proveedor"}</span>
                    {coincideEmpleado(f) && (
                      <Badge className="bg-primary/15 text-primary hover:bg-primary/15">Coincide con el empleado</Badge>
                    )}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {f.numero ?? "s/n"} · {formatFecha(f.fecha)}
                    {f.categoria ? ` · ${String(f.categoria).replace(/_/g, " ")}` : ""}
                  </span>
                  {f.descripcion && (
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">{f.descripcion}</span>
                  )}
                </span>
                <span className="shrink-0 font-semibold">{formatPesos(f.total)}</span>
              </button>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAsociar(null)}>Cerrar</Button>
          </DialogFooter>
        </DialogContent>

      </Dialog>
    </div>
  );
}


// ============ FACTURAS / SOLICITUDES ============
export function FacturasEmpleadoTab() {
  const qc = useQueryClient();
  const [vincular, setVincular] = useState<SolicitudFactura | null>(null);

  const { data: solicitudes } = useQuery({
    queryKey: ["fema_solicitudes_empleado"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("fema_solicitudes_factura_empleado").select("*").order("fecha", { ascending: false });
      if (error) throw error;
      return (data ?? []) as SolicitudFactura[];
    },
  });
  const { data: empleados } = useEmpleadosMin();
  const empMap = useMemo(() => Object.fromEntries((empleados ?? []).map((e) => [e.id, e.nombre])), [empleados]);

  const { data: facturas } = useQuery({
    queryKey: ["facturas_empleado"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("fema_facturas_compra")
        .select("id,fecha,numero,total,estado,categoria,empleado_id,descripcion")
        .in("categoria", ["Mano_de_Obra", "Honorarios", "Mecanicos"])
        .order("fecha", { ascending: false });
      if (error) throw error;
      return (data ?? []) as {
        id: string; fecha: string; numero: string | null; total: number;
        estado: string | null; categoria: string | null; empleado_id: string | null; descripcion: string | null;
      }[];
    },
  });
  const facMap = useMemo(() => Object.fromEntries((facturas ?? []).map((f) => [f.id, f])), [facturas]);

  const [filtroCat, setFiltroCat] = useState("empleados");
  const facturasFiltradas = useMemo(() => {
    const list = facturas ?? [];
    if (filtroCat === "empleados") return list.filter((f) => !!f.empleado_id);
    if (filtroCat === "terceros") return list.filter((f) => !f.empleado_id);
    return list;
  }, [facturas, filtroCat]);
  const totalFiltrado = useMemo(
    () => facturasFiltradas.reduce((a, f) => a + Number(f.total ?? 0), 0),
    [facturasFiltradas],
  );

  const asignarEmpleado = async (facturaId: string, empleadoId: string | null) => {
    const { error } = await supabase
      .from("fema_facturas_compra").update({ empleado_id: empleadoId }).eq("id", facturaId);
    if (error) return toast.error(error.message);
    toast.success(empleadoId ? "Factura asignada al empleado" : "Marcada como tercero");
    qc.invalidateQueries({ queryKey: ["facturas_empleado"] });
  };

  const eliminarSol = async (s: SolicitudFactura) => {
    await supabase.from("fema_pagos_empleado").update({ solicitud_id: null }).eq("solicitud_id", s.id);
    const { error } = await supabase.from("fema_solicitudes_factura_empleado").delete().eq("id", s.id);
    if (error) return toast.error(error.message);
    toast.success("Solicitud eliminada");
    qc.invalidateQueries({ queryKey: ["fema_solicitudes_empleado"] });
    qc.invalidateQueries({ queryKey: ["fema_pagos_empleado"] });
  };

  const vincularFactura = async (facturaId: string) => {
    if (!vincular) return;
    const { error } = await supabase
      .from("fema_solicitudes_factura_empleado")
      .update({ factura_compra_id: facturaId, estado: "recibida" })
      .eq("id", vincular.id);
    if (error) return toast.error(error.message);
    if (vincular.empleado_id) {
      await sumarEmpleadoAFactura(facturaId, vincular.empleado_id);
    }
    toast.success("Factura vinculada a la solicitud");
    setVincular(null);
    qc.invalidateQueries({ queryKey: ["fema_solicitudes_empleado"] });
    qc.invalidateQueries({ queryKey: ["facturas_empleado"] });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border bg-card">
        <div className="border-b p-4">
          <h3 className="font-medium">Solicitudes de factura</h3>
          <p className="text-xs text-muted-foreground">
            Pagos agrupados por empleado a la espera de su factura. Al vincularla, el pago del comprobante se registra desde Medios de pago.
          </p>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead><TableHead>Empleado</TableHead>
                <TableHead>Período</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Estado</TableHead><TableHead>Factura</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(solicitudes ?? []).length === 0 && (
                <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">Sin solicitudes</TableCell></TableRow>
              )}
              {(solicitudes ?? []).map((s) => {
                const f = s.factura_compra_id ? facMap[s.factura_compra_id] : null;
                return (
                  <TableRow key={s.id}>
                    <TableCell>{formatFecha(s.fecha)}</TableCell>
                    <TableCell className="font-medium">{s.empleado_id ? empMap[s.empleado_id] ?? "—" : "—"}</TableCell>
                    <TableCell className="text-xs">
                      {s.periodo_desde ? `${formatFecha(s.periodo_desde)} → ${formatFecha(s.periodo_hasta)}` : "—"}
                    </TableCell>
                    <TableCell className="text-right font-semibold">{formatPesos(s.total)}</TableCell>
                    <TableCell>
                      {s.estado === "recibida"
                        ? <Badge className="bg-primary/15 text-primary hover:bg-primary/15">Factura recibida</Badge>
                        : <Badge variant="outline" className="border-destructive text-destructive">Pendiente de factura</Badge>}
                    </TableCell>
                    <TableCell className="text-xs">
                      {f ? `${f.numero ?? "s/n"} · ${formatPesos(f.total)}` : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="outline" className="h-7" onClick={() => setVincular(s)}>
                          <Link2 className="size-3 mr-1" /> Vincular factura
                        </Button>
                        <Button size="icon" variant="outline" className="h-7 w-7 text-destructive" onClick={() => eliminarSol(s)}>
                          <Trash2 className="size-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className="rounded-lg border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b p-4">
          <div>
            <h3 className="font-medium">Facturas de mano de obra / honorarios</h3>
            <p className="text-xs text-muted-foreground">
              Asigná el empleado en cada comprobante. Los que quedan “Sin asignar” son terceros/tercerizados y no cuentan como empleados.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Categoría</span>
            <Select value={filtroCat} onValueChange={setFiltroCat}>
              <SelectTrigger className="h-8 w-52"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="empleados">Solo empleados</SelectItem>
                <SelectItem value="terceros">Terceros / sin asignar</SelectItem>
                <SelectItem value="all">Todas</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead><TableHead>Número</TableHead>
                <TableHead>Empleado</TableHead><TableHead>Detalle</TableHead>
                <TableHead className="text-right">Total</TableHead><TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {facturasFiltradas.length === 0 && (
                <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">Sin facturas</TableCell></TableRow>
              )}
              {facturasFiltradas.map((f) => (
                <TableRow key={f.id}>
                  <TableCell>{formatFecha(f.fecha)}</TableCell>
                  <TableCell className="font-mono text-xs">{f.numero ?? "s/n"}</TableCell>
                  <TableCell>
                    <Select
                      value={f.empleado_id ?? "none"}
                      onValueChange={(v) => asignarEmpleado(f.id, v === "none" ? null : v)}
                    >
                      <SelectTrigger className="h-8 w-44"><SelectValue placeholder="Sin asignar" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Sin asignar (tercero)</SelectItem>
                        {(empleados ?? []).map((e) => (
                          <SelectItem key={e.id} value={e.id}>{e.nombre}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="max-w-[260px] truncate text-xs text-muted-foreground">{f.descripcion ?? "—"}</TableCell>
                  <TableCell className="text-right font-semibold">{formatPesos(f.total)}</TableCell>
                  <TableCell>
                    {f.estado === "pagada"
                      ? <Badge className="bg-primary/15 text-primary hover:bg-primary/15">Pagada</Badge>
                      : <Badge variant="outline" className="border-empleado-favor text-empleado-favor">Pendiente</Badge>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <div className="flex justify-end gap-6 border-t p-3 text-sm">
          <span className="text-muted-foreground">Comprobantes: <b className="text-foreground">{facturasFiltradas.length}</b></span>
          <span className="text-muted-foreground">Total: <b className="text-foreground">{formatPesos(totalFiltrado)}</b></span>
        </div>
      </div>


      <Dialog open={!!vincular} onOpenChange={(o) => !o && setVincular(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Vincular factura del empleado</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            Elegí la factura de compra que corresponde a esta solicitud
            {vincular?.total ? ` de ${formatPesos(vincular.total)}` : ""}.
          </p>
          <div className="max-h-[320px] space-y-2 overflow-y-auto">
            {(facturas ?? []).length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No hay facturas de mano de obra cargadas. Subila desde el módulo OCR.
              </p>
            )}
            {(facturas ?? []).map((f) => (
              <button
                key={f.id}
                onClick={() => vincularFactura(f.id)}
                className="flex w-full items-center justify-between rounded-md border p-3 text-left text-sm hover:bg-muted/50"
              >
                <span>
                  <span className="font-medium">{f.numero ?? "s/n"}</span>
                  <span className="ml-2 text-xs text-muted-foreground">{formatFecha(f.fecha)}</span>
                </span>
                <span className="font-semibold">{formatPesos(f.total)}</span>
              </button>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setVincular(null)}>Cerrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
