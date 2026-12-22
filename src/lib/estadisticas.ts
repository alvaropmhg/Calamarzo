/** Porcentaje de elecciones acertadas, o un guion si aún no hay ninguna resuelta. */
export function porcentajeAcierto(aciertos: number, fallos: number) {
  const total = aciertos + fallos;
  return total === 0 ? '–' : `${Math.round((100 * aciertos) / total)} %`;
}
