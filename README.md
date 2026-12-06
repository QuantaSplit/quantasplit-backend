# QuantaSplit Metering Gateway

Express gateway that challenges clients with HTTP 402 and releases a metered response after a successful Soroban `pay_and_split` transaction is verified. The current protected route is demo data intended for local Testnet integration.

## Request Lifecycle

`GET /api/v1/alpha-signal` behaves as follows:

| Request | Response |
| --- | --- |
| No `X-Quanta-Tx-Hash` header | `402` with service, price, asset, contract ID, and network requirements |
| Malformed transaction hash | `400` |
| Transaction not yet found on RPC | `409`; retry after confirmation |
| Failed or unrelated transaction | `402` |
| Previously used or concurrently processing hash | `409` |
| Confirmed matching payment | `200` with the sample protected payload and verification metadata |

The verifier requires RPC status `SUCCESS` and parses the XDR envelope. It checks that an operation invokes the configured contract's `pay_and_split` function and that the service ID matches. Signer permissions, vendor approval, policy caps, vault balance, and settlement are enforced by the contract, not reimplemented in this server.

`GET /health` returns process health and the Testnet label.

## Requirements and Setup

- Node.js 20 or newer and npm.
- A deployed QuantaSplit contract for successful verification.
- Network access to the configured Soroban RPC endpoint.

```sh
cp .env.example .env
npm ci
npm run dev
```

The gateway listens on `http://localhost:3000` by default. For validation and production builds:

```sh
npm test
npm run build
npm start
```

## Configuration

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | HTTP listener port | `3000` |
| `SOROBAN_RPC_URL` | Stellar Soroban RPC endpoint | Testnet RPC |
| `NETWORK_PASSPHRASE` | Network identity | Stellar Testnet |
| `CONTRACT_ID` | Contract whose payment call is accepted | Empty; verifier returns `503` |
| `SERVICE_ID` | Service ID expected in `pay_and_split` | `alpha-signal` |
| `PRICE` | Challenge price in smallest asset units | `10000` |
| `ASSET` | Asset label included in the challenge | `USDC` |

`SERVICE_ID`, `PRICE`, and `ASSET` must match the service registered on-chain. `ASSET` is challenge metadata; the verifier currently checks the contract and service invocation, not the service's token or amount independently.

## Replay Protection and Deployment Boundaries

The MVP uses an in-memory replay set with a concurrent in-flight guard. It resets on restart and is not shared across instances. Production deployments need a durable, atomic replay store and an explicit policy for binding a payment to a customer/session. The sample endpoint currently returns a static example payload; replace that handler with the actual metered service.

See [CONTRIBUTING.md](CONTRIBUTING.md) for checks and [SECURITY.md](SECURITY.md) for deployment guidance and vulnerability reporting.
