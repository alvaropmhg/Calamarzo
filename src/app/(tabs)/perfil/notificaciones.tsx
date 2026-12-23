import type { Metadata } from 'expo-router/server';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAviso } from '@/components/aviso';
import { Boton } from '@/components/boton';
import { Cargando } from '@/components/estado';
import { Guardar } from '@/components/guardar';
import { Icono } from '@/components/icono';
import { Interruptor } from '@/components/interruptor';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { PonerEnMovil } from '@/components/poner-en-movil';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Radio, Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { useEstadoNotificaciones } from '@/hooks/use-notificaciones';
import { useTheme } from '@/hooks/use-theme';
import { mensajeDeError } from '@/lib/errores';
import {
  activar,
  AJUSTES_DE_SERIE,
  desactivar,
  enviarPrueba,
  pedirAjustesNotificaciones,
  type AjustesNotificaciones,
} from '@/lib/notificaciones';
import { useFormaDeInstalar } from '@/lib/pantalla-inicio';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Notificaciones | Última Ronda' };
}

export default function NotificacionesScreen() {
  const { estado, mirar } = useEstadoNotificaciones();
  const forma = useFormaDeInstalar();
  if (!estado) {
    return (
      <Pantalla estrecha>
        <Cargando />
      </Pantalla>
    );
  }
  if (estado === 'imposible' && forma === 'iphone') {
    return (
      <Pantalla estrecha>
        <Tarjeta titulo="Antes, ponla en tu inicio">
          <ThemedText themeColor="textSecondary">
            El iPhone solo deja enviar notificaciones a las webs que tienes en la pantalla de
            inicio. Sigue estos pasos, ábrela desde su icono, entra con tu cuenta y vuelve aquí para
            activarlas.
          </ThemedText>
        </Tarjeta>
        <PonerEnMovil sitio="notificaciones" />
      </Pantalla>
    );
  }
  return (
    <Pantalla estrecha>
      <EnEsteDispositivo estado={estado} mirar={mirar} />
      {estado === 'encendidas' && <QueRecibir />}
    </Pantalla>
  );
}

function EnEsteDispositivo({ estado, mirar }: ReturnType<typeof useEstadoNotificaciones>) {
  const theme = useTheme();
  const avisar = useAviso();
  const { sesion } = useSesion();
  const usuarioId = sesion?.user.id ?? '';
  const [haciendo, setHaciendo] = useState<'cambiar' | 'probar' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function hacer(que: 'cambiar' | 'probar', accion: () => Promise<string | null>) {
    setHaciendo(que);
    setError(null);
    const fallo = await accion().catch(() => 'Algo ha fallado. Prueba otra vez.');
    await mirar();
    setHaciendo(null);
    setError(fallo);
    return !fallo;
  }

  async function probar() {
    if (await hacer('probar', enviarPrueba)) {
      avisar('Enviada. Llegará en unos segundos.');
    }
  }

  async function volverAMirar() {
    setError(null);
    await mirar();
  }

  if (estado === 'imposible') {
    return (
      <Tarjeta titulo="Aquí no se pueden activar">
        <ThemedText themeColor="textSecondary">
          Este navegador no las permite. En Android, abre la web en Chrome. En el iPhone, hace falta
          iOS 16.4 o posterior. Mientras tanto, lo tienes todo en Avisos.
        </ThemedText>
      </Tarjeta>
    );
  }
  if (estado === 'bloqueadas') {
    return (
      <Tarjeta titulo="Están bloqueadas">
        <ThemedText themeColor="textSecondary">
          Alguna vez se dijo que no en este dispositivo. Para recibirlas, permite las notificaciones
          de Última Ronda en los ajustes del móvil o del navegador y vuelve a esta pantalla.
        </ThemedText>
        <Boton titulo="Ya las he permitido" tipo="secundario" onPress={volverAMirar} />
      </Tarjeta>
    );
  }
  const encendidas = estado === 'encendidas';
  return (
    <Tarjeta>
      <View style={styles.fila}>
        <View style={[styles.icono, { backgroundColor: theme.primarySoft }]}>
          <Icono nombre={encendidas ? 'listo' : 'campana'} color="accent" />
        </View>
        <View style={styles.textos}>
          <ThemedText type="heading" role="heading" aria-level={2}>
            {encendidas ? 'Activadas aquí' : 'Que no se te pase'}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {encendidas
              ? 'Las recibes en este dispositivo, aunque la web esté cerrada.'
              : 'Te avisamos en este dispositivo, aunque la web esté cerrada, si te queda un día para elegir, cuando se sabe si sigues y si te escriben en el chat. Vienen todas encendidas y puedes apagar las que no quieras.'}
          </ThemedText>
        </View>
      </View>
      <MensajeError>{error}</MensajeError>
      {encendidas ? (
        <>
          <Boton
            titulo="Enviar una de prueba"
            icono="campana"
            tipo="secundario"
            cargando={haciendo === 'probar'}
            disabled={haciendo !== null}
            onPress={probar}
          />
          <Boton
            titulo="Desactivar en este dispositivo"
            tipo="secundario"
            cargando={haciendo === 'cambiar'}
            disabled={haciendo !== null}
            onPress={() => hacer('cambiar', desactivar)}
          />
        </>
      ) : (
        <Boton
          titulo="Activar notificaciones"
          icono="campana"
          cargando={haciendo === 'cambiar'}
          onPress={() => hacer('cambiar', () => activar(usuarioId))}
        />
      )}
    </Tarjeta>
  );
}

function QueRecibir() {
  const avisar = useAviso();
  const { sesion } = useSesion();
  const {
    datos,
    error: errorAjustes,
    recargar,
  } = useConsulta(pedirAjustesNotificaciones, 'ajustes-notificaciones');
  // Lo que se ha tocado y aún no se ha guardado.
  const [cambios, setCambios] = useState<Partial<AjustesNotificaciones>>({});
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const guardados = datos ?? AJUSTES_DE_SERIE;
  const ajustes = { ...guardados, ...cambios };
  const hayCambios = (Object.keys(cambios) as (keyof AjustesNotificaciones)[]).some(
    (cual) => cambios[cual] !== guardados[cual]
  );
  const cambiar = (cual: keyof AjustesNotificaciones) => (valor: boolean) =>
    setCambios((antes) => ({ ...antes, [cual]: valor }));

  async function guardar() {
    setGuardando(true);
    const { error: fallo } = await supabase
      .from('ajustes_notificaciones')
      .upsert({ usuario_id: sesion?.user.id ?? '', ...ajustes });
    setGuardando(false);
    setError(fallo ? mensajeDeError(fallo) : null);
    if (!fallo) {
      recargar();
      avisar('Cambios guardados');
    }
  }

  return (
    <>
      <Tarjeta titulo="Qué quieres recibir">
        <Interruptor
          etiqueta="Recordatorios"
          ayuda="Cuando empieza un juego y cuando te queda un día y aún no has elegido."
          value={ajustes.recordatorios}
          onValueChange={cambiar('recordatorios')}
        />
        <Interruptor
          etiqueta="Resultados"
          ayuda="Si sigues, si caes o si ganas."
          value={ajustes.resultados}
          onValueChange={cambiar('resultados')}
        />
        <Interruptor
          etiqueta="Chat"
          ayuda="Los mensajes de tus grupos, juntos en una por grupo. Se ve el último."
          value={ajustes.chat}
          onValueChange={cambiar('chat')}
        />
        <ThemedText type="small" themeColor="textSecondary">
          Vale para todos tus dispositivos.
        </ThemedText>
      </Tarjeta>
      <Guardar
        hayCambios={hayCambios}
        guardando={guardando}
        error={error ?? errorAjustes}
        onGuardar={guardar}
      />
    </>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three - Spacing.one },
  icono: {
    width: 44,
    height: 44,
    borderRadius: Radio.medio,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textos: { flex: 1 },
});
