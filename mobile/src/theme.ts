/**
 * VCHUKI design tokens — "Indigo & Sun" retail system.
 * Crisp white ground, deep indigo `brand` (logo, announcement bar, active states),
 * sun-gold `accent` for badges, stars and CTAs, and a night-indigo palette for the Deals screen.
 * Indigo is a nod to Jodhpur's blue city; gold is the Thar sun.
 * D-DIN Pro does the retail work (Nobero's DIN look); Barlow Condensed for banner headlines; Playfair only for the Deals headline.
 */
export const colors = {
  bg: '#FFFFFF',
  surface: '#FFFFFF',
  sand: '#F2F2F5', // image wells, skeletons, service band
  line: '#E5E5EB',
  ink: '#16161D', // primary text
  inkSoft: '#2E3047',
  muted: '#6B6C80',
  faint: '#A2A3B3',
  brand: '#262C66', // brand indigo — logo, header icons, announcement bar, active tab
  brandWash: '#ECEDF7',
  accent: '#E2BC4F', // sun-gold — highlight fills, CTAs, stars, accents on dark panels
  accentDeep: '#262C66', // accent-coloured text/icons on white (indigo for contrast)
  accentWash: '#FBF4DF',
  night: '#1E2350', // dark editorial panels (VIP, story)
  nightText: '#F4F5FB',
  gold: '#E5C25A', // BESTSELLER badges, hero CTA
  goldInk: '#1A1608',
  save: '#1E8A43', // "₹200 OFF" savings text
  deal: '#3BE07B', // countdown digits on the Deals screen
  dealBg: '#04071C',
  dealBg2: '#0B1647',
  live: '#E5232E',
  review: '#111114', // review cards
  success: '#1E8A43',
  successWash: '#E5F4EA',
  warning: '#A86A12',
  warningWash: '#FBF1DE',
  danger: '#D93636',
  dangerWash: '#FDECEA',
  white: '#FFFFFF',
  onInk: '#FFFFFF',
  onAccent: '#1A1608', // text on gold
  bar: 'rgba(255,255,255,0.98)',
  glass: 'rgba(255,255,255,0.86)',
  goldLine: 'rgba(226,188,79,0.35)',
} as const;

export const fonts = {
  // D-DIN Pro: the DIN letterforms of Nobero's UI. Barlow Condensed for banner headlines
  // ("SHACKETS & JACKETS" style). The serif is kept only for the Deals headline. ₹ falls back to the system font.
  display: 'DDIN-600',
  displayItalic: 'DDIN-500',
  displayBold: 'DDIN-700',
  condensed: 'BarlowCondensed_700Bold',
  condensedHeavy: 'BarlowCondensed_800ExtraBold',
  condensedSemi: 'BarlowCondensed_600SemiBold',
  serifBold: 'PlayfairDisplay_600SemiBold',
  body: 'DDIN-400',
  medium: 'DDIN-500',
  semibold: 'DDIN-600',
  bold: 'DDIN-700',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 } as const;
export const radius = { sm: 4, md: 6, lg: 10, xl: 16, pill: 999 } as const;
export const GUTTER = 16;
/** Bottom padding so scroll content clears the tab bar. */
export const TAB_SPACE = 96;

export const shadow = {
  card: {
    shadowColor: '#0B0F2E',
    shadowOpacity: 0.07,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  float: {
    shadowColor: '#0B0F2E',
    shadowOpacity: 0.16,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
} as const;
