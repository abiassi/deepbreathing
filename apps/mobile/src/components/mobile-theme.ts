// Plain values so the native shell and the DOM breathing surface use the same palette.
export const palette = {
  light: {
    canvas: '#fdf8f2', surface: '#fff9f3', card: '#fffdf9', text: '#422a1c',
    subtle: '#79543c', border: '#e5cdb9', handle: '#b89579', accent: '#0b756d',
    control: 'rgba(255,253,249,0.84)', shadow: 'rgba(72,40,18,0.10)',
  },
  dark: {
    canvas: '#221711', surface: '#2b1c16', card: '#37261e', text: '#f5dfcc',
    subtle: '#d3b39a', border: '#624737', handle: '#a07d65', accent: '#60d4c7',
    control: 'rgba(55,38,30,0.86)', shadow: 'rgba(0,0,0,0.26)',
  },
};

export type MobileTheme = keyof typeof palette;

export const metrics = {
  gutter: 24, sheetRadius: 28, cardRadius: 20, buttonRadius: 14,
  target: 44, actionHeight: 50, handleWidth: 42, handleHeight: 24,
  labelSize: 13, bodySize: 16,
};

export function surfaceVariables(theme: MobileTheme) {
  const colors = palette[theme];
  return {
    '--surface': colors.surface,
    '--surface-card': colors.card,
    '--surface-control': colors.control,
    '--surface-text': colors.text,
    '--surface-subtle': colors.subtle,
    '--surface-border': colors.border,
    '--surface-shadow': colors.shadow,
    '--card-radius': `${metrics.cardRadius}px`,
    '--button-radius': `${metrics.buttonRadius}px`,
  };
}
