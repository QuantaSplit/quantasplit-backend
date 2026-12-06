# Contributing to QuantaSplit Backend

Contributions should preserve the boundary between HTTP payment verification and on-chain policy enforcement. The Soroban contract is authoritative for authorization, vendor approval, spend limits, and settlement.

## Development

1. Use Node.js 20 or newer and install locked dependencies with `npm ci`.
2. Copy `.env.example` to `.env`; keep contract and RPC settings on Testnet for development.
3. Run `npm test` and `npm run build` before opening a pull request.
4. Add tests for payment challenges, transaction verification, replay behavior, and error handling when changing those paths.

## Pull Requests

- Explain the endpoint behavior and any changes to the 402 response or gateway configuration.
- Document changes to the Soroban contract interface and keep client/gateway expectations aligned.
- Keep verification deterministic and validate XDR using the Stellar SDK rather than string matching transaction blobs.
- Do not commit `.env`, private keys, credentials, `node_modules`, or compiled output.
- Include operational and migration notes for changes to replay storage or transaction acceptance rules.

## Reporting Issues

Use GitHub issues for non-sensitive bugs and feature requests. Do not include private keys, access tokens, customer transaction metadata, or unpatched vulnerability details in public issues. Follow `SECURITY.md` for private reporting.