import { Address, rpc, xdr } from "@stellar/stellar-sdk";

export type VerifiedPayment = {
  hash: string;
  serviceId: string;
  ledger: number;
};

export class PaymentVerificationError extends Error {
  constructor(
    message: string,
    readonly statusCode: 402 | 409 | 503,
  ) {
    super(message);
    this.name = "PaymentVerificationError";
  }
}

function transactionBody(envelope: xdr.TransactionEnvelope): xdr.Transaction {
  if (envelope.type === "envelopeTypeTx") return envelope.v1.tx;
  if (envelope.type === "envelopeTypeTxFeeBump") {
    return envelope.feeBump.tx.innerTx.v1.tx;
  }
  throw new PaymentVerificationError("Unsupported transaction envelope.", 402);
}

function addressEquals(left: xdr.ScAddress, right: xdr.ScAddress): boolean {
  const leftBytes = left.toXDR();
  const rightBytes = right.toXDR();
  return leftBytes.length === rightBytes.length && leftBytes.every((byte, index) => byte === rightBytes[index]);
}

export async function verifyPaymentTransaction(
  hash: string,
  serviceId: string,
  contractId: string,
  server: rpc.Server,
): Promise<VerifiedPayment> {
  if (!/^[0-9a-f]{64}$/i.test(hash)) {
    throw new PaymentVerificationError("Transaction hash must be 64 hexadecimal characters.", 402);
  }
  if (!contractId) {
    throw new PaymentVerificationError("Gateway contract ID is not configured.", 503);
  }

  const transaction = await server.getTransaction(hash);
  if (transaction.status === "NOT_FOUND") {
    throw new PaymentVerificationError("Payment transaction is not confirmed yet.", 409);
  }
  if (transaction.status !== "SUCCESS") {
    throw new PaymentVerificationError("Payment transaction did not succeed.", 402);
  }

  const expectedContract = new Address(contractId).toScAddress();
  const operations = transactionBody(transaction.envelopeXdr).operations;
  for (const operation of operations) {
    const body = operation.body;
    if (body.type !== "invokeHostFunction") continue;
    const hostFunction = body.invokeHostFunctionOp.hostFunction;
    if (hostFunction.type !== "hostFunctionTypeInvokeContract") continue;
    const invocation = hostFunction.invokeContract;
    if (String(invocation.functionName) !== "pay_and_split") continue;
    if (!addressEquals(invocation.contractAddress, expectedContract)) continue;

    const args = invocation.args;
    if (args.length !== 4 || args[2]!.type !== "scvSymbol") continue;
    if (String(args[2]!.sym) !== serviceId) continue;
    return { hash, serviceId, ledger: transaction.ledger };
  }

  throw new PaymentVerificationError(
    `Transaction does not invoke pay_and_split for service ${serviceId}.`,
    402,
  );
}