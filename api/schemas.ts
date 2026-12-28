import { z } from 'zod';
import { indianStates } from '../shared/indian-states';
import { categories, stages } from '../shared/catalog';
import { countWords, reviewWordLimit } from '../shared/reviews';

const name = z.string().trim().min(2).max(120);
const email = z.email('Enter a valid email address.').trim().toLowerCase().max(254, 'Your email address must be 254 characters or fewer.');
const password = z.string().min(6, 'Enter a password with at least 6 characters.').max(128, 'Your password must be 128 characters or fewer.');
const phone = z.string().trim().regex(/^\+?[0-9 ()-]{8,20}$/, 'Enter a valid phone number.');
const address = z.string().trim().min(8).max(400);
export const uuid = z.uuid();
const registrationAddress = z.object({
  firstName: z.string().trim().min(1).max(60), lastName: z.string().trim().min(1).max(60),
  address, city: name, state: z.enum(indianStates), pinCode: z.string().regex(/^[1-9][0-9]{5}$/),
  phone: z.string().regex(/^[0-9]{10}$/)
}).strict();
export const register = z.object({
  name, email, password, phone: z.union([phone,z.literal('')]).default(''), address: z.union([address,z.literal('')]).default(''),
  role: z.enum(['CUSTOMER','VENDOR']), studio: name.optional(), city: name.optional(), delivery: registrationAddress.optional()
}).strict().refine(data=>data.role!=='VENDOR'||(data.studio&&data.city),'Studio name and city are required.');
export const login = z.object({ email, password }).strict();
export const profile = z.object({ name, phone, address: address.optional(),
  dateOfBirth: z.union([z.literal(''), z.iso.date().refine(value=>value <= new Date().toISOString().slice(0,10), 'Date of birth cannot be in the future.')]).optional()
}).strict();
export const claim = z.object({ bookingCode: uuid }).strict();
export const kyc = z.object({
  contentType: z.enum(['image/jpeg', 'image/png', 'application/pdf']),
  data: z.string().min(8).max(2_800_000).regex(/^[A-Za-z0-9+/]+={0,2}$/)
}).strict();
export const partner = z.object({ name, email, phone, city: name, vehicle: name, document: kyc.optional() }).strict();

const media = z.string().trim().max(2000).refine(value => {
  if (value.startsWith('/furniture/')) return /^\/furniture\/[\w.-]+\.(jpg|webp)$/.test(value);
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !!url.hostname && !url.username && !url.password;
  } catch { return false; }
}, 'Use an HTTPS image URL.');
export const product = z.object({
  name, category: z.enum(categories), description: z.string().trim().min(10).max(2000),
  wood: name, materials: z.string().trim().max(500).nullable().optional(), dimensions: name, basePrice: z.number().int().min(100).max(8_000_000),
  buildDays: z.number().int().min(1).max(180), images: z.array(media).max(24)
}).strict();

export const booking = z.object({
  requestId: uuid, customerName: name, customerPhone: phone, shippingAddress: address,
  items: z.array(z.object({ productId: uuid, quantity: z.number().int().min(1).max(20) }).strict()).min(1).max(10)
}).strict().refine(data => new Set(data.items.map(item => item.productId)).size === data.items.length, 'Combine duplicate items.');
export const stageUpdate = z.object({ stage: z.enum(stages) }).strict();
export const support = z.object({
  type: z.enum(['HELP', 'RETURN', 'REFUND']), message: z.string().trim().min(10).max(1000)
}).strict();
export const review = z.object({ score: z.number().int().min(1).max(5) }).strict();
export const productReview = review.extend({
  comment: z.string().trim().min(1, 'Write a review.').max(1500)
    .refine(text => countWords(text) <= reviewWordLimit, 'Keep your review to 100 words or fewer.')
});
export const paymentProof = z.object({
  razorpay_payment_id: z.string().regex(/^pay_[a-zA-Z0-9]{1,64}$/),
  razorpay_order_id: z.string().regex(/^order_[a-zA-Z0-9]{1,64}$/),
  razorpay_signature: z.string().regex(/^[a-fA-F0-9]{64}$/)
}).strict();

export const savedAddress = z.object({
  firstName: name, lastName: name, address, city: name, state: z.enum(indianStates),
  pinCode: z.string().regex(/^[1-9][0-9]{5}$/, 'Enter a valid six-digit PIN code.'), phone: z.string().regex(/^[0-9]{10}$/, 'Enter a ten-digit contact number.')
}).strict();

export const customerCart = z.record(uuid, z.number().int().min(1).max(20)).refine(items => Object.keys(items).length <= 200, 'Cart is too large.');

export const saveProduct = z.object({ saved: z.boolean() }).strict();
