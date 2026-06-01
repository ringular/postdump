/**
 * PostDump Theme Tokens — Phase B Premium Refactor
 *
 * Design tokens compliant with:
 *  - design-taste-frontend (Anti-Slop, Anti-Center Bias)
 *  - high-end-visual-design (Double-Bezel, Spring Physics)
 *  - imagegen-frontend-mobile (Premium mobile palette + spacing)
 *
 * Naming convention: semantic first (e.g. "surface.primary"),
 * then descriptive ("blue.500") for brand colours only.
 */

// ─── Spring Physics ─────────────────────────────────────────────
export const springPhysics = {
  default: {
    type: 'spring' as const,
    stiffness: 100,
    damping: 20,
    mass: 1,
  },
  snappy: {
    type: 'spring' as const,
    stiffness: 300,
    damping: 25,
    mass: 0.8,
  },
  gentle: {
    type: 'spring' as const,
    stiffness: 120,
    damping: 14,
    mass: 1,
  },
  bouncy: {
    type: 'spring' as const,
    stiffness: 400,
    damping: 10,
    mass: 1,
  },
} as const;

// ─── Cubic Bezier Curves ────────────────────────────────────────
export const ease = {
  smooth: [0.16, 1, 0.3, 1] as const,
  bounceOut: [0.34, 1.56, 0.64, 1] as const,
  easeOut: [0, 0, 0.2, 1] as const,
} as const;

// ─── Animation Durations ────────────────────────────────────────
export const durations = {
  fast: 150,
  normal: 250,
  slow: 400,
  xslow: 700,
} as const;

// ─── Brand Palette ──────────────────────────────────────────────
export const brand = {
  primary: '#E07A5F',
  coral: '#E07A5F',
  coralDark: '#C45B3F',
  coralLight: '#F2CC8F',
  deepSlate: '#3D405B',
  deepSlateDark: '#2B2D42',
  charcoal: '#18181B',
  warmCream: '#FDFBF7',
} as const;

// ─── Platform Colours ───────────────────────────────────────────
export const platform = {
  linkedin: '#0A66C2',
  linkedinLight: '#E8F0FE',
  x: '#14171A',
  xLight: '#E8ECEF',
  reddit: '#FF4500',
  redditLight: '#FFE5DC',
} as const;

// ─── Semantic Colours — Light Mode ──────────────────────────────
const lightColours = {
  text: {
    primary: '#1A1A2E',
    secondary: '#6B7280',
    tertiary: '#9CA3AF',
    inverse: '#FFFFFF',
    placeholder: '#9CA3AF',
    error: '#DC2626',
    success: '#16A34A',
    warning: '#F59E0B',
    link: '#E07A5F',
  },
  background: {
    primary: brand.warmCream,
    secondary: '#F8F6F3',
    elevated: '#FFFFFF',
    overlay: 'rgba(24, 24, 27, 0.35)',
  },
  border: {
    default: '#E7E2DC',
    subtle: '#F0EDE8',
    focus: brand.coral,
    error: '#DC2626',
    hairline: 'rgba(0,0,0,0.06)',
  },
  surface: {
    primary: '#FFFFFF',
    secondary: '#F8F6F3',
    tertiary: '#EFEBE5',
    glass: 'rgba(255, 255, 255, 0.72)',
  },
  swipe: {
    right: '#2D6A4F',
    left: '#C1121F',
    up: brand.coral,
  },
};

// ─── Semantic Colours — Dark Mode ───────────────────────────────
const darkColours = {
  text: {
    primary: '#F1F5F9',
    secondary: '#94A3B8',
    tertiary: '#64748B',
    inverse: '#1A1A2E',
    placeholder: '#475569',
    error: '#F87171',
    success: '#4ADE80',
    warning: '#FBBF24',
    link: '#F2CC8F',
  },
  background: {
    primary: '#0B0D14',
    secondary: '#131620',
    elevated: '#1A1D2E',
    overlay: 'rgba(0, 0, 0, 0.6)',
  },
  border: {
    default: '#1E2335',
    subtle: '#151A2B',
    focus: brand.coralLight,
    error: '#F87171',
    hairline: 'rgba(255,255,255,0.06)',
  },
  surface: {
    primary: '#131620',
    secondary: '#1A1D2E',
    tertiary: '#252A3D',
    glass: 'rgba(19, 22, 32, 0.72)',
  },
  swipe: {
    right: '#4ADE80',
    left: '#F87171',
    up: brand.coralLight,
  },
};

// ─── Typography ─────────────────────────────────────────────────
export const typography = {
  family: {
    display: 'Outfit_600SemiBold',
    body: 'Outfit_400Regular',
    bodyMedium: 'Outfit_500Medium',
    bodySemi: 'Outfit_600SemiBold',
    bold: 'Outfit_700Bold',
    heading: 'Outfit_600SemiBold',
    mono: 'Courier',
  },
  size: {
    '2xs': 10,
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
    '5xl': 48,
  },
  weight: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
  lineHeight: {
    tight: 1.15,
    snug: 1.3,
    normal: 1.5,
    relaxed: 1.7,
  },
  letterSpacing: {
    tighter: -0.6,
    tight: -0.3,
    normal: 0,
    wide: 0.5,
    wider: 1.0,
  },
} as const;

export type TextStyle = ReturnType<typeof createTextStyle>;

export function createTextStyle(
  size: keyof typeof typography.size,
  weight: keyof typeof typography.weight = 'regular',
  lineHeight: keyof typeof typography.lineHeight = 'normal',
  letterSpacing: keyof typeof typography.letterSpacing = 'normal',
) {
  const weightToFamily: Record<string, string> = {
    '400': typography.family.body,
    '500': typography.family.bodyMedium,
    '600': typography.family.bodySemi,
    '700': typography.family.bold,
  };
  return {
    fontSize: typography.size[size],
    lineHeight: typography.size[size] * typography.lineHeight[lineHeight],
    letterSpacing: typography.letterSpacing[letterSpacing],
    fontFamily:
      weightToFamily[typography.weight[weight]] || typography.family.body,
    // fontWeight intentionally omitted — Android renders invisible text
    // when both fontFamily (loaded font file) and fontWeight are set.
  };
}

// Pre-computed text styles
export const textStyles = {
  h1: createTextStyle('5xl', 'bold', 'tight', 'tighter'),
  h2: createTextStyle('4xl', 'bold', 'tight', 'tighter'),
  h3: createTextStyle('3xl', 'semibold', 'tight', 'tight'),
  h4: createTextStyle('2xl', 'semibold', 'tight', 'tight'),
  h5: createTextStyle('xl', 'semibold', 'snug', 'tight'),
  bodyLg: createTextStyle('lg', 'regular', 'normal'),
  body: createTextStyle('md', 'regular', 'normal'),
  bodySm: createTextStyle('sm', 'regular', 'normal'),
  caption: createTextStyle('xs', 'regular', 'normal', 'wide'),
  labelLg: createTextStyle('md', 'medium', 'normal'),
  label: createTextStyle('sm', 'medium', 'normal'),
  micro: createTextStyle('2xs', 'medium', 'normal', 'wider'),
} as const;

// ─── Spacing ────────────────────────────────────────────────────
export const spacing = {
  '3xs': 2,
  '2xs': 4,
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 40,
  '4xl': 48,
  '5xl': 64,
  '6xl': 80,
} as const;

// ─── Border Radius ──────────────────────────────────────────────
export const borderRadius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 28,
  '4xl': 32,
  full: 9999,
} as const;

// ─── Shadows ────────────────────────────────────────────────────
export const shadows = {
  xs: {
    shadowColor: brand.deepSlate,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  sm: {
    shadowColor: brand.deepSlate,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  md: {
    shadowColor: brand.deepSlate,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  lg: {
    shadowColor: brand.deepSlate,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },
  xl: {
    shadowColor: brand.deepSlate,
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.12,
    shadowRadius: 40,
    elevation: 12,
  },
} as const;

// ─── Double Bezel Tokens (Doppelrand) ───────────────────────────
export const bezel = {
  outerPadding: 3,
  outerBorderWidth: 1,
  outerBorderOpacity: 0.08,
  outerRadiusLg: 24,
  outerRadiusMd: 18,
  outerRadiusSm: 13,
  innerRadiusLg: 21,
  innerRadiusMd: 15,
  innerRadiusSm: 10,
} as const;

// ─── Haptic Feedback Config ─────────────────────────────────────
export const haptics = {
  primaryPress: 'light',
  primarySuccess: 'success',
  destructive: 'warning',
  error: 'error',
  selection: 'selection',
};

// ─── Theme Object (loose typing — avoids light/dark literal mismatch) ────────
export type Theme = typeof lightTheme;

export const lightTheme = {
  colours: lightColours,
  typography,
  textStyles,
  spacing,
  borderRadius,
  shadows,
  brand,
  platform,
  springPhysics,
  ease,
  durations,
  bezel,
  haptics,
} as const;

export const darkTheme = {
  colours: darkColours,
  typography,
  textStyles,
  spacing,
  borderRadius,
  shadows,
  brand,
  platform,
  springPhysics,
  ease,
  durations,
  bezel,
  haptics,
} as const;
