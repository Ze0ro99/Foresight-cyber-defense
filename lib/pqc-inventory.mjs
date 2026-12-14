const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const SECRET_QUERY_KEY = /(?:^|[_-])(token|access_token|refresh_token|secret|password|passwd|api_key|apikey|signature|sig|session|auth|code|key)(?:$|[_-])/i;

export const PQC_ALGORITHMS = Object.freeze([
  "unknown",
  "RSA",
  "ECDH/ECDSA",
  "Finite-field DH/DSA",
  "ML-KEM (FIPS 203)",
  "ML-DSA (FIPS 204)",
  "SLH-DSA (FIPS 205)",
  "HQC (standardization underway)",
  "FALCON (FIPS 206 in development)",
  "AES",
  "SHA-2/SHA-3",
  "other"
]);
export const PQC_ROLES = Object.freeze([
  "key_establishment",
  "digital_signature",
  "symmetric_encryption",
  "hashing",
  "other"
]);
export const PQC_RETENTION = Object.freeze([
  "less_than_1_year",
  "1_to_5_years",
  "more_than_5_years",
  "unknown"
]);
export const PQC_EXPOSURE = Object.freeze([
  "public_network",
  "internal_network",
  "offline",
  "unknown"
]);
export const PQC_STATUS = Object.freeze([
  "not_inventoried",
  "inventory_started",
  "migration_planned",
  "pilot_testing",
  "transitioned_self_reported",
  "blocked"
]);
export const PQC_PRIORITY = Object.freeze([
  "not_assessed",
  "low",
  "medium",
  "high"
]);

const ALGORITHM_CLASS = Object.freeze({
  "unknown": "unknown",
  "RSA": "classical_public_key",
  "ECDH/ECDSA": "classical_public_key",
  "Finite-field DH/DSA": "classical_public_key",
  "ML-KEM (FIPS 203)": "final_nist_pqc_standard",
  "ML-DSA (FIPS 204)": "final_nist_pqc_standard",
  "SLH-DSA (FIPS 205)": "final_nist_pqc_standard",
  "HQC (standardization underway)": "selected_not_finalized",
  "FALCON (FIPS 206 in development)": "selected_not_finalized",
  "AES": "symmetric_cryptography",
  "SHA-2/SHA-3": "hash_function",
  "other": "unclassified"
});

export function cleanPqcText(value, limit = 1000) {
  return String(value ?? "").replace(CONTROL, "").trim().slice(0, limit);
}

function normalizeReference(value) {
  const raw = cleanPqcText(value, 2048);
  if (!raw) return { ok: true, url: null };
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.username || url.password) return { ok: false };
    for (const key of new Set(url.searchParams.keys())) {
      if (SECRET_QUERY_KEY.test(key)) url.searchParams.set(key, "REDACTED");
    }
    url.hash = "";
    return { ok: true, url: url.toString() };
  } catch {
    return { ok: false };
  }
}

function validDate(value) {
  const date = cleanPqcText(value, 10);
  if (!date) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return undefined;
  const parsed = Date.parse(date + "T00:00:00Z");
  return Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0, 10) === date ? date : undefined;
}

/**
 * Normalize a user-supplied cryptographic inventory record. This is not
 * cryptographic discovery, compliance verification, or an assessment of
 * cryptographic strength.
 */
export function normalizePqcInventoryItem(input = {}) {
  const errors = [];
  const assetName = cleanPqcText(input.assetName, 140);
  const owner = cleanPqcText(input.owner, 100);
  const product = cleanPqcText(input.product, 160);
  const role = PQC_ROLES.includes(input.role) ? input.role : null;
  const algorithm = PQC_ALGORITHMS.includes(input.algorithm) ? input.algorithm : null;
  const retention = PQC_RETENTION.includes(input.retention) ? input.retention : null;
  const exposure = PQC_EXPOSURE.includes(input.exposure) ? input.exposure : null;
  const status = PQC_STATUS.includes(input.status) ? input.status : null;
  const priority = PQC_PRIORITY.includes(input.priority) ? input.priority : null;
  const migrationDate = validDate(input.migrationDate);
  const reference = normalizeReference(input.referenceUrl);

  if (assetName.length < 3) errors.push("Asset or system name must contain at least 3 characters.");
  if (!role) errors.push("Choose a cryptographic role.");
  if (!algorithm) errors.push("Choose a recognized algorithm label or unknown.");
  if (!retention) errors.push("Choose a data-retention class.");
  if (!exposure) errors.push("Choose an exposure class.");
  if (!status) errors.push("Choose an inventory or migration status.");
  if (!priority) errors.push("Choose a self-assessed priority.");
  if (migrationDate === undefined) errors.push("Migration target date must be a valid calendar date.");
  if (!reference.ok) errors.push("Evidence URL must use HTTPS and must not contain embedded credentials.");

  return {
    ok: errors.length === 0,
    errors,
    item: {
      id: cleanPqcText(input.id, 80) || null,
      assetName,
      owner,
      product,
      role,
      algorithm,
      algorithmClass: algorithm ? ALGORITHM_CLASS[algorithm] : "unclassified",
      retention,
      exposure,
      status,
      priority,
      migrationDate: migrationDate ?? null,
      referenceUrl: reference.ok ? reference.url : null,
      notes: cleanPqcText(input.notes, 1200),
      assessmentBasis: "owner_supplied_self_report",
      cryptographicDiscoveryPerformed: false,
      complianceVerified: false,
      certificationClaimed: false
    }
  };
}

export const PQC_MIGRATION_CHECKLIST = Object.freeze([
  { id: "inventory", title: "Inventory applications, protocols, certificates, libraries and devices", detail: "Record where cryptographic operations are used; include vendors and service dependencies." },
  { id: "classify", title: "Classify algorithms, roles, key ownership and data lifetimes", detail: "Distinguish key establishment, signatures, symmetric encryption and hashing." },
  { id: "prioritize", title: "Prioritize long-lived sensitive data and externally exposed systems", detail: "Document the owner's rationale; this planner does not calculate a risk score." },
  { id: "vendors", title: "Confirm vendor and platform migration support", detail: "Use current vendor documentation and supported product versions." },
  { id: "pilot", title: "Plan interoperability and performance tests", detail: "Test in a non-production environment with documented success criteria." },
  { id: "rollback", title: "Document key rotation, rollback and recovery dependencies", detail: "Assign authorized owners and test the recovery path before production changes." },
  { id: "verify", title: "Collect independent deployment evidence", detail: "A completed checklist or self-reported status is not proof of a cryptographic migration." }
]);
