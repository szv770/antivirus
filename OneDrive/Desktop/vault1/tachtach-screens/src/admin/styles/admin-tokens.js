// Admin design tokens — mirrors screen palette with admin-specific additions

export const colors = {
  bg: '#12100C',
  text: '#EFE3C0',
  dim: 'rgba(239,227,192,.60)',
  muted: 'rgba(239,227,192,.30)',
  gold: '#D4A84B',
  goldBg: 'rgba(212,168,75,.13)',
  goldBd: 'rgba(212,168,75,.42)',
  surface: 'rgba(255,240,195,.045)',
  surfaceHover: 'rgba(255,240,195,.08)',
  copper: '#B8803A',
  danger: '#C4342D',
  dangerBg: 'rgba(196,52,45,.13)',
  success: '#4CAF50',
  successBg: 'rgba(76,175,80,.13)',
};

export const adminFonts = {
  hebrewPrimary: "'Frank Ruhl Libre', Georgia, serif",
  hebrewDisplay: "'Noto Serif Hebrew', serif",
  englishBody: "'EB Garamond', Georgia, serif",
  englishDisplay: "'Cormorant Garamond', serif",
};

export const inputStyle = {
  background: colors.surface,
  border: `1px solid ${colors.muted}`,
  borderRadius: '4px',
  color: colors.text,
  padding: '8px 12px',
  fontFamily: adminFonts.hebrewPrimary,
  fontSize: '14px',
  outline: 'none',
  width: '100%',
};

export const buttonPrimary = {
  background: colors.gold,
  color: colors.bg,
  border: 'none',
  borderRadius: '4px',
  padding: '8px 20px',
  fontFamily: adminFonts.hebrewPrimary,
  fontSize: '14px',
  fontWeight: 500,
  cursor: 'pointer',
  transition: 'opacity .15s',
};

export const buttonSecondary = {
  background: 'transparent',
  color: colors.text,
  border: `1px solid ${colors.muted}`,
  borderRadius: '4px',
  padding: '8px 16px',
  fontFamily: adminFonts.hebrewPrimary,
  fontSize: '14px',
  cursor: 'pointer',
  transition: 'opacity .15s',
};

export const buttonDanger = {
  background: colors.dangerBg,
  color: colors.danger,
  border: `1px solid ${colors.danger}`,
  borderRadius: '4px',
  padding: '8px 16px',
  fontFamily: adminFonts.hebrewPrimary,
  fontSize: '14px',
  cursor: 'pointer',
  transition: 'opacity .15s',
};
