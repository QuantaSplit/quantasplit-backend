import type { RequestHandler } from "express";
import type { GatewayConfig } from "./config.js";
import {
  PaymentVerificationError,
  type VerifiedPayment,
} from "./verification.js";

declare global {
  namespace Express {
    interface Request {
      metering?: VerifiedPayment;
    }
  }
}

export type PaymentVerifier = (
  hash: string,
  serviceId: string,
) => Promise<VerifiedPayment>;

export function quantaMeter(
  config: GatewayConfig,
  verify: PaymentVerifier,
): RequestHandler {
  const usedHashes = new Set<string>();
  const inFlightHashes = new Set<string>();

  return async (request, response, next) => {
    const headerHash = request.get("X-Quanta-Tx-Hash");
    if (!headerHash) {
      response.status(402).json({
        error: "Payment Required",
        serviceId: config.SERVICE_ID,
        price: config.PRICE,
        asset: config.ASSET,
        contractId: config.CONTRACT_ID,
        network: "TESTNET",
      });
      return;
    }

    const hash = headerHash.trim().toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(hash)) {
      response.status(400).json({ error: "Invalid transaction hash." });
      return;
    }

    if (usedHashes.has(hash) || inFlightHashes.has(hash)) {
      response.status(409).json({ error: "Transaction hash has already been used." });
      return;
    }

    inFlightHashes.add(hash);
    try {
      const verified = await verify(hash, config.SERVICE_ID);
      usedHashes.add(hash);
      request.metering = verified;
      next();
    } catch (error) {
      if (error instanceof PaymentVerificationError) {
        response.status(error.statusCode).json({ error: error.message });
      } else {
        response.status(503).json({ error: "Payment verification is temporarily unavailable." });
      }
    } finally {
      inFlightHashes.delete(hash);
    }
  };
}