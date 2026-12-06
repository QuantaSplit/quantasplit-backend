import cors from "cors";
import express from "express";
import type { GatewayConfig } from "./config.js";
import { quantaMeter, type PaymentVerifier } from "./metering.js";

export function createApp(config: GatewayConfig, verify: PaymentVerifier) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "16kb" }));

  app.get("/health", (_request, response) => {
    response.json({ status: "ok", network: "TESTNET" });
  });

  app.get(
    "/api/v1/alpha-signal",
    quantaMeter(config, verify),
    (request, response) => {
      response.json({
        serviceId: config.SERVICE_ID,
        data: {
          symbol: "XLM/USD",
          signal: "BUY",
          confidence: 0.87,
          asOf: new Date().toISOString(),
        },
        metering: request.metering,
      });
    },
  );

  return app;
}