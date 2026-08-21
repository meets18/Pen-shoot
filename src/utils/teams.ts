import { Team } from '../types';

export const DEFAULT_TEAMS: Team[] = [
  {
    id: 'london-lions',
    name: 'London Lions',
    shortName: 'LDN',
    city: 'London',
    primaryColor: '#dc2626', // Red
    secondaryColor: '#ffffff', // White
    accentColor: '#1e3a8a', // Royal Blue
    gkColor: '#10b981', // Bright Emerald
    pattern: 'solid',
    badgeIcon: 'Crown',
  },
  {
    id: 'rio-united',
    name: 'Rio United',
    shortName: 'RIO',
    city: 'Rio de Janeiro',
    primaryColor: '#facc15', // Canary Yellow
    secondaryColor: '#16a34a', // Green
    accentColor: '#2563eb', // Blue
    gkColor: '#9333ea', // Purple
    pattern: 'solid',
    badgeIcon: 'Sun',
  },
  {
    id: 'tokyo-blue',
    name: 'Tokyo Blue',
    shortName: 'TKY',
    city: 'Tokyo',
    primaryColor: '#2563eb', // Blue
    secondaryColor: '#ffffff', // White
    accentColor: '#ef4444', // Red sun
    gkColor: '#f97316', // Orange
    pattern: 'halves',
    badgeIcon: 'Zap',
  },
  {
    id: 'buenos-aires-fc',
    name: 'Buenos Aires FC',
    shortName: 'BUE',
    city: 'Buenos Aires',
    primaryColor: '#38bdf8', // Sky blue
    secondaryColor: '#ffffff', // White
    accentColor: '#f59e0b', // Gold sun
    gkColor: '#047857', // Forest green
    pattern: 'stripes',
    badgeIcon: 'Star',
  },
  {
    id: 'berlin-fc',
    name: 'Berlin FC',
    shortName: 'BER',
    city: 'Berlin',
    primaryColor: '#18181b', // Black
    secondaryColor: '#dc2626', // Red
    accentColor: '#eab308', // Gold
    gkColor: '#06b6d4', // Cyan
    pattern: 'sash',
    badgeIcon: 'Shield',
  },
  {
    id: 'mumbai-fc',
    name: 'Mumbai FC',
    shortName: 'MUM',
    city: 'Mumbai',
    primaryColor: '#1d4ed8', // Royal Blue
    secondaryColor: '#ea580c', // Saffron
    accentColor: '#15803d', // Green
    gkColor: '#e11d48', // Crimson
    pattern: 'halves',
    badgeIcon: 'Flame',
  },
  {
    id: 'madrid-royals',
    name: 'Madrid Royals',
    shortName: 'MDR',
    city: 'Madrid',
    primaryColor: '#ffffff', // Pure White
    secondaryColor: '#7c3aed', // Purple
    accentColor: '#eab308', // Gold
    gkColor: '#0284c7', // Sky Blue
    pattern: 'solid',
    badgeIcon: 'Trophy',
  },
  {
    id: 'paris-stars',
    name: 'Paris Stars',
    shortName: 'PAR',
    city: 'Paris',
    primaryColor: '#172554', // Dark Navy
    secondaryColor: '#dc2626', // Red
    accentColor: '#e2e8f0', // Silver
    gkColor: '#eab308', // Bright Yellow
    pattern: 'sash',
    badgeIcon: 'Sparkles',
  }
];

export const PRESET_JERSEY_COLORS = [
  '#dc2626', // Red
  '#2563eb', // Blue
  '#16a34a', // Green
  '#facc15', // Yellow
  '#ea580c', // Orange
  '#9333ea', // Purple
  '#06b6d4', // Cyan
  '#ffffff', // White
  '#18181b', // Black
  '#38bdf8', // Sky Blue
  '#e11d48', // Rose
  '#84cc16', // Lime
];
