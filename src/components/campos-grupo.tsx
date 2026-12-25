import { Campo } from '@/components/campo';
import { Interruptor } from '@/components/interruptor';
import type { DatosGrupo } from '@/lib/grupos';

type CamposGrupoProps = { datos: DatosGrupo; onCambio: (datos: DatosGrupo) => void };

/** Campos para cambiar los ajustes de un grupo. */
export function CamposGrupo(props: CamposGrupoProps) {
  return (
    <>
      <CampoNombre {...props} />
      <CamposOpcionales {...props} />
    </>
  );
}

export function CampoNombre({ datos, onCambio }: CamposGrupoProps) {
  return (
    <Campo
      etiqueta="Nombre"
      value={datos.nombre}
      onChangeText={(nombre) => onCambio({ ...datos, nombre })}
      maxLength={50}
    />
  );
}

/** Lo que ya tiene un valor que sirve a casi todos los grupos. */
export function CamposOpcionales({ datos, onCambio }: CamposGrupoProps) {
  return (
    <>
      <Campo
        etiqueta="Descripción (opcional)"
        value={datos.descripcion}
        onChangeText={(descripcion) => onCambio({ ...datos, descripcion })}
        maxLength={300}
        multiline
      />
      <Campo
        etiqueta="Máximo de jugadores"
        value={datos.maximo}
        onChangeText={(maximo) => onCambio({ ...datos, maximo })}
        inputMode="numeric"
        maxLength={3}
      />
      <Interruptor
        etiqueta="Grupo público"
        ayuda={
          datos.publico ? 'Cualquiera puede encontrarlo y unirse.' : 'Solo se entra con el código.'
        }
        value={datos.publico}
        onValueChange={(publico) => onCambio({ ...datos, publico })}
      />
    </>
  );
}
