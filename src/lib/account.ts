import type { Lang, TeamMember, TeamRole } from "./types";

export type StorageType = "ambient" | "forced" | "cold";

export interface Account {
  fullName: string;
  phone: string;
  onboarded: boolean;
  lang: Lang;
  warehouse: { name: string; location: string; storage: StorageType };
  team: TeamMember[];
}

export interface AuthUserLike {
  email?: string | null;
  user_metadata?: Record<string, unknown>;
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = (parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "");
  return (letters || "ON").toUpperCase();
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name;
}

export function ownerMember(name: string, contact: string): TeamMember {
  return { id: "owner", initials: initials(name), name: name || contact, contact, role: "Owner" };
}

export function storagePhrase(storage: StorageType) {
  if (storage === "forced") return "Ambient, forced ventilation";
  if (storage === "cold") return "Cold storage, 0–4 °C";
  return "ambient, naturally ventilated";
}

function isStorage(value: unknown): value is StorageType {
  return value === "ambient" || value === "forced" || value === "cold";
}

function isLang(value: unknown): value is Lang {
  return value === "en" || value === "hi" || value === "mr";
}

function isRole(value: unknown): value is TeamRole {
  return value === "Owner" || value === "Supervisor" || value === "Field staff";
}

function readTeam(value: unknown): TeamMember[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((row) => {
    if (!row || typeof row !== "object") return [];
    const member = row as Partial<TeamMember>;
    if (!member.id || !member.name || !member.contact || !isRole(member.role)) return [];
    return [{ id: member.id, initials: member.initials || initials(member.name), name: member.name, contact: member.contact, role: member.role }];
  });
}

export function accountFromUser(user: AuthUserLike): Account {
  const meta = user.user_metadata ?? {};
  const fullName = typeof meta.full_name === "string" ? meta.full_name : "";
  const email = user.email ?? "";
  const stored = readTeam(meta.team);
  const team = stored.length ? stored : fullName ? [ownerMember(fullName, email)] : [];
  return {
    fullName,
    phone: typeof meta.phone === "string" ? meta.phone : "",
    onboarded: meta.onboarded === true,
    lang: isLang(meta.lang) ? meta.lang : "en",
    warehouse: {
      name: typeof meta.warehouse_name === "string" ? meta.warehouse_name : "",
      location: typeof meta.warehouse_location === "string" ? meta.warehouse_location : "",
      storage: isStorage(meta.warehouse_storage) ? meta.warehouse_storage : "ambient",
    },
    team,
  };
}

/** Keeps the signed-in person as the owner and drops duplicate owner rows. */
export function normalizeAccount(account: Account, email: string): Account {
  const fullName = account.fullName.trim();
  const owner = ownerMember(fullName || email, email);
  const others = account.team.filter((member) => member.id !== "owner" && member.role !== "Owner");
  return { ...account, fullName, phone: account.phone.trim(), team: fullName || email ? [owner, ...others] : others };
}

export function toMetadata(account: Account) {
  return {
    full_name: account.fullName,
    phone: account.phone,
    onboarded: account.onboarded,
    lang: account.lang,
    warehouse_name: account.warehouse.name,
    warehouse_location: account.warehouse.location,
    warehouse_storage: account.warehouse.storage,
    team: account.team,
  };
}
