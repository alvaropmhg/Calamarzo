import { Interruptor } from '@/components/interruptor';
import { MensajeError } from '@/components/mensaje-error';
import { Opciones } from '@/components/opciones';
import { ThemedText } from '@/components/themed-text';
import { useConsulta } from '@/hooks/use-consulta';
import { MAX_VIDAS, pedirLigas, type DatosGrupo } from '@/lib/grupos';

const NUMEROS = Array.from({ length: MAX_VIDAS }, (_, i) => ({
  valor: i + 1,
  titulo: String(i + 1),
}));

type CamposJuegoProps = { datos: DatosGrupo; onCambio: (datos: DatosGrupo) => void };

/** Liga y vidas con las que jugará un grupo. */
export function CamposJuego({ datos, onCambio }: CamposJuegoProps) {
  return (
    <>
      <CampoLiga datos={datos} onCambio={onCambio} />
      <CampoVidas datos={datos} onCambio={onCambio} />
    </>
  );
}

export function CampoLiga({ datos, onCambio }: CamposJuegoProps) {
  const { datos: ligas, error } = useConsulta(pedirLigas, 'ligas');
  return (
    <>
      <MensajeError>{error}</MensajeError>
      {ligas && (
        <Opciones
          etiqueta="Liga"
          opciones={ligas.map(({ codigo, nombre }) => ({ valor: codigo, titulo: nombre }))}
          valor={datos.liga}
          onCambio={(liga) => onCambio({ ...datos, liga })}
        />
      )}
      {datos.liga === 'CL' && (
        <ThemedText type="small" themeColor="textSecondary">
          Incluye las eliminatorias hasta la final. La ida y la vuelta son dos jornadas distintas.
        </ThemedText>
      )}
    </>
  );
}

type CampoEmpateProps = { vale: boolean; onCambio: (vale: boolean) => void };

export function CampoEmpate({ vale, onCambio }: CampoEmpateProps) {
  return (
    <Interruptor
      etiqueta="El empate también vale"
      ayuda={vale ? 'Se sigue si el equipo gana o empata.' : 'Solo se sigue si el equipo gana.'}
      value={vale}
      onValueChange={onCambio}
    />
  );
}

export function CampoVidas({ datos, onCambio }: CamposJuegoProps) {
  const conVidas = datos.vidas > 0;
  return (
    <>
      <Interruptor
        etiqueta="Segunda oportunidad"
        ayuda={
          conVidas
            ? 'Quien cae puede volver a entrar gastando una vida.'
            : 'Quien cae queda fuera del juego.'
        }
        value={conVidas}
        onValueChange={(si) => onCambio({ ...datos, vidas: si ? 1 : 0 })}
      />
      {conVidas && (
        <>
          <Opciones
            etiqueta="Vidas por jugador"
            opciones={NUMEROS}
            valor={datos.vidas}
            onCambio={(vidas) => onCambio({ ...datos, vidas })}
          />
          <ThemedText type="small" themeColor="textSecondary">
            Cada jugador puede volver hasta {datos.vidas === 1 ? 'una vez' : `${datos.vidas} veces`}
            , antes de que cierre la jornada siguiente. No recupera los equipos que ya usó.
          </ThemedText>
        </>
      )}
    </>
  );
}
