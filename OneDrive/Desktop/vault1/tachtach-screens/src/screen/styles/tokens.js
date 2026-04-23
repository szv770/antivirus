const dark = {
  bg: '#12100C',
  text: '#EFE3C0',
  dim: 'rgba(239,227,192,.60)',
  muted: 'rgba(239,227,192,.30)',
  gold: '#D4A84B',
  goldBg: 'rgba(212,168,75,.13)',
  goldBd: 'rgba(212,168,75,.42)',
  surface: 'rgba(255,240,195,.045)',
  copper: '#B8803A',
  framePrimary: 'rgba(212,168,75,.16)',
  frameSecondary: 'rgba(212,168,75,.32)',
};

const parchment = {
  bg: '#F0E4C4',
  text: '#1C0E05',
  dim: 'rgba(28,14,5,.60)',
  muted: 'rgba(28,14,5,.30)',
  gold: '#8B5E00',
  goldBg: 'rgba(139,94,0,.13)',
  goldBd: 'rgba(139,94,0,.42)',
  surface: 'rgba(139,94,0,.045)',
  copper: '#6B4500',
  framePrimary: 'rgba(139,94,0,.16)',
  frameSecondary: 'rgba(139,94,0,.32)',
};

export function getTokens(theme, customTheme) {
  if (theme === 'parchment') return parchment;
  if (theme === 'custom' && customTheme) {
    // Generate a custom theme from primary + accent colors
    return { ...dark, gold: customTheme.primary || dark.gold };
  }
  return dark;
}

export const fonts = {
  hebrewPrimary: "'Frank Ruhl Libre', Georgia, serif",
  hebrewDisplay: "'Noto Serif Hebrew', serif",
  englishBody: "'EB Garamond', Georgia, serif",
  englishDisplay: "'Cormorant Garamond', serif",
};

export const slideTransition = {
  initial: { opacity: 0, scale: 1.014 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.986 },
  transition: { duration: 0.85, ease: [0.25, 0.46, 0.45, 0.94] },
};

export const animations = {
  slideIn: {
    initial: { opacity: 0, scale: 1.014 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.986 },
    transition: { duration: 0.85, ease: [0.25, 0.46, 0.45, 0.94] },
  },
  fadeUp: {
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -12 },
    transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] },
  },
  pageTurn: {
    initial: { opacity: 0, x: 20 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 },
    transition: { duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94] },
  },
};

export function ornamentDivider(tokens, symbol = '\u2726') {
  return { symbol, gradientColor: tokens.muted, accentColor: tokens.gold };
}

export default dark;
