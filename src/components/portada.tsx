import { Link } from 'expo-router';
import type { PropsWithChildren, ReactNode } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Boton } from '@/components/boton';
import { Cesped, Red } from '@/components/campo-de-juego';
import { Camiseta } from '@/components/camiseta';
import { EnlacesLegales } from '@/components/enlaces-legales';
import { PonerEnMovil } from '@/components/poner-en-movil';
import { Superficie, type Fondo } from '@/components/superficie';
import { ThemedText } from '@/components/themed-text';
import { CALAMAR } from '@/components/vidas';
import { Colors, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const JUGADORES = 10;

/** Juego de ejemplo: quién sigue en cada jornada, por su puesto en la fila. */
const RONDAS = [
  { nombre: 'Jornada 1', siguen: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
  { nombre: 'Jornada 2', siguen: [0, 2, 3, 5, 6, 7, 9] },
  { nombre: 'Jornada 3', siguen: [2, 3, 6, 9] },
  { nombre: 'Jornada 4', siguen: [3, 6] },
  { nombre: 'Última ronda', siguen: [6] },
];

const REGLAS = [
  {
    titulo: 'Si tu equipo gana, sigues',
    texto: 'Cada grupo decide si el empate también te mantiene dentro.',
  },
  {
    titulo: 'Si pierde, caes',
    texto: 'Si el grupo juega con vidas, puedes gastar una para volver.',
  },
  {
    titulo: 'Si no eliges a tiempo, también caes',
    texto: 'Cada jornada tiene una hora límite.',
  },
];

/** Equipos de ejemplo, por su id en football-data.org. `usado` es la jornada en que se eligió. */
const EQUIPOS: { id: number; nombre: string; usado?: number }[] = [
  { id: 90, nombre: 'Betis', usado: 1 },
  { id: 77, nombre: 'Athletic' },
  { id: 81, nombre: 'Barcelona' },
  { id: 94, nombre: 'Villarreal', usado: 2 },
  { id: 558, nombre: 'Celta' },
  { id: 87, nombre: 'Rayo' },
  { id: 92, nombre: 'Real Sociedad', usado: 3 },
  { id: 86, nombre: 'Real Madrid' },
  { id: 285, nombre: 'Elche' },
  { id: 79, nombre: 'Osasuna' },
  { id: 78, nombre: 'Atlético' },
  { id: 95, nombre: 'Valencia' },
];

const AJUSTES = [
  { nombre: 'Liga', valor: 'LaLiga, Premier, Serie\u00A0A o Champions' },
  { nombre: 'Empate', valor: 'Sigues o caes' },
  { nombre: 'Vidas', valor: 'Ninguna o hasta 5' },
];

/** Lo que ve quien aún no ha entrado: qué es el juego, cómo se juega y cómo empezar. */
export function Portada() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ backgroundColor: theme.background }} role="main">
      <View style={{ height: insets.top, backgroundColor: Colors.light.ink }} />
      <Franja fondo="oscura" sinMargenAbajo dibujo={<Area />}>
        <View style={[styles.columnas, styles.apertura]}>
          <View style={styles.presentacion} {...marca('presentacion')}>
            <ThemedText
              type="title"
              role="heading"
              aria-level={1}
              style={styles.nombre}
              {...marca('nombre')}>
              Última{'\n'}Ronda
            </ThemedText>
            <ThemedText style={styles.lema}>
              Elige un equipo de fútbol cada jornada. Si gana, sigues. Gana el juego quien aguante
              más que sus amigos.
            </ThemedText>
            <View style={styles.botones}>
              <Link href="/registro" asChild>
                <Boton titulo="Crear cuenta" />
              </Link>
              <Link href="/entrar" asChild>
                <Boton titulo="Ya tengo cuenta" tipo="secundario" />
              </Link>
            </View>
          </View>
          <View style={styles.hueco}>
            <View style={styles.porteria}>
              <Red />
            </View>
            <View aria-hidden style={styles.sombra} />
            <Image
              source={require('@/assets/images/calamar.png')}
              style={styles.calamar}
              resizeMode="contain"
              alt=""
            />
          </View>
        </View>
      </Franja>

      <Franja fondo="campo" dibujo={<Cesped sigueA={ALTO_CESPED} />}>
        <View style={styles.columnas}>
          <View style={styles.columna}>
            <Titulo>Cada jornada quedáis menos</Titulo>
            {REGLAS.map((regla) => (
              <View key={regla.titulo}>
                <ThemedText style={styles.fuerte}>
                  {regla.titulo}
                </ThemedText>
                <ThemedText themeColor="textSecondary">{regla.texto}</ThemedText>
              </View>
            ))}
          </View>
          <View style={[styles.columna, styles.ancha]}>
            {RONDAS.map((ronda) => (
              <Ronda key={ronda.nombre} {...ronda} />
            ))}
            <ThemedText type="small" themeColor="textSecondary">
              Ejemplo de un juego con {JUGADORES} jugadores.
            </ThemedText>
          </View>
        </View>
      </Franja>

      <Franja>
        <View style={[styles.columnas, styles.alReves]}>
          <View style={styles.columna}>
            <Titulo>Cada equipo, una sola vez</Titulo>
            <ThemedText themeColor="textSecondary">
              El equipo que eliges queda gastado hasta que acaba el juego. Si usas a los mejores al
              principio, no los tendrás para el final.
            </ThemedText>
          </View>
          <View style={[styles.columna, styles.ancha]}>
            <View role="list" style={styles.equipos}>
              {EQUIPOS.map(({ id, nombre, usado }) => (
                <View key={id} role="listitem" style={styles.equipo}>
                  <View style={usado !== undefined && styles.gastado}>
                    <Camiseta equipoId={id} lado={64} />
                  </View>
                  <ThemedText
                    type="small"
                    themeColor={usado ? 'textSecondary' : 'text'}
                    style={[styles.nombreEquipo, usado !== undefined && styles.tachado]}>
                    {nombre}
                  </ThemedText>
                  {usado !== undefined && (
                    <ThemedText type="small" themeColor="textSecondary">
                      Jornada {usado}
                    </ThemedText>
                  )}
                </View>
              ))}
            </View>
          </View>
        </View>
      </Franja>

      <Franja fondo="oscura">
        <View style={styles.columnas}>
          <View style={styles.columna}>
            <Titulo>Monta un grupo con tus amigos</Titulo>
            <ThemedText>
              Pones las reglas y mandas la invitación por WhatsApp.
            </ThemedText>
            <Link href="/registro" asChild>
              <Boton titulo="Crear cuenta" />
            </Link>
          </View>
          <View style={[styles.columna, styles.ancha]}>
            {AJUSTES.map(({ nombre, valor }) => (
              <View key={nombre} style={styles.ajuste}>
                <ThemedText style={styles.nombreAjuste}>
                  {nombre}
                </ThemedText>
                <ThemedText type="subtitle" style={styles.valorAjuste}>
                  {valor}
                </ThemedText>
              </View>
            ))}
          </View>
        </View>
      </Franja>

      <View style={[styles.pie, { paddingBottom: insets.bottom + Spacing.five }]}>
        <PonerEnMovil sitio="portada" />
        <EnlacesLegales />
      </View>
    </ScrollView>
  );
}

/** Banda de lado a lado con el contenido centrado. */
function Franja({
  fondo,
  sinMargenAbajo,
  dibujo,
  children,
}: PropsWithChildren<{ fondo?: Fondo; sinMargenAbajo?: boolean; dibujo?: ReactNode }>) {
  const estilo = [styles.franja, sinMargenAbajo && styles.sinMargenAbajo];
  const contenido = <View style={styles.centro}>{children}</View>;
  return fondo ? (
    <Superficie fondo={fondo} style={estilo}>
      {dibujo}
      {contenido}
    </Superficie>
  ) : (
    <View style={estilo}>{contenido}</View>
  );
}

/** El césped de delante de la portería, con la línea de gol. */
function Area() {
  return (
    <View aria-hidden style={styles.area}>
      <Cesped />
      <View style={styles.lineaDeGol} />
    </View>
  );
}

function Titulo({ children }: { children: string }) {
  return (
    <ThemedText
      type="title"
      role="heading"
      aria-level={2}
      style={styles.titulo}
      {...marca('titulo')}>
      {children}
    </ThemedText>
  );
}

/** Una jornada del ejemplo: un calamar lleno por quien sigue y vacío por quien ya ha caído. */
function Ronda({ nombre, siguen }: (typeof RONDAS)[number]) {
  const theme = useTheme();
  const cuantos = siguen.length;
  return (
    <View
      role="img"
      aria-label={`${nombre}: ${cuantos === 1 ? 'queda' : 'quedan'} ${cuantos} de ${JUGADORES}`}
      style={styles.ronda}>
      <View style={styles.cuenta}>
        <ThemedText type="heading" themeColor={cuantos === 1 ? 'primary' : 'text'}>
          {nombre}
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.numero}>
          {cuantos === 1 ? 'Queda 1' : `Quedan ${cuantos}`}
        </ThemedText>
      </View>
      <View style={styles.fila}>
        {Array.from({ length: JUGADORES }, (_, i) => {
          const sigue = siguen.includes(i);
          const color = sigue ? theme.primary : theme.caido;
          return (
            <View key={i} style={styles.jugador}>
              <Svg aria-hidden width="100%" height="100%" viewBox="1 1 22 22" fill="none">
                <Path
                  d={CALAMAR.patas}
                  stroke={color}
                  strokeWidth={sigue ? 2 : 1.4}
                  strokeLinecap="round"
                />
                <Path
                  d={CALAMAR.cuerpo}
                  fill={sigue ? color : 'none'}
                  stroke={color}
                  strokeWidth={sigue ? 0.8 : 1.4}
                  strokeLinejoin="round"
                />
                {sigue && (
                  <Path
                    d={CALAMAR.ojos}
                    stroke={theme.vidaOjos}
                    strokeWidth={2.6}
                    strokeLinecap="round"
                  />
                )}
              </Svg>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** En la web, global.css ajusta el tamaño de lo que lleva esta marca. */
const marca = (portada: 'nombre' | 'presentacion' | 'titulo') => ({ dataSet: { portada } });

/** Lo que se ve de césped por delante de la portería. */
const ALTO_CESPED = 92;

const styles = StyleSheet.create({
  franja: { alignItems: 'center', paddingHorizontal: Spacing.three, paddingVertical: Spacing.six },
  sinMargenAbajo: { paddingBottom: 0, paddingTop: Spacing.five },
  centro: { width: '100%', maxWidth: 1120 },
  // En una columna en el móvil y en dos cuando caben, sin medir la pantalla.
  columnas: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.six, rowGap: Spacing.five },
  alReves: { flexDirection: 'row-reverse' },
  columna: { flexGrow: 1, flexShrink: 1, flexBasis: 300, gap: Spacing.three },
  ancha: { flexGrow: 1.6, flexBasis: 440 },
  apertura: { alignItems: 'flex-end', rowGap: Spacing.four },
  presentacion: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 440,
    gap: Spacing.three,
    paddingBottom: Spacing.three,
  },
  nombre: { fontSize: 104, lineHeight: 118, textTransform: 'uppercase' },
  lema: { fontSize: 18, lineHeight: 27, maxWidth: 420 },
  botones: { gap: Spacing.two, maxWidth: 420 },
  hueco: { flexGrow: 1.6, flexShrink: 1, flexBasis: 360, alignItems: 'center' },
  area: { position: 'absolute', left: 0, right: 0, bottom: 0, height: ALTO_CESPED },
  lineaDeGol: { height: 5, backgroundColor: Colors.light.cal },
  // Los postes se apoyan en la línea de gol, y el portero, un poco por delante.
  porteria: {
    width: '100%',
    maxWidth: 640,
    aspectRatio: 1.42,
    marginBottom: ALTO_CESPED - 5,
    // La red, iluminada: sin esto el portero no destacaría.
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 9,
    borderBottomWidth: 0,
    borderColor: Colors.light.cal,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },
  sombra: {
    position: 'absolute',
    bottom: 26,
    width: '56%',
    maxWidth: 310,
    height: 26,
    borderRadius: '50%',
    backgroundColor: 'rgba(4, 30, 15, 0.45)',
  },
  // Sin `height`, la web usa el alto del archivo.
  calamar: {
    position: 'absolute',
    bottom: 36,
    width: '66%',
    height: 'auto',
    maxWidth: 380,
    aspectRatio: 824 / 830,
  },
  titulo: { fontSize: 38, lineHeight: 48, textTransform: 'uppercase' },
  fuerte: { fontWeight: 700 },
  ronda: { gap: Spacing.one },
  cuenta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  numero: { fontVariant: ['tabular-nums'] },
  fila: { flexDirection: 'row', gap: Spacing.one },
  jugador: { flex: 1, aspectRatio: 1 },
  equipos: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.four },
  equipo: { width: '25%', alignItems: 'center', paddingHorizontal: Spacing.half },
  gastado: { opacity: 0.3 },
  nombreEquipo: { textAlign: 'center', marginTop: Spacing.one },
  tachado: { textDecorationLine: 'line-through' },
  ajuste: { gap: Spacing.half },
  nombreAjuste: { fontWeight: 600 },
  valorAjuste: { fontSize: 28, lineHeight: 40 },
  pie: {
    width: '100%',
    maxWidth: 512,
    alignSelf: 'center',
    padding: Spacing.three,
    paddingTop: Spacing.five,
    gap: Spacing.four,
  },
});
