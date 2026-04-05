import { Role } from "./types";

/**
 * Generic mapper from Anchor's `{ variantName: {} }` enum encoding to a TS value.
 * Returns `fallback` when no key matches.
 */
export function mapAnchorEnum<T>(s: Record<string, unknown>, mapping: Record<string, T>, fallback: T): T {
  for (const key of Object.keys(s)) {
    if (key in mapping) return mapping[key];
  }
  return fallback;
}

export function onChainRoleToRole(role: Record<string, unknown>): Role {
  return mapAnchorEnum(role, {
    regular: Role.Regular,
    verifier: Role.Verifier,
    appraiser: Role.Appraiser,
    lawyer: Role.Lawyer,
    notary: Role.Notary,
    admin: Role.Admin,
  }, Role.Regular);
}

export function roleToAnchorEnum(role: Role): Record<string, object> {
  const map: Record<string, Record<string, object>> = {
    [Role.Regular]: { regular: {} },
    [Role.Verifier]: { verifier: {} },
    [Role.Appraiser]: { appraiser: {} },
    [Role.Lawyer]: { lawyer: {} },
    [Role.Notary]: { notary: {} },
    [Role.Admin]: { admin: {} },
  };
  return map[role];
}
