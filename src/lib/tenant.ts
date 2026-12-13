import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { HospitalRole } from "@/lib/permissions";

export class AuthenticationRequiredError extends Error {
  constructor() { super("Authentication required"); this.name = "AuthenticationRequiredError"; }
}
export class OrganizationAccessDeniedError extends Error {
  constructor() { super("Active organization membership required"); this.name = "OrganizationAccessDeniedError"; }
}

export async function requireOrganizationMembership(organizationId: string) {
  if (!organizationId || organizationId.length > 128) throw new OrganizationAccessDeniedError();

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new AuthenticationRequiredError();

  const membership = await prisma.membership.findFirst({
    where: { organizationId, userId: session.user.id, status: "ACTIVE" },
    select: { id: true, organizationId: true, userId: true, role: true, status: true }
  });

  if (!membership) throw new OrganizationAccessDeniedError();
  return { session, membership };
}

export async function requireOrganizationRole(
  organizationId: string,
  allowedRoles: readonly HospitalRole[]
) {
  const context = await requireOrganizationMembership(organizationId);
  if (!allowedRoles.includes(context.membership.role as HospitalRole)) {
    throw new OrganizationAccessDeniedError();
  }
  return context;
}
