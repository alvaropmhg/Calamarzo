/** Por ejemplo: "uno, dos y tres". */
export const enLista = (frases: string[]) =>
  frases.length > 1
    ? `${frases.slice(0, -1).join(', ')} y ${frases[frases.length - 1]}`
    : frases.join('');

export const conMayuscula = (frase: string) => frase.charAt(0).toUpperCase() + frase.slice(1);
