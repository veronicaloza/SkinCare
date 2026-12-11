/** Every day's log is drawn as a glyph of concentric layers:
 *  centre dot = how skin feels (bigger = rougher), solid ring = new breakouts,
 *  dashed ring = itch (thicker = itchier), dotted outer ring = travel.
 *  A day with a note has its date underlined in COLORS.note (blue). */
export const COLORS = {
  core: '#EB4213',   // red · how it feels
  break: '#8D7AE7',  // purple · breakouts
  itch: '#FF99DD',   // pink · itch / dryness
  note: '#1F5EFF',   // blue · underline under the date of a day with a note (5.1:1 on white)
  travel: '#7A9A1E', // leaf green · travel (deepened from #E0F398 so the dotted ring shows on white: 3.25:1)
};

/** How skin feels: four steps, 0 (Great) … 3 (Rough). */
export const FEELS = ['Great', 'Good', 'Meh', 'Rough'];
/** Highest feel index (Rough). */
export const FEEL_MAX = FEELS.length - 1;
/** Itch has three levels (1–3); the dashed ring gets thicker with each. */
export const ITCH = ['Mild', 'Medium', 'Severe'];
export const ITCH_W = [1.2, 2.0, 2.8];
export const CORES = [1.6, 4.6, 7.8, 11];

export interface DayCode {
  /** 0 Great … 4 Rough */
  f: number;
  b: boolean;
  /** itch 0 (none) or 1–3 (mild, medium, severe) */
  i: number;
  t: boolean;
}

/** Parse a 4-char code like "3021" (feel, breakouts, itch, travel). */
export function parseCode(code: string): DayCode {
  return { f: Math.min(FEEL_MAX, +code[0]), b: code[1] === '1', i: Math.min(3, +code[2]), t: code[3] === '1' };
}

/** "Meh skin · breakouts · severe itch · travelling" */
export function summary(d: DayCode): string {
  const parts = [`${FEELS[d.f]} skin`];
  if (d.b) parts.push('breakouts');
  if (d.i) parts.push(`${ITCH[d.i - 1].toLowerCase()} itch`);
  if (d.t) parts.push('travelling');
  return parts.join(' · ');
}

/** Demo history for November 2026 (today = Thu 19). */
export const NOV_CODES: Record<number, string> = {
  1: '2110', 2: '1000', 3: '1000', 4: '0000', 5: '1100', 6: '2100', 7: '3131', 8: '2120',
  9: '1000', 10: '1001', 11: '2000', 12: '1000', 13: '3131', 14: '2010', 15: '1001',
  16: '3021', 17: '2020', 18: '3030',
};
export const TODAY = 19;
