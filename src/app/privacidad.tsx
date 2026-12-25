import type { Metadata } from 'expo-router/server';

import { Documento } from '@/components/documento';
import { EMAIL_CONTACTO, RESPONSABLE } from '@/constants/contacto';

export function generateMetadata(): Metadata {
  return {
    title: 'Política de privacidad | Última Ronda',
    description: 'Qué datos guarda Última Ronda, para qué y cómo borrarlos.',
  };
}

const APARTADOS = [
  {
    titulo: 'Quién responde de tus datos',
    parrafos: [
      `El responsable es ${RESPONSABLE}, un particular. Puedes escribirle a ${EMAIL_CONTACTO}.`,
    ],
  },
  {
    titulo: 'Qué datos guardamos',
    puntos: [
      'Tu cuenta: email, nick y contraseña. La contraseña se guarda cifrada y no podemos leerla.',
      'Tu foto de perfil y la de los grupos que administras, si las pones.',
      'Lo que haces en el juego: tus grupos, los equipos que eliges, tus resultados, logros y avisos.',
      'Los mensajes que escribes en el chat de tus grupos y tus reacciones.',
      'Si activas las notificaciones, la dirección que da tu navegador para enviarlas a cada dispositivo y cuáles quieres recibir.',
      'Las personas a las que bloqueas o que quien administra echa de un grupo, las denuncias y la fecha en que aceptas las normas.',
      'Datos técnicos de cada conexión, como la dirección IP, el navegador y la hora. Los registran los servicios que alojan la web y la base de datos.',
    ],
  },
  {
    titulo: 'Para qué los usamos',
    puntos: [
      'Para que puedas jugar: abrir tu cuenta, llevar los juegos y enseñar el chat. Es necesario para darte el servicio que pides.',
      'Para enviarte notificaciones del juego y del chat, solo si las activas. Puedes desactivarlas cuando quieras.',
      'Para enviarte códigos por email al crear la cuenta o recuperar la contraseña.',
      'Para la seguridad y la convivencia: evitar abusos y revisar denuncias. Es nuestro interés legítimo en que la app sea segura.',
      'La foto es opcional. La usamos porque tú decides ponerla y puedes quitarla cuando quieras.',
    ],
    parrafos: [
      'No ponemos publicidad, no vendemos tus datos y no usamos herramientas de seguimiento.',
    ],
  },
  {
    titulo: 'Quién ve qué',
    puntos: [
      'Las personas de tus grupos ven tu nick, tu foto, tus mensajes y reacciones, tus elecciones cuando toca y tus resultados.',
      'Cualquiera de tu grupo puede compartir fuera una imagen con el resumen de una jornada: el nombre del grupo, los nicks, los equipos y los resultados.',
      'Tu email no lo ven los demás jugadores.',
      'El nombre, la descripción y la foto de un grupo público los puede ver cualquiera con cuenta. El nombre y la descripción de un grupo privado, quien tenga su código.',
      'Si alguien denuncia un mensaje, un perfil o un grupo, quien modera la app ve lo denunciado y el nick de quien denuncia. La persona denunciada no sabe quién ha sido.',
    ],
  },
  {
    titulo: 'Con qué servicios trabajamos',
    puntos: [
      'Supabase guarda la base de datos, las cuentas, las fotos y las copias de seguridad. Nuestros servidores están en París.',
      'Cloudflare publica la web y comprueba que no eres un robot al crear la cuenta, entrar o pedir un código. Para eso analiza datos técnicos de tu navegador y tu conexión.',
      'Las notificaciones llegan a través del servicio de tu navegador: Apple, Google, Mozilla o Microsoft. Van cifradas, así que no pueden leer su texto.',
      'Google (Gmail) envía los emails con códigos y recibe los que nos escribes.',
    ],
    parrafos: [
      'Tratan los datos para dar ese servicio. Son empresas internacionales, así que algún dato puede tratarse fuera de la Unión Europea, con las garantías que exige el Reglamento General de Protección de Datos.',
      'También daríamos datos a una autoridad si la ley nos obliga.',
    ],
  },
  {
    titulo: 'Cuánto tiempo los guardamos',
    puntos: [
      'Los de tu cuenta, hasta que la elimines.',
      'Los mensajes y sus reacciones, hasta que los borres, se elimine el grupo o elimines tu cuenta.',
      'Los datos para enviarte notificaciones a un dispositivo, hasta que las desactives en él. Si cierras la sesión o quitas el permiso, dejan de llegar y se borran al intentar enviar la siguiente.',
      'Las denuncias, un año como mucho. Incluyen una copia del mensaje denunciado, aunque su autor lo borre. Si la persona denunciada elimina su cuenta, se borran.',
      'Las copias de seguridad, 30 días como mucho. Lo que borras desaparece también de ellas al pasar ese tiempo. Solo se usan para recuperar los datos si algo falla.',
      'Los registros técnicos, el tiempo que fija cada servicio.',
    ],
  },
  {
    titulo: 'Cómo eliminar tu cuenta',
    parrafos: [
      'En la app: Perfil, Ajustes del perfil, Eliminar mi cuenta. Sin la app: abre «Eliminar mi cuenta» en la portada de la web. Es inmediato y no se puede deshacer.',
    ],
    puntos: [
      'Se borra tu perfil, tu email, tu foto, tus elecciones, tus logros, tus avisos, tus notificaciones y todos tus mensajes y reacciones.',
      'Si administras un grupo, pasa a la persona que lleve más tiempo en él. El grupo y la foto que tenga se quedan. Si solo estabas tú, se borra.',
      'Si habías denunciado algo, la denuncia sigue, pero ya sin tu nombre.',
      'En las copias de seguridad, tus datos tardan como mucho 30 días en desaparecer.',
    ],
  },
  {
    titulo: 'Tus derechos',
    parrafos: [
      'Puedes pedir una copia de tus datos, corregirlos, borrarlos, limitar u oponerte a su uso, o llevártelos a otro servicio. También puedes retirar un permiso que hayas dado. Escríbenos desde el email de tu cuenta y te responderemos en un mes como máximo.',
      'Si crees que no lo hemos hecho bien, puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).',
    ],
  },
  {
    titulo: 'Menores',
    parrafos: [
      'Hay que tener al menos 14 años para crear una cuenta. Si sabes de alguien más joven que tenga una, escríbenos y la borraremos.',
    ],
  },
  {
    titulo: 'Lo que se guarda en tu dispositivo',
    parrafos: [
      'Guardamos en tu navegador o móvil lo necesario para que no tengas que entrar cada vez y para recordar cosas como si cerraste una ayuda o activaste las notificaciones. No usamos cookies de publicidad ni de seguimiento.',
    ],
  },
  {
    titulo: 'Cambios',
    parrafos: [
      'Si cambia algo importante, lo avisaremos en la app antes de que se aplique. La fecha de abajo dice cuándo se actualizó este texto.',
    ],
  },
];

export default function PrivacidadScreen() {
  return (
    <Documento
      intro="Aquí te contamos qué datos guarda Última Ronda, para qué y cómo borrarlos."
      apartados={APARTADOS}
    />
  );
}
