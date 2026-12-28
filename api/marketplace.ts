import {
  BadRequestException, ConflictException, Controller, ForbiddenException, Get, HttpCode,
  NotFoundException, Param, Patch, Post, Req, Res, ServiceUnavailableException, UnauthorizedException
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import type { Request, Response } from 'express';
import { markup, sellingPrice } from '../shared/catalog';
import { db } from './db';
import { demoReviews } from './demo-reviews';
import { paymentMode, preparePayment, receiveWebhook, verifyPayment } from './payments';
import { advanceOrder } from './order-stage';
import * as schema from './schemas';
import { checkPassword, cookieOptions, hash, hashPassword, parse, rateLimit, sessionCookie, token, validatedKyc } from './security';

const userFields = { id: true, name: true, email: true, role: true, phone: true, address: true, dateOfBirth: true } as const;
const vendorFields = { id: true, studio: true, city: true, status: true, kyc: { select: { createdAt: true } } } as const;
const published = { status: 'APPROVED', vendor: { status: 'APPROVED', blockedAt: null } } as const;
const publicProduct = {
  id: true, name: true, category: true, description: true, wood: true, materials: true,
  dimensions: true, images: true, basePrice: true, buildDays: true,
  vendor: { select: { id: true, studio: true, city: true } }
} as const;
const orderFields = {
  id: true, customerName: true, customerPhone: true, shippingAddress: true,
  channel: true, paymentState: true, stage: true, total: true, createdAt: true,
  vendor: { select: { studio: true } },
  items: { select: { id: true, name: true, quantity: true, unitPrice: true, buildDays: true } },
  events: { select: { stage: true, createdAt: true }, orderBy: { createdAt: 'asc' } },
  support: { select: { id: true, type: true, status: true, message: true } },
  review: { select: { score: true } }
} satisfies Prisma.OrderSelect;

function isUnique(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

function requestSession(req: Request) {
  const value = req.headers.cookie?.split(';').map(part => part.trim()).find(part => part.startsWith(sessionCookie + '='))?.slice(sessionCookie.length + 1);
  return value && /^[A-Za-z0-9_-]{43}$/.test(value) ? hash(value) : null;
}

async function sessionUser(req: Request) {
  const tokenHash = requestSession(req);
  const session = tokenHash ? await db.session.findUnique({ where: { tokenHash }, include: { user: { select: userFields } } }) : null;
  return session && session.expiresAt > new Date() ? session.user : null;
}

export async function userFor(req: Request, role?: Role) {
  const user = await sessionUser(req);
  if (!user) throw new UnauthorizedException('Sign in to continue.');
  if (role && user.role !== role) throw new ForbiddenException('This account cannot perform that action.');
  if (user.role === 'VENDOR') await requireVendorAccess(user.id);
  return user;
}

async function requireVendorAccess(userId: string) {
  const vendor = await db.vendor.findUnique({ where: { userId }, select: { blockedAt: true } });
  if (vendor?.blockedAt) throw new ForbiddenException('This studio has been blocked. Contact marketplace operations.');
}

async function vendorFor(req: Request, approved = false) {
  const user = await userFor(req, 'VENDOR');
  const vendor = await db.vendor.findUniqueOrThrow({ where: { userId: user.id }, select: vendorFields });
  if (approved && vendor.status !== 'APPROVED') throw new ForbiddenException('Your studio needs approval first.');
  return { user, vendor };
}

async function openSession(req: Request, res: Response, userId: string) {
  const previous = requestSession(req);
  const raw = token();
  const maxAge = 7 * 24 * 60 * 60 * 1000;
  await db.$transaction([
    db.session.deleteMany({ where: { OR: [{ expiresAt: { lte: new Date() } }, ...(previous ? [{ tokenHash: previous }] : [])] } }),
    db.session.create({ data: { userId, tokenHash: hash(raw), expiresAt: new Date(Date.now() + maxAge) } })
  ]);
  res.cookie(sessionCookie, raw, { ...cookieOptions, maxAge });
}

@Controller('api')
export class Marketplace {



  @Get('saved')
  async savedProducts(@Req() req: Request) {
    const user = await userFor(req, 'CUSTOMER');
    const row = await db.customerCart.findUnique({ where: { userId: user.id } });
    return Array.isArray(row?.saved) ? row.saved : [];
  }
  @Post('saved/:id')
  async saveProduct(@Req() req: Request, @Param('id') id: string) {
    const user = await userFor(req, 'CUSTOMER');
    const productId = parse(schema.uuid, id);
    const { saved } = parse(schema.saveProduct, req.body);
    await db.$transaction(async tx => {
      await tx.customerCart.upsert({where:{userId:user.id},create:{userId:user.id,items:{}},update:{}});
      await tx.$queryRawUnsafe('SELECT 1 FROM "CustomerCart" WHERE "userId" = $1::uuid FOR UPDATE', user.id);
      const row = await tx.customerCart.findUniqueOrThrow({where:{userId:user.id}});
      const ids = Array.isArray(row.saved) ? row.saved.filter((x): x is string => typeof x === 'string') : [];
      const next = ids.filter(x=>x!==productId);
      if(saved) next.push(productId);
      await tx.customerCart.update({where:{userId:user.id},data:{saved:next}});
    });
    return { saved };
  }
  @Get('cart')
  async customerCart(@Req() req: Request) {
    const user = await userFor(req, 'CUSTOMER');
    return (await db.customerCart.findUnique({ where: { userId: user.id } }))?.items ?? {};
  }
  @Patch('cart')
  async saveCustomerCart(@Req() req: Request) {
    const user = await userFor(req, 'CUSTOMER');
    const items = parse(schema.customerCart, req.body);
    await db.customerCart.upsert({ where: { userId: user.id }, create: { userId: user.id, items }, update: { items } });
    return { saved: true };
  }
  @Get('addresses')
  async addresses(@Req() req: Request) {
    const user = await userFor(req, 'CUSTOMER');
    return db.address.findMany({ where: { userId: user.id } });
  }
  @Post('addresses')
  async addAddress(@Req() req: Request) {
    const user = await userFor(req, 'CUSTOMER');
    return db.address.create({ data: { ...parse(schema.savedAddress, req.body), userId: user.id } });
  }
  @Patch('addresses/:id')
  async editAddress(@Req() req: Request, @Param('id') id: string) {
    const user = await userFor(req, 'CUSTOMER');
    const result = await db.address.updateMany({ where: { id: parse(schema.uuid, id), userId: user.id }, data: parse(schema.savedAddress, req.body) });
    if (!result.count) throw new NotFoundException('Address not found.');
    return { saved: true };
  }
  @Post('addresses/:id/remove')
  async removeAddress(@Req() req: Request, @Param('id') id: string) {
    const user = await userFor(req, 'CUSTOMER');
    await db.address.deleteMany({ where: { id: parse(schema.uuid, id), userId: user.id } });
    return { removed: true };
  }
  @Get('health')
  async health() {
    await db.$queryRaw`SELECT 1`;
    return { ok: true };
  }

  @Get('catalogue')
  async catalogue() {
    const [products, reviews, scores] = await Promise.all([
      db.product.findMany({
        where: published,
        select: {
          ...publicProduct,
          _count: { select: { items: { where: { order: { paymentState: { not: 'PENDING' } } } } } }
        }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], take: 200
      }),
      db.review.groupBy({ by: ['vendorId'], _avg: { score: true }, _count: { score: true } }),
      db.productReview.groupBy({ by: ['productId'], _sum: { score: true }, _count: true })
    ]);
    const ratings = new Map(reviews.map(review => [review.vendorId, review]));
    const productScores = new Map(scores.map(score => [score.productId, score]));
    return {
      paymentMode: paymentMode(),
      mostOrderedIds: products.filter(product => product._count.items > 0)
        .sort((a, b) => b._count.items - a._count.items)
        .slice(0, 4).map(product => product.id),
      products: products.map(({ basePrice, _count, ...product }) => {
        const score = productScores.get(product.id);
        const samples = demoReviews(product);
        const count = (score?._count ?? 0) + samples.length;
        const sum = samples.reduce((total, review) => total + review.score, score?._sum.score ?? 0);
        return {
          ...product, price: sellingPrice(basePrice),
          rating: ratings.get(product.vendor.id)?._avg.score ?? null,
          reviewCount: ratings.get(product.vendor.id)?._count.score ?? 0,
          productRating: count ? sum / count : null
        };
      })
    };
  }

  @Get('products/:id')
  async product(@Req() req: Request, @Param('id') id: string) {
    const productId = parse(schema.uuid, id);
    const [product, user] = await Promise.all([
      db.product.findFirst({
        where: { id: productId, ...published },
        select: {
          ...publicProduct,
          reviews: {
            select: { id: true, customerId: true, customer: { select: { name: true } }, score: true, comment: true, updatedAt: true },
            orderBy: { updatedAt: 'desc' }
          }
        }
      }),
      sessionUser(req)
    ]);
    if (!product) throw new NotFoundException('This product is unavailable.');
    const { basePrice, reviews, ...details } = product;
    const studio = await db.review.aggregate({ where: { vendorId: product.vendor.id }, _avg: { score: true }, _count: true });
    const entries = [
      ...reviews.map(({ customer, customerId, ...review }) => ({
        ...review, author: customer.name.split(/\s+/)[0], mine: user?.id === customerId
      })),
      ...demoReviews(product)
    ];
    return {
      ...details, price: sellingPrice(basePrice), rating: studio._avg.score, reviewCount: studio._count,
      productRating: entries.length ? entries.reduce((sum, entry) => sum + entry.score, 0) / entries.length : null,
      reviews: entries
    };
  }

  @Post('products/:id/reviews')
  async reviewProduct(@Req() req: Request, @Param('id') id: string) {
    const { id: customerId, name } = await userFor(req, 'CUSTOMER');
    const productId = parse(schema.uuid, id);
    const data = parse(schema.productReview, req.body);
    rateLimit('product-review:' + customerId, 15);
    const product = await db.product.findFirst({ where: { id: productId, ...published }, select: { id: true } });
    if (!product) throw new NotFoundException('This product is unavailable.');
    const review = await db.productReview.upsert({
      where: { productId_customerId: { productId, customerId } },
      create: { customerId, productId, ...data }, update: data,
      select: { id: true, score: true, comment: true, updatedAt: true }
    });
    return { ...review, mine: true, author: name.split(/\s+/)[0] };
  }

  @Post('auth/register')
  async register(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    rateLimit('register:' + req.ip, 12);
    const { password, studio, city, delivery, ...data } = parse(schema.register, req.body);
    const passwordHash = await hashPassword(password);
    try {
      const user = await db.user.create({
        data: { ...data, passwordHash, ...(delivery && data.role === 'CUSTOMER' ? { addresses: { create: delivery } } : {}), vendor: data.role === 'VENDOR' ? { create: { studio: studio!, city: city! } } : undefined },
        select: userFields
      });
      await openSession(req, res, user.id);
      return user;
    } catch (error) {
      if (isUnique(error)) throw new ConflictException('This email is already registered.');
      throw error;
    }
  }

  @Post('auth/login')
  @HttpCode(200)
  async login(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    rateLimit('login:' + req.ip, 30);
    const { email, password } = parse(schema.login, req.body);
    rateLimit('email:' + email, 8);
    const user = await db.user.findUnique({ where: { email }, select: { ...userFields, passwordHash: true } });
    if (!(await checkPassword(password, user?.passwordHash)) || !user) throw new UnauthorizedException('Email or password is incorrect.');
    if (user.role === 'VENDOR') await requireVendorAccess(user.id);
    const { passwordHash: _, ...profile } = user;
    await openSession(req, res, user.id);
    return profile;
  }

  @Post('auth/logout')
  @HttpCode(200)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const tokenHash = requestSession(req);
    if (tokenHash) await db.session.deleteMany({ where: { tokenHash } });
    res.clearCookie(sessionCookie, cookieOptions);
    return { ok: true };
  }

  @Get('me')
  me(@Req() req: Request) { return userFor(req); }

  @Patch('me')
  async updateMe(@Req() req: Request) {
    const user = await userFor(req);
    return db.user.update({ where: { id: user.id }, data: parse(schema.profile, req.body), select: userFields });
  }

  @Get('vendor')
  async vendor(@Req() req: Request) {
    const { vendor } = await vendorFor(req);
    const [products, orders, aggregates, active] = await Promise.all([
      db.product.findMany({ where: { vendorId: vendor.id }, orderBy: { createdAt: 'desc' }, take: 200 }),
      db.order.findMany({
        where: { vendorId: vendor.id, paymentState: { not: 'PENDING' } }, select: orderFields, orderBy: { createdAt: 'desc' }, take: 100
      }),
      db.order.aggregate({ where: { vendorId: vendor.id, paymentState: { not: 'PENDING' } }, _sum: { total: true }, _count: true }),
      db.order.count({ where: { vendorId: vendor.id, paymentState: { not: 'PENDING' }, stage: { not: 'DELIVERED' } } })
    ]);
    return { vendor, products, orders, metrics: { gross: aggregates._sum.total ?? 0, orders: aggregates._count, active } };
  }

  @Post('vendor/kyc')
  async uploadKyc(@Req() req: Request) {
    const { vendor } = await vendorFor(req);
    if (vendor.status === 'APPROVED' || vendor.status === 'ARCHIVED') throw new ConflictException('Contact operations to change a reviewed document.');
    rateLimit('kyc:' + vendor.id, 4);
    const input = parse(schema.kyc, req.body);
    const ciphertext = validatedKyc(input.contentType, input.data);
    await db.$transaction(async tx => {
      const updated = await tx.vendor.updateMany({ where: { id: vendor.id, status: { in: ['PENDING', 'REJECTED'] } }, data: { status: 'PENDING' } });
      if (!updated.count) throw new ConflictException('Studio status has changed.');
      await tx.kyc.upsert({
        where: { vendorId: vendor.id },
        create: { vendorId: vendor.id, contentType: input.contentType, ciphertext },
        update: { contentType: input.contentType, ciphertext, createdAt: new Date() }
      });
    });
    return { submitted: true };
  }

  @Post('vendor/products')
  async createProduct(@Req() req: Request) {
    const { vendor } = await vendorFor(req, true);
    return db.product.create({ data: { ...parse(schema.product, req.body), vendorId: vendor.id } });
  }

  @Patch('vendor/products/:id')
  async editProduct(@Req() req: Request, @Param('id') id: string) {
    const { vendor } = await vendorFor(req, true);
    const updated = await db.product.updateMany({
      where: { id: parse(schema.uuid, id), vendorId: vendor.id, status: { not: 'ARCHIVED' } },
      data: { ...parse(schema.product, req.body), status: 'PENDING' }
    });
    if (!updated.count) throw new NotFoundException('Listing not found.');
    return { submitted: true };
  }

  @Post('vendor/products/:id/archive')
  async archive(@Req() req: Request, @Param('id') id: string) {
    const { vendor } = await vendorFor(req, true);
    const updated = await db.product.updateMany({ where: { id: parse(schema.uuid, id), vendorId: vendor.id }, data: { status: 'ARCHIVED' } });
    if (!updated.count) throw new NotFoundException('Listing not found.');
    return { archived: true };
  }

  @Get('orders')
  async orders(@Req() req: Request) {
    const user = await userFor(req, 'CUSTOMER');
    return db.order.findMany({ where: { customerId: user.id }, select: orderFields, orderBy: { createdAt: 'desc' }, take: 100 });
  }

  @Post('orders')
  async order(@Req() req: Request) {
    const user = await userFor(req, 'CUSTOMER');
    if (paymentMode() === 'disabled') throw new ServiceUnavailableException('Checkout is unavailable. Contact the store.');
    return this.book(user.id, parse(schema.booking, req.body), null);
  }

  @Post('orders/claim')
  async claimWalkIn(@Req() req: Request) {
    const user = await userFor(req, 'CUSTOMER');
    rateLimit('claim:' + user.id, 8);
    const { bookingCode } = parse(schema.claim, req.body);
    const order = await db.order.findFirst({
      where: { id: bookingCode, channel: 'WALK_IN' },
      select: { customerPhone: true, customerId: true }
    });
    const digits = (phone: string) => phone.replace(/\D/g, '');
    if (!order || digits(order.customerPhone) !== digits(user.phone) || (order.customerId && order.customerId !== user.id)) {
      throw new NotFoundException('No available booking matches that code and the mobile number on your profile.');
    }
    if (order.customerId === user.id) return { linked: true };
    const update = await db.order.updateMany({ where: { id: bookingCode, customerId: null }, data: { customerId: user.id } });
    if (!update.count) throw new ConflictException('This booking is already linked.');
    return { linked: true };
  }

  @Post('vendor/bookings')
  async walkIn(@Req() req: Request) {
    const { user, vendor } = await vendorFor(req, true);
    return this.book(user.id, parse(schema.booking, req.body), vendor.id);
  }

  private async book(actorId: string, input: ReturnType<typeof schema.booking.parse>, vendorId: string | null) {
    rateLimit('booking:' + actorId, 12);
    const requestId = hash(actorId + ':' + input.requestId);
    const existing = await db.order.findUnique({ where: { requestId }, select: orderFields });
    if (existing) return existing;
    try {
      return await db.$transaction(async tx => {
        const products = await tx.product.findMany({
          where: {
            id: { in: input.items.map(item => item.productId) }, status: 'APPROVED',
            vendor: { status: 'APPROVED', blockedAt: null }, ...(vendorId ? { vendorId } : {})
          }
        });
        const owner = products[0]?.vendorId;
        if (!owner || products.length !== input.items.length || products.some(item => item.vendorId !== owner)) {
          throw new BadRequestException('Choose available products from a single studio per order.');
        }
        const items = input.items.map(({ productId, quantity }) => {
          const product = products.find(candidate => candidate.id === productId)!;
          const { name, wood, dimensions, basePrice, buildDays } = product;
          return { productId, quantity, name, wood, dimensions, basePrice, buildDays, markup: markup(basePrice), unitPrice: sellingPrice(basePrice) };
        });
        const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
        return tx.order.create({
          data: {
            requestId, customerId: vendorId ? null : actorId, vendorId: owner, total,
            customerName: input.customerName, customerPhone: input.customerPhone, shippingAddress: input.shippingAddress,
            channel: vendorId ? 'WALK_IN' : 'ONLINE', paymentState: vendorId ? 'RECORDED_IN_STORE' : 'PENDING',
            items: { create: items }, events: { create: { stage: 'BOOKED' } }
          },
          select: orderFields
        });
      });
    } catch (error) {
      if (isUnique(error)) {
        const current = await db.order.findUnique({ where: { requestId }, select: orderFields });
        if (current) return current;
      }
      throw error;
    }
  }

  private async customerOrder(req: Request, id: string) {
    const user = await userFor(req, 'CUSTOMER');
    const order = await db.order.findFirst({ where: { id: parse(schema.uuid, id), customerId: user.id } });
    if (!order) throw new NotFoundException('Order not found.');
    return order;
  }

  @Post('orders/:id/payment')
  async checkout(@Req() req: Request, @Param('id') id: string) {
    const order = await this.customerOrder(req, id);
    rateLimit('payment:' + order.customerId, 12);
    if (order.paymentState !== 'PENDING') return { state: 'paid' };
    if (paymentMode() === 'demo') {
      await db.order.updateMany({ where: { id: order.id, paymentState: 'PENDING' }, data: { paymentState: 'PAID' } });
      return { state: 'paid' };
    }
    return { state: 'gateway', ...(await preparePayment(order)) };
  }

  @Post('orders/:id/payment/verify')
  async confirm(@Req() req: Request, @Param('id') id: string) {
    const order = await this.customerOrder(req, id);
    rateLimit('verify:' + order.customerId, 12);
    await verifyPayment(order, parse(schema.paymentProof, req.body));
    return { state: 'paid' };
  }

  @Post('payments/webhook')
  @HttpCode(200)
  webhook(@Req() req: Request & { rawBody?: Buffer }) {
    return receiveWebhook(req.rawBody, req.get('x-razorpay-signature') ?? '', req.body);
  }

  @Patch('vendor/orders/:id/stage')
  async moveStage(@Req() req: Request, @Param('id') id: string) {
    const { vendor } = await vendorFor(req, true);
    const stage = parse(schema.stageUpdate, req.body).stage;
    if (!['BUILDING', 'BUILT', 'READY', 'DISPATCHED'].includes(stage)) throw new ForbiddenException('This stage is handled by delivery operations.');
    return advanceOrder(parse(schema.uuid, id), stage, vendor.id);
  }

  @Post('orders/:id/support')
  async openSupport(@Req() req: Request, @Param('id') id: string) {
    const order = await this.customerOrder(req, id);
    const data = parse(schema.support, req.body);
    if (data.type === 'RETURN' && order.stage !== 'DELIVERED') throw new ConflictException('Returns are available after delivery.');
    if (data.type === 'REFUND' && order.paymentState === 'PENDING') throw new ConflictException('Only paid orders are eligible for a refund request.');
    try {
      return await db.supportRequest.create({ data: { ...data, orderId: order.id }, select: { id: true, type: true, status: true } });
    } catch (error) {
      if (isUnique(error)) throw new ConflictException('A request of this type is already filed for this order.');
      throw error;
    }
  }

  @Post('orders/:id/review')
  async rateStudio(@Req() req: Request, @Param('id') id: string) {
    const order = await this.customerOrder(req, id);
    if (order.stage !== 'DELIVERED') throw new ConflictException('Studio ratings are available after delivery.');
    const { score } = parse(schema.review, req.body);
    await db.review.upsert({
      where: { orderId: order.id }, create: { orderId: order.id, vendorId: order.vendorId, score }, update: { score }
    });
    return { score };
  }
}

