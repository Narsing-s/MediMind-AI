export type OpdStatus = "WAITING" | "IN_CONSULTATION" | "COMPLETED" | "CANCELLED";

export function canTransitionOpdVisit(role: string, current: OpdStatus, next: OpdStatus): boolean {
  if (current === "WAITING" && next === "CANCELLED") {
    return ["HOSPITAL_ADMIN", "DOCTOR", "NURSE"].includes(role);
  }
  if (current === "WAITING" && next === "IN_CONSULTATION") {
    return ["HOSPITAL_ADMIN", "DOCTOR"].includes(role);
  }
  if (current === "IN_CONSULTATION" && next === "COMPLETED") {
    return ["HOSPITAL_ADMIN", "DOCTOR"].includes(role);
  }
  return false;
}
