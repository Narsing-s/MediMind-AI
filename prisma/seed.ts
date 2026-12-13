import { PrismaClient, MembershipRole } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const name = process.env.BOOTSTRAP_ORGANIZATION_NAME?.trim();
  const slug = process.env.BOOTSTRAP_ORGANIZATION_SLUG?.trim().toLowerCase();
  if (!email || !name || !slug) throw new Error("Set BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ORGANIZATION_NAME, and BOOTSTRAP_ORGANIZATION_SLUG.");
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error("Register this account through /sign-in before running the bootstrap seed.");
  const organization = await prisma.organization.upsert({ where: { slug }, update: { name }, create: { name, slug } });
  await prisma.membership.upsert({
    where: { organizationId_userId: { organizationId: organization.id, userId: user.id } },
    update: { role: MembershipRole.HOSPITAL_ADMIN, status: "ACTIVE" },
    create: { organizationId: organization.id, userId: user.id, role: MembershipRole.HOSPITAL_ADMIN, status: "ACTIVE" }
  });
  console.info("Hospital organization and administrator membership bootstrapped.");
}
main().catch((error: unknown) => { console.error(error); process.exitCode = 1; })
  .finally(async () => { await prisma.$disconnect(); });
