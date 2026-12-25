import { useEffect, useState } from 'react';

const MEDIO_MINUTO = 30 * 1000;

/** La hora actual, puesta al día cada medio minuto. */
export function useAhora() {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const reloj = setInterval(() => setAhora(Date.now()), MEDIO_MINUTO);
    return () => clearInterval(reloj);
  }, []);
  return ahora;
}
