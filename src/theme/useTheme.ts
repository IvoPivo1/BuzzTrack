import { useColorScheme } from 'react-native';

import { useAppData } from '@/state/AppData';

import { palettes, type Palette } from './tokens';

export function useTheme(): Palette {
  const { preferences } = useAppData();
  const system = useColorScheme();
  const scheme = preferences.theme === 'system' ? system : preferences.theme;
  return palettes[scheme === 'light' ? 'light' : 'dark'];
}
