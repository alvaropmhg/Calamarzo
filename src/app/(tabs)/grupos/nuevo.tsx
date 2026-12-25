import { router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useState } from 'react';

import { useAviso } from '@/components/aviso';
import { Boton } from '@/components/boton';
import { CampoNombre, CamposOpcionales } from '@/components/campos-grupo';
import { CamposJuego } from '@/components/campos-juego';
import { ElegirFoto } from '@/components/elegir-foto';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { mensajeDeError } from '@/lib/errores';
import { guardarFoto, rutaFoto, type CambioFoto } from '@/lib/fotos';
import { revisarGrupo, type DatosGrupo } from '@/lib/grupos';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Crear grupo | Última Ronda' };
}

export default function NuevoGrupoScreen() {
  const avisar = useAviso();
  const [datos, setDatos] = useState<DatosGrupo>({
    nombre: '',
    descripcion: '',
    maximo: '20',
    publico: false,
    liga: 'PD',
    vidas: 1,
  });
  const [masOpciones, setMasOpciones] = useState(false);
  const [foto, setFoto] = useState<CambioFoto>(null);
  // El grupo ya creado, si su foto no se ha podido guardar.
  const [creado, setCreado] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function crear() {
    const problema = revisarGrupo(datos);
    setError(problema);
    if (problema) {
      // Lo que falla puede estar plegado.
      setMasOpciones(masOpciones || datos.nombre.trim().length >= 3);
      return;
    }
    setEnviando(true);
    const { data: id, error: fallo } = await supabase.rpc('crear_grupo', {
      p_nombre: datos.nombre,
      p_descripcion: datos.descripcion,
      p_tipo: datos.publico ? 'publico' : 'privado',
      p_max_participantes: Number(datos.maximo),
      p_liga: datos.liga,
      p_vidas: datos.vidas,
    });
    if (fallo) {
      setEnviando(false);
      setError(mensajeDeError(fallo));
      return;
    }
    await ponerFoto(id);
  }

  /** La foto necesita el id del grupo, así que se guarda después de crearlo. */
  async function ponerFoto(id: string) {
    setError(null);
    setEnviando(true);
    const falloFoto = await guardarFoto(rutaFoto('grupos', id), foto);
    setEnviando(false);
    if (falloFoto) {
      setCreado(id);
      setError(falloFoto);
      return;
    }
    abrir(id);
  }

  function abrir(id: string) {
    avisar('Grupo creado');
    router.replace({ pathname: '/grupos/ver', params: { id } });
  }

  const elegirFoto = (
    // Sin nombre todavía, un «+» en lugar de la inicial.
    <ElegirFoto nombre={datos.nombre.trim() || '+'} cambio={foto} onCambio={setFoto} />
  );

  // Sin el formulario, para que no se pueda crear el mismo grupo otra vez.
  if (creado) {
    return (
      <Pantalla estrecha>
        <Tarjeta titulo="Falta la foto">
          <ThemedText>
            El grupo {datos.nombre.trim()} ya está creado, pero sin foto. También puedes ponerla más
            tarde en los ajustes del grupo.
          </ThemedText>
          {elegirFoto}
        </Tarjeta>
        <MensajeError>{error}</MensajeError>
        <Boton
          titulo={enviando ? 'Guardando…' : 'Guardar foto'}
          cargando={enviando}
          disabled={!foto}
          onPress={() => ponerFoto(creado)}
        />
        <Boton
          titulo="Seguir sin foto"
          tipo="secundario"
          disabled={enviando}
          onPress={() => abrir(creado)}
        />
      </Pantalla>
    );
  }

  return (
    <Pantalla estrecha>
      <Tarjeta>
        <CampoNombre datos={datos} onCambio={setDatos} />
        <CamposJuego datos={datos} onCambio={setDatos} />
      </Tarjeta>
      <Boton
        titulo="Más opciones"
        icono={masOpciones ? 'subir' : 'bajar'}
        tipo="secundario"
        aria-expanded={masOpciones}
        onPress={() => setMasOpciones(!masOpciones)}
      />
      {masOpciones ? (
        <Tarjeta>
          <ThemedText type="smallBold">Foto del grupo (opcional)</ThemedText>
          {elegirFoto}
          <CamposOpcionales datos={datos} onCambio={setDatos} />
        </Tarjeta>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Foto, descripción, máximo de jugadores y grupo público. Puedes cambiarlo después en los
          ajustes del grupo.
        </ThemedText>
      )}
      <MensajeError>{error}</MensajeError>
      <Boton titulo={enviando ? 'Creando…' : 'Crear grupo'} cargando={enviando} onPress={crear} />
    </Pantalla>
  );
}
