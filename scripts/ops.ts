import { writeFile } from 'node:fs/promises';
import { db } from '../api/db';
import { advanceOrder } from '../api/order-stage';
import { uuid } from '../api/schemas';
import { decryptKyc } from '../api/security';

async function operate() {
  const [operation, entityId, argument] = process.argv.slice(2);
  if (operation === 'pending') {
    console.table(await db.vendor.findMany({ where: { status: 'PENDING' }, select: { id: true, studio: true, city: true } }));
    console.table(await db.product.findMany({ where: { status: 'PENDING' }, select: { id: true, name: true, vendor: { select: { studio: true } } } }));
    return;
  }
  if (operation === 'deliveries') {
    console.table(await db.order.findMany({ where: { stage: { in: ['DISPATCHED', 'OUT_FOR_DELIVERY'] } }, select: { id: true, stage: true, channel: true } }));
    return;
  }
  if (operation === 'support') {
    console.table(await db.supportRequest.findMany({
      where: { status: { not: 'CLOSED' } }, select: { id: true, orderId: true, type: true, status: true, message: true }
    }));
    return;
  }
  if (!operation || !entityId) {
    console.log('Commands: pending, review-kyc <vendor-id> <new-file>, approve-vendor <id>, reject-vendor <id>, approve-product <id>, reject-product <id>, deliveries, delivery <order-id> <OUT_FOR_DELIVERY|DELIVERED>, support, support-status <id> <IN_REVIEW|CLOSED>');
    return;
  }
  const id = uuid.parse(entityId);
  if (operation === 'review-kyc') {
    if (!argument) throw new Error('Supply a new destination path for the reviewed document.');
    const document = await db.kyc.findUniqueOrThrow({ where: { vendorId: id } });
    await writeFile(argument, decryptKyc(document.ciphertext), { flag: 'wx', mode: 0o600 });
    console.log('Document saved for review as ' + document.contentType + '.');
    return;
  }
  if (operation === 'delivery') {
    if (argument !== 'OUT_FOR_DELIVERY' && argument !== 'DELIVERED') throw new Error('Choose OUT_FOR_DELIVERY or DELIVERED.');
    await advanceOrder(id, argument);
    console.log(argument);
    return;
  }
  await db.$transaction(async tx => {
    switch (operation) {
      case 'approve-vendor':
      case 'reject-vendor': {
        const update = await tx.vendor.updateMany({
          where: { id, status: 'PENDING', kyc: { isNot: null } },
          data: { status: operation === 'approve-vendor' ? 'APPROVED' : 'REJECTED' }
        });
        if (!update.count) throw new Error('No pending studio with a submitted document matches this ID.');
        break;
      }
      case 'approve-product':
      case 'reject-product': {
        const update = await tx.product.updateMany({
          where: { id, status: 'PENDING', vendor: { status: 'APPROVED' } },
          data: { status: operation === 'approve-product' ? 'APPROVED' : 'REJECTED' }
        });
        if (!update.count) throw new Error('No pending product from an approved studio matches this ID.');
        break;
      }
      case 'support-status': {
        if (argument !== 'IN_REVIEW' && argument !== 'CLOSED') throw new Error('Choose IN_REVIEW or CLOSED.');
        const update = await tx.supportRequest.updateMany({
          where: { id, status: { in: argument === 'IN_REVIEW' ? ['OPEN'] : ['OPEN', 'IN_REVIEW'] } },
          data: { status: argument }
        });
        if (!update.count) throw new Error('No matching open support request.');
        break;
      }
      default: throw new Error('Unknown operations command.');
    }
    await tx.auditEvent.create({ data: { entityId: id, action: operation + (argument ? ':' + argument : '') } });
  });
  console.log('Updated ' + id);
}

operate().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => db.$disconnect());
