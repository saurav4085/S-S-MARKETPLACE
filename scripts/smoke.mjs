import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

const origin = new URL(process.env.CHECK_ORIGIN ?? 'http://localhost:3000');
assert.equal(origin.hostname, 'localhost', 'Run this check against a local demo.');
const api = origin.href + 'api/';
const qaEnv = process.env.CHECK_QA === '1' ? '.demo/qa/ops.env' : '.demo/ops.env';
const customer = { name: 'Test customer', phone: '9876500010', address: '10 Test Road, Bengaluru 560001' };
const password = 'GrainDemo2026!';

async function request(path, { method = 'GET', body, cookie, status = 200, csrf = true } = {}) {
  const headers = { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) };
  if (csrf && method !== 'GET') Object.assign(headers, { Origin: origin.origin, 'X-Marketplace': '1' });
  const response = await fetch(api + path, { method, headers, body: method === 'GET' ? undefined : JSON.stringify(body ?? {}) });
  const json = await response.json();
  assert.equal(response.status, status, path + ': ' + JSON.stringify(json));
  return { json, cookie: response.headers.get('set-cookie')?.split(';')[0] };
}
const post = (path, cookie, body, status = 201) => request(path, { method: 'POST', cookie, body, status });
const patch = (path, cookie, body, status = 200) => request(path, { method: 'PATCH', cookie, body, status });
const login = async email => (await post('auth/login', undefined, { email, password }, 200)).cookie;

function ops(...args) {
  const result = spawnSync(process.execPath, ['--env-file=' + qaEnv, '--import', 'tsx', 'scripts/ops.ts', ...args], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return result.stdout;
}

const { json: catalogue } = await request('catalogue');
assert.equal(catalogue.paymentMode, 'demo');
const chair = catalogue.products.find(product => product.name === 'Aster Lounge Chair');
const sideboard = catalogue.products.find(product => product.name === 'Forma Sideboard');
assert.equal(chair.price, 1500000);
assert.equal(chair.rating, 5);
assert.ok(!('basePrice' in chair));

await request('vendor', { status: 401 });
await request('auth/login', { method: 'POST', body: { email: 'customer@grain.demo', password }, csrf: false, status: 403 });
const [buyer, vendor, otherVendor] = await Promise.all(['customer@grain.demo', 'vendor@grain.demo', 'studio@grain.demo'].map(login));
await request('vendor', { cookie: buyer, status: 403 });
await request('orders', { cookie: vendor, status: 403 });

const newListing = {
  name: 'QA oak shelf ' + randomUUID().slice(0, 7), category: 'Storage', wood: 'Oak', dimensions: '40 × 20 × 40 cm',
  basePrice: 100000, buildDays: 5, description: 'A small solid oak shelf built to order.', images: ['/furniture/storage.jpg', '/furniture/table.jpg']
};
const { json: product } = await post('vendor/products', vendor, newListing);
assert.equal(product.status, 'PENDING');
assert.ok(!(await request('catalogue')).json.products.some(item => item.id === product.id));
await patch('vendor/products/' + product.id, otherVendor, newListing, 404);
ops('approve-product', product.id);
assert.ok((await request('catalogue')).json.products.some(item => item.id === product.id && item.price === 120000));

const details = { requestId: randomUUID(), customerName: customer.name, customerPhone: customer.phone, shippingAddress: customer.address,
  items: [{ productId: product.id, quantity: 2 }] };
await post('orders', buyer, { ...details, items: [...details.items, { productId: sideboard.id, quantity: 1 }] }, 400);
const { json: order } = await post('orders', buyer, details);
assert.equal(order.total, 240000);
assert.equal((await post('orders', buyer, details)).json.id, order.id);
await patch('vendor/orders/' + order.id + '/stage', vendor, { stage: 'BUILDING' }, 409);
await post('orders/' + order.id + '/payment', buyer);
await patch('vendor/orders/' + order.id + '/stage', otherVendor, { stage: 'BUILDING' }, 404);
await patch('vendor/orders/' + order.id + '/stage', vendor, { stage: 'DELIVERED' }, 403);
await patch('vendor/orders/' + order.id + '/stage', vendor, { stage: 'READY' }, 409);
for (const stage of ['BUILDING', 'BUILT', 'READY', 'DISPATCHED']) await patch('vendor/orders/' + order.id + '/stage', vendor, { stage });
ops('delivery', order.id, 'OUT_FOR_DELIVERY');
ops('delivery', order.id, 'DELIVERED');
await post('orders/' + order.id + '/review', buyer, { score: 5 });
const { json: support } = await post('orders/' + order.id + '/support', buyer, { type: 'RETURN', message: 'Return request for a demo order.' });
ops('support-status', support.id, 'IN_REVIEW');
const tracked = (await request('orders', { cookie: buyer })).json.find(item => item.id === order.id);
assert.equal(tracked.stage, 'DELIVERED');
assert.equal(tracked.events.length, 7);
assert.equal(tracked.support[0].status, 'IN_REVIEW');

const { json: booking } = await post('vendor/bookings', vendor, { ...details, requestId: randomUUID() });
assert.equal(booking.paymentState, 'RECORDED_IN_STORE');
const outsiderEmail = 'qa-customer-' + randomUUID().slice(0, 8) + '@grain.demo';
const { cookie: outsider } = await post('auth/register', undefined, { ...customer, phone: '9876509999', email: outsiderEmail, role: 'CUSTOMER', password });
await post('orders/claim', outsider, { bookingCode: booking.id }, 404);
await post('orders/' + order.id + '/payment', outsider, {}, 404);
await post('orders/claim', buyer, { bookingCode: booking.id });
assert.ok((await request('orders', { cookie: buyer })).json.some(item => item.id === booking.id));

const vendorEmail = 'qa-vendor-' + randomUUID().slice(0, 8) + '@grain.demo';
const { cookie: pending } = await post('auth/register', undefined, { ...customer, email: vendorEmail, role: 'VENDOR', password, studio: 'Test Studio ' + vendorEmail.slice(10, 15), city: 'Bengaluru' });
await post('vendor/products', pending, newListing, 403);
await post('vendor/kyc', pending, { contentType: 'application/pdf', data: Buffer.from('invalid document').toString('base64') }, 400);
await post('vendor/kyc', pending, { contentType: 'application/pdf', data: Buffer.from('%PDF-1.7\nLocal synthetic test document\n%%EOF').toString('base64') });
const beforeApproval = (await request('vendor', { cookie: pending })).json.vendor;
assert.ok(beforeApproval.kyc.createdAt);
assert.ok(!('ciphertext' in beforeApproval.kyc));
ops('approve-vendor', beforeApproval.id);
assert.equal((await request('vendor', { cookie: pending })).json.vendor.status, 'APPROVED');

await post('vendor/products/' + product.id + '/archive', vendor);
assert.ok(!(await request('catalogue')).json.products.some(item => item.id === product.id));
assert.equal((await request('orders', { cookie: buyer })).json.find(item => item.id === order.id).items[0].unitPrice, 120000);
await post('auth/logout', buyer, {}, 200);
await request('me', { cookie: buyer, status: 401 });
console.log('Passed catalogue, KYC and listing approval, role and ownership checks, demo checkout, order transitions, support, reviews, walk-in linking, and logout.');
