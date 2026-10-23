// Source: hmchurch/frontend/src/app/globals.css (Tailwind theme variables)
export const colors = {
  light: {
    background: '#EADFC9', // Sand-Vanilla Beige
    surface: '#FCFAF7', // Cream Off-white
    text: '#2C1D13', // Deep Espresso Brown
    secondary: '#583F2F', // Rich dark brown
    accent: '#9E6F48', // Bronze Gold
    accentDark: '#7A5333',
    border: '#CBB69F', // Warm border
    grey: '#D6AF8A', // Caramel Gold
    burgundy: '#991B1B', // Red notice
    burgundyLight: '#B91C1C',
    green: '#14532D',
    cardBg: 'rgba(255, 255, 255, 0.75)',
    cardBorder: 'rgba(158, 111, 72, 0.35)',
    chipBg: 'rgba(158, 111, 72, 0.12)',
  },
  dark: {
    background: '#302016', // Cinnamon Cocoa Brown
    surface: '#20140D', // Deep cocoa surface
    cardBg: '#3A281C', // Dark Cocoa card
    text: '#FCFAF7', // Bright Cream Off-white
    secondary: '#DBCAB9', // Light Warm Sand
    accent: '#EAD0B9', // Pale Champagne Gold
    accentDark: '#F7DFCA',
    border: '#705440', // Cocoa border
    grey: '#705440',
    burgundy: '#F87171', // Red notice (dark)
    burgundyLight: '#FCA5A5',
    green: '#4ADE80',
    cardBorder: 'rgba(234, 208, 185, 0.3)',
    chipBg: 'rgba(234, 208, 185, 0.15)',
  },
} as const;

export type ThemePalette = typeof colors.light | typeof colors.dark;
