import { use } from 'react';

import { SuperficieContext } from '@/components/superficie';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

/** Los colores que tocan: los del bloque lima u oscuro en el que se está, o los del modo elegido. */
export function useTheme() {
  const superficie = use(SuperficieContext);
  const scheme = useColorScheme();
  return Colors[superficie ?? (scheme === 'dark' ? 'dark' : 'light')];
}
