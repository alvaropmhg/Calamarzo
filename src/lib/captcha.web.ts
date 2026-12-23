import { CLAVE_CAPTCHA } from '@/constants/captcha';
import { Colors, Radio, Spacing } from '@/constants/theme';

type Turnstile = {
  render: (caja: HTMLElement, opciones: Record<string, unknown>) => string | undefined;
  remove: (id: string) => void;
};

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
/** Lo que se espera si Cloudflare no contesta ni pide nada a la persona. */
const ESPERA_MS = 20_000;

let carga: Promise<Turnstile> | null = null;

function cargarTurnstile() {
  carga ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement('script');
    const fallar = () => {
      // Se quita para poder intentarlo otra vez.
      carga = null;
      script.remove();
      reject(new Error('No se ha podido cargar Turnstile.'));
    };
    script.src = SCRIPT;
    script.onload = () => {
      const { turnstile } = window as { turnstile?: Turnstile };
      if (turnstile) {
        resolve(turnstile);
      } else {
        fallar();
      }
    };
    script.onerror = fallar;
    document.head.append(script);
  });
  return carga;
}

/** Ventana que solo se ve si Cloudflare pide marcar la casilla. */
function crearVentana(onCancelar: () => void) {
  const fondo = document.createElement('div');
  fondo.style.cssText =
    'position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;' +
    'background:rgba(0,0,0,.6);opacity:0;pointer-events:none';

  const tarjeta = document.createElement('div');
  tarjeta.style.cssText =
    `display:flex;flex-direction:column;align-items:center;gap:${Spacing.three}px;` +
    `padding:${Spacing.three}px;border-radius:${Radio.grande}px;font-family:system-ui,sans-serif;` +
    `background:${Colors.light.backgroundElement};color:${Colors.light.text}`;

  const titulo = document.createElement('div');
  titulo.id = 'titulo-captcha';
  titulo.textContent = 'Comprueba que no eres un robot';
  titulo.style.cssText = 'font-weight:700';

  const caja = document.createElement('div');

  const cancelar = document.createElement('button');
  cancelar.type = 'button';
  cancelar.textContent = 'Cancelar';
  cancelar.style.cssText =
    `min-height:44px;padding:0 ${Spacing.four}px;border:0;background:none;cursor:pointer;` +
    `font:inherit;font-weight:700;color:${Colors.light.accent}`;
  cancelar.onclick = onCancelar;
  // Oculta, no se debe poder llegar a ella con el teclado.
  cancelar.hidden = true;

  tarjeta.append(titulo, caja, cancelar);
  fondo.append(tarjeta);
  document.body.append(fondo);

  const alPulsar = (evento: KeyboardEvent) => {
    if (evento.key === 'Escape') {
      onCancelar();
    }
  };
  return {
    caja,
    mostrar() {
      fondo.style.opacity = '1';
      fondo.style.pointerEvents = 'auto';
      tarjeta.setAttribute('role', 'dialog');
      tarjeta.setAttribute('aria-modal', 'true');
      tarjeta.setAttribute('aria-labelledby', titulo.id);
      cancelar.hidden = false;
      cancelar.focus();
      document.addEventListener('keydown', alPulsar);
    },
    cerrar() {
      document.removeEventListener('keydown', alPulsar);
      fondo.remove();
    },
  };
}

/**
 * Comprueba que hay una persona y devuelve la prueba para Supabase. Vale para una sola petición.
 * Si no se consigue, no devuelve nada: Supabase rechaza la petición si tiene la protección activada.
 */
export async function pedirCaptcha(): Promise<string | undefined> {
  if (!CLAVE_CAPTCHA) {
    return undefined;
  }
  let turnstile: Turnstile;
  try {
    turnstile = await cargarTurnstile();
  } catch {
    return undefined;
  }
  return new Promise((resolve) => {
    let id: string | undefined;
    const terminar = (prueba?: string) => {
      clearTimeout(espera);
      if (id) {
        turnstile.remove(id);
        id = undefined;
      }
      ventana.cerrar();
      resolve(prueba);
    };
    const espera = setTimeout(terminar, ESPERA_MS);
    const ventana = crearVentana(() => terminar());
    try {
      id = turnstile.render(ventana.caja, {
        sitekey: CLAVE_CAPTCHA,
        appearance: 'interaction-only',
        language: 'es',
        theme: 'light',
        retry: 'never',
        callback: (prueba: string) => terminar(prueba),
        'before-interactive-callback': () => {
          clearTimeout(espera);
          ventana.mostrar();
        },
        'error-callback': () => {
          terminar();
          return true;
        },
        'unsupported-callback': () => terminar(),
      });
    } catch {
      terminar();
    }
  });
}
