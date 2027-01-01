# KÖPRÜ FND Task Engine — prototype

This is a deterministic, provider-free core for task lifecycle validation,
zero-cost policy checks, eligibility filtering, simulation dispatch planning,
checkpoint validation, and append-only audit-event snapshots.

## Requirements

- Node.js 20 or newer (ES modules and built-in `node:test` only).
- No npm packages, API keys, provider SDKs, network access, or paid services.

## Run tests

From the repository root:

```sh
node --test KOPRU_FND/engine/tests/*.test.mjs
```

## Safety boundary

- This engine never calls an AI provider, GitHub, or the network.
- Dispatch is simulation-only. The checked-in rules intentionally require
  `simulation_mode=true` and `provider_calls_enabled=false`.
- Manual consumer chat interfaces are never considered programmatically
  dispatchable.
- An agent must be enabled, explicitly dispatch-eligible, capability-matched,
  and have `cost_status=verified_free` before it can appear in an eligibility
  result. Unknown cost is always rejected.
- Current registry candidates remain disabled/unverified, so a normal task
  correctly pauses with `NO_VERIFIED_FREE_ELIGIBLE_AGENT`.
- The module returns state snapshots; it does not persist them to disk or GitHub.
  Durable storage, workflow integration, quota sensing, and live adapters are
  intentionally out of scope for this prototype.
- It does not merge PRs, modify `main`, change permissions, build APKs, or
  activate providers.

The operating directives in `../OPERATING_SYSTEM/` and machine-readable rules
remain authoritative. This code is a first enforcement layer, not a replacement
for owner approval or repository protections.
