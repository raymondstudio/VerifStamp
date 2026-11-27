/**
 * Solana configuration and constants
 */
import { Connection, clusterApiUrl, PublicKey } from "@solana/web3.js";

export const SOLANA_NETWORK =
  (process.env.NEXT_PUBLIC_SOLANA_NETWORK as "devnet" | "mainnet-beta") ||
  "devnet";

export const SOLANA_RPC_URL =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL || clusterApiUrl("devnet");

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
