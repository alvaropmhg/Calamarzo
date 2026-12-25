import { Link, router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ActivarNotificaciones } from '@/components/activar-notificaciones';
import { useAviso } from '@/components/aviso';
import { Boton } from '@/components/boton';
import { Cabezal } from '@/components/cabezal';
import { Cargando, Vacio } from '@/components/estado';
import { EstadoEnGrupo, meToca } from '@/components/estado-en-grupo';
import { Etiqueta } from '@/components/etiqueta';
import { Foto } from '@/components/foto';
import { Icono } from '@/components/icono';
import { LineaDeMarco, usePlaca } from '@/components/marco';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { PonerEnMovil } from '@/components/poner-en-movil';
import { SuperficieContext } from '@/components/superficie';
import { ThemedText } from '@/components/themed-text';
import { Vidas } from '@/components/vidas';
import { Colors, Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { useFotos } from '@/hooks/use-fotos';
import { useEstadoNotificaciones } from '@/hooks/use-notificaciones';
import { mensajeDeError } from '@/lib/errores';
import { rutaFoto } from '@/lib/fotos';
import { misVidas } from '@/lib/grupos';
import { pedirMisJuegos } from '@/lib/juego';
import { memoria } from '@/lib/memoria';
import { cerrarInvitacion, hayQueInvitar } from '@/lib/notificaciones';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Mis grupos | Última Ronda' };
}

const pedirMisGrupos = async (usuarioId: string) => {
  const [{ data, error }, { data: juegos }] = await Promise.all([
    supabase
      .from('grupos')
      .select(
        'id, nombre, max_participantes, miembros_grupo(count), grupo_ediciones(estado, vidas, mio:participantes(usuario_id, estado, perdonadas, vuelta:jornadas!participantes_vuelta_id_fkey(limite))), mio:miembros_grupo(orden)'
      )
      .eq('mio.usuario_id', usuarioId)
      .eq('grupo_ediciones.mio.usuario_id', usuarioId)
      .order('created_at', { ascending: false }),
    pedirMisJuegos(),
  ]);
  // Los que aún no tienen puesto son los nuevos: van delante, del más reciente al más antiguo.
  const puesto = (grupo: NonNullable<typeof data>[number]) => grupo.mio[0]?.orden ?? 0;
  if (error) {
    return { data: null, error };
  }
  // Si no se sabe cómo va el juego, los grupos se enseñan igual, sin decirlo.
  const conJuego = data.map((grupo) => ({
    ...grupo,
    juego: juegos?.find((juego) => juego.grupo_id === grupo.id),
  }));
  return { data: conJuego.sort((a, b) => puesto(a) - puesto(b)), error: null };
};

type MiGrupo = NonNullable<Awaited<ReturnType<typeof pedirMisGrupos>>['data']>[number];

const cabezal = <Cabezal titulo="Mis grupos" sinBarra />;

export default function MisGruposScreen() {
  const placa = usePlaca();
  const avisar = useAviso();
  const { sesion } = useSesion();
  const usuarioId = sesion?.user.id ?? '';
  const pedir = useCallback(() => pedirMisGrupos(usuarioId), [usuarioId]);
  const { datos: grupos, error, recargar } = useConsulta(pedir, 'mis-grupos');
  // Las rutas ordenadas, para no pedir otra vez las fotos al mover un grupo.
  const { fotos } = useFotos(grupos?.map((grupo) => rutaFoto('grupos', grupo.id)).sort() ?? []);
  // Los grupos en el orden que se está eligiendo, o null si no se está ordenando.
  const [nuevoOrden, setNuevoOrden] = useState<MiGrupo[] | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [errorOrden, setErrorOrden] = useState<string | null>(null);
  const { estado, mirar } = useEstadoNotificaciones();
  const [invitacionCerrada, setInvitacionCerrada] = useState(false);
  const invitar = !invitacionCerrada && hayQueInvitar(estado);

  async function guardarOrden(orden: MiGrupo[]) {
    setGuardando(true);
    const { error: fallo } = await supabase.rpc('ordenar_grupos', {
      p_grupos: orden.map((grupo) => grupo.id),
    });
    setGuardando(false);
    setErrorOrden(fallo && mensajeDeError(fallo));
    if (!fallo) {
      // Para no enseñar el orden anterior mientras llega el nuevo.
      memoria.set('mis-grupos', orden);
      setNuevoOrden(null);
      recargar();
      avisar('Orden guardado');
    }
  }

  const estiloGrupo = { ...placa, ...styles.grupo };

  if (nuevoOrden) {
    const mover = (desde: number, hasta: number) => {
      const orden = [...nuevoOrden];
      orden.splice(hasta, 0, ...orden.splice(desde, 1));
      setNuevoOrden(orden);
    };
    return (
      <Pantalla cabezal={cabezal}>
        <ThemedText themeColor="textSecondary">
          Mueve los grupos con las flechas. Este orden solo lo ves tú.
        </ThemedText>
        {nuevoOrden.map((grupo, i) => (
          <View key={grupo.id} style={estiloGrupo}>
            <DatosDelGrupo grupo={grupo} foto={fotos[rutaFoto('grupos', grupo.id)]} />
            <View style={styles.flechas}>
              <Boton
                titulo={`Subir ${grupo.nombre}`}
                icono="subir"
                soloIcono
                tipo="secundario"
                disabled={i === 0}
                onPress={() => mover(i, i - 1)}
              />
              <Boton
                titulo={`Bajar ${grupo.nombre}`}
                icono="bajar"
                soloIcono
                tipo="secundario"
                disabled={i === nuevoOrden.length - 1}
                onPress={() => mover(i, i + 1)}
              />
            </View>
          </View>
        ))}
        <MensajeError>{errorOrden}</MensajeError>
        <Boton
          titulo="Guardar orden"
          cargando={guardando}
          onPress={() => guardarOrden(nuevoOrden)}
        />
        <Boton
          titulo="Cancelar"
          tipo="secundario"
          disabled={guardando}
          onPress={() => {
            setErrorOrden(null);
            setNuevoOrden(null);
          }}
        />
      </Pantalla>
    );
  }

  return (
    <Pantalla cabezal={cabezal}>
      {invitar && (
        <ActivarNotificaciones
          onCambio={mirar}
          onCerrar={() => {
            cerrarInvitacion();
            setInvitacionCerrada(true);
            avisar('Las tienes siempre en tu perfil');
          }}
        />
      )}
      <MensajeError>{error}</MensajeError>
      {!grupos && !error && <Cargando />}
      {grupos?.length === 0 && (
        <Vacio
          sinDibujo
          titulo="Todavía no estás en ningún grupo"
          texto="Crea uno para jugar con tus amigos o entra en el suyo con un código."
        />
      )}
      {grupos?.map((grupo) => {
        const datos = (
          <DatosDelGrupo grupo={grupo} foto={fotos[rutaFoto('grupos', grupo.id)]} enLista />
        );
        const espera = grupo.juego !== undefined && meToca(grupo.juego);
        return (
          <Link key={grupo.id} href={{ pathname: '/grupos/ver', params: { id: grupo.id } }} asChild>
            <Pressable
              style={espera ? { ...estiloGrupo, ...ESPERA } : estiloGrupo}>
              {/* En amarillo, los grupos en los que falta que haga algo. */}
              {espera ? <SuperficieContext value="sol">{datos}</SuperficieContext> : datos}
            </Pressable>
          </Link>
        );
      })}
      <View style={styles.acciones}>
        <View style={styles.accion}>
          <Boton titulo="Crear grupo" icono="mas" onPress={() => router.push('/grupos/nuevo')} />
        </View>
        <View style={styles.accion}>
          <Boton
            titulo="Unirse a un grupo"
            icono="entrar"
            tipo="secundario"
            onPress={() => router.push('/grupos/unirse')}
          />
        </View>
        {grupos && grupos.length > 1 && (
          <View style={styles.accion}>
            <Boton
              titulo="Ordenar mis grupos"
              icono="ordenar"
              tipo="secundario"
              onPress={() => setNuevoOrden(grupos)}
            />
          </View>
        )}
      </View>
      {/* De una en una, para no llenar la pantalla de ayudas. */}
      {!invitar && <PonerEnMovil sitio="grupos" />}
    </Pantalla>
  );
}

type DatosDelGrupoProps = { grupo: MiGrupo; foto?: string; enLista?: boolean };

function DatosDelGrupo({ grupo, foto, enLista }: DatosDelGrupoProps) {
  const vidas = enLista ? misVidas(grupo.grupo_ediciones) : null;
  const enJuego = grupo.grupo_ediciones.some((edicion) => edicion.estado === 'activa');
  const flecha = enLista && <Icono nombre="siguiente" lado={20} color="textSecondary" />;
  return (
    <>
      <LineaDeMarco />
      <Foto uri={foto} nombre={grupo.nombre} lado={52} />
      <View style={styles.textos}>
        <View style={styles.nombreYVidas}>
          <ThemedText type="heading" role="heading" aria-level={2} style={styles.nombre}>
            {grupo.nombre}
          </ThemedText>
          {vidas && <Vidas vidas={vidas} />}
        </View>
        <View style={styles.detalles}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.jugadores}>
            {grupo.miembros_grupo[0].count} de {grupo.max_participantes} jugadores
          </ThemedText>
          {enJuego ? <Etiqueta tono="bien">En juego</Etiqueta> : flecha}
        </View>
        {/* Con juego, la flecha baja una línea, para que no se junte con la etiqueta. */}
        {enLista && (enJuego || grupo.juego) && (
          <View style={styles.debajo}>
            <View style={styles.textos}>
              {grupo.juego && <EstadoEnGrupo juego={grupo.juego} />}
            </View>
            {enJuego && flecha}
          </View>
        )}
      </View>
    </>
  );
}

const ESPERA = { backgroundColor: Colors.sol.background, borderColor: Colors.sol.marco };

const styles = StyleSheet.create({
  grupo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
  },
  textos: { flex: 1, gap: Spacing.one },
  // Las vidas quedan a la derecha del todo; si al nombre no le queda este ancho, bajan de línea.
  nombre: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 120,
    minWidth: 0, // Para que una palabra muy larga se parta en vez de salirse.
    fontSize: 21,
    lineHeight: 24,
  },
  nombreYVidas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    columnGap: Spacing.two,
    rowGap: Spacing.half,
  },
  debajo: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  detalles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    columnGap: Spacing.two,
    rowGap: Spacing.one,
  },
  jugadores: { flexGrow: 1 },
  flechas: { gap: Spacing.one },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  accion: { flexGrow: 1, flexBasis: 200 },
});
