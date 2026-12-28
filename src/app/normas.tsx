import type { Metadata } from 'expo-router/server';

import { Documento } from '@/components/documento';
import { RESPONSABLE } from '@/constants/contacto';

export function generateMetadata(): Metadata {
  return {
    title: 'Normas de uso | Última Ronda',
    description: 'Qué se puede y qué no se puede hacer en Última Ronda.',
  };
}

const APARTADOS = [
  {
    titulo: 'El juego',
    parrafos: [
      `Última Ronda es un juego entre amigos, gratuito y sin dinero real. Lo lleva ${RESPONSABLE}. No tiene relación con LaLiga, la Premier League, la Serie\u00A0A, la UEFA ni los clubes.`,
      'No organices apuestas ni cobres por participar usando la app.',
    ],
  },
  {
    titulo: 'Tu cuenta',
    parrafos: [
      'Tienes que tener al menos 14 años. Usa un email tuyo y no compartas tu contraseña. Puedes eliminar la cuenta cuando quieras.',
    ],
  },
  {
    titulo: 'Lo que no se permite',
    parrafos: [
      'Vale para el chat, los nicks, las fotos y los nombres y descripciones de los grupos.',
    ],
    puntos: [
      'Insultar, acosar o amenazar a otras personas.',
      'Mensajes de odio por raza, origen, religión, sexo, orientación sexual, discapacidad o cualquier otro motivo.',
      'Contenido sexual o violento, y cualquier contenido que dañe a menores.',
      'Publicar datos privados o fotos de otra persona sin su permiso, o hacerte pasar por alguien.',
      'Spam, engaños, enlaces peligrosos o cualquier cosa ilegal.',
      'Intentar entrar en cuentas o datos que no son tuyos, o estropear el servicio.',
    ],
  },
  {
    titulo: 'Si alguien se pasa',
    puntos: [
      'Denuncia: en el chat, en los tres puntos de cada mensaje; en la pestaña Grupo, junto a cada jugador o el propio grupo. Es confidencial.',
      'Bloquea, también en los tres puntos: dejarás de ver los mensajes de esa persona en todos tus grupos.',
      'Quien administra un grupo puede borrar mensajes y echar a gente.',
    ],
  },
  {
    titulo: 'Qué hacemos nosotros',
    parrafos: [
      'Revisamos las denuncias lo antes posible. Podemos borrar mensajes, fotos y grupos, cambiar un nick o suspender una cuenta. Si crees que nos hemos equivocado, escríbenos.',
      'Un filtro impide escribir algunos insultos de odio.',
    ],
  },
  {
    titulo: 'El servicio',
    parrafos: [
      'Los horarios y los resultados llegan de otro servicio y pueden tener errores o retrasos. Hacemos lo posible para que todo funcione, pero no podemos asegurar que nunca falle.',
      'Lo que escribes sigue siendo tuyo. Solo lo usamos para enseñarlo a tus grupos dentro del juego.',
    ],
  },
];

export default function NormasScreen() {
  return (
    <Documento
      intro="Para que jugar sea divertido para todos, al usar Última Ronda aceptas estas normas."
      apartados={APARTADOS}
    />
  );
}
