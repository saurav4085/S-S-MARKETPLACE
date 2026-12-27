import { db } from '../api/db';
import { hashPassword } from '../api/security';
import { markup, sellingPrice, stages } from '../shared/catalog';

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
  const products = [
    { name: 'Aster Lounge Chair', category: 'Seating', wood: 'Solid oak', dimensions: '68 × 72 × 79 cm', basePrice: 1250000, buildDays: 14, image: 'chair', studio: 0, description: 'A softly curved oak frame with a generous seat. A quiet spot for slow mornings and the last chapter of a good book.' },
    { name: 'Mila Side Table', category: 'Tables', wood: 'Natural oak', dimensions: '48 × 48 × 50 cm', basePrice: 650000, buildDays: 10, image: 'table', studio: 0, description: 'A compact solid-wood side table with a soft, rounded edge and a natural finish that brings out the grain.' },
    { name: 'Forma Sideboard', category: 'Storage', wood: 'Oak veneer', dimensions: '140 × 42 × 76 cm', basePrice: 2300000, buildDays: 21, image: 'storage', studio: 1, description: 'Clean lines and enclosed storage for everyday things. Its generous top makes room for a lamp, ceramics and a favourite print.' },
    { name: 'Sol Platform Bed', category: 'Bedroom', wood: 'Solid ash', dimensions: '168 × 213 × 91 cm', basePrice: 3200000, buildDays: 24, image: 'bed', studio: 1, description: 'A low, grounded platform with a gently framed headboard. Built in solid wood for a calmer bedroom.' }
  ];
  for (const [index, { image, studio, ...details }] of products.entries()) {
    const id = '10000000-0000-4000-8000-00000000000' + (index + 1);
    const vendor = studios[studio].vendor!;
    const product = await db.product.upsert({
      where: { id }, update: {},
      create: { id, ...details, status: 'APPROVED', vendorId: vendor.id, images: ['/furniture/' + image + '.jpg'] }
    });
    if (index !== 0 && index !== 2 && index !== 1) continue;
    const stage = index === 1 ? 'BUILDING' : 'DELIVERED';
    const requestId = 'seed-order-' + index;
    await db.order.upsert({
      where: { requestId }, update: {},
      create: {
        requestId, customerId: customer.id, vendorId: vendor.id, customerName: customer.name,
        customerPhone: customer.phone, shippingAddress: customer.address, channel: 'ONLINE', paymentState: 'PAID',
        stage, total: sellingPrice(product.basePrice),
        items: { create: { productId: id, name: product.name, quantity: 1, wood: product.wood, dimensions: product.dimensions,
          basePrice: product.basePrice, markup: markup(product.basePrice), unitPrice: sellingPrice(product.basePrice), buildDays: product.buildDays } },
        events: { create: stages.slice(0, stages.indexOf(stage) + 1).map((step, position) => ({
          stage: step, createdAt: new Date(Date.now() - (7 - position) * 86_400_000)
        })) },
        review: stage === 'DELIVERED' ? { create: { vendorId: vendor.id, score: 5 - (index === 2 ? 1 : 0) } } : undefined
      }
    });
  }
  console.log('Demo accounts, studios, products and orders are ready.');
}

seed().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => db.$disconnect());
