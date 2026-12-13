CREATE TYPE "OpdVisitStatus" AS ENUM ('WAITING', 'IN_CONSULTATION', 'COMPLETED', 'CANCELLED');

CREATE TABLE "StaffProfile" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "displayName" TEXT NOT NULL,
  "designation" TEXT NOT NULL,
  "department" TEXT NOT NULL,
  "extension" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "StaffProfile_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "StaffProfile_membership_fkey" FOREIGN KEY ("organizationId", "userId")
    REFERENCES "Membership"("organizationId", "userId") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "StaffProfile_organizationId_userId_key" ON "StaffProfile"("organizationId", "userId");
CREATE INDEX "StaffProfile_organizationId_department_isActive_idx" ON "StaffProfile"("organizationId", "department", "isActive");

CREATE TABLE "OpdVisit" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "patientId" TEXT NOT NULL,
  "queueNumber" TEXT NOT NULL,
  "serviceDate" DATE NOT NULL,
  "checkedInAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "status" "OpdVisitStatus" NOT NULL DEFAULT 'WAITING',
  "checkedInByUserId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "OpdVisit_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "OpdVisit_patient_tenant_fkey" FOREIGN KEY ("organizationId", "patientId")
    REFERENCES "Patient"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "OpdVisit_organizationId_queueNumber_key" ON "OpdVisit"("organizationId", "queueNumber");
CREATE INDEX "OpdVisit_organizationId_serviceDate_status_checkedInAt_idx" ON "OpdVisit"("organizationId", "serviceDate", "status", "checkedInAt");
CREATE INDEX "OpdVisit_organizationId_patientId_serviceDate_idx" ON "OpdVisit"("organizationId", "patientId", "serviceDate");
-- Database-level guard against two concurrent check-ins for one patient on the same service day.
CREATE UNIQUE INDEX "OpdVisit_one_active_per_patient_day_key" ON "OpdVisit"("organizationId", "patientId", "serviceDate") WHERE "status" IN ('WAITING', 'IN_CONSULTATION');

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "StaffProfile", "OpdVisit" TO medimind_app;
GRANT INSERT ON TABLE "AuditEvent" TO medimind_app;
GRANT REFERENCES ON TABLE "Membership", "User", "Organization", "Patient" TO medimind_app;

ALTER TABLE "StaffProfile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StaffProfile" FORCE ROW LEVEL SECURITY;
CREATE POLICY "StaffProfile_tenant_isolation" ON "StaffProfile"
  FOR ALL TO medimind_app
  USING ("organizationId" = current_setting('app.current_organization_id', true))
  WITH CHECK ("organizationId" = current_setting('app.current_organization_id', true));

ALTER TABLE "OpdVisit" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "OpdVisit" FORCE ROW LEVEL SECURITY;
CREATE POLICY "OpdVisit_tenant_isolation" ON "OpdVisit"
  FOR ALL TO medimind_app
  USING ("organizationId" = current_setting('app.current_organization_id', true))
  WITH CHECK ("organizationId" = current_setting('app.current_organization_id', true));
