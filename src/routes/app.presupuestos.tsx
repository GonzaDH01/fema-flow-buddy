import { writePrintHTML } from "@/lib/fema-doc";
import DOMPurify from "dompurify";
import { datosPresupuestoDuplicado, itemsPresupuestoDuplicado } from "@/lib/presupuesto-duplicar";
import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, Plus, Trash2, Pencil, Printer, Eye, FileDown, FileText, Search, X, Settings2, Lock } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import * as XLSX from "xlsx";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useProfile } from "@/lib/profile-context";
import { useYear } from "@/lib/year-context";
import { formatPesos, formatFecha } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cotizacionOficial, precioEnPesos, precioBase } from "@/lib/cotizacion";
import { conSesion } from "@/lib/sesion";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  femaLogoUrl, femaWatermarkUrl, absoluteAssetUrl,
  FemaDocHeader, FemaClientBox, FemaWatermark,
  femaPrintCSS, femaHeaderHTML, femaClientHTML, femaWatermarkHTML, femaPdfOptions,
} from "@/lib/fema-doc";

export const Route = createFileRoute("/app/presupuestos")({
  component: Page,
  head: () => ({ meta: [
    { title: "Presupuestos | FEMAFlow" },
    { name: "description", content: "Emisión, duplicación y seguimiento de presupuestos de FEMA." },
    { property: "og:title", content: "Presupuestos | FEMAFlow" },
    { property: "og:description", content: "Emisión, duplicación y seguimiento de presupuestos de FEMA." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

type Estado = "Pendiente" | "Aprobado" | "Facturado" | "Anulado";
const ESTADOS: Estado[] = ["Pendiente", "Aprobado", "Facturado", "Anulado"];

type Cliente = {
  id: string; nombre: string; cuit: string | null; condicion_iva: string | null;
  domicilio: string | null; localidad: string | null;
};

type Item = {
  id?: string;
  codigo: string;
  descripcion: string;
  cantidad: number;
  precio_unitario: number;
  alicuota_iva: number;
  subtotal: number;
};

type Presupuesto = {
  id: string; numero: string | null; fecha: string; fecha_vencimiento: string | null;
  cliente_id: string | null; cliente_nombre: string | null; cliente_cuit: string | null;
  cliente_domicilio: string | null; cliente_localidad: string | null; cliente_cond_iva: string | null;
  estado: string | null; descripcion: string | null;
  descuento_pct: number | null; descuento_monto: number | null;
  neto: number | null; iva_21: number | null; iva_105: number | null; total: number | null;
  observaciones: string | null; condicion_pago: string | null; consideraciones: string | null;
  anio: number | null;
};

type ProductoServicio = {
  id: string;
  nombre: string;
  categoria: string | null;
  unidad_medida: string | null;
  precio: number | null;
  precio_venta: number | null;
  precio_compra?: number | null;
  codigo?: string | null;
  moneda?: string | null;
};

const FRECUENTES_KEY = "fema_presup_servicios_frecuentes";

function ivaSugerido(_nombre: string): number {
  // Los servicios se presupuestan siempre con IVA 21%; se cambia manualmente si corresponde.
  return 21;
}

const EMPTY_ITEM: Item = { codigo: "", descripcion: "", cantidad: 1, precio_unitario: 0, alicuota_iva: 21, subtotal: 0 };

function nextNumero(prev: string | null | undefined): string {
  const last = prev ?? "0001-00000000";
  const [pv, n] = last.split("-");
  const next = String(Number(n) + 1).padStart(8, "0");
  return `${pv}-${next}`;
}

function Page() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const esAdmin = !!profile?.isAdmin;
  const { year } = useYear();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"listado" | "nuevo">("listado");
  const [editing, setEditing] = useState<Presupuesto | null>(null);
  const [duplicateSource, setDuplicateSource] = useState<Presupuesto | null>(null);
  const [duplicateClient, setDuplicateClient] = useState("");
  const [duplicating, setDuplicating] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [filter, setFilter] = useState("");
  const [preview, setPreview] = useState<{ p: Presupuesto; html: string } | null>(null);
  const openPreview = async (p: Presupuesto) => {
    const { data: its } = await supabase.from("fema_presupuesto_items").select("*").eq("presupuesto_id", p.id).order("orden");
    setPreview({ p, html: renderPrintHTML(p, (its ?? []) as any[]) });
  };

  const { data: presupuestos, isLoading } = useQuery({
    queryKey: ["fema_presupuestos", year],
    queryFn: async () => {
      const { data } = await supabase.from("fema_presupuestos").select("*").eq("anio", year).order("fecha", { ascending: false });
      return (data ?? []) as Presupuesto[];
    },
  });

  const { data: clientes } = useQuery({
    queryKey: ["fema_clientes_full"],
    queryFn: async () => {
      const { data } = await supabase.from("fema_clientes").select("id,nombre,cuit,condicion_iva,domicilio,localidad").order("nombre");
      return (data ?? []) as Cliente[];
    },
  });

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return presupuestos ?? [];
    return (presupuestos ?? []).filter((p) =>
      (p.cliente_nombre ?? "").toLowerCase().includes(q) ||
      (p.numero ?? "").toLowerCase().includes(q)
    );
  }, [presupuestos, filter]);

  const lastNumero = useMemo(() => {
    const nums = (presupuestos ?? []).map((p) => p.numero).filter(Boolean) as string[];
    return nums.sort().reverse()[0] ?? null;
  }, [presupuestos]);

  const handleNuevo = () => { setEditing(null); setDuplicating(false); setTab("nuevo"); };
  const handleEdit = (p: Presupuesto) => { setEditing(p); setDuplicating(false); setTab("nuevo"); };
  const openDuplicate = (p: Presupuesto) => { setDuplicateSource(p); setDuplicateClient(""); };
  const prepareDuplicate = () => {
    const cliente = clientes?.find((c) => c.id === duplicateClient);
    if (!duplicateSource || !cliente) return;
    const today = new Date().toLocaleDateString("en-CA");
    const vencimiento = new Date();
    vencimiento.setDate(vencimiento.getDate() + 7);
    setEditing(datosPresupuestoDuplicado(duplicateSource, cliente, nextNumero(lastNumero), today, vencimiento.toLocaleDateString("en-CA")));
    setDuplicating(true);
    setDuplicateSource(null);
    setPreview(null);
    setTab("nuevo");
  };
  const download = async (p: Presupuesto) => {
    setDownloading(true);
    try { await descargarPresupuesto(p.id); }
    catch { toast.error("No se pudo descargar el PDF. Podés intentar otra vez o usar Imprimir / PDF."); }
    finally { setDownloading(false); }
  };

  const onDelete = async (p: Presupuesto) => {
    await supabase.from("fema_presupuestos").delete().eq("id", p.id);
    qc.invalidateQueries({ queryKey: ["fema_presupuestos"] });
    toast.success("Presupuesto eliminado");
  };

  const onExportExcel = () => {
    const rows = (presupuestos ?? []).map((p) => ({
      Numero: p.numero, Fecha: p.fecha, Vencimiento: p.fecha_vencimiento,
      Cliente: p.cliente_nombre, CUIT: p.cliente_cuit, Descripcion: p.descripcion,
      Neto: p.neto, IVA: (p.iva_21 ?? 0) + (p.iva_105 ?? 0), Total: p.total, Estado: p.estado,
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Presupuestos");
    XLSX.writeFile(wb, `Presupuestos_${year}.xlsx`);
  };

  return (
    <div className="p-4 md:p-6">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Presupuestos</h2>
          <p className="mt-1 text-sm text-muted-foreground">Emisión y seguimiento de presupuestos {year}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={onExportExcel}><FileDown className="mr-1.5 h-4 w-4" /> Exportar Excel</Button>
          <Button onClick={handleNuevo}><Plus className="mr-1.5 h-4 w-4" /> Nuevo presupuesto</Button>
        </div>
      </header>

      <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
        <TabsList>
          <TabsTrigger value="listado">Listado</TabsTrigger>
          <TabsTrigger value="nuevo">{duplicating ? "Duplicar presupuesto" : editing ? "Editar presupuesto" : "Nuevo presupuesto"}</TabsTrigger>
        </TabsList>

        <TabsContent value="listado" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
              <CardTitle className="text-base">Presupuestos emitidos</CardTitle>
              <div className="relative w-64">
                <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="pl-8" placeholder="Buscar cliente..." value={filter} onChange={(e) => setFilter(e.target.value)} />
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>N°</TableHead>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Descripción</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">Cargando...</TableCell></TableRow>
                  ) : filtered.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="py-12 text-center text-muted-foreground">No hay presupuestos</TableCell></TableRow>
                  ) : filtered.map((p) => (
                    <TableRow key={p.id} className="cursor-pointer" onClick={() => openPreview(p)}>
                      <TableCell className="font-mono text-xs">{p.numero ?? "—"}</TableCell>
                      <TableCell>{formatFecha(p.fecha)}</TableCell>
                      <TableCell className="font-medium">{p.cliente_nombre ?? "—"}</TableCell>
                      <TableCell className="max-w-[240px] truncate text-sm text-muted-foreground">{p.descripcion ?? "—"}</TableCell>
                      <TableCell className="text-right font-semibold">{formatPesos(p.total)}</TableCell>
                      <TableCell>
                        {p.estado === "Facturado" ? (
                          <Badge className="border-0 bg-primary/15 text-primary"><Lock className="mr-1 h-3 w-3" /> Facturado</Badge>
                        ) : (
                          <Badge variant={p.estado === "Aprobado" ? "default" : "outline"}>
                            {p.estado ?? "Pendiente"}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-end gap-1">
                          <Button size="icon" variant="ghost" title="Duplicar presupuesto" aria-label="Duplicar presupuesto" onClick={() => openDuplicate(p)}>
                            <Copy className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="ghost" title="Descargar PDF" aria-label="Descargar PDF" disabled={downloading} onClick={() => download(p)}>
                            <FileDown className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="ghost" title="Ver" onClick={() => openPreview(p)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="ghost" title="Imprimir" onClick={() => printPresupuesto(p.id)}>
                            <Printer className="h-4 w-4" />
                          </Button>
                          {p.estado === "Facturado" && !esAdmin ? (
                            <span className="flex items-center gap-1 px-2 text-xs text-muted-foreground" title="Facturado: solo un administrador puede modificarlo">
                              <Lock className="h-3.5 w-3.5" /> Bloqueado
                            </span>
                          ) : p.estado === "Facturado" ? (
                            <Button size="icon" variant="ghost" title="Facturado — editar como administrador"
                              onClick={() => { if (confirm("Este presupuesto ya está facturado. Los cambios no modifican la factura ni el stock. ¿Editar igual?")) handleEdit(p); }}>
                              <Lock className="h-4 w-4 text-primary" />
                            </Button>
                          ) : (
                            <>
                              <Button size="icon" variant="ghost" title="Editar" onClick={() => handleEdit(p)}>
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive">
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>¿Eliminar presupuesto {p.numero}?</AlertDialogTitle>
                                    <AlertDialogDescription>Esta acción no se puede deshacer.</AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => onDelete(p)}>Eliminar</AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <Dialog open={!!duplicateSource} onOpenChange={(o) => !o && setDuplicateSource(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Duplicar presupuesto {duplicateSource?.numero}</DialogTitle></DialogHeader>
            <p className="text-sm text-muted-foreground">Se copiarán los ítems, precios, descuentos y condiciones. El original no se modifica.</p>
            <Label htmlFor="cliente-duplicado">Cliente del presupuesto duplicado</Label>
            <Select value={duplicateClient} onValueChange={setDuplicateClient}>
              <SelectTrigger id="cliente-duplicado"><SelectValue placeholder="Elegir cliente" /></SelectTrigger>
              <SelectContent>{(clientes ?? []).map((c) => <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>)}</SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">Podrás modificar la copia y guardarla con un nuevo número. Usá «Guardar y descargar PDF» para enviarla.</p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDuplicateSource(null)}>Cancelar</Button>
              <Button disabled={!duplicateClient} onClick={prepareDuplicate}><Copy className="mr-2 h-4 w-4" />Preparar copia</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>Presupuesto {preview?.p.numero ?? ""} — {preview?.p.cliente_nombre ?? ""}</DialogTitle>
            </DialogHeader>
            {preview && <iframe title="Vista previa" srcDoc={preview.html} className="h-[75vh] w-full rounded border bg-card" style={{ colorScheme: "light", backgroundColor: "white" }} />}
            <DialogFooter>
              <Button variant="outline" onClick={() => setPreview(null)}>Cerrar</Button>
              {preview && <Button variant="outline" onClick={() => { const p = preview.p; setPreview(null); openDuplicate(p); }}><Copy className="mr-2 h-4 w-4" />Duplicar</Button>}
              {preview && <Button variant="outline" disabled={downloading} onClick={() => download(preview.p)}><FileDown className="mr-2 h-4 w-4" />{downloading ? "Descargando..." : "Descargar PDF"}</Button>}
              {preview && (preview.p.estado !== "Facturado" || esAdmin) && (
                <Button variant="outline" onClick={() => { const p = preview.p; setPreview(null); handleEdit(p); }}>
                  <Pencil className="mr-2 h-4 w-4" />Editar
                </Button>
              )}
              {preview && (
                <Button onClick={() => printPresupuesto(preview.p.id)}>
                  <Printer className="mr-2 h-4 w-4" />Imprimir / PDF
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <TabsContent value="nuevo" className="mt-4">
          <PresupuestoForm
            key={`${duplicating ? "copy" : "edit"}-${editing?.id ?? "new"}-${duplicating ? editing?.cliente_id : ""}`}
            userId={user!.id}
            year={year}
            clientes={clientes ?? []}
            initial={editing}
            duplicating={duplicating}
            lastNumero={lastNumero}
            onSaved={() => { setEditing(null); setDuplicating(false); setTab("listado"); qc.invalidateQueries({ queryKey: ["fema_presupuestos"] }); }}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ============ Form ============

function PresupuestoForm({
  userId, year, clientes, initial, duplicating, lastNumero, onSaved,
}: {
  userId: string; year: number; clientes: Cliente[]; initial: Presupuesto | null;
  lastNumero: string | null; onSaved: () => void;
  duplicating: boolean;
}) {
  const today = new Date().toLocaleDateString("en-CA");
  const in7 = new Date(Date.now() + 7 * 86400_000).toISOString().split("T")[0];

  const [numero, setNumero] = useState(initial?.numero ?? nextNumero(lastNumero));
  const [fecha, setFecha] = useState(initial?.fecha ?? today);
  const [fechaVto, setFechaVto] = useState(initial?.fecha_vencimiento ?? in7);
  const [estado, setEstado] = useState<Estado>((initial?.estado as Estado) ?? "Pendiente");
  const [clienteId, setClienteId] = useState<string>(initial?.cliente_id ?? "");
  const [clienteNombre, setClienteNombre] = useState(initial?.cliente_nombre ?? "");
  const [cuit, setCuit] = useState(initial?.cliente_cuit ?? "");
  const [condIva, setCondIva] = useState(initial?.cliente_cond_iva ?? "");
  const [domicilio, setDomicilio] = useState(initial?.cliente_domicilio ?? "");
  const [localidad, setLocalidad] = useState(initial?.cliente_localidad ?? "");
  const [descuentoPct, setDescuentoPct] = useState<number>(Number(initial?.descuento_pct ?? 0));
  const [observaciones, setObservaciones] = useState(initial?.observaciones ?? "");
  const [condicionPago, setCondicionPago] = useState(initial?.condicion_pago ?? "");
  const [consideraciones, setConsideraciones] = useState(initial?.consideraciones ?? "");
  const [items, setItems] = useState<Item[]>([]);
  const [saving, setSaving] = useState(false);
  const [loadingItems, setLoadingItems] = useState(!!initial);
  const [itemsError, setItemsError] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerFilter, setPickerFilter] = useState("");
  const [seleccion, setSeleccion] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try { return JSON.parse(window.localStorage.getItem(FRECUENTES_KEY) ?? "[]") as string[]; } catch { return []; }
  });

  const { data: productos } = useQuery({
    queryKey: ["fema_productos_presupuesto"],
    queryFn: async () => {
      const { data } = await supabase
        .from("fema_productos")
        .select("id,codigo,nombre,categoria,unidad_medida,precio,precio_venta,precio_compra,moneda")
        .order("nombre");
      return (data ?? []) as ProductoServicio[];
    },
  });

  const dolar = useMemo(() => cotizacionOficial(productos ?? []), [productos]);
  const precioPesos = (p: ProductoServicio) => precioEnPesos(p as any, dolar);

  const toggleFrecuente = (id: string) => {
    setSeleccion((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try { window.localStorage.setItem(FRECUENTES_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };

  const frecuentes = useMemo(
    () => (productos ?? []).filter((p) => seleccion.includes(p.id)),
    [productos, seleccion],
  );

  const productosFiltrados = useMemo(() => {
    const q = pickerFilter.trim().toLowerCase();
    const rows = productos ?? [];
    if (!q) return rows;
    return rows.filter((p) => `${p.nombre} ${p.categoria ?? ""}`.toLowerCase().includes(q));
  }, [productos, pickerFilter]);

  useEffect(() => {
    let active = true;
    if (!initial) { setItems([]); setLoadingItems(false); return; }
    setLoadingItems(true);
    (async () => {
      const { data, error } = await supabase.from("fema_presupuesto_items").select("*").eq("presupuesto_id", initial.id).order("orden");
      if (!active) return;
      setLoadingItems(false);
      setItemsError(!!error);
      if (error) { toast.error("No se pudieron cargar los ítems. Volvé al listado e intentá otra vez."); return; }
      const sourceItems = duplicating ? itemsPresupuestoDuplicado(data ?? []) : (data ?? []);
      setItems(sourceItems.map((d: any) => ({
        id: d.id, codigo: d.codigo ?? "", descripcion: d.descripcion, cantidad: Number(d.cantidad),
        precio_unitario: Number(d.precio_unitario), alicuota_iva: Number(d.alicuota_iva), subtotal: Number(d.subtotal),
      })));
    })();
    return () => { active = false; };
  }, [initial, duplicating]);

  const onSelectCliente = (id: string) => {
    setClienteId(id);
    const c = clientes.find((x) => x.id === id);
    if (c) {
      setClienteNombre(c.nombre);
      setCuit(c.cuit ?? "");
      setCondIva(c.condicion_iva ?? "");
      setDomicilio(c.domicilio ?? "");
      setLocalidad(c.localidad ?? "");
    }
  };

  const updateItem = (i: number, patch: Partial<Item>) => {
    setItems((prev) => prev.map((it, idx) => {
      if (idx !== i) return it;
      const merged = { ...it, ...patch };
      merged.subtotal = Number(merged.cantidad || 0) * Number(merged.precio_unitario || 0);
      return merged;
    }));
  };
  const addItem = (it?: Partial<Item>) => setItems((prev) => [...prev, { ...EMPTY_ITEM, ...(it ?? {}) }]);
  const removeItem = (i: number) => setItems((prev) => prev.filter((_, idx) => idx !== i));

  const subtotal = items.reduce((a, b) => a + (b.subtotal || 0), 0);
  const bruto = items.filter((i) => i.subtotal >= 0).reduce((a, b) => a + b.subtotal, 0);
  const deducciones = items.filter((i) => i.subtotal < 0).reduce((a, b) => a + b.subtotal, 0);
  const descuentoMonto = subtotal * (Number(descuentoPct || 0) / 100);
  const neto = subtotal - descuentoMonto;
  const iva21 = items.filter((i) => Number(i.alicuota_iva) === 21).reduce((a, b) => a + b.subtotal, 0) * (1 - descuentoPct / 100) * 0.21;
  const iva105 = items.filter((i) => Number(i.alicuota_iva) === 10.5).reduce((a, b) => a + b.subtotal, 0) * (1 - descuentoPct / 100) * 0.105;
  const total = neto + iva21 + iva105;

  const save = async (downloadPdf = false) => {
    if (saving || loadingItems || itemsError) return;
    if (!clienteNombre.trim()) { toast.error("Indicá el cliente"); return; }
    if (items.length === 0) { toast.error("Agregá al menos un ítem"); return; }
    setSaving(true);
    const payload = {
      user_id: userId, numero, fecha, fecha_vencimiento: fechaVto, anio: year,
      estado, cliente_id: clienteId || null, cliente_nombre: clienteNombre, cliente_cuit: cuit,
      cliente_domicilio: domicilio, cliente_localidad: localidad, cliente_cond_iva: condIva,
      descripcion: items.map((i) => i.descripcion).join(" · ").slice(0, 200),
      descuento_pct: descuentoPct, descuento_monto: descuentoMonto,
      neto, iva_21: iva21, iva_105: iva105, total,
      observaciones, condicion_pago: condicionPago, consideraciones,
    };

    const mensajeError = (m: string) =>
      /jwt|token/i.test(m)
        ? "Tu sesión había expirado. Volvé a iniciar sesión e intentá guardar de nuevo."
        : m;

    let presupuestoId = duplicating ? undefined : initial?.id;
    if (initial && !duplicating) {
      const { error } = await conSesion(() =>
        supabase.from("fema_presupuestos").update(payload).eq("id", initial.id));
      if (error) { toast.error(mensajeError(error.message)); setSaving(false); return; }
      await conSesion(() =>
        supabase.from("fema_presupuesto_items").delete().eq("presupuesto_id", initial.id));
    } else {
      const { data, error } = await conSesion(() =>
        supabase.from("fema_presupuestos").insert(payload).select("id").single());
      if (error || !data) { toast.error(mensajeError(error?.message ?? "Error")); setSaving(false); return; }
      presupuestoId = data.id;
    }

    const itemsPayload = items.map((it, idx) => ({
      user_id: userId, presupuesto_id: presupuestoId!, codigo: it.codigo || null,
      descripcion: it.descripcion, cantidad: it.cantidad, precio_unitario: it.precio_unitario,
      alicuota_iva: it.alicuota_iva, subtotal: it.subtotal, orden: idx,
    }));
    if (itemsPayload.length > 0) {
      const { error } = await conSesion(() =>
        supabase.from("fema_presupuesto_items").insert(itemsPayload));
      if (error) { toast.error(mensajeError(error.message)); setSaving(false); return; }
    }

    toast.success("Presupuesto guardado");
    if (downloadPdf && presupuestoId) {
      try { await descargarPresupuesto(presupuestoId); }
      catch { toast.error("El presupuesto quedó guardado, pero no se pudo descargar. Usá Descargar PDF en el listado."); }
    }
    setSaving(false);
    onSaved();
  };

  const printPreview = () => window.print();

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_360px]">
      <div className="space-y-4 print:hidden">
        {/* Datos del presupuesto */}
        <Card>
          <CardHeader><CardTitle className="text-base">Datos del presupuesto</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Field label="N° Presupuesto"><Input value={numero} onChange={(e) => setNumero(e.target.value)} /></Field>
            <Field label="Fecha"><Input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} /></Field>
            <Field label="Fecha Vto."><Input type="date" value={fechaVto} onChange={(e) => setFechaVto(e.target.value)} /></Field>
            <Field label="Estado">
              <Select value={estado} onValueChange={(v) => setEstado(v as Estado)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{ESTADOS.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Cliente">
              <Select value={clienteId || "__none__"} onValueChange={(v) => v === "__none__" ? setClienteId("") : onSelectCliente(v)}>
                <SelectTrigger><SelectValue placeholder="— Seleccionar cliente registrado —" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">— Sin cliente registrado —</SelectItem>
                  {clientes.map((c) => <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="O escribí el nombre del cliente">
              <Input value={clienteNombre} onChange={(e) => setClienteNombre(e.target.value)} placeholder="Nombre del cliente" />
            </Field>
            <Field label="CUIT"><Input value={cuit} onChange={(e) => setCuit(e.target.value)} /></Field>
            <Field label="Cond. IVA"><Input value={condIva} onChange={(e) => setCondIva(e.target.value)} /></Field>
            <Field label="Domicilio"><Input value={domicilio} onChange={(e) => setDomicilio(e.target.value)} /></Field>
            <Field label="Localidad"><Input value={localidad} onChange={(e) => setLocalidad(e.target.value)} /></Field>
          </CardContent>
        </Card>

        {/* Items */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Ítems del presupuesto</CardTitle>
            <div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => addItem()}><Plus className="mr-1.5 h-4 w-4" /> Agregar ítem</Button>
            <Button size="sm" variant="outline" onClick={() => addItem({ descripcion: "Descuento: ", precio_unitario: -0.01 })}>− Agregar descuento</Button></div>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-28">Tipo</TableHead>
                    <TableHead className="w-24">Cód.</TableHead>
                    <TableHead>Descripción</TableHead>
                    <TableHead className="w-28 text-right">Cant.</TableHead>
                    <TableHead className="w-36 text-right">P. Unit.</TableHead>
                    <TableHead className="w-24 text-right">IVA %</TableHead>
                    <TableHead className="w-32 text-right">Total</TableHead>
                    <TableHead className="w-10" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.length === 0 ? (
                    <TableRow><TableCell colSpan={8} className="py-6 text-center text-sm text-muted-foreground">
                      Agregá ítems con los botones de abajo o con "+ Agregar ítem"
                    </TableCell></TableRow>
                  ) : items.map((it, i) => (
                    <TableRow key={i} className={it.precio_unitario < 0 ? "bg-destructive/5" : ""}>
                      <TableCell>
                        <Select value={it.precio_unitario < 0 ? "desc" : "serv"} onValueChange={(v) => {
                          const abs = Math.abs(Number(it.precio_unitario || 0));
                          updateItem(i, { precio_unitario: v === "desc" ? -abs : abs });
                        }}>
                          <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="serv">+ Servicio</SelectItem>
                            <SelectItem value="desc">− Descuento</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell><Input className="h-8" value={it.codigo} onChange={(e) => updateItem(i, { codigo: e.target.value })} /></TableCell>
                      <TableCell><Input className="h-8" value={it.descripcion} onChange={(e) => updateItem(i, { descripcion: e.target.value })} /></TableCell>
                      <TableCell><Input className="h-8 min-w-[80px] text-right" type="number" step="1" value={it.cantidad} onChange={(e) => updateItem(i, { cantidad: Number(e.target.value) })} /></TableCell>
                      <TableCell><Input className="h-8 min-w-[100px] text-right" type="number" step="0.01" value={Math.abs(it.precio_unitario)} onChange={(e) => { const v = Math.abs(Number(e.target.value)); updateItem(i, { precio_unitario: it.precio_unitario < 0 ? -v : v }); }} /></TableCell>
                      <TableCell>
                        <Select value={String(it.alicuota_iva)} onValueChange={(v) => updateItem(i, { alicuota_iva: Number(v) })}>
                          <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="21">21%</SelectItem>
                            <SelectItem value="10.5">10,5%</SelectItem>
                            <SelectItem value="0">0%</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className={`text-right font-medium ${it.subtotal < 0 ? "text-destructive" : ""}`}>{formatPesos(it.subtotal)}</TableCell>
                      <TableCell><Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => removeItem(i)}><X className="h-4 w-4" /></Button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-xs font-medium uppercase text-muted-foreground">Servicios frecuentes</p>
                <Button size="sm" variant="ghost" onClick={() => setPickerOpen(true)}>
                  <Settings2 className="mr-1.5 h-4 w-4" /> Elegir servicios
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {frecuentes.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Elegí los servicios del módulo Productos que querés tener a mano.
                  </p>
                ) : frecuentes.map((p) => (
                  <Button
                    key={p.id}
                    size="sm"
                    variant="outline"
                    onClick={() => addItem({
                      codigo: p.codigo ?? "",
                      descripcion: p.nombre,
                      precio_unitario: precioPesos(p),
                      alicuota_iva: ivaSugerido(p.nombre),
                      cantidad: 1,
                      subtotal: precioPesos(p),
                    })}
                  >
                    + {p.codigo ? `${p.codigo} · ` : ""}{p.nombre}
                  </Button>
                ))}
              </div>
            </div>

            <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>Servicios frecuentes</DialogTitle>
                </DialogHeader>
                <Input
                  placeholder="Buscar en productos y servicios..."
                  value={pickerFilter}
                  onChange={(e) => setPickerFilter(e.target.value)}
                />
                <div className="max-h-80 space-y-1 overflow-y-auto pr-1">
                  {productosFiltrados.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">No hay productos cargados.</p>
                  ) : productosFiltrados.map((p) => (
                    <label key={p.id} className="flex cursor-pointer items-center gap-3 rounded-md border p-2 text-sm">
                      <Checkbox
                        checked={seleccion.includes(p.id)}
                        onCheckedChange={() => toggleFrecuente(p.id)}
                      />
                      <span className="flex-1">
                        {p.codigo ? <span className="mr-2 font-mono text-xs text-muted-foreground">{p.codigo}</span> : null}
                        {p.nombre}
                        {p.categoria ? <span className="ml-2 text-xs text-muted-foreground">{p.categoria}</span> : null}
                      </span>
                      <span className="text-muted-foreground">
                        {formatPesos(precioPesos(p))}
                        {p.moneda === "USD" ? <span className="ml-1 text-xs">(US$ {precioBase(p).toLocaleString("es-AR")})</span> : null}
                      </span>
                    </label>
                  ))}
                </div>
                <DialogFooter>
                  <Button onClick={() => setPickerOpen(false)}>Listo</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <div className="mt-6 grid grid-cols-1 gap-y-1 text-sm md:grid-cols-[1fr_auto] md:gap-x-8">
              <div className="text-right text-muted-foreground">Servicios / productos:</div>
              <div className="text-right font-medium">{formatPesos(bruto)}</div>
              <div className="text-right text-muted-foreground">Descuentos / entregas:</div>
              <div className="text-right font-medium text-destructive">{formatPesos(deducciones)}</div>
              <div className="text-right text-muted-foreground">T. Neto:</div>
              <div className="text-right font-medium">{formatPesos(subtotal)}</div>
              <div className="text-right text-muted-foreground">% Desc:</div>
              <div className="flex items-center justify-end gap-2">
                <Input className="h-8 w-20 text-right" type="number" step="0.01" value={descuentoPct} onChange={(e) => setDescuentoPct(Number(e.target.value))} />
                <span className="w-24 text-right">{formatPesos(descuentoMonto)}</span>
              </div>
              <div className="text-right text-muted-foreground">IVA 10,5%:</div>
              <div className="text-right">{formatPesos(iva105)}</div>
              <div className="text-right text-muted-foreground">IVA 21%:</div>
              <div className="text-right">{formatPesos(iva21)}</div>
              <div className="text-right font-semibold">TOTAL:</div>
              <div className="text-right text-lg font-bold">{formatPesos(total)}</div>
            </div>
          </CardContent>
        </Card>

        {/* Observaciones */}
        <Card>
          <CardHeader><CardTitle className="text-base">Observaciones y condiciones</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Field label="Observaciones para el cliente">
              <Textarea rows={3} placeholder="Ej: Cracker incluido + inoculante. Traslado HASTA 2km." value={observaciones} onChange={(e) => setObservaciones(e.target.value)} />
            </Field>
            <Field label="Condición de pago">
              <Input placeholder="Ej: 8 valores (e-cheq) Feb-Mar-Abr-May-Jun-Jul-Ago-Sep" value={condicionPago} onChange={(e) => setCondicionPago(e.target.value)} />
            </Field>
            <Field label="Consideraciones adicionales">
              <Textarea rows={2} placeholder="Ej: Superando las 200 ha → 3% desc. pagando en 9 valores e-cheq" value={consideraciones} onChange={(e) => setConsideraciones(e.target.value)} />
            </Field>
          </CardContent>
        </Card>
      </div>

      {/* Right: preview + actions */}
      <div className="space-y-3 print:hidden">
        <div className="lg:sticky lg:top-4 space-y-3">
          <Card>
            <CardHeader><CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">Vista previa</CardTitle></CardHeader>
            <CardContent>
              <div className="scale-[0.82] origin-top-left -mb-16 w-[120%]">
                <PresupuestoPDF data={{
                  numero, fecha, fechaVto, clienteNombre, cuit, condIva, domicilio, localidad,
                  items, observaciones, condicionPago, consideraciones,
                  descuentoPct, descuentoMonto, neto, iva21, iva105, total, subtotal,
                }} />
              </div>
            </CardContent>
          </Card>
          <Button className="w-full" onClick={() => save()} disabled={saving || loadingItems || itemsError}>
            <FileText className="mr-1.5 h-4 w-4" /> {saving ? "Guardando..." : "Guardar presupuesto"}
          </Button>
          <Button className="w-full" variant="outline" onClick={() => save(true)} disabled={saving || loadingItems || itemsError}>
            <FileDown className="mr-1.5 h-4 w-4" />{loadingItems ? "Cargando ítems..." : saving ? "Guardando..." : "Guardar y descargar PDF"}
          </Button>
          <Button className="w-full" variant="secondary" onClick={printPreview}>
            <Printer className="mr-1.5 h-4 w-4" /> Imprimir / PDF
          </Button>
        </div>
      </div>

      {/* Hidden printable */}
      <div className="hidden print:block print:fixed print:inset-0 print:bg-white print:text-black">
        <PresupuestoPDF data={{
          numero, fecha, fechaVto, clienteNombre, cuit, condIva, domicilio, localidad,
          items, observaciones, condicionPago, consideraciones,
          descuentoPct, descuentoMonto, neto, iva21, iva105, total, subtotal,
        }} />
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs uppercase tracking-wide text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

// ============ Printable PDF layout ============

type PdfData = {
  numero: string; fecha: string; fechaVto: string;
  clienteNombre: string; cuit: string; condIva: string; domicilio: string; localidad: string;
  items: Item[];
  observaciones: string; condicionPago: string; consideraciones: string;
  descuentoPct: number; descuentoMonto: number; subtotal: number; neto: number;
  iva21: number; iva105: number; total: number;
};

function PresupuestoPDF({ data }: { data: PdfData }) {
  return (
    <div className="relative bg-white p-6 text-[11px] text-black flex flex-col" style={{ minHeight: "273mm" }}>
      <FemaWatermark />
      <div className="relative z-10 flex flex-col flex-1">
        <FemaDocHeader
          title="PRESUPUESTO"
          meta={[
            { label: "Nº:", value: data.numero || "—" },
            { label: "Fecha:", value: data.fecha ? formatFecha(data.fecha) : "—" },
            { label: "Fecha Vto:", value: data.fechaVto ? formatFecha(data.fechaVto) : "—" },
          ]}
        />
        <FemaClientBox
          rows={[
            { label: "Cliente:", value: data.clienteNombre },
            { label: "CUIT:", value: data.cuit },
            { label: "Domicilio:", value: data.domicilio },
            { label: "Cond. IVA:", value: data.condIva },
            { label: "Localidad:", value: data.localidad },
            { label: "", value: "" },
          ]}
        />
        <table className="mt-3 w-full border-collapse text-[10.5px]">
          <thead>
            <tr>
              <th className="border-y-2 border-black px-2 py-1 text-left">Código</th>
              <th className="border-y-2 border-black px-2 py-1 text-left">Descripción</th>
              <th className="border-y-2 border-black px-2 py-1 text-right">Cant.</th>
              <th className="border-y-2 border-black px-2 py-1 text-right">Pcio. Unit.</th>
              <th className="border-y-2 border-black px-2 py-1 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {data.items.length === 0 ? (
              <tr><td colSpan={5} className="px-2 py-3 text-center text-gray-500">Sin ítems</td></tr>
            ) : data.items.map((it, i) => (
              <tr key={i} className={`border-b border-gray-300 ${it.subtotal < 0 ? "italic" : ""}`}>
                <td className="px-2 py-1">{it.codigo}</td>
                <td className="px-2 py-1">{it.subtotal < 0 ? "(−) " : ""}{it.descripcion}</td>
                <td className="px-2 py-1 text-right">{it.cantidad}</td>
                <td className="px-2 py-1 text-right">{formatPesos(it.precio_unitario)}</td>
                <td className="px-2 py-1 text-right">{formatPesos(it.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex-1" />
        <div className="mt-4 grid grid-cols-[1fr_260px] gap-3">
          <div className="border-2 border-black p-2 text-[10.5px]">
            <div className="italic font-bold underline">OBSERVACIONES:</div>
            <div className="whitespace-pre-wrap mt-1">{data.observaciones || "—"}</div>
            {data.condicionPago && <div className="mt-1">{data.condicionPago}</div>}
            {data.consideraciones && <div className="mt-1">{data.consideraciones}</div>}
          </div>
          <div className="text-[10.5px]">
            <Row k="Servicios:" v={formatPesos(data.items.filter((x) => x.subtotal >= 0).reduce((a, b) => a + b.subtotal, 0))} />
            <Row k="Desc./entregas:" v={formatPesos(data.items.filter((x) => x.subtotal < 0).reduce((a, b) => a + b.subtotal, 0))} />
            <Row k="% Desc:" v={`${data.descuentoPct.toFixed(2)} %`} />
            <Row k="Descuento:" v={formatPesos(data.descuentoMonto)} />
            <Row k="T. Neto:" v={formatPesos(data.neto)} />
            <Row k="I.V.A. 21%:" v={formatPesos(data.iva21)} />
            <Row k="I.V.A. 10,5%:" v={formatPesos(data.iva105)} />
            <div className="flex justify-between border-t border-black px-2 py-1.5 font-bold text-[13px]">
              <span>Total</span><span>{formatPesos(data.total)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between border-b border-gray-300 px-2 py-0.5"><span className="font-semibold">{k}</span><span>{v}</span></div>;
}

// ============ Print existing record ============

async function descargarPresupuesto(id: string) {
  const [{ data: p, error: pError }, { data: its, error: itemsError }] = await Promise.all([
    supabase.from("fema_presupuestos").select("*").eq("id", id).single(),
    supabase.from("fema_presupuesto_items").select("*").eq("presupuesto_id", id).order("orden"),
  ]);
  if (pError || itemsError || !p) throw new Error("No se pudo cargar el presupuesto");
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0";
  frame.setAttribute("sandbox", "allow-same-origin");
  try {
    const ready = new Promise<void>((resolve) => { frame.onload = () => resolve(); });
    frame.srcdoc = DOMPurify.sanitize(renderPrintHTML(p as Presupuesto, its ?? []), { WHOLE_DOCUMENT: true, ADD_TAGS: ["style", "meta", "title"] });
    document.body.appendChild(frame);
    await ready;
    const doc = frame.contentDocument;
    const root = doc?.querySelector<HTMLElement>(".fema-page");
    if (!doc || !root) throw new Error("No se pudo preparar el PDF");
    // html2pdf clones the root into the main document, not the iframe head.
    // Keep document styles inside the cloned tree and leave room for A4 rounding.
    const printStyle = doc.createElement("style");
    printStyle.textContent = `${femaPrintCSS}\n.fema-page, .fema-content { min-height: 270mm; }`;
    root.prepend(printStyle);
    await Promise.all(Array.from(doc.images).map((image) => image.decode().catch(() => {})));
    await doc.fonts.ready;
    const html2pdf = (await import("html2pdf.js")).default;
    const cliente = (p.cliente_nombre ?? "cliente").replace(/[^\p{L}\p{N}]+/gu, "_");
    await html2pdf().set(femaPdfOptions(`Presupuesto_${p.numero ?? "nuevo"}_${cliente}.pdf`, ".fema-page", 12)).from(root).save();
  } finally { frame.remove(); }
}

async function printPresupuesto(id: string) {
  const { data: p } = await supabase.from("fema_presupuestos").select("*").eq("id", id).single();
  const { data: its } = await supabase.from("fema_presupuesto_items").select("*").eq("presupuesto_id", id).order("orden");
  if (!p) return;
  const items = (its ?? []) as any[];
  const html = renderPrintHTML(p as Presupuesto, items);
  const w = window.open("", "_blank", "width=900,height=1000");
  if (!w) { toast.error("Bloqueado por el navegador"); return; }
  writePrintHTML(w, html);
  setTimeout(() => { w.focus(); w.print(); }, 250);
}

function renderPrintHTML(p: Presupuesto, items: any[]) {
  const fmt = (n: number) => formatPesos(n);
  const fdate = (d: string | null) => d ? formatFecha(d) : "—";
  const logo = absoluteAssetUrl(femaLogoUrl);
  const wm = absoluteAssetUrl(femaWatermarkUrl);
  const rowsHTML = items.length === 0
    ? `<tr><td colspan="5" style="text-align:center;color:#888;padding:12px">Sin ítems</td></tr>`
    : items.map((i) => `<tr${Number(i.subtotal) < 0 ? ' style="font-style:italic;color:#a00"' : ""}>
        <td>${i.codigo ?? ""}</td>
        <td>${Number(i.subtotal) < 0 ? "(−) " : ""}${i.descripcion ?? ""}</td>
        <td class="right">${i.cantidad}</td>
        <td class="right">${fmt(Number(i.precio_unitario))}</td>
        <td class="right">${fmt(Number(i.subtotal))}</td>
      </tr>`).join("");
  const obs = [(p.observaciones ?? "").trim(), (p.condicion_pago ?? "").trim(), (p.consideraciones ?? "").trim()]
    .filter(Boolean).join("\n").replace(/\n/g, "<br>") || "—";
  return `<!doctype html><html><head><meta charset="utf-8"><title>${p.numero ?? "Presupuesto"}</title>
<style>${femaPrintCSS}</style></head><body>
<div class="fema-page">
  ${femaWatermarkHTML(wm)}
  <div class="fema-content">
    ${femaHeaderHTML("PRESUPUESTO", [
      { label: "Nº:", value: p.numero ?? "—" },
      { label: "Fecha:", value: fdate(p.fecha) },
      { label: "Fecha Vto:", value: fdate(p.fecha_vencimiento) },
    ], logo)}
    ${femaClientHTML([
      { label: "Cliente:", value: p.cliente_nombre ?? "" },
      { label: "CUIT:", value: p.cliente_cuit ?? "" },
      { label: "Domicilio:", value: p.cliente_domicilio ?? "" },
      { label: "Cond. IVA:", value: p.cliente_cond_iva ?? "" },
      { label: "Localidad:", value: p.cliente_localidad ?? "" },
      { label: "", value: "" },
    ])}
    <table class="fema">
      <thead><tr>
        <th>Código</th><th>Descripción</th>
        <th class="right">Cant.</th><th class="right">Pcio. Unit.</th><th class="right">Total</th>
      </tr></thead>
      <tbody>${rowsHTML}</tbody>
    </table>
    <div class="fema-spacer"></div>
    <div class="fema-bottom">
      <div class="fema-obs">
        <div class="t">OBSERVACIONES:</div>
        ${obs}
      </div>
      <div class="fema-tot">
        <div class="row"><span>Servicios:</span><span>${fmt(items.filter((x) => Number(x.subtotal) >= 0).reduce((a, b) => a + Number(b.subtotal), 0))}</span></div>
        <div class="row"><span>Desc./entregas:</span><span>${fmt(items.filter((x) => Number(x.subtotal) < 0).reduce((a, b) => a + Number(b.subtotal), 0))}</span></div>
        <div class="row"><span>% Desc:</span><span>${Number(p.descuento_pct ?? 0).toFixed(2)} %</span></div>
        <div class="row"><span>Descuento:</span><span>${fmt(Number(p.descuento_monto ?? 0))}</span></div>
        <div class="row"><span>T. Neto:</span><span>${fmt(Number(p.neto ?? 0))}</span></div>
        <div class="row"><span>I.V.A. 21%:</span><span>${fmt(Number(p.iva_21 ?? 0))}</span></div>
        <div class="row"><span>I.V.A. 10,5%:</span><span>${fmt(Number(p.iva_105 ?? 0))}</span></div>
        <div class="row total"><span>Total</span><span>${fmt(Number(p.total ?? 0))}</span></div>
      </div>
    </div>
  </div>
</div>
</body></html>`;
}
