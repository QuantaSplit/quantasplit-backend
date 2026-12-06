# QuantaSplit Metering Gateway

Express HTTP 402 gateway for services paid through the QuantaSplit Soroban contract.

## Run locally

Requirements: Node.js 20+ and npm.

```sh
cp .env.example .env
npm install
npm run dev
```

Configure `CONTRACT_ID` to the deployed Testnet contract before accepting payments. The sample route is `GET /api/v1/alpha-signal`; without a payment hash it returns a 402 challenge. Once a confirmed `pay_and_split` transaction is supplied in `X-Quanta-Tx-Hash`, the gateway returns the sample protected payload.

```sh
npm test
npm run build
npm start
```

## Verification

The gateway queries Soroban RPC, requires transaction status `SUCCESS`, decodes the transaction envelope using the Stellar SDK, and verifies that it invokes the configured contract's `pay_and_split` function for the configured service ID. The contract itself enforces signer authorization, vendor allow-list membership, the daily/per-call caps, and token transfers.

The MVP replay cache is process-local memory. It prevents duplicate and concurrent reuse while this process is running; use a durable shared store for multiple instances or production deployment. Configure TLS and restrict service exposure appropriately when deploying.

See `.env.example` for the supported configuration values.
