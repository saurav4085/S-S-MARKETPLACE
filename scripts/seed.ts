import { db } from '../api/db';
import { hashPassword } from '../api/security';
import { markup, sellingPrice, stages } from '../shared/catalog';
import { catalogueRows, demoProductId, saveCatalogue } from './catalogue';

async function seed() {
  if (process.env.NODE_ENV === 'production' || process.env.ALLOW_DEMO_SEED !== '1') {
    throw new Error('Demo seeding requires ALLOW_DEMO_SEED=1 on a development database.');
  }
  const passwordHash = await hashPassword('GrainDemo2026!');
  const customer = await db.user.upsert({
    where: { email: 'customer@grain.demo' }, update: {},
    create: {
      email: 'customer@grain.demo', name: 'Devika Rao', phone: '9876500010',
      address: '12 Lake View Road, Bengaluru 560001', passwordHash, role: 'CUSTOMER'
    }
  });
  const studios = await Promise.all([
    ['vendor@grain.demo', 'Aarav Shah', 'Kora Woodworks', 'Bengaluru'],
    ['studio@grain.demo', 'Meera Bose', 'Form & Timber', 'Pune']
  ].map(([email, name, studio, city]) => db.user.upsert({
    where: { email }, update: {}, select: { vendor: true },
    create: {
      email, name, passwordHash, phone: '9876500020', address: '44 Studio Road, ' + city,
      role: 'VENDOR', vendor: { create: { studio, city, status: 'APPROVED' } }
    }
  })));
  const rows = catalogueRows(studios.map(account => account.vendor!.id));
  await db.$transaction(tx => saveCatalogue(tx, rows), { timeout: 30000 });
  for (let index = 0; index < 3; index++) {
    const id = demoProductId(index + 1);
    const product = await db.product.findUniqueOrThrow({ where: { id } });
    const stage = index === 1 ? 'BUILDING' : 'DELIVERED';
    const requestId = 'seed-order-' + index;
    await db.order.upsert({
      where: { requestId }, update: {},
      create: {
        requestId, customerId: customer.id, vendorId: product.vendorId, customerName: customer.name,
        customerPhone: customer.phone, shippingAddress: customer.address, channel: 'ONLINE', paymentState: 'PAID',
        stage, total: sellingPrice(product.basePrice),
        items: { create: { productId: id, name: product.name, quantity: 1, wood: product.wood, dimensions: product.dimensions,
          basePrice: product.basePrice, markup: markup(product.basePrice), unitPrice: sellingPrice(product.basePrice), buildDays: product.buildDays } },
        events: { create: stages.slice(0, stages.indexOf(stage) + 1).map((step, position) => ({
          stage: step, createdAt: new Date(Date.now() - (7 - position) * 86_400_000)
        })) },
        review: stage === 'DELIVERED' ? { create: { vendorId: product.vendorId, score: 5 - (index === 2 ? 1 : 0) } } : undefined
      }
    });
  }
  console.log('Demo accounts, studios, products and orders are ready.');
}

seed().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => db.$disconnect());
