import type { MobileTheme } from '../mobile-theme';

// Tokens of the web surface (breathing-web/styles/source.css) that the shared palette does not carry.
export const tokens = {
  light: { ink: 'hsl(24, 33%, 12%)', muted: 'hsl(24, 23%, 35%)', control: '#ffffff', line: 'hsla(27, 44%, 86%, 0.6)', primary: '#f5743d' },
  dark: { ink: 'hsl(33, 80%, 95%)', muted: 'hsl(27, 32%, 75%)', control: 'hsl(20, 28%, 14%)', line: 'hsla(20, 19%, 28%, 0.6)', primary: '#f38a5e' },
} satisfies Record<MobileTheme, Record<string, string>>;

export const withAlpha = (hex: string, alpha: number) =>
  `${hex}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`;
