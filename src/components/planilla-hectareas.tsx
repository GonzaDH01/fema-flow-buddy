import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { tarifaHectarea } from '@/lib/empleados-tarifa-ha';
import { formatPesos, formatFecha } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

/** Digital-only confirmation and posting: never sends mail or creates a cash payment. */
export function PlanillaHectareas({ planilla }: { planilla: { id: string; fecha: string; bolsero_empleado_id: string | null; cultivo: string | null; cliente_nombre: string | null } }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [empleado, setEmpleado] = useState(planilla.bolsero_empleado_id ?? '');
  const [categoria, setCategoria] = useState<'maiz_sorgo' | 'pasturas'>(/ma[ií]z|sorgo/i.test(planilla.cultivo ?? '') ? 'maiz_sorgo' : 'pasturas');
  const [ha, setHa] = useState('');
  const [fecha, setFecha] = useState(new Date().toLocaleDateString('en-CA'));
  const [confirmacion, setConfirmacion] = useState('');
  const [guardando, setGuardando] = useState(false);
  const empleados = useQuery({ queryKey: ['fema_empleados_ha'], enabled: open, queryFn: async () => {
    const { data, error } = await supabase.from('fema_empleados').select('id,nombre,valor_hectarea').order('nombre');
    if (error) throw error;
    return data ?? [];
  }});
  const liquidaciones = useQuery({ queryKey: ['fema_liquidacion_ha', 'planillas'], queryFn: async () => {
    const { data, error } = await supabase.from('fema_liquidacion_ha').select('id,planilla_id,empleado_id,fecha,hectareas,valor_ha,importe,categoria,confirmacion_mail').not('planilla_id', 'is', null);
    if (error) throw error;
    return data ?? [];
  }});
  const propias = (liquidaciones.data ?? []).filter(l => l.planilla_id === planilla.id);
  const previa = propias.find(l => l.empleado_id === empleado);
  const seleccionado = empleados.data?.find(e => e.id === empleado);
  const tarifa = tarifaHectarea(Number(seleccionado?.valor_hectarea ?? 0), categoria);
  const hectareas = Number(ha.replace(',', '.'));
  const total = Math.round(hectareas * tarifa * 100) / 100;
  const guardar = async () => {
    if (guardando || previa) return;
    if (!empleado || !fecha || !confirmacion.trim() || !Number.isFinite(hectareas) || hectareas <= 0 || tarifa <= 0) {
      toast.error('Complete empleado, fecha, hectáreas positivas, tarifa en la ficha y referencia del mail de confirmación.');
      return;
    }
    setGuardando(true);
    try {
      const { error } = await supabase.rpc('fema_liquidar_ha_planilla', { _planilla: planilla.id, _empleado: empleado, _hectareas: hectareas, _categoria: categoria, _fecha: fecha, _confirmacion: confirmacion.trim() });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ['fema_liquidacion_ha'] });
      toast.success('Hectáreas liquidadas al Haber con tarifa e importe histórico fijo.');
      setOpen(false);
    } catch (error) { toast.error(error instanceof Error ? error.message : 'No se pudo registrar la liquidación.'); }
    finally { setGuardando(false); }
  };
  return <>
    <Button size="sm" variant="outline" onClick={() => setOpen(true)}>{propias.length ? 'Hectáreas liquidadas' : 'Liquidar hectáreas'}</Button>
    <Dialog open={open} onOpenChange={v => { if (!guardando) setOpen(v); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Hectáreas de planilla bolsero</DialogTitle></DialogHeader>
        <p className="text-sm">{planilla.cliente_nombre ?? 'Planilla'} · {formatFecha(planilla.fecha)} · {planilla.cultivo ?? 'Sin cultivo'}</p>
        <p className="text-xs text-muted-foreground">Solo datos digitales: cargue las hectáreas confirmadas por el dueño por mail. No se extraen del papel ni del OCR. Esta ventana no envía correos.</p>
        {liquidaciones.error || empleados.error ? <p role="alert">No se pudieron cargar las liquidaciones o las tarifas. Cierre y vuelva a intentar.</p> : null}
        <div className="space-y-1.5">
          <Label htmlFor={`ha-empleado-${planilla.id}`}>Empleado a acreditar</Label>
          <Select value={empleado} onValueChange={setEmpleado} disabled={guardando}>
            <SelectTrigger id={`ha-empleado-${planilla.id}`}><SelectValue placeholder="Elegir empleado" /></SelectTrigger>
            <SelectContent>{(empleados.data ?? []).map(e => <SelectItem key={e.id} value={e.id}>{e.nombre}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        {previa ? <div className="rounded-md border p-3 space-y-2">
          <p className="font-semibold">Liquidación histórica fija</p>
          <p>{formatFecha(previa.fecha)} · {previa.hectareas} ha × {formatPesos(previa.valor_ha)} = {formatPesos(previa.importe)}</p>
          <p className="text-sm">{previa.categoria === 'pasturas' ? 'Pasturas / Alfalfa' : 'Maíz / Sorgo'} · {previa.confirmacion_mail}</p>
          <p className="text-xs text-muted-foreground">Ya acreditada en Cuenta Corriente. Cambiar la tarifa del empleado no modifica este importe.</p>
        </div> : <>
          <div className="space-y-1.5">
            <Label htmlFor={`ha-categoria-${planilla.id}`}>Categoría</Label>
            <Select value={categoria} onValueChange={v => setCategoria(v === 'pasturas' ? 'pasturas' : 'maiz_sorgo')} disabled={guardando}>
              <SelectTrigger id={`ha-categoria-${planilla.id}`}><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="maiz_sorgo">Maíz / Sorgo</SelectItem><SelectItem value="pasturas">Pasturas / Alfalfa (50%)</SelectItem></SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label htmlFor={`ha-fecha-${planilla.id}`}>Fecha de liquidación</Label><Input id={`ha-fecha-${planilla.id}`} type="date" value={fecha} onChange={e => setFecha(e.target.value)} disabled={guardando} /></div>
            <div><Label htmlFor={`ha-cantidad-${planilla.id}`}>Hectáreas confirmadas</Label><Input id={`ha-cantidad-${planilla.id}`} type="number" min="0.01" step="0.01" value={ha} onChange={e => setHa(e.target.value)} disabled={guardando} /></div>
          </div>
          <div><Label htmlFor={`ha-mail-${planilla.id}`}>Referencia del mail de confirmación</Label><Input id={`ha-mail-${planilla.id}`} value={confirmacion} onChange={e => setConfirmacion(e.target.value)} placeholder="Remitente, fecha o asunto del mail recibido" disabled={guardando} /></div>
          <p>Tarifa: {formatPesos(tarifa)} / ha · Haber: <strong className="text-empleado-favor">{formatPesos(Number.isFinite(total) ? total : 0)}</strong></p>
          {seleccionado && tarifa <= 0 ? <p className="text-sm text-destructive">Configure la tarifa en Personal → Ficha → Forma de pago.</p> : null}
          <p className="text-xs text-muted-foreground">Al liquidar quedan fijados hectáreas, tarifa e importe. No genera un pago ni un movimiento de caja.</p>
        </>}
        <DialogFooter><Button variant="outline" onClick={() => setOpen(false)} disabled={guardando}>Cerrar</Button>{!previa && <Button onClick={guardar} disabled={guardando || empleados.isPending || liquidaciones.isPending || !!empleados.error || !!liquidaciones.error}>{guardando ? 'Liquidando…' : 'Liquidar al Haber'}</Button>}</DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}