import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import type { AddressInfo } from "node:net";
import type { GatewayConfig } from "./config.js";
import { createApp } from "./app.js";

const config: GatewayConfig = {
  PORT: 3000,
  SOROBAN_RPC_URL: "https://soroban-testnet.stellar.org",
  NETWORK_PASSPHRASE: "Test SDF Network ; September 2015",
  CONTRACT_ID: "",
  SERVICE_ID: "alpha-signal",
  PRICE: "10000",
  ASSET: "USDC",
};

async function serve(verify: Parameters<typeof createApp>[1]) {
  const server = createApp(config, verify).listen(0);
  await once(server, "listening");
  const address = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${address.port}`,
    close: () => new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    }),
  };
}

test("returns the configured 402 payment challenge", async () => {
  const gateway = await serve(async () => { throw new Error("must not verify"); });
  try {
    const response = await fetch(`${gateway.url}/api/v1/alpha-signal`);
    assert.equal(response.status, 402);
    assert.deepEqual(await response.json(), {
      error: "Payment Required",
      serviceId: "alpha-signal",
      price: "10000",
      asset: "USDC",
      contractId: "",
      network: "TESTNET",
    });
  } finally {
    await gateway.close();
  }
});

test("serves verified data once and rejects replayed hashes", async () => {
  let verifyCalls = 0;
  const gateway = await serve(async (hash, serviceId) => {
    verifyCalls += 1;
    return { hash, serviceId, ledger: 123 };
  });
  const hash = "a".repeat(64);
  try {
    const first = await fetch(`${gateway.url}/api/v1/alpha-signal`, {
      headers: { "X-Quanta-Tx-Hash": hash.toUpperCase() },
    });
    assert.equal(first.status, 200);
    const body = await first.json() as { metering: { hash: string; ledger: number } };
    assert.equal(body.metering.hash, hash);
    assert.equal(body.metering.ledger, 123);

    const replay = await fetch(`${gateway.url}/api/v1/alpha-signal`, {
      headers: { "X-Quanta-Tx-Hash": hash },
    });
    assert.equal(replay.status, 409);
    assert.equal(verifyCalls, 1);
  } finally {
    await gateway.close();
  }
});

test("does not consume a hash when verification fails", async () => {
  let attempts = 0;
  const gateway = await serve(async (hash, serviceId) => {
    attempts += 1;
    if (attempts === 1) throw new Error("temporary RPC failure");
    return { hash, serviceId, ledger: 124 };
  });
  const hash = "b".repeat(64);
  try {
    const failed = await fetch(`${gateway.url}/api/v1/alpha-signal`, {
      headers: { "X-Quanta-Tx-Hash": hash },
    });
    assert.equal(failed.status, 503);
    const retry = await fetch(`${gateway.url}/api/v1/alpha-signal`, {
      headers: { "X-Quanta-Tx-Hash": hash },
    });
    assert.equal(retry.status, 200);
    assert.equal(attempts, 2);
  } finally {
    await gateway.close();
  }
});