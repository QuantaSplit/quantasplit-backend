import "dotenv/config";
import { rpc } from "@stellar/stellar-sdk";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { verifyPaymentTransaction } from "./verification.js";

const config = loadConfig();
const rpcServer = new rpc.Server(config.SOROBAN_RPC_URL);
const app = createApp(config, (hash, serviceId) =>
  verifyPaymentTransaction(hash, serviceId, config.CONTRACT_ID, rpcServer),
);

app.listen(config.PORT, "0.0.0.0", () => {
  console.log(`QuantaSplit gateway listening on http://localhost:${config.PORT}`);
});