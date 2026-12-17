# Foresight Cyber Defense

A defensive security portal for known-exploited vulnerability awareness, mitigation playbooks, post-quantum migration inventory and future audited hosting. It does not run exploits, scan third-party systems or deploy contracts.

## Current capabilities
- CISA KEV source-linked advisories.
- Five defensive response playbooks and draft-only response checklists.
- A local, owner-supplied cryptographic inventory for PQC transition planning.
- Seven-stage migration readiness checklist, self-reported status and JSON export.
- NIST references for FIPS 203, 204, 205 and IR 8547.

## PQC inventory boundaries
- Inventory records and checklist states are entered by the user and are not independently verified.
- No cryptographic discovery, certificate inspection, TLS probe, algorithm test, key generation, key rotation, compliance assessment or certification is performed.
- FIPS 203 (ML-KEM), FIPS 204 (ML-DSA) and FIPS 205 (SLH-DSA) are represented as final NIST PQC standards. HQC remains in standardization; FALCON/FIPS 206 is marked as in development, not a final standard.
- Prioritization is self-assessed. The planner does not calculate a cryptographic risk score.
- Records remain in the browser session until locally exported as JSON; they are not uploaded to a server.

Official references:
- [NIST IR 8547 – Transition to Post-Quantum Cryptography Standards](https://csrc.nist.gov/pubs/ir/8547/final)
- [FIPS 203 – ML-KEM](https://csrc.nist.gov/pubs/fips/203/final)
- [FIPS 204 – ML-DSA](https://csrc.nist.gov/pubs/fips/204/final)
- [FIPS 205 – SLH-DSA](https://csrc.nist.gov/pubs/fips/205/final)
- [NIST PQC standardization project](https://csrc.nist.gov/projects/post-quantum-cryptography)

## Network separation
This repository supports explicit `PI_MAINNET_API_BASE_URL` and `PI_TESTNET_API_BASE_URL` configuration. Missing selected-network configuration fails closed; no cross-network fallback or record copying is allowed.

## Development
```bash
npm install
npm test
npm run lint
npm run build
```

Do not place secrets in browser variables. Keep all user-authorized actions, execution, payout and settlement disabled until an independent security and policy review is complete.
