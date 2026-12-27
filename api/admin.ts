import {
  CanActivate, ConflictException, Controller, ExecutionContext, Get, Injectable, NotFoundException,
  Param, Patch, Post, Query, Req, Res, StreamableFile, UseGuards
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { db } from './db';
import { salesReport } from './analytics';
import { channels, periods } from '../shared/analytics';
import { userFor } from './marketplace';
import { advanceOrder } from './order-stage';
import * as schema from './schemas';
import { decryptKyc, parse, validatedKyc } from './security';

type AdminRequest = Request & { adminId: string };
const pageSize = 30;
const review = z.object({ decision: z.enum(['APPROVED', 'REJECTED']) }).strict();
const restriction = z.object({ blocked: z.boolean() }).strict();
const version = z.iso.datetime().transform(value => new Date(value));
const vendorFields = {
  id: true, studio: true, city: true, status: true, blockedAt: true,
  user: { select: { name: true, email: true, phone: true, address: true } }, kyc: { select: { createdAt: true } },
  _count: { select: { products: true, orders: true } }
} satisfies Prisma.VendorSelect;
const partnerFields = {
  id: true, name: true, email: true, phone: true, city: true, vehicle: true, status: true, blockedAt: true, kycType: true,
  _count: { select: { assignments: true } }
} satisfies Prisma.DeliveryPartnerSelect;
const productFields = {
  id: true, name: true, vendorId: true, category: true, wood: true, materials: true, dimensions: true, description: true,
  basePrice: true, buildDays: true, images: true, status: true, updatedAt: true,
  vendor: { select: { studio: true, status: true, blockedAt: true } }
} satisfies Prisma.ProductSelect;
const orderFields = {
  id: true, customerName: true, shippingAddress: true, stage: true, total: true, channel: true, paymentState: true, createdAt: true,
  vendor: { select: { studio: true } }, items: { select: { name: true, quantity: true } },
  assignment: { select: { partner: { select: { id: true, name: true, blockedAt: true } } } },
  support: { select: { id: true, type: true, message: true, status: true } }
} satisfies Prisma.OrderSelect;

async function audit(tx: Prisma.TransactionClient, req: AdminRequest, entityId: string, action: string) {
  await tx.auditEvent.create({ data: { actorId: req.adminId, entityId, action } });
}

function requireChange(count: number) {
  if (!count) throw new ConflictException('The record changed or is ineligible. Refresh and try again.');
}

@Injectable()
export class AdminGuard implements CanActivate {
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<AdminRequest>();
    req.adminId = (await userFor(req, 'ADMIN')).id;
    return true;
  }
}

@Controller('api/admin')
@UseGuards(AdminGuard)
export class Admin {
  @Get('analytics')
  analytics(@Query('period') period?: string, @Query('channel') channel?: string) {
    return salesReport(parse(z.literal(periods), Number(period ?? 84)), parse(z.enum(channels), channel ?? 'ALL'));
  }

  @Get('overview')
  async overview() {
    const [customers, vendors, partners, listings, paid, orderStages, channels, openSupport, assigned, delivered] = await Promise.all([
      db.user.count({ where: { role: 'CUSTOMER' } }),
      db.vendor.groupBy({ by: ['status', 'blockedAt'], _count: true }),
      db.deliveryPartner.groupBy({ by: ['status', 'blockedAt'], _count: true }),
      db.product.groupBy({ by: ['status'], _count: true }),
      db.order.aggregate({ where: { paymentState: { not: 'PENDING' } }, _sum: { total: true }, _count: true }),
      db.order.groupBy({ by: ['stage'], where: { paymentState: { not: 'PENDING' } }, _count: true }),
      db.order.groupBy({ by: ['channel'], where: { paymentState: { not: 'PENDING' } }, _count: true }),
      db.supportRequest.count({ where: { status: { not: 'CLOSED' } } }),
      db.deliveryAssignment.count({ where: { order: { stage: { not: 'DELIVERED' } } } }),
      db.deliveryAssignment.count({ where: { order: { stage: 'DELIVERED' } } })
    ]);
    const tally = (rows: { status: string; blockedAt: Date | null; _count: number }[]) => ({
      total: rows.reduce((n, row) => n + row._count, 0),
      pending: rows.filter(row => row.status === 'PENDING').reduce((n, row) => n + row._count, 0),
      active: rows.filter(row => row.status === 'APPROVED' && !row.blockedAt).reduce((n, row) => n + row._count, 0),
      blocked: rows.filter(row => row.blockedAt).reduce((n, row) => n + row._count, 0)
    });
    return {
      customers, vendors: tally(vendors), partners: tally(partners), listings,
      confirmedOrders: paid._count, gross: paid._sum.total ?? 0, orderStages, channels, openSupport, assigned, delivered
    };
  }

  @Get('records/:section')
  async records(@Param('section') section: string, @Query('page') page: string | undefined) {
    const number = parse(z.coerce.number().int().min(1).max(10_000), page ?? 1);
    const params = { skip: (number - 1) * pageSize, take: pageSize + 1 };
    const pack = <T>(rows: T[]) => ({ rows: rows.slice(0, pageSize), more: rows.length > pageSize });
    switch (section) {
      case 'vendors':
        return pack(await db.vendor.findMany({ ...params, select: vendorFields, orderBy: [{ studio: 'asc' }, { id: 'asc' }] }));
      case 'partners':
        return pack(await db.deliveryPartner.findMany({ ...params, select: partnerFields, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }] }));
      case 'products':
        return pack(await db.product.findMany({ ...params, select: productFields, orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }] }));
      case 'customers':
        return pack(await db.user.findMany({
          ...params, where: { role: 'CUSTOMER' }, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
          select: { id: true, name: true, email: true, phone: true, createdAt: true, _count: { select: { orders: true } } }
        }));
      case 'orders':
        return pack(await db.order.findMany({ ...params, select: orderFields, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }] }));
      default:
        throw new NotFoundException('Section not found.');
    }
  }

  @Get('options/:entity')
  async options(@Param('entity') entity: string, @Query('page') page: string | undefined) {
    const number = parse(z.coerce.number().int().min(1).max(10_000), page ?? 1);
    const params = { skip: (number - 1) * pageSize, take: pageSize + 1, where: { status: 'APPROVED' as const, blockedAt: null } };
    const rows = entity === 'vendors'
      ? (await db.vendor.findMany({ ...params, select: { id: true, studio: true }, orderBy: [{ studio: 'asc' }, { id: 'asc' }] })).map(row => ({ id: row.id, label: row.studio }))
      : entity === 'partners'
        ? (await db.deliveryPartner.findMany({ ...params, select: { id: true, name: true, city: true }, orderBy: [{ name: 'asc' }, { id: 'asc' }] })).map(row => ({ id: row.id, label: row.name + ' · ' + row.city }))
        : null;
    if (!rows) throw new NotFoundException('Options not found.');
    return { rows: rows.slice(0, pageSize), more: rows.length > pageSize };
  }

  @Patch('vendors/:id/review')
  async reviewVendor(@Req() req: AdminRequest, @Param('id') raw: string) {
    const id = parse(schema.uuid, raw);
    const { decision, reviewedAt } = parse(review.extend({ reviewedAt: version }), req.body);
    return db.$transaction(async tx => {
      const result = await tx.vendor.updateMany({
        where: { id, status: 'PENDING', blockedAt: null, kyc: { is: { createdAt: reviewedAt } } },
        data: { status: decision }
      });
      requireChange(result.count);
      await audit(tx, req, id, 'VENDOR_' + decision);
      return { status: decision };
    });
  }

  @Patch('vendors/:id/block')
  async blockVendor(@Req() req: AdminRequest, @Param('id') raw: string) {
    const id = parse(schema.uuid, raw);
    const { blocked } = parse(restriction, req.body);
    return db.$transaction(async tx => {
      const vendor = await tx.vendor.findUnique({ where: { id }, select: { userId: true } });
      if (!vendor) throw new NotFoundException('Vendor not found.');
      await tx.vendor.update({ where: { id }, data: { blockedAt: blocked ? new Date() : null } });
      if (blocked) await tx.session.deleteMany({ where: { userId: vendor.userId } });
      await audit(tx, req, id, blocked ? 'VENDOR_BLOCKED' : 'VENDOR_UNBLOCKED');
      return { blocked };
    });
  }

  @Get('kyc/:kind/:id')
  async kyc(@Req() req: AdminRequest, @Res({ passthrough: true }) res: Response, @Param('kind') kind: string, @Param('id') raw: string) {
    const id = parse(schema.uuid, raw);
    const document = kind === 'vendors'
      ? await db.kyc.findUnique({ where: { vendorId: id }, select: { ciphertext: true, contentType: true } })
      : kind === 'partners'
        ? await db.deliveryPartner.findUnique({ where: { id }, select: { kycCiphertext: true, kycType: true } }).then(row =>
          row && { ciphertext: row.kycCiphertext, contentType: row.kycType })
        : null;
    if (!document?.ciphertext || !document.contentType) throw new NotFoundException('No document submitted.');
    const bytes = decryptKyc(document.ciphertext);
    await audit(db, req, id, 'KYC_DOWNLOAD');
    const extension = document.contentType === 'application/pdf' ? 'pdf' : document.contentType === 'image/png' ? 'png' : 'jpg';
    res.setHeader('Cache-Control', 'private, no-store');
    return new StreamableFile(bytes, { type: 'application/octet-stream', disposition: 'attachment; filename="verification.' + extension + '"' });
  }

  @Post('partners')
  async createPartner(@Req() req: AdminRequest) {
    const { document, ...payload } = parse(schema.partner, req.body);
    const kycCiphertext = document ? validatedKyc(document.contentType, document.data) : undefined;
    try {
      return await db.$transaction(async tx => {
        const partner = await tx.deliveryPartner.create({ data: { ...payload, kycType: document?.contentType, kycCiphertext }, select: partnerFields });
        await audit(tx, req, partner.id, 'PARTNER_CREATED');
        return partner;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('A partner with this email already exists.');
      throw error;
    }
  }

  @Patch('partners/:id/kyc')
  async submitPartnerKyc(@Req() req: AdminRequest, @Param('id') raw: string) {
    const id = parse(schema.uuid, raw);
    const document = parse(schema.kyc, req.body);
    const ciphertext = validatedKyc(document.contentType, document.data);
    return db.$transaction(async tx => {
      const result = await tx.deliveryPartner.updateMany({
        where: { id, status: { in: ['PENDING', 'REJECTED'] }, blockedAt: null },
        data: { status: 'PENDING', kycType: document.contentType, kycCiphertext: ciphertext }
      });
      requireChange(result.count);
      await audit(tx, req, id, 'PARTNER_KYC_SUBMITTED');
      return { submitted: true };
    });
  }

  @Patch('partners/:id/review')
  async reviewPartner(@Req() req: AdminRequest, @Param('id') raw: string) {
    const id = parse(schema.uuid, raw);
    const { decision } = parse(review, req.body);
    return db.$transaction(async tx => {
      const result = await tx.deliveryPartner.updateMany({
        where: { id, status: 'PENDING', blockedAt: null, kycType: { not: null } }, data: { status: decision }
      });
      requireChange(result.count);
      await audit(tx, req, id, 'PARTNER_' + decision);
      return { status: decision };
    });
  }

  @Patch('partners/:id/block')
  async blockPartner(@Req() req: AdminRequest, @Param('id') raw: string) {
    const id = parse(schema.uuid, raw);
    const { blocked } = parse(restriction, req.body);
    return db.$transaction(async tx => {
      const result = await tx.deliveryPartner.updateMany({ where: { id }, data: { blockedAt: blocked ? new Date() : null } });
      requireChange(result.count);
      await audit(tx, req, id, blocked ? 'PARTNER_BLOCKED' : 'PARTNER_UNBLOCKED');
      return { blocked };
    });
  }

  @Post('products')
  async createProduct(@Req() req: AdminRequest) {
    const { vendorId, ...payload } = parse(schema.product.extend({ vendorId: schema.uuid }), req.body);
    return db.$transaction(async tx => {
      const vendor = await tx.vendor.findFirst({ where: { id: vendorId, status: 'APPROVED', blockedAt: null }, select: { id: true } });
      if (!vendor) throw new ConflictException('Choose an approved, active vendor.');
      const product = await tx.product.create({ data: { ...payload, vendorId }, select: productFields });
      await audit(tx, req, product.id, 'PRODUCT_CREATED');
      return product;
    });
  }

  @Patch('products/:id')
  async editProduct(@Req() req: AdminRequest, @Param('id') raw: string) {
    const id = parse(schema.uuid, raw);
    const { updatedAt, ...payload } = parse(schema.product.extend({ updatedAt: version }), req.body);
    return db.$transaction(async tx => {
      const result = await tx.product.updateMany({
        where: { id, updatedAt, status: { not: 'ARCHIVED' } }, data: { ...payload, status: 'PENDING' }
      });
      requireChange(result.count);
      await audit(tx, req, id, 'PRODUCT_EDITED');
      return { submitted: true };
    });
  }

  @Patch('products/:id/status')
  async productStatus(@Req() req: AdminRequest, @Param('id') raw: string) {
    const id = parse(schema.uuid, raw);
    const { status, updatedAt } = parse(z.object({ status: z.enum(['APPROVED', 'REJECTED', 'ARCHIVED', 'PENDING']), updatedAt: version }).strict(), req.body);
    const where: Prisma.ProductWhereInput = {
      id, updatedAt,
      ...(status === 'APPROVED' || status === 'REJECTED' ? { status: 'PENDING' } : { status: status === 'PENDING' ? 'ARCHIVED' : { not: 'ARCHIVED' } }),
      ...(status === 'APPROVED' ? { vendor: { status: 'APPROVED', blockedAt: null } } : {})
    };
    return db.$transaction(async tx => {
      const result = await tx.product.updateMany({ where, data: { status } });
      requireChange(result.count);
      await audit(tx, req, id, 'PRODUCT_' + status);
      return { status };
    });
  }

  @Patch('orders/:id/assignment')
  async assign(@Req() req: AdminRequest, @Param('id') raw: string) {
    const id = parse(schema.uuid, raw);
    const { partnerId } = parse(z.object({ partnerId: schema.uuid }).strict(), req.body);
    try {
      return await db.$transaction(async tx => {
        const [order, partner] = await Promise.all([
          tx.order.findFirst({ where: { id, paymentState: { not: 'PENDING' }, stage: { in: ['DISPATCHED', 'OUT_FOR_DELIVERY'] } }, select: { id: true } }),
          tx.deliveryPartner.findFirst({ where: { id: partnerId, status: 'APPROVED', blockedAt: null }, select: { id: true } })
        ]);
        if (!order || !partner) throw new ConflictException('Choose a dispatched order and an active partner.');
        await tx.deliveryAssignment.upsert({
          where: { orderId: id }, create: { orderId: id, partnerId }, update: { partnerId, assignedAt: new Date() }
        });
        await audit(tx, req, id, 'DELIVERY_ASSIGN:' + partnerId);
        return { assigned: true };
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') throw new ConflictException('The assignment changed. Refresh and try again.');
      throw error;
    }
  }

  @Patch('orders/:id/stage')
  async deliveryStage(@Req() req: AdminRequest, @Param('id') raw: string) {
    const id = parse(schema.uuid, raw);
    const { stage } = parse(z.object({ stage: z.enum(['OUT_FOR_DELIVERY', 'DELIVERED']) }).strict(), req.body);
    return advanceOrder(id, stage, undefined, req.adminId);
  }

  @Patch('support/:id')
  async support(@Req() req: AdminRequest, @Param('id') raw: string) {
    const id = parse(schema.uuid, raw);
    const { status } = parse(z.object({ status: z.enum(['IN_REVIEW', 'CLOSED']) }).strict(), req.body);
    return db.$transaction(async tx => {
      const result = await tx.supportRequest.updateMany({
        where: { id, status: { in: status === 'CLOSED' ? ['OPEN', 'IN_REVIEW'] : ['OPEN'] } }, data: { status }
      });
      requireChange(result.count);
      await audit(tx, req, id, 'SUPPORT_' + status);
      return { status };
    });
  }
}
