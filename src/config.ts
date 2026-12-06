import { z } from "zod";

const schema = z.object({
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  SOROBAN_RPC_URL: z.string().url().default("https://soroban-testnet.stellar.org"),
  NETWORK_PASSPHRASE: z.string().min(1).default("Test SDF Network ; September 2015"),
  CONTRACT_ID: z.string().default(""),
  SERVICE_ID: z.string().min(1).default("alpha-signal"),
  PRICE: z.string().regex(/^\d+$/).default("10000"),
  ASSET: z.string().min(1).default("USDC"),
});

export type GatewayConfig = z.infer<typeof schema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): GatewayConfig {
  return schema.parse(env);
}