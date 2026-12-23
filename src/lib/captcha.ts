/**
 * Las apps de Android e iPhone aún no hacen la comprobación: Turnstile necesita una página web.
 * Antes de publicarlas hay que añadirla, o nadie podrá entrar desde ellas.
 */
export async function pedirCaptcha(): Promise<string | undefined> {
  return undefined;
}
