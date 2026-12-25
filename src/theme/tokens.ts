/** Design tokens. Components take colours from `useTheme()`, never raw hex values. */

export const brand = {
  lime: '#C6F36A',
  purple: '#8B5CF6',
  blue: '#42C8FF',
  orange: '#FFAA55',
  night: '#15151F',
  mist: '#F7F7FA',
} as const;

export interface Palette {
  scheme: 'light' | 'dark';
  background: string;
  surface: string;
  /** Inputs, chips and tracks that sit on a surface. */
  sunken: string;
  line: string;
  text: string;
  textMuted: string;
  /** Links and selected icons. Readable on background and surface. */
  accent: string;
  /** Chart marks: at least 3:1 against `surface`. */
  mark: string;
  markQuiet: string;
  /** Second series next to `mark`. Told apart from it with every kind of colour vision. */
  markAlt: string;
  markAltQuiet: string;
  danger: string;
  scrim: string;
}

export const palettes: Record<'light' | 'dark', Palette> = {
  light: {
    scheme: 'light',
    background: brand.mist,
    surface: '#FFFFFF',
    sunken: '#ECECF3',
    line: '#DFDFE9',
    text: brand.night,
    textMuted: '#5D5D72',
    accent: '#6A3FD6',
    mark: brand.purple,
    markQuiet: '#CDBDF9',
    markAlt: '#D9730D',
    markAltQuiet: '#F3CFAE',
    danger: '#C22F45',
    scrim: 'rgba(21,21,31,0.5)',
  },
  dark: {
    scheme: 'dark',
    background: brand.night,
    surface: '#20202D',
    sunken: '#2D2D3D',
    line: '#38384A',
    text: brand.mist,
    textMuted: '#ABABC0',
    accent: brand.lime,
    mark: '#9B73F8',
    markQuiet: '#54457F',
    markAlt: '#D0812A',
    markAltQuiet: '#65482F',
    danger: '#FF8593',
    scrim: 'rgba(0,0,0,0.6)',
  },
};

/** Text on lime, blue and orange fields is always night: 9:1 or better. */
export const onBrand = brand.night;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** Radius follows size: small controls, cards, then full-bleed fields. */
export const radius = { control: 14, card: 22, field: 36, pill: 999 } as const;

export const gutter = 20;
/** Keeps lines readable on tablets. */
export const maxContentWidth = 640;

export const fonts = {
  display: 'Unbounded_700Bold',
  displayHeavy: 'Unbounded_800ExtraBold',
  body: 'Rubik_400Regular',
  medium: 'Rubik_500Medium',
  semibold: 'Rubik_600SemiBold',
} as const;

export const type = {
  hero: { fontFamily: fonts.displayHeavy, fontSize: 88, lineHeight: 96, letterSpacing: -4 },
  figure: { fontFamily: fonts.display, fontSize: 30, lineHeight: 38, letterSpacing: -1 },
  title: { fontFamily: fonts.display, fontSize: 24, lineHeight: 32, letterSpacing: -0.6 },
  heading: { fontFamily: fonts.display, fontSize: 16, lineHeight: 22, letterSpacing: -0.2 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23 },
  strong: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22 },
  label: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 19 },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
} as const;

export type TypeVariant = keyof typeof type;
