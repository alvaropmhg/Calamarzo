import { useState } from 'react';
import { Image, Modal, Platform, Pressable, ScrollView, StyleSheet } from 'react-native';

import { useAviso } from '@/components/aviso';
import { Boton } from '@/components/boton';
import { MensajeError } from '@/components/mensaje-error';
import { ThemedText } from '@/components/themed-text';
import { Radio, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { crearImagen, type DatosImagen } from '@/lib/imagen-resumen';

type Lista = { archivo: File; url: string; proporcion: number };

/** Botón que prepara la imagen del resumen y la enseña antes de enviarla. Solo en la web. */
export function CompartirResumen({ datos }: { datos: DatosImagen }) {
  const theme = useTheme();
  const avisar = useAviso();
  const [preparando, setPreparando] = useState(false);
  const [imagen, setImagen] = useState<Lista | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (Platform.OS !== 'web') {
    return null;
  }

  // Se prepara antes de enseñar «Compartir»: el iPhone solo deja compartir justo al pulsar.
  async function preparar() {
    setPreparando(true);
    try {
      const archivo = await crearImagen(datos);
      const { width, height } = await createImageBitmap(archivo);
      setImagen({ archivo, url: URL.createObjectURL(archivo), proporcion: width / height });
    } catch {
      avisar('No se ha podido crear la imagen.');
    }
    setPreparando(false);
  }

  function cerrar() {
    if (imagen) {
      URL.revokeObjectURL(imagen.url);
    }
    setImagen(null);
    setError(null);
  }

  async function compartir({ archivo }: Lista) {
    try {
      await navigator.share({ files: [archivo] });
      cerrar();
    } catch (error) {
      // Cerrar el menú sin elegir a nadie no es un fallo.
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setError('No se ha podido compartir. Prueba a descargarla.');
      }
    }
  }

  function descargar({ archivo, url }: Lista) {
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = archivo.name;
    enlace.click();
    cerrar();
    avisar('Imagen descargada');
  }

  const sePuedeCompartir = imagen && navigator.canShare?.({ files: [imagen.archivo] });
  return (
    <>
      <Boton
        titulo="Compartir el resumen"
        icono="compartir"
        cargando={preparando}
        onPress={preparar}
      />
      {imagen && (
        <Modal transparent visible animationType="fade" onRequestClose={cerrar}>
          <ScrollView contentContainerStyle={styles.pantalla} style={styles.fondo}>
            <Pressable aria-hidden tabIndex={-1} style={StyleSheet.absoluteFill} onPress={cerrar} />
            <ScrollView
              style={[styles.caja, { backgroundColor: theme.backgroundElement }]}
              contentContainerStyle={styles.contenido}>
              <ThemedText type="heading" role="heading" aria-level={2}>
                Así se verá
              </ThemedText>
              <Image
                source={{ uri: imagen.url }}
                alt={`Resumen de la jornada ${datos.jornada} de ${datos.grupo}`}
                resizeMode="contain"
                style={[styles.imagen, { aspectRatio: imagen.proporcion }]}
              />
              <MensajeError>{error}</MensajeError>
              {sePuedeCompartir && (
                <Boton titulo="Compartir" icono="compartir" onPress={() => compartir(imagen)} />
              )}
              <Boton
                titulo="Descargar imagen"
                icono="bajar"
                tipo={sePuedeCompartir ? 'secundario' : 'principal'}
                onPress={() => descargar(imagen)}
              />
              <Boton titulo="Cerrar" tipo="secundario" onPress={cerrar} />
            </ScrollView>
          </ScrollView>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  fondo: { backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  pantalla: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.three },
  caja: { width: '100%', maxWidth: 400, flexGrow: 0, borderRadius: Radio.grande },
  contenido: { padding: Spacing.three, gap: Spacing.three - Spacing.one },
  imagen: { width: '100%', maxHeight: 420, borderRadius: Radio.medio },
});
