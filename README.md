# Foresight Cyber Defense

A defensive security portal for known-exploited vulnerability awareness, mitigation playbooks, post-quantum migration planning and future audited hosting. It does not run exploits, scan third-party systems or deploy contracts.

## Scope
- CISA KEV source-linked advisories
- Defensive mitigation playbooks and patch tracking
- Post-quantum migration inventory and crypto-agility planning
- Permissioned contract hosting design (not activated)
- Tenant isolation and evidence-based security status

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
