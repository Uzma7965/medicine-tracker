import { createContext, useContext } from 'react';

const light = {
  canvas: '#E9EDF6',
  white: '#FFFFFF',
  ink: '#241E42',
  muted: '#645F79',
  violet: '#583CC0',
  accent: '#6544D7',
  lavender: '#E2DFF8',
  pink: '#FCE3EE',
  border: '#CBD3E4',
  green: '#26795B',
  greenLight: '#E3F4EA',
  red: '#A73D52',
  redLight: '#FCE9ED',
};



const night: typeof light = {
  ...light, canvas:'#222038', ink:'#F6F3FF', muted:'#C6C0DC', violet:'#C2ACFF',
  accent:'#C2ACFF', lavender:'#403562', pink:'#562F4C', border:'#52496F',
  green:'#80E5B9', greenLight:'#193F38', red:'#FF9CAB', redLight:'#512939',
};

function palette(dark: boolean) {
const colors = dark ? night : light;
const gradients: Record<"page"|"brand"|"highlight", readonly [string,string,...string[]]> = {
  page: dark ? ['#191729', night.canvas, '#1A172B'] : ['#EFF2FA', colors.canvas, '#E5E9F5'],
  highlight: dark ? ['#372F59','#2D2849'] : ['#EEF1FB', '#DFDDF8'],
  brand: ['#947AFF', '#5633C5'],
} as const;

const typography = {
  heading: { fontSize: 34, fontWeight: '800', letterSpacing: -1, color: colors.ink },
  label: { fontSize: 15, fontWeight: '700', color: colors.ink },
  body: { fontSize: 15, lineHeight: 22, color: colors.muted },
} as const;

// Keep the light source at the upper left across all surfaces.
const neo = {
  panel: {
    backgroundColor: colors.canvas,
    boxShadow: dark ? '0 3px 10px #09071966' : '-6px -6px 14px rgba(255,255,255,0.96), 7px 8px 16px rgba(129,147,184,0.36)',
  },
  button: {
    backgroundColor: colors.canvas,
    boxShadow: dark ? '0 3px 10px #09071966' : '-3px -3px 7px rgba(255,255,255,0.98), 3px 4px 7px rgba(124,141,177,0.42)',
  },
  inset: {
    backgroundColor: dark ? '#19172D' : '#E5EAF4',
    boxShadow: dark ? '0 3px 10px #09071966' : 'inset 3px 3px 6px rgba(123,141,176,0.38), inset -3px -3px 6px rgba(255,255,255,0.95)',
  },
  accent: {
    backgroundColor: dark ? "#6342C6" : colors.violet,
    boxShadow: dark ? '0 3px 10px #09071966' : '-3px -3px 8px rgba(255,255,255,0.94), 4px 5px 9px rgba(74,56,145,0.32)',
  },
  selected: {
    backgroundColor: dark ? "#6342C6" : colors.violet,
    boxShadow: dark ? '0 3px 10px #09071966' : 'inset 3px 3px 6px rgba(38,21,110,0.52), inset -2px -2px 5px rgba(192,179,255,0.42)',
  },
};

const field = {
  ...neo.inset, borderColor: colors.border, borderWidth: 1, borderRadius: 12,
  padding: 14, fontSize: 16, color: colors.ink,
};

return { colors, gradients, typography, field, neo, dark };
}
const themes = { light: palette(false), dark: palette(true) };
export type Theme = ReturnType<typeof palette>;
export type Appearance = 'light' | 'dark' | 'system';
export const AppearanceContext = createContext({
  mode: 'light' as Appearance, dark: false, setMode: (_mode: Appearance) => {},
  reduceMotion: false, setReduceMotion: (_value: boolean) => {},
});
export function useAppearance() { return useContext(AppearanceContext); }
export function themed<T>(build: (theme: Theme) => T) {
  const lightStyles = build(themes.light);
  const darkStyles = build(themes.dark);
  return function useStyles() {
    return useAppearance().dark ? darkStyles : lightStyles;
  };
}
