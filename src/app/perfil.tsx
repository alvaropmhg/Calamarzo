import type { Metadata } from 'expo-router/server';
import { useCallback, useState } from 'react';

import { Boton } from '@/components/boton';
import { EditarFoto } from '@/components/editar-foto';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { useConsulta } from '@/hooks/use-consulta';
import { useFotos } from '@/hooks/use-fotos';
import { mensajeDeError } from '@/lib/errores';
import { porcentajeAcierto } from '@/lib/estadisticas';
import { rutaFoto } from '@/lib/fotos';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Mi perfil | Última Ronda' };
}

const pedirEstadisticas = () => supabase.rpc('mis_estadisticas').single();

export default function PerfilScreen() {
  const { sesion } = useSesion();
  const usuarioId = sesion?.user.id ?? '';
  const pedirPerfil = useCallback(
    () => supabase.from('usuarios').select('nick').eq('id', usuarioId).single(),
    [usuarioId]
  );
  const { datos: perfil } = useConsulta(pedirPerfil);
  const ruta = rutaFoto('usuarios', usuarioId);
  const { fotos, recargar } = useFotos([ruta]);
  const { datos: totales, error } = useConsulta(pedirEstadisticas);
  const [errorSalir, setErrorSalir] = useState<string | null>(null);

  async function cerrarSesion() {
    const { error: fallo } = await supabase.auth.signOut({ scope: 'local' });
    setErrorSalir(fallo ? mensajeDeError(fallo) : null);
  }

  return (
    <Pantalla>
      <ThemedText type="subtitle" role="heading" aria-level={1}>
        {perfil?.nick ?? 'Mi perfil'}
      </ThemedText>
      <ThemedText themeColor="textSecondary">{sesion?.user.email}</ThemedText>
      <EditarFoto
        ruta={ruta}
        uri={fotos[ruta]}
        nombre={perfil?.nick ?? ''}
        que="foto"
        onCambio={recargar}
      />
      <Tarjeta titulo="Mis estadísticas">
        <MensajeError>{error}</MensajeError>
        {totales && (
          <>
            <ThemedText>Juegos terminados: {totales.jugados}</ThemedText>
            <ThemedText>Juegos ganados: {totales.ganados}</ThemedText>
            <ThemedText>Jornadas superadas: {totales.aciertos}</ThemedText>
            <ThemedText>
              Porcentaje de acierto: {porcentajeAcierto(totales.aciertos, totales.fallos)}
            </ThemedText>
          </>
        )}
        <ThemedText type="small" themeColor="textSecondary">
          Cuentan los juegos de los grupos en los que sigues.
        </ThemedText>
      </Tarjeta>
      <MensajeError>{errorSalir}</MensajeError>
      <Boton titulo="Cerrar sesión" secundario onPress={cerrarSesion} />
    </Pantalla>
  );
}
