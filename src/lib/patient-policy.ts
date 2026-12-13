import { hasPermission, type HospitalRole } from "@/lib/permissions";

export function canReadPatientRecords(role: HospitalRole): boolean {
  return role === "PATIENT" || hasPermission(role, "patient:read");
}
export function canCreatePatientRecord(role: HospitalRole): boolean {
  return role === "PATIENT" || hasPermission(role, "patient:write");
}
export function canReadAppointments(role: HospitalRole): boolean {
  return role === "PATIENT" || hasPermission(role, "appointment:read");
}
export function canCreateAppointments(role: HospitalRole): boolean {
  return role === "PATIENT" || hasPermission(role, "appointment:write");
}
