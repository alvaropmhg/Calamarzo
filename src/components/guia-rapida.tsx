import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Boton } from '@/components/boton';
import { Cabezal } from '@/components/cabezal';
import { Camiseta } from '@/components/camiseta';
import { Icono } from '@/components/icono';
import { TarjetaRoja } from '@/components/tarjeta-arbitro';
import { ThemedText } from '@/components/themed-text';
import { CALAMAR_ASOMA, Radio, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { juegoEnMarcha, textoVidas, type Grupo } from '@/lib/grupos';

/** Un equipo cualquiera, para el dibujo. */
const EQUIPO = 90;

function textoEmpate(vale: boolean | undefined) {
  if (vale === undefined) {
    return 'Si gana, sigues. Si el empate también vale, se decide al empezar el juego.';
  }
  return vale ? 'Sigues si gana o empata.' : 'Sigues solo si gana.';
}

function textoVuelta(vidas: number) {
  if (vidas === 0) {
    return 'Quedas fuera hasta el próximo juego del grupo.';
  }
  const veces = vidas === 1 ? 'una vez' : `hasta ${vidas} veces`;
  return `Con ${textoVidas(vidas)} puedes volver ${veces}, antes de que cierre la jornada siguiente.`;
}

type GuiaRapidaProps = {
  grupo: Grupo;
  /** Ha salido sola: dice dónde encontrarla después. */
  primeraVez?: boolean;
  onCerrar: () => void;
};

/** Cómo se juega, con las reglas de este grupo. */
export function GuiaRapida({ grupo, primeraVez, onCerrar }: GuiaRapidaProps) {
  const theme = useTheme();
  const juego = juegoEnMarcha(grupo);
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onCerrar}>
      <View style={styles.pantalla}>
        <Pressable
          aria-hidden
          tabIndex={-1}
          style={[StyleSheet.absoluteFill, styles.fondo]}
          onPress={onCerrar}
        />
        <View style={[styles.caja, { backgroundColor: theme.backgroundElement }]}>
          <ScrollView style={styles.lista}>
            <Cabezal titulo="Así se juega" nivel={2}>
              <ThemedText>Gana quien aguante más jornadas.</ThemedText>
            </Cabezal>
            <View style={styles.pasos}>
              <Paso
                dibujo={<Camiseta equipoId={EQUIPO} lado={44} />}
                titulo="Elige un equipo cada jornada"
                texto={textoEmpate(juego?.permite_empate)}
              />
              <Paso
                dibujo={
                  <View style={styles.gastado}>
                    <Camiseta equipoId={EQUIPO} lado={44} />
                  </View>
                }
                titulo="No puedes repetir equipo"
                texto="Cada uno vale una sola vez por juego."
              />
              <Paso
                dibujo={<Icono nombre="reloj" lado={36} color="accent" />}
                titulo="Hazlo antes de la hora límite"
                texto="Es cuando empieza el primer partido. Hasta entonces puedes cambiar."
              />
              <Paso
                dibujo={<TarjetaRoja alto={38} />}
                titulo="Si fallas o no eliges, caes"
                texto={textoVuelta(juego?.vidas ?? grupo.vidas)}
              />
            </View>
          </ScrollView>
          {/* Fuera de la lista, para que se vea también en móviles pequeños. */}
          <View style={[styles.pie, { borderColor: theme.border }]}>
            <Boton titulo="Entendido" onPress={onCerrar} />
            {primeraVez && (
              <ThemedText type="small" themeColor="textSecondary" style={styles.nota}>
                Puedes volver a verla en la pestaña Grupo.
              </ThemedText>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

function Paso({ dibujo, titulo, texto }: { dibujo: ReactNode; titulo: string; texto: string }) {
  return (
    <View style={styles.paso}>
      <View aria-hidden style={styles.dibujo}>
        {dibujo}
      </View>
      <View style={styles.textos}>
        <ThemedText role="heading" aria-level={3} style={styles.titulo}>
          {titulo}
        </ThemedText>
        <ThemedText themeColor="textSecondary">{texto}</ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.three },
  fondo: { backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  caja: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '100%',
    borderRadius: Radio.grande,
    overflow: 'hidden',
  },
  // Ocupa solo lo que mide su contenido y encoge si no cabe.
  lista: { flexGrow: 0, flexShrink: 1 },
  pasos: {
    padding: Spacing.three,
    paddingTop: CALAMAR_ASOMA + Spacing.two,
    gap: Spacing.three,
  },
  paso: { flexDirection: 'row', gap: Spacing.three },
  dibujo: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  gastado: { opacity: 0.3 },
  textos: { flex: 1 },
  titulo: { fontWeight: 700 },
  pie: { padding: Spacing.three, gap: Spacing.two, borderTopWidth: 1 },
  nota: { textAlign: 'center' },
});
