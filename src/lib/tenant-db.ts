import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function withTenantDatabase<T>(
  organizationId: string,
  operation: (transaction: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  if (!organizationId || organizationId.length > 128) throw new Error("Invalid organization context.");
  return prisma.$transaction(async (transaction) => {
    // SET ROLE to the non-owner, non-superuser database role so PostgreSQL RLS applies.
    await transaction.$executeRawUnsafe("SET LOCAL ROLE medimind_app");
    await transaction.$queryRaw`SELECT set_config('app.current_organization_id', ${organizationId}, true)`;
    return operation(transaction);
  }, { maxWait: 5000, timeout: 10000 });
}
