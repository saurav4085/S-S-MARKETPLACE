import type { stages } from './catalog';

export const periods = [7, 30, 84] as const;
export const channels = ['ALL', 'ONLINE', 'WALK_IN'] as const;
export type Channel = (typeof channels)[number];
export type Period = (typeof periods)[number];
export type Sales = { gross: number; orders: number; units: number };
export type Day = Sales & { date: string };
export type Ranking = Sales & { id: string; name: string; detail: string };
export type SalesReport = {
  period: Period;
  channel: Channel;
  daily: Day[];
  categories: { name: string; gross: number }[];
  stages: Partial<Record<(typeof stages)[number], number>>;
  channels: Record<Exclude<Channel, 'ALL'>, Sales>;
  products: Ranking[];
  studios: Ranking[];
};

export function totals(rows: Sales[]) {
  const result = { gross: 0, orders: 0, units: 0 };
  for (const row of rows) {
    result.gross += row.gross;
    result.orders += row.orders;
    result.units += row.units;
  }
  return result;
}
