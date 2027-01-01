# Zero-Cost and Provider Verification

## 1. Absolute budget

Maximum allowed total cost: **0 TRY**.

Disallowed:
- paid API calls or token overages;
- paid subscriptions or upgrades;
- paid hosting, compute, storage, domains, or licenses;
- trials that later charge;
- credit-card-required services;
- automatic paid fallback or model switching;
- unverified usage that could create a bill.

## 2. Provider eligibility evidence

Before enabling a provider, record:
- exact provider, product, model, and interface;
- whether it is consumer UI, API, or local execution;
- official current pricing/terms source;
- free quota and rate limits;
- whether a payment method is required;
- billing status and project/account scope;
- data retention/training/privacy conditions;
- verification date and next review date;
- owner approval record.

A free consumer chat interface does not imply free API access. A free-tier label does not prove that billing is disabled. A repository variable or checkbox is not proof of provider billing state.

## 3. Eligibility states

- `verified_free`: evidence is current, scoped, and owner-reviewed.
- `unverified`: missing, stale, ambiguous, or incomplete evidence.
- `quota_exhausted`: current free allowance unavailable.
- `blocked`: provider cannot be safely used.

Only `verified_free` and available quota can qualify for dispatch. If verification expires, automatically treat the provider as unverified until rechecked.

## 4. Quota exhaustion

When quota is exhausted:
1. Stop calls to that provider.
2. Do not retry via another model or paid route under the same provider account.
3. Save a checkpoint.
4. Ask the coordinator to find another already verified eligible agent.
5. If none exists, pause and wait.

## 5. Platform costs

The 0 TL review must include orchestration infrastructure too: GitHub Actions minutes, storage/artifact retention, runners, external services, local hardware electricity where relevant, and any indirect charges. Do not enable scheduled or continuous workflows until the cost boundary is verified.

## 6. No guarantee of continuous availability

Free quotas can change, providers can become unavailable, and all free agents can be exhausted simultaneously. KÖPRÜ FND guarantees safe pausing and durable handoff records—not 24/7 execution.
