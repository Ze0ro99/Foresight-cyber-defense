export function kevAdvisory(input = {}) {
  const cve = String(input.cveID ?? "").trim();
  if (!/^CVE-\\d{4}-\\d{4,}$/.test(cve)) return null;
  if (typeof input.sourceUrl !== "string" || !input.sourceUrl.startsWith("https://")) return null;
  return Object.freeze({
    cveID: cve,
    vendorProject: String(input.vendorProject ?? "").slice(0, 160),
    product: String(input.product ?? "").slice(0, 160),
    dateAdded: input.dateAdded ?? null,
    sourceUrl: input.sourceUrl,
    action: "defensive_review"
  });
}

export const CYBER_POLICY = Object.freeze({
  exploitExecution: false,
  destructiveScanning: false,
  automaticContractDeployment: false,
  pqcCertificationClaim: false,
  tenantIsolationRequired: true
});
