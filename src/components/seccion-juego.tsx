import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAviso } from '@/components/aviso';
import { Boton } from '@/components/boton';
import { Cabezal } from '@/components/cabezal';
import { Camiseta } from '@/components/camiseta';
import { CampoEmpate } from '@/components/campos-juego';
import { ConFoto } from '@/components/con-foto';
import { ElegirEquipo } from '@/components/elegir-equipo';
import { Cargando, Vacio } from '@/components/estado';
import { Etiqueta } from '@/components/etiqueta';
import { GuiaRapida } from '@/components/guia-rapida';
import { Icono } from '@/components/icono';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Vidas } from '@/components/vidas';
import { Spacing } from '@/constants/theme';
import { useAhora } from '@/hooks/use-ahora';
import { useConsulta } from '@/hooks/use-consulta';
import { mensajeDeError } from '@/lib/errores';
import { fechaYHora, tiempoQueQueda } from '@/lib/fechas';
import { rutaFoto } from '@/lib/fotos';
import { textoVidas, type Grupo } from '@/lib/grupos';
import { guiaVista, recordarGuiaVista } from '@/lib/guia';
import { pedirJuego, plazoVuelta, type Edicion, type Participante } from '@/lib/juego';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';

const MARCAS: Record<string, string> = { superada: '✓', fallada: '✗', pendiente: '…' };

/** Primero quien ha ganado, luego quien sigue y después quien llegó más lejos. */
function ordenar(participantes: Participante[]) {
  const puesto = (p: Participante) =>
    p.estado === 'ganador' ? 1000 : p.estado === 'vivo' ? 999 : (p.eliminado_en ?? 0);
  return [...participantes].sort((a, b) => puesto(b) - puesto(a));
}

function textoEstado(edicion: Edicion, yo: Participante | undefined) {
  if (!yo) {
    return {
      titulo: edicion.estado === 'activa' ? 'Juego en marcha' : 'Juego terminado',
      texto: 'No juegas esta vez, porque entraste en el grupo con el juego ya empezado.',
    };
  }
  if (yo.estado === 'ganador') {
    const ganadores = edicion.participantes.filter((p) => p.estado === 'ganador').length;
    return {
      titulo: '¡Has ganado!',
      texto:
        ganadores > 1 ? 'Compartes la victoria con otros jugadores.' : 'Nadie aguantó más que tú.',
    };
  }
  if (yo.estado === 'eliminado' && edicion.estado === 'activa' && plazoVuelta(yo)) {
    return {
      titulo: 'Has caído, pero puedes volver',
      texto: `Fallaste la jornada ${yo.eliminado_en} y te quedan vidas.`,
    };
  }
  if (yo.estado === 'eliminado') {
    return { titulo: 'Has quedado fuera', texto: `Caíste en la jornada ${yo.eliminado_en}.` };
  }
  return { titulo: 'Sigues en juego', texto: textoReglas(edicion) };
}

const textoReglas = (edicion: Edicion) =>
  edicion.permite_empate
    ? 'Sigues si tu equipo gana o empata. No puedes repetir equipo.'
    : 'Sigues solo si tu equipo gana. No puedes repetir equipo.';

/** Si todavía puede jugar: sigue o está a tiempo de volver. */
const puedeSeguir = (participante: Participante) =>
  participante.estado === 'vivo' ||
  (participante.estado === 'eliminado' && plazoVuelta(participante) !== null);

/** Hasta cuándo se puede elegir, con lo que falta. */
function Plazo({ limite, elegido }: { limite: string; elegido: boolean }) {
  const ahora = useAhora();
  return (
    <>
      <ThemedText type="smallBold">{tiempoQueQueda(limite, ahora)}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {elegido ? 'Puedes cambiar hasta el' : 'Tienes hasta el'} {fechaYHora(limite)}.
      </ThemedText>
    </>
  );
}

function EstadoParticipante({ participante }: { participante: Participante }) {
  switch (participante.estado) {
    case 'ganador':
      return <Etiqueta tono="oro">Ha ganado</Etiqueta>;
    case 'vivo':
      return <Etiqueta tono="bien">Sigue</Etiqueta>;
    default:
      if (plazoVuelta(participante)) {
        return <Etiqueta tono="oro">Puede volver</Etiqueta>;
      }
      return <Etiqueta tono="mal">{`Fuera en J${participante.eliminado_en}`}</Etiqueta>;
  }
}

function HaElegido({ si }: { si: boolean }) {
  const color = si ? 'accent' : 'gold';
  return (
    <View style={styles.seleccion}>
      <Icono nombre={si ? 'listo' : 'reloj'} lado={16} color={color} />
      <ThemedText type="small" themeColor={color}>
        {si ? 'Ya ha elegido' : 'Falta por elegir'}
      </ThemedText>
    </View>
  );
}

type SeccionJuegoProps = {
  grupo: Grupo;
  administro: boolean;
  fotos: Record<string, string>;
  onCambio: () => void;
};

export function SeccionJuego({ grupo, administro, fotos, onCambio }: SeccionJuegoProps) {
  const grupoId = grupo.id;
  const { sesion } = useSesion();
  const usuarioId = sesion?.user.id ?? '';
  const [conGuia, setConGuia] = useState(() => !guiaVista(usuarioId));
  const pedir = useCallback(() => pedirJuego(grupoId), [grupoId]);
  const { datos, error, recargar } = useConsulta(pedir, `juego:${grupoId}`);

  if (!datos) {
    return <Pantalla>{error ? <MensajeError>{error}</MensajeError> : <Cargando />}</Pantalla>;
  }
  const { edicion, jornada, elegidos } = datos;
  const recargarTodo = () => {
    recargar();
    onCambio();
  };
  const activa = edicion?.estado === 'activa';
  const empezar = !activa && administro && (
    <EmpezarJuego grupo={grupo} otro={edicion !== null} onEmpezado={recargarTodo} />
  );

  const yo = edicion?.participantes.find((p) => p.usuario_id === usuarioId);
  // Solo para quien puede jugar y todavía no ha elegido nunca en este grupo.
  const guia = conGuia && !yo?.selecciones.length && (!activa || yo?.estado === 'vivo') && (
    <GuiaRapida
      grupo={grupo}
      primeraVez
      onCerrar={() => {
        recordarGuiaVista(usuarioId);
        setConGuia(false);
      }}
    />
  );

  if (!edicion) {
    return (
      <Pantalla>
        {guia}
        <MensajeError>{error}</MensajeError>
        {empezar || (
          <Vacio
            titulo="El juego no ha empezado"
            texto="Empezará cuando lo decida quien administra el grupo."
          />
        )}
      </Pantalla>
    );
  }

  const heCaido = yo?.estado === 'eliminado';
  const misVidas = yo ? edicion.vidas - yo.perdonadas.length : 0;
  const plazo = activa && yo?.estado === 'eliminado' ? plazoVuelta(yo) : null;
  // La primera jornada ya ha cerrado si la próxima es otra o no queda ninguna.
  const hayResumen = jornada?.numero !== edicion.inicio.numero;
  const vivos = edicion.participantes.filter((p) => p.estado === 'vivo').length;

  // Con una jornada abierta, la cabecera dice lo que toca hacer.
  const meToca = activa && yo?.estado === 'vivo' && jornada !== null;
  const miEquipo = meToca && yo.selecciones.find((s) => s.jornada_id === jornada.id);
  const { titulo, texto } = meToca
    ? {
        titulo: miEquipo ? `Vas con ${miEquipo.equipos.nombre_corto}` : 'Te falta elegir',
        texto: null,
      }
    : textoEstado(edicion, yo);

  // Quién ha elegido solo importa mientras hay una jornada abierta.
  const eligiendo = activa && jornada && elegidos;
  const yaEligieron = edicion.participantes.filter(
    (p) => p.estado === 'vivo' && elegidos?.includes(p.id)
  ).length;

  return (
    <Pantalla
      cabezal={
        <Cabezal
          sobre={`${
            activa
              ? `${vivos} de ${edicion.participantes.length} siguen en juego`
              : 'Último juego terminado'
          } · ${edicion.temporadas.ligas.nombre}`}
          titulo={titulo}
          tituloLargo={titulo.length > 20}
          nivel={2}
          fondo={heCaido ? 'oscura' : 'campo'}
          {...(miEquipo
            ? { camiseta: miEquipo.equipo_id }
            : { dibujo: heCaido ? 'caido' : 'calamar' })}>
          {texto && <ThemedText themeColor="textSecondary">{texto}</ThemedText>}
          {meToca && jornada.limite && (
            <Plazo limite={jornada.limite} elegido={Boolean(miEquipo)} />
          )}
          {activa && yo && puedeSeguir(yo) && edicion.vidas > 0 && (
            <ThemedText type="smallBold">
              {misVidas === 1 ? 'Te queda' : 'Te quedan'} {misVidas} de {textoVidas(edicion.vidas)}
            </ThemedText>
          )}
        </Cabezal>
      }>
      {guia}
      <MensajeError>{error}</MensajeError>
      {hayResumen && (
        <Boton
          titulo="Ver el resumen de la jornada"
          tipo="secundario"
          icono="calendario"
          onPress={() => router.push({ pathname: '/grupos/jornada', params: { id: grupoId } })}
        />
      )}
      {plazo && (
        <VolverAEntrar
          edicionId={edicion.id}
          plazo={plazo}
          vidas={misVidas}
          onVuelto={recargarTodo}
        />
      )}
      {empezar}
      {activa && yo?.estado === 'vivo' && jornada && (
        <ElegirEquipo
          edicionId={edicion.id}
          temporadaId={edicion.temporada_id}
          jornada={jornada}
          yo={yo}
          conVidas={misVidas > 0}
          reglas={textoReglas(edicion)}
          onElegido={recargar}
        />
      )}
      <Tarjeta titulo="Jugadores">
        {eligiendo && (
          <ThemedText type="smallBold">
            Jornada {jornada.numero}: {yaEligieron === 1 ? 'ha' : 'han'} elegido {yaEligieron} de{' '}
            {vivos}
          </ThemedText>
        )}
        <ThemedText type="small" themeColor="textSecondary">
          Ves quién ha elegido ya, pero no qué equipo hasta que acaba el plazo.
        </ThemedText>
        {ordenar(edicion.participantes).map((participante) => (
          <View key={participante.id} style={styles.jugador}>
            <ConFoto
              uri={fotos[rutaFoto('usuarios', participante.usuario_id)]}
              nombre={participante.usuarios.nick}>
              <ThemedText style={styles.nick}>
                {participante.usuarios.nick}
                {participante.id === yo?.id && ' (tú)'}
              </ThemedText>
              {eligiendo && participante.estado === 'vivo' && (
                <HaElegido si={elegidos.includes(participante.id)} />
              )}
              {edicion.vidas > 0 && puedeSeguir(participante) && (
                <Vidas
                  vidas={{
                    quedan: edicion.vidas - participante.perdonadas.length,
                    total: edicion.vidas,
                  }}
                />
              )}
              {participante.selecciones.length > 0 && (
                <View style={styles.selecciones}>
                  {[...participante.selecciones]
                    .sort((a, b) => a.jornadas.numero - b.jornadas.numero)
                    .map((s) => (
                      <View
                        key={s.jornada_id}
                        role="img"
                        aria-label={`Jornada ${s.jornadas.numero}: ${s.equipos.nombre_corto}, ${s.resultado}`}
                        style={styles.seleccion}>
                        <Camiseta equipoId={s.equipo_id} lado={20} />
                        <ThemedText type="small" themeColor="textSecondary">
                          {MARCAS[s.resultado]}
                        </ThemedText>
                      </View>
                    ))}
                </View>
              )}
            </ConFoto>
            <EstadoParticipante participante={participante} />
          </View>
        ))}
      </Tarjeta>
      {/* Lo exigen las condiciones de football-data.org. */}
      <ThemedText type="small" themeColor="textSecondary">
        Football data provided by the Football-Data.org API
      </ThemedText>
    </Pantalla>
  );
}

type VolverAEntrarProps = {
  edicionId: string;
  plazo: string;
  vidas: number;
  onVuelto: () => void;
};

function VolverAEntrar({ edicionId, plazo, vidas, onVuelto }: VolverAEntrarProps) {
  const avisar = useAviso();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function volver() {
    setError(null);
    setEnviando(true);
    const { error: fallo } = await supabase.rpc('volver_a_entrar', { p_edicion_id: edicionId });
    setEnviando(false);
    if (fallo) {
      setError(mensajeDeError(fallo));
    } else {
      avisar('Has vuelto a entrar');
    }
    onVuelto();
  }

  return (
    <Tarjeta titulo="Segunda oportunidad">
      <ThemedText>
        Tienes hasta el {fechaYHora(plazo)} para volver y elegir equipo. Si no, quedarás fuera.
      </ThemedText>
      <ThemedText themeColor="textSecondary">
        Gastarás una vida y te {vidas === 2 ? 'quedará' : 'quedarán'} {vidas - 1}. No puedes repetir
        los equipos que ya usaste.
      </ThemedText>
      <MensajeError>{error}</MensajeError>
      <Boton titulo="Volver a entrar" cargando={enviando} onPress={volver} />
    </Tarjeta>
  );
}

type EmpezarJuegoProps = { grupo: Grupo; otro: boolean; onEmpezado: () => void };

function EmpezarJuego({ grupo, otro, onEmpezado }: EmpezarJuegoProps) {
  const avisar = useAviso();
  const [valeEmpate, setValeEmpate] = useState(false);
  const [empezando, setEmpezando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function empezar() {
    setError(null);
    setEmpezando(true);
    const { error: fallo } = await supabase.rpc('empezar_edicion', {
      p_grupo_id: grupo.id,
      p_permite_empate: valeEmpate,
    });
    setEmpezando(false);
    if (fallo) {
      setError(mensajeDeError(fallo));
      return;
    }
    avisar('El juego ha empezado');
    onEmpezado();
  }

  return (
    <Tarjeta titulo={otro ? 'Empezar otro juego' : 'Empezar el juego'}>
      <ThemedText themeColor="textSecondary">
        Empieza en la próxima jornada de {grupo.ligas.nombre}. Quien entre en el grupo antes de que
        cierre esa jornada también jugará.
      </ThemedText>
      <ThemedText themeColor="textSecondary">
        {grupo.vidas > 0
          ? `Cada jugador tiene ${textoVidas(grupo.vidas)} para volver si cae.`
          : 'Se juega sin segunda oportunidad.'}{' '}
        La liga y las vidas se cambian en los ajustes del grupo.
      </ThemedText>
      <CampoEmpate vale={valeEmpate} onCambio={setValeEmpate} />
      <MensajeError>{error}</MensajeError>
      <Boton
        titulo={empezando ? 'Empezando…' : 'Empezar el juego'}
        cargando={empezando}
        onPress={empezar}
      />
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  nick: { fontWeight: 700 },
  jugador: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  selecciones: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.two },
  seleccion: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
});
