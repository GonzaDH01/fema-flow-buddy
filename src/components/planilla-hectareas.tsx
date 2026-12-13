import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Lock, LockOpen } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth-context';
import { cantidadHectareas, puedeConfirmarHectareas } from '@/lib/planilla-hectareas';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/** Confirmation and all participant earnings commit together; never creates cash payments. */
export function PlanillaHectareas({ planilla }: { planilla: { id: string; hectareas: number | null; hectareas_confirmadas_at: string | null } }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [cantidad, setCantidad] = useState(String(planilla.hectareas ?? ''));
  const ocupado = useRef(false);
  const cerrada = !!planilla.hectareas_confirmadas_at;
  const autorizado = puedeConfirmarHectareas(user?.id);
  useEffect(() => { setCantidad(String(planilla.hectareas ?? '')); }, [planilla.hectareas]);
  const guardar = useMutation({
    mutationFn: async ({ confirmar }: { confirmar: boolean }) => {
      const hectareas = cantidadHectareas(cantidad);
      if (confirmar && (!autorizado || hectareas === null || hectareas <= 0)) throw new Error('Solo Franco puede confirmar una cantidad positiva de hectáreas.');
      const { data, error } = await supabase.from('fema_planillas_bolsero').update({
        hectareas,
        ...(confirmar ? { hectareas_confirmadas_at: new Date().toISOString(), hectareas_confirmadas_por: user!.id } : {}),
      }).eq('id', planilla.id).is('hectareas_confirmadas_at', null).select('id').single();
      if (error) throw new Error(error.message);
      if (!data) throw new Error('La planilla cambió; vuelva a cargarla antes de guardar.');
    },
    onSuccess: async (_, { confirmar }) => {
      await Promise.all(['fema_planillas', 'fema_planillas_bolsero', 'fema_planillas_facturas', 'fema_liquidacion_ha'].map(key => qc.invalidateQueries({ queryKey: [key] })));
      if (confirmar) toast.success('Hectáreas confirmadas y acreditadas a los participantes de FEMA.');
    },
    onError: (error) => toast.error(error.message),
    onSettled: () => { ocupado.current = false; },
  });
  const enviar = (confirmar: boolean) => {
    if (cerrada || ocupado.current) return;
    if (!confirmar && cantidad === String(planilla.hectareas ?? '')) return;
    ocupado.current = true;
    guardar.mutate({ confirmar });
  };
  return <div className="flex items-center justify-end gap-1">
    <Input aria-label={`Hectáreas de planilla ${planilla.id}`} inputMode="decimal" className="h-8 w-24 text-right" value={cantidad}
      disabled={cerrada || guardar.isPending} onChange={e => setCantidad(e.target.value)} onBlur={() => enviar(false)}
      onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
    <Button size="icon" variant="ghost" className="h-8 w-8 shrink-0" aria-label={cerrada ? 'Hectáreas confirmadas' : 'Confirmar hectáreas'}
      title={cerrada ? 'Hectáreas e importes históricos confirmados' : autorizado ? 'Confirmar y acreditar a todos los participantes de FEMA' : 'Solo Franco Lione puede cerrar el candado'}
      disabled={cerrada || !autorizado || guardar.isPending} onMouseDown={e => e.preventDefault()} onClick={() => enviar(true)}>
      {cerrada ? <Lock className="size-4 text-empleado-favor" /> : <LockOpen className="size-4" />}
    </Button>
  </div>;
}
