/**
 * VeriStamp memo format:
 *   VERISTAMP|v1|CERT_REF|SHA256_HASH
 *
 * All on-chain verification reads the actual transaction from Solana Devnet.
 * No results are ever hardcoded or mocked.
 */
import {
  Connection,
  TransactionInstruction,
  PublicKey,
  Transaction,
} from "@solana/web3.js";
import {
  MEMO_PROGRAM_ID,
  VERISTAMP_APP_ID,
  VERISTAMP_VERSION,
  VERISTAMP_SEPARATOR,
  getConnection,
  assertDevnetConnection,
} from "./solana";
import { isValidSha256 } from "./crypto";

export interface VeriStampMemo {
  appId: string;
  version: string;
  certRef: string;
  hash: string;
}

export interface VerificationRecord {
  memo: VeriStampMemo | null;
  issuer: string | null;
  slot: number | null;
  blockTime: number | null;
  signature: string;
  confirmed: boolean;
}

export type VerificationStatus =
  | "VERIFIED"
  | "MISMATCH"
  | "INVALID_RECORD"
  | "PENDING"
  | "NETWORK_ERROR";

/**
 * Build the memo string.
 */
export function buildMemoString(certRef: string, hash: string): string {
  return [VERISTAMP_APP_ID, VERISTAMP_VERSION, certRef, hash].join(
    VERISTAMP_SEPARATOR
  );
}

/**
 * Parse a memo string and validate its structure.
 * Returns null if the memo is not a valid VeriStamp record.
 */
export function parseMemo(memo: string): VeriStampMemo | null {
  const parts = memo.split(VERISTAMP_SEPARATOR);
  if (parts.length !== 4) return null;
  const [appId, version, certRef, hash] = parts;
  if (appId !== VERISTAMP_APP_ID) return null;
  if (version !== VERISTAMP_VERSION) return null;
  if (!certRef || certRef.length === 0) return null;
  if (!isValidSha256(hash)) return null;
  return { appId, version, certRef, hash };
}

/**
 * Build the Solana transaction instruction for a VeriStamp memo.
 * The signer account is explicitly included so the issuer's key is linked.
 */
export function buildMemoInstruction(
  memoString: string,
  signerPublicKey: PublicKey
): TransactionInstruction {
  return new TransactionInstruction({
    programId: MEMO_PROGRAM_ID,
    keys: [{ pubkey: signerPublicKey, isSigner: true, isWritable: false }],
    data: Buffer.from(memoString, "utf8"),
  });
}

/**
 * Build the full transaction (without signing — wallet adapter handles that).
 */
export function buildVeriStampTransaction(
  memoString: string,
  signerPublicKey: PublicKey,
  recentBlockhash: string
): Transaction {
  const tx = new Transaction();
  tx.add(buildMemoInstruction(memoString, signerPublicKey));
  tx.recentBlockhash = recentBlockhash;
  tx.feePayer = signerPublicKey;
  return tx;
}

/**
 * Retrieve and validate a VeriStamp record from Solana Devnet.
 * This ALWAYS reads the blockchain — never trusts client-supplied hashes.
 */
export async function fetchVeriStampRecord(
  signature: string
): Promise<VerificationRecord | null> {
  const connection = getConnection();

  let signatureStatus;
  try {
    await assertDevnetConnection(connection);
    const statusResponse = await connection.getSignatureStatuses(
      [signature],
      { searchTransactionHistory: true }
    );
    signatureStatus = statusResponse.value[0];
  } catch (err) {
    console.error("RPC status error:", err);
    throw new Error(
      err instanceof Error
        ? err.message
        : "Failed to reach the Solana network. Check your connection and try again."
    );
  }

  if (!signatureStatus) return null;
  if (signatureStatus.err) return null;
  if (
    signatureStatus.confirmationStatus !== "confirmed" &&
    signatureStatus.confirmationStatus !== "finalized"
  ) {
    return {
      memo: null,
      issuer: null,
      slot: signatureStatus.slot,
      blockTime: null,
      signature,
      confirmed: false,
    };
  }

  let txResponse;
  try {
    txResponse = await connection.getTransaction(signature, {
      commitment: "confirmed",
      maxSupportedTransactionVersion: 0,
    });
  } catch (err) {
    console.error("RPC error fetching transaction:", err);
    throw new Error(
      "Failed to retrieve transaction from Solana. Please check your connection and try again."
    );
  }

  if (!txResponse) {
    // Try finalized as well
    try {
      txResponse = await connection.getTransaction(signature, {
        commitment: "finalized",
        maxSupportedTransactionVersion: 0,
      });
    } catch (err) {
      console.error("RPC error fetching finalized transaction:", err);
      throw new Error(
        "Failed to retrieve transaction from Solana. Please check your connection and try again."
      );
    }
  }

  if (!txResponse) return null;
  if (txResponse.meta?.err) return null;

  // Extract memo from instructions
  const message = txResponse.transaction.message;
  const accountKeys =
    "staticAccountKeys" in message
      ? message.staticAccountKeys
      : (message as { accountKeys: PublicKey[] }).accountKeys;

  let memoString: string | null = null;
  let issuerKey: string | null = null;
  const requiredSignerCount =
    "header" in message ? message.header.numRequiredSignatures : 0;
  const requiredSigners = accountKeys.slice(0, requiredSignerCount);

  const instructions =
    "instructions" in message
      ? (message as { instructions: { programIdIndex: number; data: string | Uint8Array }[] }).instructions
      : [];

  for (const ix of instructions) {
    const programKey = accountKeys[ix.programIdIndex];
    if (!programKey) continue;

    if (programKey.toBase58() === MEMO_PROGRAM_ID.toBase58()) {
      // Decode memo data
      let raw: Uint8Array;
      if (typeof ix.data === "string") {
        const bs58 = await import("bs58");
        raw = bs58.default.decode(ix.data);
      } else {
        raw = ix.data as Uint8Array;
      }
      memoString = new TextDecoder().decode(raw);

      const instructionWithAccounts =
        ix as typeof ix & { accounts?: number[] };
      const signer = instructionWithAccounts.accounts
        ?.map((accountIndex) => accountKeys[accountIndex])
        .find((account) =>
          requiredSigners.some(
            (requiredSigner) =>
              requiredSigner.toBase58() === account?.toBase58()
          )
        );
      if (signer) {
        issuerKey = signer.toBase58();
      }
      break;
    }
  }

  if (!memoString) return null;

  const parsedMemo = parseMemo(memoString);
  if (!parsedMemo || !issuerKey) return null;

  return {
    memo: parsedMemo,
    issuer: issuerKey || "Unknown",
    slot: txResponse.slot,
    blockTime: txResponse.blockTime ?? null,
    signature,
    confirmed: true,
  };
}

/**
 * Determine the verification outcome given the on-chain hash and the uploaded
 * file's computed hash.
 */
export function compareHashes(
  onChainHash: string,
  fileHash: string
): "VERIFIED" | "MISMATCH" {
  return onChainHash.toLowerCase() === fileHash.toLowerCase()
    ? "VERIFIED"
    : "MISMATCH";
}
