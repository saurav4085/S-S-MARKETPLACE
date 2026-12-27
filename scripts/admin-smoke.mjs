import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const origin = 'http://localhost:3011';
const catalogue = await fetch(origin + '/api/catalogue').then(response => response.json());
assert.equal(catalogue.paymentMode, 'demo', 'Run this test against the isolated demo.');
const credentials = await readFile('.local-admin/qa/admin-login.txt', 'utf8');
const email = /^Email: (.+)$/m.exec(credentials)[1];
const password = /^Password: (.+)$/m.exec(credentials)[1];
const nonce = randomUUID().slice(0, 8);

async function request(path, { method = 'GET', body, cookie, expected = 200, binary = false } = {}) {
  const headers = { Origin: origin, 'X-Marketplace': '1', 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) };
  const response = await fetch(origin + '/api/' + path, { method, headers, body: method !== 'GET' ? JSON.stringify(body ?? {}) : undefined });
  const result = binary ? Buffer.from(await response.arrayBuffer()) : await response.json();
  assert.equal(response.status, expected, path + ' returned ' + response.status + (binary ? '' : ': ' + (result?.message ?? '')));
  return { body: result, cookie: response.headers.get('set-cookie')?.split(';')[0] };
}
const post = (path, body, cookie, expected = 201) => request(path, { body, cookie, expected, method: 'POST' });
const patch = (path, body, cookie, expected = 200) => request(path, { body, cookie, expected, method: 'PATCH' });
const get = (path, cookie, expected = 200) => request(path, { cookie, expected });
const login = async (email, password) => (await post('auth/login', { email, password }, undefined, 200)).cookie;
const samplePassword = 'GrainDemo2026!';

await get('admin/overview', undefined, 401);
await get('admin/analytics', undefined, 401);
const buyer = await login('customer@grain.demo', samplePassword);
await get('admin/analytics', buyer, 403);
await get('admin/records/customers', buyer, 403);
await post('admin/partners', {}, buyer, 403);
const admin = await login(email, password);
await get('admin/analytics?period=10000', admin, 400);
await get('admin/analytics?channel=INVALID', admin, 400);
async function onlineSales() {
  const report = (await get('admin/analytics?period=7&channel=ONLINE', admin)).body;
  assert.equal(report.daily.length, 14);
  assert.equal(report.channels.WALK_IN.orders, 0);
  const selected = report.daily.slice(7);
  const gross = selected.reduce((sum, day) => sum + day.gross, 0);
  assert.equal(gross, report.channels.ONLINE.gross);
  assert.equal(gross, report.categories.reduce((sum, item) => sum + item.gross, 0));
  return report.channels.ONLINE;
}
const beforeSale = await onlineSales();
const initial = (await get('admin/overview', admin)).body;
assert.ok(initial.customers && initial.vendors.active);

const vendorEmail = 'admin-qa-studio-' + nonce + '@grain.demo';
const profile = { name: 'QA Studio Owner', email: vendorEmail, phone: '9876500020', address: '44 Studio Road, Bengaluru', password: samplePassword };
await post('auth/register', { ...profile, role: 'ADMIN' }, undefined, 400);
const vendor = (await post('auth/register', { ...profile, role: 'VENDOR', studio: 'QA Studio ' + nonce, city: 'Bengaluru' })).cookie;
const pdf = Buffer.from('%PDF-1.7\nLocal synthetic admin test document\n%%EOF');
const document = { contentType: 'application/pdf', data: pdf.toString('base64') };
await post('vendor/kyc', document, vendor);
const studio = (await get('vendor', vendor)).body.vendor;
const downloaded = await request('admin/kyc/vendors/' + studio.id, { cookie: admin, binary: true });
assert.deepEqual(downloaded.body, pdf);
await patch('admin/vendors/' + studio.id + '/review', { decision: 'APPROVED', reviewedAt: studio.kyc.createdAt }, admin);

const input = { name: 'QA Chair ' + nonce, category: 'Seating', description: 'A local synthetic chair listing.', wood: 'Oak',
  dimensions: '60 × 62 × 67 cm', basePrice: 500000, buildDays: 12, images: ['/furniture/chair.jpg'] };
const listing = (await post('admin/products', { ...input, vendorId: studio.id }, admin)).body;
assert.equal(listing.status, 'PENDING');
await patch('admin/products/' + listing.id + '/status', { status: 'APPROVED', updatedAt: listing.updatedAt }, admin);
assert.ok((await get('catalogue')).body.products.some(item => item.id === listing.id && item.price === 600000));
await patch('admin/products/' + listing.id, { ...input, updatedAt: listing.updatedAt }, admin, 409);
await patch('admin/vendors/' + studio.id + '/block', { blocked: true }, admin);
await get('vendor', vendor, 401);
assert.ok(!(await get('catalogue')).body.products.some(item => item.id === listing.id));
await patch('admin/vendors/' + studio.id + '/block', { blocked: false }, admin);
const studioSession = await login(vendorEmail, samplePassword);

const order = (await post('orders', {
  requestId: randomUUID(), customerName: 'QA Buyer', customerPhone: '9876500010',
  shippingAddress: '12 Test Road, Bengaluru', items: [{ productId: listing.id, quantity: 1 }]
}, buyer)).body;
assert.deepEqual(await onlineSales(), beforeSale);
await post('orders/' + order.id + '/payment', {}, buyer);
for (const stage of ['BUILDING', 'BUILT', 'READY', 'DISPATCHED']) {
  await patch('vendor/orders/' + order.id + '/stage', { stage }, studioSession);
}

const partner = (await post('admin/partners', {
  name: 'QA Partner ' + nonce, email: 'qa-partner-' + nonce + '@grain.demo', phone: '9876500030', city: 'Bengaluru', vehicle: 'Van'
}, admin)).body;
await patch('admin/partners/' + partner.id + '/review', { decision: 'APPROVED' }, admin, 409);
await patch('admin/partners/' + partner.id + '/kyc', document, admin);
assert.deepEqual((await request('admin/kyc/partners/' + partner.id, { cookie: admin, binary: true })).body, pdf);
await patch('admin/partners/' + partner.id + '/review', { decision: 'APPROVED' }, admin);
await patch('admin/orders/' + order.id + '/assignment', { partnerId: partner.id }, admin);
await patch('admin/partners/' + partner.id + '/block', { blocked: true }, admin);
await patch('admin/orders/' + order.id + '/stage', { stage: 'OUT_FOR_DELIVERY' }, admin, 409);
await patch('admin/partners/' + partner.id + '/block', { blocked: false }, admin);
await patch('admin/orders/' + order.id + '/stage', { stage: 'OUT_FOR_DELIVERY' }, admin);
await patch('admin/orders/' + order.id + '/stage', { stage: 'DELIVERED' }, admin);
assert.equal((await get('orders', buyer)).body.find(item => item.id === order.id).stage, 'DELIVERED');

const support = (await post('orders/' + order.id + '/support', { type: 'RETURN', message: 'This is a synthetic return request.' }, buyer)).body;
await patch('admin/support/' + support.id, { status: 'IN_REVIEW' }, admin);
await patch('admin/support/' + support.id, { status: 'CLOSED' }, admin);
assert.equal((await get('orders', buyer)).body.find(item => item.id === order.id).support[0].status, 'CLOSED');
const productRows = (await get('admin/records/products', admin)).body.rows;
const latest = productRows.find(item => item.id === listing.id);
await patch('admin/products/' + listing.id + '/status', { status: 'ARCHIVED', updatedAt: latest.updatedAt }, admin);
assert.ok(!(await get('catalogue')).body.products.some(item => item.id === listing.id));

const final = (await get('admin/overview', admin)).body;
assert.equal(final.delivered, initial.delivered + 1);
assert.equal(final.partners.active, initial.partners.active + 1);
assert.equal(final.gross, initial.gross + 600000);
assert.deepEqual(await onlineSales(), {
  gross: beforeSale.gross + 600000, units: beforeSale.units + 1, orders: beforeSale.orders + 1
});
console.log('Passed admin access controls, KYC review, catalogue approval and archive, account blocking, delivery, support, and analytics.');
