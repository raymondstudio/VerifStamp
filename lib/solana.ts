/**
 * Solana configuration and constants
 */
import { Connection, clusterApiUrl, PublicKey } from "@solana/web3.js";

const configuredNetwork = process.env.NEXT_PUBLIC_SOLANA_NETWORK;

export const SOLANA_NETWORK = "devnet" as const;
export const SOLANA_DEVNET_GENESIS_HASH =
  "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG";

const configuredRpcUrl = process.env.NEXT_PUBLIC_SOLANA_RPC_URL?.trim();
export const SOLANA_RPC_URL =
  configuredRpcUrl || clusterApiUrl("devnet");

export const MEMO_PROGRAM_ID = new PublicKey(
  "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr"
);

export const VERISTAMP_APP_ID = "VERISTAMP";
export const VERISTAMP_VERSION = "v1";
export const VERISTAMP_SEPARATOR = "|";

export const EXPLORER_BASE_URL = "https://explorer.solana.com";

export function getExplorerUrl(
  signature: string,
  type: "tx" | "address" = "tx"
): string {
  const cluster = SOLANA_NETWORK === "devnet" ? "?cluster=devnet" : "";
  return `${EXPLORER_BASE_URL}/${type}/${signature}${cluster}`;
}

export function getConnection(): Connection {
  return new Connection(SOLANA_RPC_URL, {
    commitment: "confirmed",
    confirmTransactionInitialTimeout: 60000,
  });
}

export async function assertDevnetConnection(
  connection: Connection
): Promise<void> {
  if (configuredNetwork && configuredNetwork !== SOLANA_NETWORK) {
    throw new Error(
      "VeriStamp only supports Solana Devnet. Set NEXT_PUBLIC_SOLANA_NETWORK=devnet."
    );
  }
  const genesisHash = await connection.getGenesisHash();
  if (genesisHash !== SOLANA_DEVNET_GENESIS_HASH) {
    throw new Error(
      "The configured RPC endpoint is not Solana Devnet. Change NEXT_PUBLIC_SOLANA_RPC_URL to a Devnet endpoint before continuing."
    );
  }
}
