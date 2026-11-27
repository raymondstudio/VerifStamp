/**
 * Local registration history — stored in browser localStorage.
 * No server or database required.
 */

export interface RegistrationRecord {
  id: string;
  certRef: string;
  hash: string;
  signature: string;
  issuer: string;
  registeredAt: string;
  verifyUrl: string;
  status: "confirmed" | "pending" | "failed";
}

const STORAGE_KEY = "veristamp_registrations_v1";

export function saveRegistration(record: RegistrationRecord): void {
  if (typeof window === "undefined") return;
  const existing = getRegistrations();
  // Avoid duplicates
  const filtered = existing.filter((r) => r.id !== record.id);
  const updated = [record, ...filtered].slice(0, 50); // keep last 50
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
}

export function getRegistrations(): RegistrationRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as RegistrationRecord[];
  } catch {
    return [];
  }
}

export function deleteRegistration(id: string): void {
  if (typeof window === "undefined") return;
  const existing = getRegistrations();
  const updated = existing.filter((r) => r.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
}

export function clearRegistrations(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}
