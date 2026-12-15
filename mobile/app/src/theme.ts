import { useColorScheme } from 'react-native';

const light = { background: '#F8FAFC', surface: '#FFFFFF', foreground: '#0F172A', muted: '#64748B', border: '#CBD5E1', brand: '#6129D1', action: '#6129D1', accent: '#F0E6F7', danger: '#DC2626' };
const dark = { background: '#0D141F', surface: '#141F2E', foreground: '#E9EDF2', muted: '#94A3B8', border: '#334155', brand: '#A588F7', action: '#7953D6', accent: '#2F2545', danger: '#F87171' };
export type Colors = typeof light;
export function useColors(): Colors { return useColorScheme() === 'dark' ? dark : light; }
