import { Link } from 'expo-router';

import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { EMAIL_CONTACTO, FECHA_TEXTOS } from '@/constants/contacto';

type DocumentoProps = {
  intro: string;
  apartados: { titulo: string; parrafos?: string[]; puntos?: string[] }[];
};

/** Un texto largo por apartados, con el contacto al final. */
export function Documento({ intro, apartados }: DocumentoProps) {
  return (
    <Pantalla>
      <ThemedText>{intro}</ThemedText>
      {apartados.map(({ titulo, parrafos = [], puntos = [] }) => (
        <Tarjeta key={titulo} titulo={titulo}>
          {parrafos.map((parrafo) => (
            <ThemedText key={parrafo}>{parrafo}</ThemedText>
          ))}
          {puntos.map((punto) => (
            <ThemedText key={punto}>• {punto}</ThemedText>
          ))}
        </Tarjeta>
      ))}
      <Tarjeta titulo="Contacto">
        <ThemedText>Para cualquier duda o petición, escribe a:</ThemedText>
        <Link href={`mailto:${EMAIL_CONTACTO}`}>
          <ThemedText themeColor="accent">{EMAIL_CONTACTO}</ThemedText>
        </Link>
      </Tarjeta>
      <ThemedText type="small" themeColor="textSecondary">
        Última actualización: {FECHA_TEXTOS}.
      </ThemedText>
    </Pantalla>
  );
}
