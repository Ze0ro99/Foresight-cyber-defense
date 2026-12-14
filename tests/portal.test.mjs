import test from "node:test";
import assert from "node:assert/strict";
import { kevAdvisory, CYBER_POLICY } from "../lib/domain.mjs";
import { getPiApiBase } from "../lib/portal-contract.mjs";

test("KEV records require a valid CVE and HTTPS provenance", () => {
  assert.equal(kevAdvisory({cveID:"CVE-2026-1234",sourceUrl:"https://cisa.gov/kev"}).cveID,"CVE-2026-1234");
  assert.equal(kevAdvisory({cveID:"not-a-cve",sourceUrl:"https://cisa.gov/kev"}),null);
  assert.equal(kevAdvisory({cveID:"CVE-2026-1234",sourceUrl:"javascript:alert(1)"}),null);
});
test("defensive execution and unverified PQC claims remain disabled", () => {
  assert.equal(CYBER_POLICY.exploitExecution,false);
  assert.equal(CYBER_POLICY.destructiveScanning,false);
  assert.equal(CYBER_POLICY.automaticContractDeployment,false);
  assert.equal(CYBER_POLICY.pqcCertificationClaim,false);
});
test("network endpoints never silently fall back", () => {
  assert.equal(getPiApiBase("testnet",{PI_MAINNET_API_BASE_URL:"https://main"}),null);
});
