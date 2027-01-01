import type { DailyActivityPoint, SampleAppItem } from '../types';

export const SAMPLE_WEEKLY_ACTIVITY: DailyActivityPoint[] = [
  { day: 'Mon', activeHours: 6.4, idleHours: 1.2 },
  { day: 'Tue', activeHours: 7.1, idleHours: 0.9 },
  { day: 'Wed', activeHours: 5.8, idleHours: 1.6 },
  { day: 'Thu', activeHours: 7.6, idleHours: 0.8 },
  { day: 'Fri', activeHours: 6.2, idleHours: 1.4 },
  { day: 'Sat', activeHours: 3.9, idleHours: 2.1 },
  { day: 'Sun', activeHours: 4.5, idleHours: 1.8 },
];

export const SAMPLE_TOP_APPS: SampleAppItem[] = [
  { name: 'Visual Studio Code', category: 'Development', duration: '3h 42m', sharePercent: 52 },
  { name: 'Google Chrome', category: 'Browsing', duration: '1h 55m', sharePercent: 27 },
  { name: 'Windows Terminal', category: 'Development', duration: '0h 48m', sharePercent: 11 },
  { name: 'Obsidian', category: 'Knowledge', duration: '0h 41m', sharePercent: 10 },
];
