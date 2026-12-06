# Security Policy

## Supported Scope

This repository contains the QuantaSplit HTTP 402 gateway and Soroban RPC transaction verifier. It is an MVP and should not be exposed as a production payment service without the hardening described below.

## Reporting a Vulnerability

Report suspected vulnerabilities privately through GitHub's private vulnerability reporting for this repository. If it is unavailable, contact a QuantaSplit organization owner privately. Do not publish exploit details before maintainers have had a chance to investigate. Include the affected commit, impact, and safe reproduction steps; redact secrets and customer data.

## Deployment Risks and Controls

- Replay protection is an in-memory `Set`. It is lost on restart and is not shared between instances. Production use requires an atomic, durable replay store with retention and concurrency semantics.
- The verifier checks a successful invocation of the configured contract and service ID. `ASSET` and `PRICE` are challenge metadata; this MVP does not independently reconcile token, amount, recipient split, or customer/session binding against on-chain service state.
- A valid payment hash can be observed and submitted by another caller before the intended caller. Bind payments to an authenticated customer/session or use an on-chain nonce/receipt model before serving valuable content.
- The sample API returns static demo data. Do not treat it as a production AI or data provider.
- Restrict CORS and network exposure to the intended web origin, deploy behind TLS, set request/time limits, and avoid logging credentials or sensitive request contents.
- Keep RPC endpoints and deployment settings in server-side environment configuration. Never include secret values in client-visible responses.

Use Testnet during development. Do not test against a service or account without authorization.