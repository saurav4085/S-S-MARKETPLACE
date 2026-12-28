import {readFile} from 'node:fs/promises';
import {PrismaClient} from '@prisma/client';
import {PrismaPg} from '@prisma/adapter-pg';
const db=new PrismaClient({adapter:new PrismaPg({connectionString:process.env.DATABASE_URL,max:1})});
try {
 const rows=await db.$queryRawUnsafe("SELECT 1 FROM information_schema.columns WHERE table_name='CustomerCart' AND column_name='saved'");
 if(!rows.length)await db.$executeRawUnsafe(await readFile('prisma/migrations/202612290003_saved_products/migration.sql','utf8'));
 console.log('Saved products column ready');
}finally{await db.$disconnect();}
