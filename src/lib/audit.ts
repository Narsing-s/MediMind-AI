import { randomUUID } from "node:crypto";
import type { Membership, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type VerifiedMembership = Pick<Membership, "organizationId" | "userId">;

const allowedActions = new Set(["AUTHENTICATION", "READ", "CREATE", "UPDATE", "DELETE", "EXPORT", "ACCESS_DENIED"]);

export async function recordAuditEvent(input: {
  membership: VerifiedMembership;
  action: string;
  resourceType: string;
  resourceId?: string;
  correlationId?: string;
  outcome?: "SUCCESS" | "DENIED" | "FAILURE";
}) {
  if (!allowedActions.has(input.action)) throw new Error("Unsupported audit action.");
  if (!/^[A-Z][A-Z0-9_]{1,63}$/.test(input.resourceType)) throw new Error("Invalid audit resource type.");
  return prisma.auditEvent.create({
    data: {
      organizationId: input.membership.organizationId,
      actorUserId: input.membership.userId,
      action: input.action,
      resourceType: input.resourceType,
      resourceId: input.resourceId?.slice(0, 128),
      correlationId: input.correlationId?.slice(0, 128),
      outcome: input.outcome ?? "SUCCESS"
    },
    select: { id: true, action: true, resourceType: true, outcome: true, createdAt: true }
  });
}


export async function recordAuditEventInTransaction(
  transaction: Prisma.TransactionClient,
  input: {
    membership: VerifiedMembership;
    action: string;
    resourceType: string;
    resourceId?: string;
    correlationId?: string;
    outcome?: "SUCCESS" | "DENIED" | "FAILURE";
  }
) {
  if (!allowedActions.has(input.action)) throw new Error("Unsupported audit action.");
  if (!/^[A-Z][A-Z0-9_]{1,63}$/.test(input.resourceType)) throw new Error("Invalid audit resource type.");
  await transaction.$executeRaw`INSERT INTO "AuditEvent" ("id", "organizationId", "actorUserId", "action", "resourceType", "resourceId", "correlationId", "outcome") VALUES (${randomUUID()}, ${input.membership.organizationId}, ${input.membership.userId}, ${input.action}, ${input.resourceType}, ${input.resourceId?.slice(0, 128) ?? null}, ${input.correlationId?.slice(0, 128) ?? null}, ${input.outcome ?? "SUCCESS"})`;
}
