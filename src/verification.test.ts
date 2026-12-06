import assert from "node:assert/strict";
import { test } from "node:test";
import {
  Account,
  Address,
  Contract,
  Keypair,
  Networks,
  StrKey,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  xdr,
} from "@stellar/stellar-sdk";
import { PaymentVerificationError, verifyPaymentTransaction } from "./verification.js";

const contractId = StrKey.encodeContract(Buffer.alloc(32, 7));

function transactionLookup(serviceId: string, calledContract = contractId): rpc.Server {
  const signer = Keypair.random();
  const owner = Keypair.random();
  const tx = new TransactionBuilder(new Account(signer.publicKey(), "1"), {
    fee: "100",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(new Contract(calledContract).call(
      "pay_and_split",
      new Address(signer.publicKey()).toScVal(),
      new Address(owner.publicKey()).toScVal(),
      nativeToScVal(serviceId, { type: "symbol" }),
      nativeToScVal(1, { type: "u32" }),
    ))
    .setTimeout(60)
    .build();
  const envelope = xdr.TransactionEnvelope.fromXdr(tx.toXDR(), "base64");
  const result = {
    status: "SUCCESS",
    ledger: 42,
    envelopeXdr: envelope,
  } as unknown as Awaited<ReturnType<rpc.Server["getTransaction"]>>;
  return {
    getTransaction: async () => result,
  } as unknown as rpc.Server;
}

test("verifies a successful invocation of pay_and_split for the priced service", async () => {
  const hash = "c".repeat(64);
  const verified = await verifyPaymentTransaction(
    hash,
    "alpha-signal",
    contractId,
    transactionLookup("alpha-signal"),
  );

  assert.deepEqual(verified, { hash, serviceId: "alpha-signal", ledger: 42 });
});

test("rejects a matching service call sent to a different contract", async () => {
  await assert.rejects(
    verifyPaymentTransaction(
      "d".repeat(64),
      "alpha-signal",
      contractId,
      transactionLookup("alpha-signal", StrKey.encodeContract(Buffer.alloc(32, 8))),
    ),
    (error: unknown) => error instanceof PaymentVerificationError && error.statusCode === 402,
  );
});

test("rejects a contract call for a different service", async () => {
  await assert.rejects(
    verifyPaymentTransaction(
      "e".repeat(64),
      "alpha-signal",
      contractId,
      transactionLookup("other-service"),
    ),
    (error: unknown) => error instanceof PaymentVerificationError && error.statusCode === 402,
  );
});