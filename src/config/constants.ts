// ============================================================
// Screen & Layout Constants
// ============================================================

// Safe area inset fallbacks (use react-native-safe-area-context in production)
export const SAFE_AREA_FALLBACK = { top: 44, bottom: 34, left: 0, right: 0 } as const;

// Screen breakpoints (not used directly in RN, but useful for responsive logic)
export const SCREEN = {
  SM: 375,  // iPhone SE
  MD: 390,  // iPhone 14
  LG: 430,  // iPhone 14 Pro Max
} as const;

// Card dimensions for swipe cards
export const CARD = {
  maxWidth: SCREEN.MD - 32, // screen minus horizontal padding
  minHeight: 280,
  swipeThreshold: 80,       // px to trigger swipe action
} as const;

// Bottom tab bar
export const TAB_BAR = {
  height: 60,
  iconSize: 26,
  fontSize: 12,
} as const;

// Animation durations (ms)
export const ANIMATION = {
  fast: 150,
  normal: 250,
  slow: 400,
} as const;

// Pagination
export const PAGE_SIZE = 20; // Items per page for draft/reply lists
