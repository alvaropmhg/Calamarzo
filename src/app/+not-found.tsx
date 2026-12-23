import { router } from 'expo-router';
import type { Metadata } from 'expo-router/server';

import { Boton } from '@/components/boton';
import { Vacio } from '@/components/estado';
import { Pantalla } from '@/components/pantalla';

export function generateMetadata(): Metadata {
  return { title: 'Página no encontrada | Última Ronda' };
}

export default function NoEncontradaScreen() {
  return (
    <Pantalla estrecha>
      <Vacio
        icono="cerrar"
        titulo="No encontramos esta página"
        texto="Puede que el enlace esté incompleto."
      />
      <Boton titulo="Ir al inicio" onPress={() => router.replace('/')} />
    </Pantalla>
  );
}
