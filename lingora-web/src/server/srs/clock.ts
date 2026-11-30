import 'server-only';
import type { Prisma, PrismaClient } from '../../../../lingora-admin/generated/product-client/index.js';
import { SrsServiceError } from './dto.ts';

type Db = PrismaClient | Prisma.TransactionClient;

/** Database clock (fail closed): every SRS due/expiry decision uses this, never the app server clock. */
export async function getDbTime(db: Db): Promise<Date> {
  if (!db || typeof (db as any).$queryRaw !== 'function') {
    throw new SrsServiceError(503, 'SERVICE_UNAVAILABLE', 'Không thể lấy thời gian cơ sở dữ liệu.');
  }
  try {
    const rows = await (db as any).$queryRaw`SELECT clock_timestamp() AS ts`;
    if (Array.isArray(rows) && rows[0]?.ts instanceof Date && Number.isFinite(rows[0].ts.getTime())) {
      return rows[0].ts;
    }
  } catch (err: any) {
    if (err instanceof SrsServiceError) throw err;
    throw new SrsServiceError(503, 'SERVICE_UNAVAILABLE', 'Không thể lấy thời gian cơ sở dữ liệu.');
  }
  throw new SrsServiceError(503, 'SERVICE_UNAVAILABLE', 'Không thể lấy thời gian cơ sở dữ liệu.');
}
