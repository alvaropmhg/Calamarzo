import { ThemedText } from '@/components/themed-text';

export function MensajeError({ children }: { children: string | null }) {
  return children ? (
    <ThemedText role="alert" themeColor="error">
      {children}
    </ThemedText>
  ) : null;
}
