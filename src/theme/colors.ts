// Urja Sarthi Theme - Amber, Brown, Black, Yellow
export const colors = {
  // Primary Amber/Orange palette
  primary: {
    50: '#fffbeb',
    100: '#fef3c7',
    200: '#fde68a',
    300: '#fcd34d',
    400: '#fbbf24',
    500: '#f59e0b',
    600: '#d97706',
    700: '#b45309',
    800: '#92400e',
    900: '#78350f',
    950: '#451a03',
  },
  
  // Brown palette
  brown: {
    50: '#fdf8f6',
    100: '#f2e8e5',
    200: '#eaddd7',
    300: '#e0cec7',
    400: '#d2bab0',
    500: '#bfa094',
    600: '#a18072',
    700: '#977669',
    800: '#846358',
    900: '#43302b',
  },
  
  // Neutral (with warm tint)
  neutral: {
    50: '#fafaf9',
    100: '#f5f5f4',
    200: '#e7e5e4',
    300: '#d6d3d1',
    400: '#a8a29e',
    500: '#78716c',
    600: '#57534e',
    700: '#44403c',
    800: '#292524',
    900: '#1c1917',
    950: '#0c0a09',
  },
  
  // Status colors
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',
  
  // Semantic colors
  background: '#fafaf9',
  surface: '#ffffff',
  text: {
    primary: '#1c1917',
    secondary: '#57534e',
    tertiary: '#a8a29e',
    inverse: '#ffffff',
  },
  
  // Glass effect colors
  glass: {
    light: 'rgba(255, 255, 255, 0.7)',
    medium: 'rgba(255, 255, 255, 0.5)',
    dark: 'rgba(0, 0, 0, 0.3)',
    amber: 'rgba(245, 158, 11, 0.15)',
  },
};

export const gradients = {
  primary: ['#fbbf24', '#f59e0b', '#d97706'] as [string, string, ...string[]],
  secondary: ['#78350f', '#92400e', '#451a03'] as [string, string, ...string[]],
  amber: ['#fef3c7', '#fde68a', '#fcd34d'] as [string, string, ...string[]],
  brown: ['#d2bab0', '#a18072', '#846358'] as [string, string, ...string[]],
  dark: ['#292524', '#1c1917', '#0c0a09'] as [string, string, ...string[]],
  glass: ['rgba(255, 255, 255, 0.9)', 'rgba(255, 255, 255, 0.6)'] as [string, string, ...string[]],
};
