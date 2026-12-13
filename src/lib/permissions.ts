export const hospitalRoles = [
  "HOSPITAL_ADMIN",
  "DOCTOR",
  "NURSE",
  "PHARMACIST",
  "LAB_TECHNICIAN",
  "BILLING_STAFF",
  "PATIENT"
] as const;

export type HospitalRole = (typeof hospitalRoles)[number];

export const permissions = [
  "organization:manage",
  "staff:manage",
  "patient:read",
  "patient:write",
  "appointment:read",
  "appointment:write",
  "clinical:read",
  "clinical:write",
  "pharmacy:read",
  "pharmacy:manage",
  "laboratory:read",
  "laboratory:manage",
  "billing:read",
  "billing:manage",
  "own-record:read",
  "opd:read",
  "opd:write"
] as const;

export type HospitalPermission = (typeof permissions)[number];

const grants: Record<HospitalRole, readonly HospitalPermission[]> = {
  HOSPITAL_ADMIN: permissions,
  DOCTOR: ["patient:read", "patient:write", "appointment:read", "appointment:write", "clinical:read", "clinical:write", "laboratory:read", "opd:read", "opd:write"],
  NURSE: ["patient:read", "appointment:read", "appointment:write", "clinical:read", "clinical:write", "laboratory:read", "opd:read", "opd:write"],
  PHARMACIST: ["patient:read", "pharmacy:read", "pharmacy:manage"],
  LAB_TECHNICIAN: ["patient:read", "laboratory:read", "laboratory:manage"],
  BILLING_STAFF: ["patient:read", "billing:read", "billing:manage"],
  PATIENT: ["own-record:read", "appointment:read", "appointment:write"]
};

export function hasPermission(role: HospitalRole, permission: HospitalPermission): boolean {
  return grants[role]?.includes(permission) ?? false;
}

export function isHospitalRole(value: string): value is HospitalRole {
  return (hospitalRoles as readonly string[]).includes(value);
}
