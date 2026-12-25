import { CALAMAR } from '@/components/vidas';
import { Colors, FuenteTitulo } from '@/constants/theme';
import { BORDES, CAMISETA_NEUTRA, CAMISETAS, MANGAS, RAYAS, SILUETA } from '@/lib/camisetas';
import { marcador, type Partido } from '@/lib/partidos';
import type { EtiquetaJugada, Jugada, VidaPerdida } from '@/lib/resumen';

/** Todo lo que sale en la imagen del resumen. */
export type DatosImagen = {
  grupo: string;
  liga: string;
  jornada: number;
  titulo: string;
  secciones: { titulo: string; tono: Tono; jugadas: JugadaImagen[] }[];
  web: string;
};

type Tono = 'bien' | 'mal' | 'oro';
type JugadaImagen = {
  jugada: Jugada;
  partido?: Partido;
  etiqueta: EtiquetaJugada | null;
  vida: VidaPerdida | null;
};

const ANCHO = 1080;
const ALTO_MINIMO = 1350;
const MARGEN = 72;
const ALTO_FILA = 104;
const ALTO_SECCION = 92;
const ALTO_PIE = 150;
/** Las que caben sin que la imagen sea más alta que un estado de WhatsApp. */
const MAX_FILAS = 10;

const LETRA = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const COLOR = Colors.dark;
const TONOS: Record<Tono, { texto: string; fondo: string }> = {
  bien: { texto: COLOR.primary, fondo: COLOR.primarySoft },
  mal: { texto: COLOR.error, fondo: COLOR.errorSoft },
  oro: { texto: COLOR.gold, fondo: COLOR.goldSoft },
};

const titular = (lado: number) => `${lado}px ${FuenteTitulo}`;
const normal = (lado: number, grosor = 400) => `${grosor} ${lado}px ${LETRA}`;

/** Reparte las filas: unas pocas para cada sección y el resto para las primeras. */
function repartirFilas(cuantas: number[]) {
  const filas = cuantas.map((n) => Math.min(n, cuantas.length > 3 ? 2 : 3));
  let libres = MAX_FILAS - filas.reduce((suma, n) => suma + n, 0);
  return filas.map((n, i) => {
    const mas = Math.min(libres, cuantas[i] - n);
    libres -= mas;
    return n + mas;
  });
}

function recortar(c: CanvasRenderingContext2D, texto: string, ancho: number) {
  if (c.measureText(texto).width <= ancho) {
    return texto;
  }
  const letras = [...texto];
  while (letras.length > 1 && c.measureText(`${letras.join('')}…`).width > ancho) {
    letras.pop();
  }
  return `${letras.join('').trimEnd()}…`;
}

/** Los nombres largos, con la letra más pequeña antes que cortados. */
function escribirNombre(
  c: CanvasRenderingContext2D,
  nombre: string,
  { x, y, ancho, lado }: { x: number; y: number; ancho: number; lado: number }
) {
  let actual = lado;
  c.font = titular(actual);
  while (c.measureText(nombre).width > ancho && actual > 30) {
    actual -= 2;
    c.font = titular(actual);
  }
  c.fillText(recortar(c, nombre, ancho), x, y);
}

/** Parte un texto en las líneas que hagan falta. */
function enLineas(c: CanvasRenderingContext2D, texto: string, ancho: number) {
  const lineas: string[] = [];
  let linea = '';
  for (const palabra of texto.split(' ')) {
    const siguiente = linea ? `${linea} ${palabra}` : palabra;
    if (linea && c.measureText(siguiente).width > ancho) {
      lineas.push(linea);
      linea = palabra;
    } else {
      linea = siguiente;
    }
  }
  return [...lineas, linea].map((l) => recortar(c, l, ancho));
}

function dibujarCamiseta(
  c: CanvasRenderingContext2D,
  equipoId: number,
  x: number,
  y: number,
  lado: number
) {
  const { color, borde, mangas, dibujo } = CAMISETAS[equipoId] ?? CAMISETA_NEUTRA;
  const silueta = new Path2D(SILUETA);
  c.save();
  c.translate(x, y);
  c.scale(lado / 32, lado / 32);
  c.save();
  c.clip(silueta);
  c.fillStyle = color;
  c.fillRect(0, 0, 32, 32);
  if (dibujo) {
    c.fillStyle = dibujo.color;
    c.strokeStyle = dibujo.color;
    if (dibujo.tipo === 'rayas') {
      RAYAS.forEach((raya) => c.fillRect(raya, 0, 3, 32));
    } else if (dibujo.tipo === 'franja') {
      c.fillRect(0, 14, 32, 6);
    } else {
      c.lineWidth = 5;
      c.stroke(new Path2D('M6 5 L26 25'));
    }
  }
  if (mangas) {
    c.fillStyle = mangas;
    c.fill(new Path2D(MANGAS));
  }
  c.strokeStyle = borde;
  c.lineWidth = 3;
  c.stroke(new Path2D(BORDES));
  c.restore();
  c.strokeStyle = COLOR.textSecondary;
  c.lineWidth = 1;
  c.lineJoin = 'round';
  c.stroke(silueta);
  c.restore();
}

function dibujarEtiqueta(c: CanvasRenderingContext2D, { tono, texto }: EtiquetaJugada, y: number) {
  c.font = normal(26, 700);
  const ancho = c.measureText(texto).width + 36;
  const x = ANCHO - MARGEN - ancho;
  c.fillStyle = TONOS[tono].fondo;
  c.beginPath();
  c.roundRect(x, y - 23, ancho, 46, 23);
  c.fill();
  c.fillStyle = TONOS[tono].texto;
  c.textBaseline = 'middle';
  c.fillText(texto, x + 18, y + 1);
  c.textBaseline = 'alphabetic';
  return ancho + 24;
}

/** Un calamar por vida del juego, como en «Mis grupos»: llenos los que le quedan. */
function dibujarVidas(c: CanvasRenderingContext2D, { quedan, total }: VidaPerdida, y: number) {
  const cuerpo = new Path2D(CALAMAR.cuerpo);
  for (let i = 0; i < total; i++) {
    const queda = i < quedan;
    c.save();
    c.translate(ANCHO - MARGEN - (total - i) * 42 + 2, y - 19);
    c.scale(38 / 24, 38 / 24);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = queda ? COLOR.primary : COLOR.onInkSecondary;
    c.lineWidth = 2;
    c.stroke(new Path2D(CALAMAR.patas));
    c.lineWidth = queda ? 0.8 : 1.6;
    c.stroke(cuerpo);
    if (queda) {
      c.fillStyle = COLOR.primary;
      c.fill(cuerpo);
      c.strokeStyle = COLOR.ink;
      c.lineWidth = 2.8;
      c.stroke(new Path2D(CALAMAR.ojos));
    }
    c.restore();
  }
  return total * 42 + 24;
}

/** El partido con el equipo elegido en claro, o solo el equipo si no se sabe el partido. */
function trozosPartido({ jugada: { seleccion }, partido }: JugadaImagen) {
  if (!seleccion) {
    return [{ texto: 'No eligió equipo a tiempo', elegido: false }];
  }
  if (!partido) {
    return [{ texto: seleccion.equipos.nombre_corto, elegido: true }];
  }
  const { local, visitante, estado } = partido;
  const medio = estado === 'terminado' ? ` ${marcador(partido)} ` : ' - ';
  return [
    { texto: local.nombre_corto, elegido: local.id === seleccion.equipo_id },
    { texto: medio, elegido: false },
    { texto: visitante.nombre_corto, elegido: visitante.id === seleccion.equipo_id },
  ];
}

function dibujarFila(c: CanvasRenderingContext2D, fila: JugadaImagen, y: number) {
  const { jugada, etiqueta, vida } = fila;
  const centro = y + ALTO_FILA / 2;
  if (jugada.seleccion) {
    dibujarCamiseta(c, jugada.seleccion.equipo_id, MARGEN, centro - 32, 64);
  }
  const x = MARGEN + 88;
  const ocupado = Math.max(
    etiqueta ? dibujarEtiqueta(c, etiqueta, vida ? centro - 23 : centro) : 0,
    vida ? dibujarVidas(c, vida, centro + 26) : 0
  );
  const ancho = ANCHO - MARGEN - ocupado - x;
  c.fillStyle = COLOR.onInk;
  escribirNombre(c, jugada.participante.usuarios.nick, { x, y: centro - 4, ancho, lado: 44 });

  const trozos = trozosPartido(fila);
  let lado = 28;
  const medir = () => {
    c.font = normal(lado, 600);
    return trozos.reduce((suma, { texto }) => suma + c.measureText(texto).width, 0);
  };
  while (medir() > ancho && lado > 18) {
    lado--;
  }
  let izquierda = x;
  for (const { texto, elegido } of trozos) {
    c.fillStyle = elegido ? COLOR.onInk : COLOR.onInkSecondary;
    c.fillText(texto, izquierda, centro + 33);
    izquierda += c.measureText(texto).width;
  }
}

async function cargarCalamar() {
  const imagen = new Image();
  imagen.src = '/iconos/calamar.png';
  await imagen.decode();
  return imagen;
}

/** Dibuja la imagen vertical del resumen, para enviarla por WhatsApp. Solo en la web. */
export async function crearImagen(datos: DatosImagen): Promise<File> {
  const [calamar] = await Promise.all([
    cargarCalamar(),
    // El lienzo no espera a la letra: sin esto saldría la del sistema.
    document.fonts.load(titular(44)),
  ]);
  const lienzo = document.createElement('canvas');
  const c = lienzo.getContext('2d');
  if (!c) {
    throw new Error('Sin lienzo');
  }

  // Los titulares largos, con la letra más pequeña antes que cortados.
  let ladoTitulo = 124;
  const partirTitulo = () => {
    c.font = titular(ladoTitulo);
    return enLineas(c, datos.titulo.toUpperCase(), ANCHO - 2 * MARGEN);
  };
  let lineas = partirTitulo();
  while (lineas.length > 2 && ladoTitulo > 72) {
    ladoTitulo -= 4;
    lineas = partirTitulo();
  }
  lineas = lineas.slice(0, 2);
  const secciones = datos.secciones.filter(({ jugadas }) => jugadas.length > 0);
  const filas = repartirFilas(secciones.map(({ jugadas }) => jugadas.length));
  const inicioListas = 402 + lineas.length * 118;
  const altoListas = filas.reduce((suma, n) => suma + ALTO_SECCION + n * ALTO_FILA, 0);
  lienzo.width = ANCHO;
  // Cambiar el tamaño borra la letra y los colores elegidos.
  lienzo.height = Math.max(ALTO_MINIMO, inicioListas + altoListas + ALTO_PIE);

  c.fillStyle = COLOR.ink;
  c.fillRect(0, 0, ANCHO, lienzo.height);
  // Líneas de un campo, como en las cabeceras de la app.
  c.strokeStyle = COLOR.inkBorder;
  c.lineWidth = 6;
  c.beginPath();
  c.arc(ANCHO, 230, 250, 0, 2 * Math.PI);
  c.stroke();

  const altoCalamar = (200 * calamar.height) / calamar.width;
  c.drawImage(calamar, ANCHO - MARGEN - 200, 64, 200, altoCalamar);

  const anchoCabecera = ANCHO - 2 * MARGEN - 230;
  c.font = titular(52);
  c.fillStyle = COLOR.primary;
  c.fillText('ÚLTIMA RONDA', MARGEN, 112);
  c.fillStyle = COLOR.onInk;
  escribirNombre(c, datos.grupo, { x: MARGEN, y: 192, ancho: anchoCabecera, lado: 64 });
  c.font = normal(34, 600);
  c.fillStyle = COLOR.onInkSecondary;
  c.fillText(`${datos.liga} · Jornada ${datos.jornada}`, MARGEN, 248);

  c.font = titular(ladoTitulo);
  c.fillStyle = COLOR.primary;
  lineas.forEach((linea, i) => c.fillText(linea, MARGEN, 410 + i * 118));

  let y = inicioListas;
  secciones.forEach(({ titulo, tono, jugadas }, i) => {
    c.font = titular(46);
    c.fillStyle = TONOS[tono].texto;
    const nombre = `${titulo.toUpperCase()} (${jugadas.length})`;
    c.fillText(nombre, MARGEN, y + 64);
    const fin = MARGEN + c.measureText(nombre).width + 24;
    c.fillStyle = COLOR.inkBorder;
    c.fillRect(fin, y + 46, ANCHO - MARGEN - fin, 4);
    y += ALTO_SECCION;
    const sobran = jugadas.length > filas[i];
    const visibles = jugadas.slice(0, sobran ? filas[i] - 1 : filas[i]);
    for (const fila of visibles) {
      dibujarFila(c, fila, y);
      y += ALTO_FILA;
    }
    if (sobran) {
      c.font = normal(34, 600);
      c.fillStyle = COLOR.onInkSecondary;
      c.fillText(`y ${jugadas.length - visibles.length} más`, MARGEN + 88, y + 60);
      y += ALTO_FILA;
    }
  });

  const pie = lienzo.height - 78;
  c.textAlign = 'center';
  c.font = normal(30, 700);
  c.fillStyle = COLOR.onInk;
  c.fillText(recortar(c, datos.web, ANCHO - 2 * MARGEN), ANCHO / 2, pie);
  // Lo exigen las condiciones de football-data.org.
  c.font = normal(20);
  c.fillStyle = COLOR.onInkSecondary;
  c.fillText('Football data provided by the Football-Data.org API', ANCHO / 2, pie + 38);

  const imagen = await new Promise<Blob | null>((listo) => lienzo.toBlob(listo, 'image/png'));
  if (!imagen) {
    throw new Error('Sin imagen');
  }
  return new File([imagen], `ultima-ronda-jornada-${datos.jornada}.png`, { type: 'image/png' });
}
