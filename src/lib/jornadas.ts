import { conMayuscula } from '@/lib/textos';

/** Las eliminatorias de la Champions van detrás de las ocho jornadas de la fase de liga. */
const FASE_DE_LIGA = 8;
const RONDAS = [
  { nombre: 'ida del play-off', corto: 'play-off', partidos: 8 },
  { nombre: 'vuelta del play-off', corto: 'play-off', partidos: 8 },
  { nombre: 'ida de octavos', corto: 'octavos', partidos: 8 },
  { nombre: 'vuelta de octavos', corto: 'octavos', partidos: 8 },
  { nombre: 'ida de cuartos', corto: 'cuartos', partidos: 4 },
  { nombre: 'vuelta de cuartos', corto: 'cuartos', partidos: 4 },
  { nombre: 'ida de semifinales', corto: 'semis', partidos: 2 },
  { nombre: 'vuelta de semifinales', corto: 'semis', partidos: 2 },
  { nombre: 'final', corto: 'la final', partidos: 1 },
];

/** La eliminatoria que se juega en una jornada, con sus partidos. undefined si es de liga. */
export const rondaDe = (liga: string, numero: number) =>
  liga === 'CL' ? RONDAS[numero - FASE_DE_LIGA - 1] : undefined;

/** Para ir detrás de "la": "jornada 7", "ida de octavos" o "final". */
export const nombreJornada = (liga: string, numero: number) =>
  rondaDe(liga, numero)?.nombre ?? `jornada ${numero}`;

/** Para empezar una frase o un título: "Jornada 7" o "Ida de octavos". */
export const tituloJornada = (liga: string, numero: number) =>
  conMayuscula(nombreJornada(liga, numero));

/** Para una etiqueta pequeña: "J7" u "octavos". */
export const jornadaCorta = (liga: string, numero: number) =>
  rondaDe(liga, numero)?.corto ?? `J${numero}`;
