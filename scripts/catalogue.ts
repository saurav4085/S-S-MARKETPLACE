import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import type { Prisma } from '@prisma/client';
import { product as productSchema } from '../api/schemas';
import { demoProducts } from './demo-products';

// The first 29 demo listings used broader categories. Match the original values
// before upgrading them so a subsequent seed cannot undo a vendor's changes.
const previousCategories: Record<number, string> = {
  1: 'Seating', 4: 'Bedroom', 5: 'Seating', 8: 'Bedroom', 9: 'Seating',
  12: 'Bedroom', 13: 'Seating', 16: 'Bedroom', 17: 'Seating', 20: 'Bedroom',
  21: 'Seating', 24: 'Bedroom', 25: 'Seating', 26: 'Seating', 29: 'Bedroom'
};

export const demoProductId = (number: number) =>
  '10000000-0000-4000-8000-' + String(number).padStart(12, '0');

export function catalogueRows(vendorIds: string[]) {
  return demoProducts.map(({ number, studio, gallery, originalPhoto, ...details }) => {
    const images = ['studio', 'room', 'detail'].map(view => `/furniture/${gallery}-${view}.webp`);
    for (const path of images) {
      if (!existsSync(join('public', path))) throw new Error('Missing catalogue photo ' + path);
    }
    productSchema.parse({ ...details, images });
    const data = {
      ...details, images, id: demoProductId(number), vendorId: vendorIds[studio], status: 'APPROVED' as const
    };
    return { number, originalPhoto, data };
  });
}

export async function saveCatalogue(tx: Prisma.TransactionClient, rows: ReturnType<typeof catalogueRows>) {
  const existing = await tx.product.findMany({ where: { id: { in: rows.map(row => row.data.id) } } });
  const byId = new Map(existing.map(product => [product.id, product]));
  const additions: Prisma.ProductCreateManyInput[] = [];
  let upgraded = 0;
  for (const { number, data, originalPhoto } of rows) {
    const current = byId.get(data.id);
    if (!current) {
      additions.push(data);
      continue;
    }
    const oldPhoto = originalPhoto && current.images.length === 1 && current.images[0] === '/furniture/' + originalPhoto;
    if (!oldPhoto && !previousCategories[number]) continue;
    const previous = {
      ...data, category: previousCategories[number] ?? data.category,
      images: oldPhoto ? current.images : data.images, materials: oldPhoto ? null : data.materials
    };
    const { createdAt, updatedAt, ...listing } = current;
    if (!isDeepStrictEqual(previous, listing)) continue;
    await tx.product.update({
      where: { id: data.id, updatedAt },
      data: { category: data.category, images: data.images, materials: data.materials }
    });
    upgraded++;
  }
  if (additions.length) await tx.product.createMany({ data: additions });
  return { added: additions.length, upgraded };
}
