export const PAGE_MAX_WIDTH = 950;
export const WIDE_BREAKPOINT = 768;

export interface OkuboxdPalette {
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string; // Burgundy (Bordo) for "Okudum" & primary actions
  accentSoft: string;
  onAccent: string;
  star: string; // Warm antique gold for ratings
  want: string; // Khaki (Haki) for "Okuyacağım"
  wantSoft: string;
  onWant: string;
  favorite: string; // Deep crimson-burgundy for "Favoriler"
  favoriteSoft: string;
  onFavorite: string;
  danger: string;
}

const NOSTALGIC_CREAM_PALETTE: OkuboxdPalette = {
  background: '#F7F3EA', // Off-white cream (krem beyazımsı)
  surface: '#FCF9F2', // Antique ivory
  surfaceElevated: '#EFE8DA', // Warm parchment
  border: '#DDD2BE', // Warm linen
  text: '#2A1E1B', // Deep vintage ink
  textSecondary: '#5B4F43', // Warm sepia-khaki
  textMuted: '#867A6B', // Muted taupe
  accent: '#7A1C2E', // Deep burgundy (Bordo)
  accentSoft: 'rgba(122, 28, 46, 0.11)',
  onAccent: '#FAF6EE',
  star: '#D49B2A', // Warm honey yellow/gold (Bal sarısı)
  want: '#586342', // Khaki (Haki)
  wantSoft: 'rgba(88, 99, 66, 0.13)',
  onWant: '#FAF6EE',
  favorite: '#9B2743', // Vintage rose-burgundy
  favoriteSoft: 'rgba(155, 39, 67, 0.11)',
  onFavorite: '#FAF6EE',
  danger: '#A82424',
};

const ESPRESSO_DARK_PALETTE: OkuboxdPalette = {
  background: '#241A15', // Rich roasted espresso brown (tok kahverengi)
  surface: '#2E211B', // Deep walnut card surface
  surfaceElevated: '#3A2A22', // Warm cocoa elevated surface
  border: '#4D3A2F', // Toasted chestnut hairline border
  text: '#F5EFE4', // Warm antique cream ink
  textSecondary: '#C8B9A6', // Soft latte-taupe
  textMuted: '#9B8A78', // Muted cinnamon-taupe
  accent: '#B83B52', // Luminous ruby-burgundy (Bordo)
  accentSoft: 'rgba(184, 59, 82, 0.22)',
  onAccent: '#FAF6EE',
  star: '#E3AD42', // Warm glowing honey gold (Bal sarısı)
  want: '#7D8F5E', // Luminous moss-khaki (Haki)
  wantSoft: 'rgba(125, 143, 94, 0.22)',
  onWant: '#FAF6EE',
  favorite: '#C94B65', // Warm rose-burgundy
  favoriteSoft: 'rgba(201, 75, 101, 0.22)',
  onFavorite: '#FAF6EE',
  danger: '#D95B5B',
};

export const OkuboxdColors: Record<'dark' | 'light', OkuboxdPalette> = {
  dark: ESPRESSO_DARK_PALETTE,
  light: NOSTALGIC_CREAM_PALETTE,
};
