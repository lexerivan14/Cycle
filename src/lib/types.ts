import type { DateKey } from './dates';

export type Flow = 'spotting' | 'light' | 'medium' | 'heavy';
export type Goal = 'track' | 'conceive';
export type Phase = 'menstrual' | 'follicular' | 'fertile' | 'ovulation' | 'luteal';

export interface DayLog {
  date: DateKey;
  flow?: Flow;
  symptoms: string[];
  mood?: string;
  sleepHours?: number;
  waterGlasses?: number;
  notes?: string;
  updatedAt: number;
}

export interface Settings {
  onboarded: boolean;
  cycleLength: number;
  periodLength: number;
  goal: Goal;
  pinHash?: string;
}

export const DEFAULT_SETTINGS: Settings = {
  onboarded: false,
  cycleLength: 28,
  periodLength: 5,
  goal: 'track',
};
