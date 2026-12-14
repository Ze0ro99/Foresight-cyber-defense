import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizePqcInventoryItem,
  PQC_MIGRATION_CHECKLIST
} from "../lib/pqc-inventory.mjs";

const valid = {
  assetName: "Customer API edge",
  owner: "Platform security team",
  product: "TLS termination service",
  role: "key_establishment",
  algorithm: "ECDH/ECDSA",
  retention: "more_than_5_years",
  exposure: "public_network",
  status: "inventory_started",
  priority: "high",
  migrationDate: "2027-06-30",
  referenceUrl: "https://vendor.example.org/pqc-roadmap",
  notes: "Owner supplied record; validate against deployed configuration."
};

test("normalizes a self-reported inventory record without claiming verification", () => {
  const result = normalizePqcInventoryItem(valid);
  assert.equal(result.ok, true);
  assert.equal(result.item.assessmentBasis, "owner_supplied_self_report");
  assert.equal(result.item.cryptographicDiscoveryPerformed, false);
  assert.equal(result.item.complianceVerified, false);
  assert.equal(result.item.certificationClaimed, false);
  assert.equal(result.item.algorithmClass, "classical_public_key");
});

test("recognizes only final NIST FIPS 203/204/205 as current final PQC standard labels", () => {
  for (const algorithm of ["ML-KEM (FIPS 203)", "ML-DSA (FIPS 204)", "SLH-DSA (FIPS 205)"]) {
    assert.equal(normalizePqcInventoryItem({ ...valid, algorithm }).item.algorithmClass, "final_nist_pqc_standard");
  }
  for (const algorithm of ["HQC (standardization underway)", "FALCON (FIPS 206 in development)"]) {
    assert.equal(normalizePqcInventoryItem({ ...valid, algorithm }).item.algorithmClass, "selected_not_finalized");
  }
});

test("rejects malformed records and invalid calendar dates", () => {
  const result = normalizePqcInventoryItem({
    ...valid,
    assetName: "x",
    role: "wallet_sign",
    status: "compliant",
    migrationDate: "2027-02-30"
  });
  assert.equal(result.ok, false);
  assert.ok(result.errors.length >= 4);
});

test("evidence links must use HTTPS and cannot embed credentials", () => {
  assert.equal(normalizePqcInventoryItem({ ...valid, referenceUrl: "http://example.org" }).ok, false);
  assert.equal(normalizePqcInventoryItem({ ...valid, referenceUrl: "https://user:pass@example.org" }).ok, false);
});

test("sensitive query values are redacted from evidence references", () => {
  const result = normalizePqcInventoryItem({
    ...valid,
    referenceUrl: "https://vendor.example.org/guide?access_token=PRIVATE&view=full#part"
  });
  assert.equal(result.ok, true);
  assert.equal(result.item.referenceUrl.includes("PRIVATE"), false);
  assert.equal(result.item.referenceUrl.includes("#part"), false);
  assert.match(result.item.referenceUrl, /access_token=REDACTED/);
});

test("migration checklist is an explicit seven-step plan and does not assert completion", () => {
  assert.equal(PQC_MIGRATION_CHECKLIST.length, 7);
  assert.ok(PQC_MIGRATION_CHECKLIST.every(item => typeof item.title === "string" && item.title.length > 10));
  assert.ok(PQC_MIGRATION_CHECKLIST.every(item => !("verified" in item)));
});
