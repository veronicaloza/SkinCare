import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { NOW, pastCode } from './history';

export interface Entry {
  /** 0 Great … 4 Rough */
  feel: number;
  /** spots | itch | red | oily | none */
  marks: Record<string, boolean>;
  /** 1 mild · 2 medium · 3 severe (used when marks.itch is on) */
  itchLevel: number;
}

export interface Food {
  coffee: number;
  water: number;
  foods: Record<string, boolean>;
  vit: boolean;
  vits: Record<string, boolean>;
}

export interface Routine {
  /** [morning, night] → step index → done */
  done: [Record<number, boolean>, Record<number, boolean>];
  skipped: boolean;
}

export const ROUTINES: [string, string, boolean?][][] = [
  [['Cleanser', 'Gentle foaming cleanser', true], ['Serum', 'Niacinamide 10%'], ['Moisturiser', 'Ceramide cream'], ['Sunscreen', 'SPF 50, fragrance-free']],
  [['Cleanser', 'Gentle foaming cleanser', true], ['Treatment', 'Retinol 0.2% · 3 nights a week'], ['Moisturiser', 'Ceramide cream']],
];

export interface Reminder {
  moment: string;
  what: string;
  title: string;
  body: string;
  on: boolean;
  /** Mon … Sun */
  days: boolean[];
  /** "HH:MM", 24-hour */
  time: string;
  /** Different time on Saturday and Sunday, or null for the same time. */
  weekendTime: string | null;
}

const ALL_WEEK = [true, true, true, true, true, true, true];

export const DEFAULT_REMINDERS: Reminder[] = [
  { moment: 'MORNING', what: 'How my skin feels', title: 'Morning check-in?', body: 'How does your skin feel today? It takes 20 seconds.', on: true, days: ALL_WEEK, time: '08:00', weekendTime: '10:00' },
  { moment: 'MIDDAY', what: 'What I ate & drank', title: 'Lunch check', body: 'Coffee count and food so far?', on: false, days: ALL_WEEK, time: '13:30', weekendTime: null },
  { moment: 'NIGHT', what: 'Skincare routine', title: 'Night routine done?', body: 'Tick it off before bed.', on: true, days: ALL_WEEK, time: '22:00', weekendTime: null },
];

interface Store {
  name: string;
  reminders: Reminder[];
  setReminder: (k: number, r: Partial<Reminder>) => void;
  /** Time today's entry was saved, or null. */
  loggedAt: string | null;
  entry: Entry;
  food: Food;
  foodOptions: string[];
  routine: Routine;
  /** Days logged in bulk from the calendar: "y-m-d" → glyph code. */
  bulk: Record<string, string>;
  logDays: (codes: Record<string, string>) => void;
  setEntry: (e: Partial<Entry>) => void;
  setFood: (f: Partial<Food>) => void;
  setFoodOptions: (o: string[]) => void;
  setRoutine: (r: Partial<Routine>) => void;
  saveToday: () => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [loggedAt, setLoggedAt] = useState<string | null>(null);
  const [entry, setEntryS] = useState<Entry>({ feel: 2, marks: { itch: true }, itchLevel: 1 });
  const [food, setFoodS] = useState<Food>({
    coffee: 2, water: 5, foods: { 'Oat milk': true, Sweets: true }, vit: true, vits: { Zinc: true, 'Vitamin D': true },
  });
  const [foodOptions, setFoodOptions] = useState(['Dairy', 'Oat milk', 'Sweets', 'Gluten', 'Fried food', 'Spicy food']);
  const [routine, setRoutineS] = useState<Routine>({ done: [{ 0: true, 1: true }, {}], skipped: false });

  const [bulk, setBulk] = useState<Record<string, string>>({});
  const [reminders, setReminders] = useState<Reminder[]>(DEFAULT_REMINDERS);

  const value = useMemo<Store>(() => ({
    name: 'Eric',
    loggedAt, entry, food, foodOptions, routine, bulk, reminders,
    setReminder: (k, r) => setReminders((all) => all.map((x, i) => (i === k ? { ...x, ...r } : x))),
    logDays: (codes) => setBulk((b) => ({ ...b, ...codes })),
    setEntry: (e) => setEntryS((s) => ({ ...s, ...e })),
    setFood: (f) => setFoodS((s) => ({ ...s, ...f })),
    setFoodOptions,
    setRoutine: (r) => setRoutineS((s) => ({ ...s, ...r })),
    saveToday: () => setLoggedAt(new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })),
  }), [loggedAt, entry, food, foodOptions, routine, bulk, reminders]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}

/** Itch level 0 (none) or 1–3. */
export const itchOf = (e: Entry) => (e.marks.itch ? e.itchLevel : 0);

/** Today's entry as a 4-char glyph code (feel, breakouts, itch, travel). */
export const codeOfEntry = (e: Entry) => `${e.feel}${e.marks.spots ? 1 : 0}${itchOf(e)}0`;

/** Code for any day: bulk-logged days, then today's entry, then demo history. */
export function useCodeAt() {
  const { bulk, loggedAt, entry } = useStore();
  return (y: number, m: number, d: number): string | null => {
    const b = bulk[`${y}-${m}-${d}`];
    if (b) return b;
    if (y === NOW.y && m === NOW.m && d === NOW.d) return loggedAt ? codeOfEntry(entry) : null;
    return pastCode(y, m, d);
  };
}
