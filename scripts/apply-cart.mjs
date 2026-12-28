import {readFile} from 'node:fs/promises';
import {PrismaClient} from '@prisma/client';
import {PrismaPg} from '@prisma/adapter-pg';
const db=new PrismaClient({adapter:new PrismaPg({connectionString:process.env.DATABASE_URL,max:1})});
try {
 const present=await db.$queryRawUnsafe('SELECT to_regclass(\'public."CustomerCart"\') ::text AS present');
 if(!present[0].present) {
  const sql=await readFile('prisma/migrations/202612290002_customer_cart/migration.sql','utf8');
  await db.$transaction(sql.split(';').map(s=>s.trim()).filter(Boolean).map(s=>db.$executeRawUnsafe(s)));
 }
 console.log('Cart table ready');
}finally{await db.$disconnect()}

