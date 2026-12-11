/** Every insight Clearday has recorded, newest first (demo data, pinned before NOW = 19 Nov 2026).
 *  `layer` says which glyph layer the insight is about, so the list can show that layer's mark. */
export type Layer = 'core' | 'break' | 'itch' | 'travel';

export interface PastInsight {
  /** yyyy-mm-dd */
  date: string;
  tag: string;
  title: string;
  body: string;
  layer: Layer;
  /** Where tapping the insight goes. */
  to: string;
}

export const INSIGHT_HISTORY: PastInsight[] = [
  { date: '2026-11-12', tag: 'Product', layer: 'break', to: '/compare', title: 'Your new cleanser is helping',
    body: 'Breakout days dropped from 7 to 2 in the three weeks since you switched.' },
  { date: '2026-11-10', tag: 'Travel', layer: 'travel', to: '/travel', title: 'Flights make you itchy',
    body: 'Dry places and flights over 3 hours made you itchy within 2 days.' },
  { date: '2026-11-03', tag: 'Food', layer: 'break', to: '/food', title: 'Dairy shows up before breakouts',
    body: 'New spots showed up more often on days after you had dairy.' },
  { date: '2026-10-28', tag: 'Product', layer: 'core', to: '/product', title: 'Started tracking a new cleanser',
    body: 'Day 1 of Gentle foaming cleanser. Clearday will compare the next 4 weeks with the 4 before.' },
  { date: '2026-10-15', tag: 'Notes', layer: 'core', to: '/notes', title: 'Stressful weeks, rougher skin',
    body: 'Days you noted a stressful event were followed by rougher skin 2 days later.' },
  { date: '2026-09-21', tag: 'Skincare', layer: 'break', to: '/routine', title: 'Skipped nights came before breakouts',
    body: 'Breakouts were more likely the day after you skipped your night routine.' },
  { date: '2026-08-30', tag: 'Weather', layer: 'core', to: '/notes', title: 'Heatwave days felt oilier',
    body: 'During the August heatwave your skin felt meh or rough on 6 of 9 days.' },
  { date: '2026-07-14', tag: 'Travel', layer: 'itch', to: '/travel', title: 'Itch eased at the coast',
    body: 'On your July trip by the sea, itch dropped to 0 on every day you logged.' },
  { date: '2026-05-02', tag: 'Food', layer: 'core', to: '/food', title: 'Sweets made little difference',
    body: 'Days with sweets and days without looked about the same for your skin.' },
  { date: '2026-02-10', tag: 'Season', layer: 'itch', to: '/calendar', title: 'Winter brought more itch',
    body: 'January and early February had twice as many itchy or dry days as autumn.' },
  { date: '2025-12-05', tag: 'Milestone', layer: 'core', to: '/calendar', title: 'Your first 30 days logged',
    body: 'Enough data to start spotting patterns. Insights will appear here as they show up.' },
];
