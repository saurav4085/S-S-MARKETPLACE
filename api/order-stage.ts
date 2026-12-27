import { ConflictException, NotFoundException } from '@nestjs/common';
import type { Stage } from '@prisma/client';
import { stages } from '../shared/catalog';
import { db } from './db';

export async function advanceOrder(id: string, stage: Stage, vendorId?: string, adminId?: string) {
  return db.$transaction(async tx => {
    const where = { id, ...(vendorId ? { vendorId } : {}) };
    const order = await tx.order.findFirst({ where });
    if (!order) throw new NotFoundException('Order not found.');
    if (order.paymentState === 'PENDING') throw new ConflictException('Payment is pending.');
    if (order.stage === stage) return { stage };
    if (stages[stages.indexOf(order.stage) + 1] !== stage) throw new ConflictException('Complete the previous tracking stage first.');
    if (adminId) {
      const assignment = await tx.deliveryAssignment.findUnique({
        where: { orderId: id }, select: { partner: { select: { status: true, blockedAt: true } } }
      });
      if (assignment?.partner.status !== 'APPROVED' || assignment.partner.blockedAt) {
        throw new ConflictException('Assign an active delivery partner first.');
      }
    }
    const updated = await tx.order.updateMany({ where: { ...where, stage: order.stage }, data: { stage } });
    if (!updated.count) throw new ConflictException('Order changed. Refresh and retry.');
    await tx.orderEvent.create({ data: { orderId: id, stage } });
    if (!vendorId) await tx.auditEvent.create({ data: { entityId: id, action: 'DELIVERY_' + stage, actorId: adminId } });
    return { stage };
  });
}
