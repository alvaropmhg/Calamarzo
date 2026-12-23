import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { launchImageLibraryAsync } from 'expo-image-picker';

import { supabase } from '@/lib/supabase';

const LADO = 512;
const UNA_HORA = 60 * 60;

const almacen = () => supabase.storage.from('fotos');

export const rutaFoto = (tipo: 'usuarios' | 'grupos', id: string) => `${tipo}/${id}.jpg`;

/** Enlaces temporales de las fotos, por ruta. Las que no existen no aparecen. */
export async function pedirFotos(rutas: string[]) {
  const enlaces: Record<string, string> = {};
  if (rutas.length === 0) {
    return { data: enlaces, error: null };
  }
  const { data, error } = await almacen().createSignedUrls(rutas, UNA_HORA);
  if (error) {
    return { data: null, error };
  }
  for (const { path, signedUrl } of data) {
    if (path && signedUrl) {
      enlaces[path] = signedUrl;
    }
  }
  return { data: enlaces, error: null };
}

/** Abre las fotos del dispositivo. Devuelve null si la persona no elige ninguna. */
export async function elegirFoto() {
  const { assets } = await launchImageLibraryAsync({
    mediaTypes: 'images',
    allowsEditing: true,
    aspect: [1, 1],
  });
  return assets?.[0].uri ?? null;
}

/** Recorta el centro en cuadrado y la reduce. Al guardarla de nuevo pierde datos como el lugar. */
async function prepararFoto(uri: string) {
  const original = await ImageManipulator.manipulate(uri).renderAsync();
  const lado = Math.min(original.width, original.height);
  const cuadrada = await ImageManipulator.manipulate(original)
    .crop({
      originX: Math.floor((original.width - lado) / 2),
      originY: Math.floor((original.height - lado) / 2),
      width: lado,
      height: lado,
    })
    .resize({ width: LADO, height: LADO })
    .renderAsync();
  const { uri: lista } = await cuadrada.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
  return (await fetch(lista)).arrayBuffer();
}

/** Guarda la foto en su ruta. Devuelve un mensaje si algo falla. */
async function subirFoto(ruta: string, uri: string) {
  let contenido: ArrayBuffer;
  try {
    contenido = await prepararFoto(uri);
  } catch {
    return 'No podemos abrir esa imagen. Prueba con otra en formato JPG o PNG.';
  }
  const { error } = await almacen().upload(ruta, contenido, {
    contentType: 'image/jpeg',
    upsert: true,
  });
  return error ? 'No se ha podido guardar la foto. Prueba otra vez.' : null;
}

/** Borra las fotos. Devuelve un mensaje si algo falla, pero no si alguna no existe. */
export async function quitarFotos(rutas: string[]) {
  const { error } = await almacen().remove(rutas);
  return error ? 'No se ha podido quitar la foto. Prueba otra vez.' : null;
}

export const quitarFoto = (ruta: string) => quitarFotos([ruta]);

/** Cambio sin guardar: una foto nueva, quitar la que hay, o ninguno. */
export type CambioFoto = { uri: string } | 'quitar' | null;

/** Aplica el cambio. Devuelve un mensaje si algo falla. */
export async function guardarFoto(ruta: string, cambio: CambioFoto) {
  if (!cambio) {
    return null;
  }
  return cambio === 'quitar' ? quitarFoto(ruta) : subirFoto(ruta, cambio.uri);
}
