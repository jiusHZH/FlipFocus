import { Platform, TextStyle, ViewStyle } from 'react-native';

export const colors = {
  bgCanvas: '#F8FAF5',
  bgSurface: '#FFFFFF',
  bgSurfaceMuted: '#EFF7EE',
  bgMintAccent: '#E3F2E5',
  borderSubtle: '#DCEADE',
  primary: '#2E7D52',
  primaryDark: '#205E40',
  primaryLight: '#4D9A6A',
  grass: '#7EC08E',
  sage: '#B8DFC0',
  textPrimary: '#1B3527',
  textSecondary: '#587464',
  textMuted: '#6C8472',
  warning: '#D98634',
  warningInk: '#884B18',
  warningPaper: '#FFF6E8',
  danger: '#AA4234',
} as const;

export const subjectColors = ['#2F855A', '#4A9D68', '#6BB371', '#3D7A5E', '#7FA650', '#2A6F56'];

// Older subjects can carry any RGB color accepted by the API.
export function plantColor(hex: string) {
  const red = parseInt(hex.slice(1, 3), 16);
  const green = parseInt(hex.slice(3, 5), 16);
  const blue = parseInt(hex.slice(5, 7), 16);
  return green > red && green > blue ? hex : colors.primary;
}

export const spacing = { xs: 6, sm: 10, md: 16, lg: 22, xl: 30 } as const;
export const radius = { sm: 10, md: 16, lg: 24, drawer: 36, pill: 999 } as const;

export const type = {
  title: { color: colors.textPrimary, fontSize: 30, lineHeight: 37, fontWeight: '700', letterSpacing: -0.7 },
  heading: { color: colors.textPrimary, fontSize: 18, lineHeight: 25, fontWeight: '600' },
  body: { color: colors.textSecondary, fontSize: 15, lineHeight: 22 },
  label: { color: colors.textPrimary, fontSize: 14, fontWeight: '600' },
  journal: { color: colors.textPrimary, fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 18, lineHeight: 32 },
} satisfies Record<string, TextStyle>;

export const shadows = {
  paper: { boxShadow: '0 4px 16px rgba(33, 82, 52, 0.06)' },
  floating: { boxShadow: '0 6px 18px rgba(24, 87, 51, 0.18)' },
  drawer: { boxShadow: '0 -6px 24px rgba(27, 68, 42, 0.09)' },
} satisfies Record<string, ViewStyle>;
