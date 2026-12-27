import { Prisma, type Stage } from '@prisma/client';
import { totals, type Channel, type Period, type Ranking, type Sales, type SalesReport } from '../shared/analytics';
import { db } from './db';

const day = 86_400_000;
const ist = 330 * 60_000;

export async function salesReport(period: Period, channel: Channel): Promise<SalesReport> {
  // Prisma stores UTC timestamps. Include today in IST and the preceding comparison period.
  const now = Date.now();
  const tomorrow = Math.floor((now + ist) / day) * day + day - ist;
  const start = tomorrow - 2 * period * day;
  const current = new Date(tomorrow - period * day);
  const scope = Prisma.sql`o."paymentState" <> 'PENDING'
    AND o."createdAt" <= ${new Date(now)}
    ${channel === 'ALL' ? Prisma.empty : Prisma.sql`AND o.channel = ${channel}::"Channel"`}`;

  type DailyRow = Sales & { date: string; stage: Stage; channel: Exclude<Channel, 'ALL'> };
  type RankRow = Ranking & { kind: 'products' | 'studios' | 'categories' };
  const [rows, rankings] = await db.$transaction([
    // Count each order once even when it contains several products.
    db.$queryRaw<DailyRow[]>`
      WITH orders AS (
        SELECT o.id, o.stage, o.channel, o.total, o."createdAt", SUM(i.quantity) AS units
        FROM "Order" o JOIN "OrderItem" i ON i."orderId" = o.id
        WHERE ${scope} AND o."createdAt" >= ${new Date(start)}
        GROUP BY o.id
      )
      SELECT to_char("createdAt" + interval '330 minutes', 'YYYY-MM-DD') AS date, stage, channel,
        count(*)::int AS orders, sum(total)::float8 AS gross, sum(units)::float8 AS units
      FROM orders GROUP BY 1, 2, 3`,
    // Prices are captured at purchase. Group by stable IDs even if a listing is renamed.
    db.$queryRaw<RankRow[]>`
      WITH sales AS (
        SELECT CASE WHEN GROUPING(p.id) = 0 THEN 'products'
                    WHEN GROUPING(v.id) = 0 THEN 'studios' ELSE 'categories' END AS kind,
          COALESCE(p.id::text, v.id::text, p.category) AS id,
          COALESCE(p.name, v.studio, p.category) AS name,
          COALESCE(v.city, max(v.studio)) AS detail,
          count(DISTINCT o.id)::int AS orders, sum(i.quantity)::float8 AS units,
          sum(i."unitPrice"::bigint * i.quantity)::float8 AS gross
        FROM "Order" o JOIN "OrderItem" i ON i."orderId" = o.id
        JOIN "Product" p ON p.id = i."productId" JOIN "Vendor" v ON v.id = o."vendorId"
        WHERE ${scope} AND o."createdAt" >= ${current}
        GROUP BY GROUPING SETS ((p.id, p.name), (v.id, v.studio, v.city), (p.category))
      )
      SELECT * FROM (SELECT *, row_number() OVER (PARTITION BY kind ORDER BY gross DESC, id) AS rank FROM sales) ranked
      WHERE rank <= 10 OR kind = 'categories' ORDER BY gross DESC, id`
  ], { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });

  const daily = Array.from({ length: 2 * period }, (_, index) => ({
    date: new Date(start + ist + index * day).toISOString().slice(0, 10), ...totals([])
  }));
  const report: SalesReport = {
    period, channel, daily, stages: {}, channels: { ONLINE: totals([]), WALK_IN: totals([]) },
    categories: [], products: [], studios: []
  };
  const byDate = new Map(daily.map(item => [item.date, item]));
  for (const row of rows) {
    const item = byDate.get(row.date)!;
    Object.assign(item, totals([item, row]));
    if (row.date < daily[period].date) continue;
    report.stages[row.stage] = (report.stages[row.stage] ?? 0) + row.orders;
    report.channels[row.channel] = totals([report.channels[row.channel], row]);
  }
  for (const { kind, id, name, detail, orders, units, gross } of rankings) {
    if (kind === 'categories') report.categories.push({ name, gross });
    else report[kind].push({ id, name, detail, orders, units, gross });
  }
  return report;
}
