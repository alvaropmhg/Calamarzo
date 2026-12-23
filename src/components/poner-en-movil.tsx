import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { useAviso } from '@/components/aviso';
import { Boton } from '@/components/boton';
import { Icono, type NombreIcono } from '@/components/icono';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Radio, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { cerrarAyuda, instalar, useAyudaCerrada, useFormaDeInstalar } from '@/lib/pantalla-inicio';

type Paso = { icono: NombreIcono; texto: string };

const AYUDA: Record<'android' | 'iphone', { navegador: string; pasos: Paso[] }> = {
  iphone: {
    navegador: 'Safari',
    pasos: [
      { icono: 'navegador', texto: 'Abre esta web en Safari, el navegador del iPhone.' },
      { icono: 'compartir', texto: 'Toca Compartir. Si no lo ves, está en el menú de Safari.' },
      { icono: 'anadir', texto: 'Baja y toca «Añadir a pantalla de inicio».' },
      { icono: 'listo', texto: 'Deja activado «Abrir como app web» y toca «Añadir».' },
    ],
  },
  android: {
    navegador: 'Chrome',
    pasos: [
      { icono: 'navegador', texto: 'Abre esta web en Chrome.' },
      { icono: 'menu', texto: 'Toca el menú de Chrome, los tres puntos.' },
      {
        icono: 'anadir',
        texto: 'Toca «Añadir a pantalla de inicio» o «Instalar aplicación».',
      },
      { icono: 'listo', texto: 'Confirma y busca el icono en tu móvil.' },
    ],
  },
};

type PonerEnMovilProps = {
  /**
   * En el perfil está siempre, plegada en un botón. En los grupos, solo hasta que se cierra. En las
   * notificaciones no se puede cerrar.
   */
  sitio: 'portada' | 'grupos' | 'perfil' | 'notificaciones';
};

/** Explica cómo añadir la web a la pantalla de inicio del móvil. En un ordenador no sale. */
export function PonerEnMovil({ sitio }: PonerEnMovilProps) {
  const theme = useTheme();
  const avisar = useAviso();
  const forma = useFormaDeInstalar();
  const cerrada = useAyudaCerrada();
  const [abierta, setAbierta] = useState(false);
  if (!forma) {
    return null;
  }
  const fija = sitio === 'notificaciones';
  if (!fija && !abierta && (cerrada || sitio === 'perfil')) {
    return sitio === 'grupos' ? null : (
      <Boton
        titulo="Ponla en tu móvil"
        icono="anadir"
        tipo="secundario"
        onPress={() => setAbierta(true)}
      />
    );
  }
  const ayuda = forma === 'boton' ? null : AYUDA[forma];

  function cerrar() {
    setAbierta(false);
    cerrarAyuda();
    if (sitio === 'grupos') {
      avisar('La tienes siempre en tu perfil');
    }
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      avisar('Enlace copiado');
    } catch {
      avisar('No se ha podido copiar el enlace.');
    }
  }

  return (
    <Tarjeta>
      <View style={styles.fila}>
        <Image source={{ uri: '/iconos/icono-192.png' }} style={styles.logo} alt="" />
        <View style={styles.textos}>
          <ThemedText type="heading" role="heading" aria-level={2}>
            Ponla en tu móvil
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Tendrás su icono y se abrirá como una app.
          </ThemedText>
        </View>
        {!fija && (
          <Boton
            titulo="Cerrar esta ayuda"
            icono="cerrar"
            soloIcono
            tipo="secundario"
            onPress={cerrar}
          />
        )}
      </View>
      {ayuda ? (
        <>
          {ayuda.pasos.map((paso) => (
            <View key={paso.icono} style={styles.fila}>
              <View style={[styles.icono, { backgroundColor: theme.primarySoft }]}>
                <Icono nombre={paso.icono} color="accent" />
              </View>
              <ThemedText style={styles.textos}>{paso.texto}</ThemedText>
            </View>
          ))}
          <ThemedText type="small" themeColor="textSecondary">
            ¿Estás en otro navegador? Copia el enlace y ábrelo en {ayuda.navegador}.
          </ThemedText>
          <Boton titulo="Copiar enlace" icono="copiar" tipo="secundario" onPress={copiar} />
        </>
      ) : (
        <Boton titulo="Instalar" icono="anadir" onPress={instalar} />
      )}
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three - Spacing.one },
  logo: { width: 48, height: 48, borderRadius: Radio.medio },
  icono: {
    width: 40,
    height: 40,
    borderRadius: Radio.medio,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textos: { flex: 1 },
});
