"use client";

export type DemoUser = { id: string; name: string; email: string };
export type DemoPatient = { id: string; recordNumber: string; givenName: string; familyName: string; dateOfBirth: string; createdAt: string };
export type DemoAppointment = { id: string; patientId: string; startsAt: string; status: "SCHEDULED" | "CANCELLED" | "COMPLETED" };
export type DemoVisit = { id: string; patientId: string; queueNumber: string; checkedInAt: string; status: "WAITING" | "IN_CONSULTATION" | "COMPLETED" | "CANCELLED" };
export type DemoStaff = { id: string; displayName: string; designation: string; department: string; extension: string };
type Store = { user: DemoUser | null; patients: DemoPatient[]; appointments: DemoAppointment[]; visits: DemoVisit[]; staff: DemoStaff[] };
const KEY = "medimind-demo-v1";
function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `demo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}
const empty = (): Store => ({ user: null, patients: [], appointments: [], visits: [], staff: [] });
export function readStore(): Store {
  if (typeof window === "undefined") return empty();
  try { const value = localStorage.getItem(KEY); return value ? { ...empty(), ...JSON.parse(value) } : empty(); } catch { return empty(); }
}
export function writeStore(store: Store): void {
  if (typeof window !== "undefined") localStorage.setItem(KEY, JSON.stringify(store));
}
export function currentUser(): DemoUser | null { return readStore().user; }
export function signInDemo(name: string, email: string): DemoUser {
  const store = readStore();
  const user = { id: "local-demo-user", name: name.trim() || email.split("@")[0] || "Demo User", email: email.trim().toLowerCase() };
  writeStore({ ...store, user });
  return user;
}
export function signOutDemo(): void { const store = readStore(); writeStore({ ...store, user: null }); }
export function createPatient(input: Omit<DemoPatient, "id" | "createdAt">): void {
  const s = readStore();
  if (s.patients.some(p => p.recordNumber.toLowerCase() === input.recordNumber.toLowerCase())) throw new Error("That demo record number already exists.");
  s.patients.unshift({ ...input, id: newId(), createdAt: new Date().toISOString() }); writeStore(s);
}
export function createAppointment(patientId: string, startsAt: string): void {
  const s = readStore(); if (!s.patients.some(p => p.id === patientId)) throw new Error("Select a valid demo patient.");
  s.appointments.push({ id: newId(), patientId, startsAt, status: "SCHEDULED" }); writeStore(s);
}
export function updateAppointment(id: string): void { const s = readStore(); s.appointments = s.appointments.map(a => a.id === id ? { ...a, status: "CANCELLED" } : a); writeStore(s); }
export function checkIn(patientId: string): DemoVisit {
  const s = readStore(); if (!s.patients.some(p => p.id === patientId)) throw new Error("Select a valid demo patient.");
  if (s.visits.some(v => v.patientId === patientId && (v.status === "WAITING" || v.status === "IN_CONSULTATION") && v.checkedInAt.slice(0,10) === new Date().toISOString().slice(0,10))) throw new Error("This demo patient already has an active visit today.");
  const day = new Date().toISOString().slice(0,10).replaceAll("-","");
  const count = s.visits.filter(v => v.checkedInAt.slice(0,10) === new Date().toISOString().slice(0,10)).length + 1;
  const visit = { id: newId(), patientId, queueNumber: `OPD-${day}-${String(count).padStart(3,"0")}`, checkedInAt: new Date().toISOString(), status: "WAITING" as const };
  s.visits.push(visit); writeStore(s); return visit;
}
export function updateVisit(id: string, status: DemoVisit["status"]): void { const s = readStore(); s.visits = s.visits.map(v => v.id === id ? { ...v, status } : v); writeStore(s); }
export function saveStaff(input: Omit<DemoStaff, "id">): void { const s = readStore(); s.staff.push({ ...input, id: newId() }); writeStore(s); }
export function clearDemoData(): void { const s = readStore(); writeStore({ ...empty(), user: s.user }); }
