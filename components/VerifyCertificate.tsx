"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  Upload,
  FileText,
  X,
  Loader2,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  ExternalLink,
  Copy,
  Check,
} from "lucide-react";
import { hashFile, truncateHash, truncateSig, isValidSignature } from "@/lib/crypto";
import {
  fetchVeriStampRecord,
  compareHashes,
  VerificationRecord,
  VerificationStatus,
} from "@/lib/memo";
import { getExplorerUrl } from "@/lib/solana";
import { formatDate } from "@/lib/crypto";
import { clsx } from "clsx";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export function VerifyCertificate() {
  const searchParams = useSearchParams();
  const [signature, setSignature] = useState(
    searchParams.get("sig") || ""
  );
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<VerificationStatus | null>(null);
  const [blockchainRecord, setBlockchainRecord] =
    useState<VerificationRecord | null>(null);
  const [recordData, setRecordData] = useState<{
    certRef: string;
    onChainHash: string;
    fileHash: string;
    issuer: string;
    blockTime: number | null;
    slot: number | null;
  } | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-load if sig is in URL and file already selected
  useEffect(() => {
    const sig = searchParams.get("sig");
    if (sig) setSignature(sig);
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    const trimmedSig = signature.trim();
    setBlockchainRecord(null);
    setStatus(null);
    setError(null);

    if (!isValidSignature(trimmedSig)) {
      setLookupLoading(false);
      return () => {
        active = false;
      };
    }

    setLookupLoading(true);
    void fetchVeriStampRecord(trimmedSig)
      .then((record) => {
        if (!active) return;
        if (!record) {
          setStatus("INVALID_RECORD");
        } else if (!record.confirmed) {
          setStatus("PENDING");
        } else if (!record.memo) {
          setStatus("INVALID_RECORD");
        } else {
          setBlockchainRecord(record);
        }
      })
      .catch((lookupError: unknown) => {
        if (!active) return;
        console.error("Could not retrieve verification record:", lookupError);
        setError(
          lookupError instanceof Error
            ? lookupError.message
            : "Could not retrieve the blockchain record."
        );
        setStatus("NETWORK_ERROR");
      })
      .finally(() => {
        if (active) setLookupLoading(false);
      });

    return () => {
      active = false;
    };
  }, [signature]);

  function validateFile(f: File): string | null {
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
      return "Only PDF files are accepted.";
    }
    if (f.size > MAX_FILE_SIZE) {
      return `File is too large (max 10 MB).`;
    }
    if (f.size === 0) return "The selected file appears to be empty.";
    return null;
  }

  function handleFileChange(f: File) {
    const err = validateFile(f);
    if (err) { setError(err); return; }
    setFile(f);
    setError(null);
    setStatus(null);
    setRecordData(null);
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) handleFileChange(dropped);
  }, []);

  async function handleVerify() {
    if (!file) return;

    const trimmedSig = signature.trim();
    if (!trimmedSig) {
      setError("Please enter a transaction signature.");
      return;
    }
    if (!isValidSignature(trimmedSig)) {
      setError("The transaction signature format is invalid. It should be a base58-encoded string of 87–88 characters.");
      return;
    }

    setLoading(true);
    setError(null);
    setStatus(null);
    setRecordData(null);

    try {
      let record: VerificationRecord | null = blockchainRecord;
      if (!record) {
        try {
          record = await fetchVeriStampRecord(trimmedSig);
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : "RPC error";
          setError(msg);
          setStatus("NETWORK_ERROR");
          return;
        }
      }

      if (!record) {
        setStatus("INVALID_RECORD");
        return;
      }

      if (!record.confirmed) {
        setStatus("PENDING");
        return;
      }
      if (!record.memo) {
        setStatus("INVALID_RECORD");
        return;
      }
      setBlockchainRecord(record);

      // 2. Hash the uploaded file locally
      const fileHash = await hashFile(file);

      // 3. Compare
      const result = compareHashes(record.memo.hash, fileHash);
      setStatus(result);
      setRecordData({
        certRef: record.memo.certRef,
        onChainHash: record.memo.hash,
        fileHash,
        issuer: record.issuer || "Unknown",
        blockTime: record.blockTime,
        slot: record.slot,
      });
    } catch (err: unknown) {
      console.error("Verification error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred during verification."
      );
    } finally {
      setLoading(false);
    }
  }

  async function copyToClipboard(text: string, field: string) {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  }

  // ── Render status banner ──────────────────────────────────────────────────
  function StatusBanner() {
    if (!status) return null;
    switch (status) {
      case "VERIFIED":
        return (
          <div className="card-padded border-green-300 bg-green-50 animate-slide-up">
            <div className="flex items-start gap-3">
              <CheckCircle className="w-6 h-6 text-green-700 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-green-900 text-base mb-1">
                  VERIFIED
                </h3>
                <p className="text-sm text-green-800">
                  The uploaded file&apos;s SHA-256 fingerprint matches the
                  fingerprint recorded on Solana. This file is identical to the
                  registered original.
                </p>
              </div>
            </div>
          </div>
        );
      case "MISMATCH":
        return (
          <div className="card-padded border-red-300 bg-red-50 animate-slide-up">
            <div className="flex items-start gap-3">
              <XCircle className="w-6 h-6 text-red-700 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-red-900 text-base mb-1">
                  MISMATCH
                </h3>
                <p className="text-sm text-red-800">
                  The uploaded file&apos;s fingerprint does not match the
                  on-chain record. The file may have been modified, re-exported,
                  or is a different version from the registered original.
                </p>
              </div>
            </div>
          </div>
        );
      case "INVALID_RECORD":
        return (
          <div className="card-padded border-amber-300 bg-amber-50 animate-slide-up">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-amber-700 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-amber-900 text-base mb-1">
                  INVALID RECORD
                </h3>
                <p className="text-sm text-amber-800">
                  The transaction could not be found, does not contain a valid
                  VeriStamp record, or has an invalid structure. Verify the
                  transaction signature and try again.
                </p>
              </div>
            </div>
          </div>
        );
      case "PENDING":
        return (
          <div className="card-padded border-blue-300 bg-blue-50 animate-slide-up">
            <div className="flex items-start gap-3">
              <Clock className="w-6 h-6 text-blue-700 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-blue-900 text-base mb-1">
                  PENDING
                </h3>
                <p className="text-sm text-blue-800">
                  The transaction has not yet reached the required confirmation
                  status. Please wait a moment and try again.
                </p>
              </div>
            </div>
          </div>
        );
      case "NETWORK_ERROR":
        return (
          <div className="card-padded border-red-300 bg-red-50 animate-slide-up">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-red-700 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-red-900 text-base mb-1">
                  NETWORK ERROR
                </h3>
                <p className="text-sm text-red-800">
                  VeriStamp could not reach the Solana RPC endpoint. No verification
                  result was produced. Check your connection and try again.
                </p>
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  }

  return (
    <div className="space-y-5">
      {/* Transaction signature input */}
      <div>
        <label className="block text-sm font-medium text-neutral-900 mb-1.5">
          Transaction signature
        </label>
        <input
          type="text"
          className="input-field font-mono text-xs"
          placeholder="Paste the Solana transaction signature (e.g. 5KtPv…)"
          value={signature}
          onChange={(e) => {
            setSignature(e.target.value);
            setBlockchainRecord(null);
            setStatus(null);
            setError(null);
          }}
        />
        <p className="text-xs text-neutral-400 mt-1">
          Found in the verification URL after{" "}
          <code className="bg-neutral-100 px-1 rounded">?sig=</code>
        </p>
      </div>

      {lookupLoading && (
        <div className="card-padded flex items-center gap-3" role="status">
          <Loader2 className="h-4 w-4 animate-spin text-green-800" />
          <p className="text-sm text-neutral-700">
            Retrieving the certificate record from Solana Devnet…
          </p>
        </div>
      )}
      {blockchainRecord?.memo && (
        <div className="card-padded">
          <p className="text-xs text-neutral-500">Certificate reference</p>
          <p className="mt-1 break-all font-mono text-sm text-neutral-950">
            {blockchainRecord.memo.certRef}
          </p>
          <p className="mt-2 text-xs text-neutral-500">
            Record retrieved from Solana Devnet. Select the original PDF to compare its fingerprint. No wallet is needed.
          </p>
        </div>
      )}

      {/* Drop zone */}
      <div>
        <label className="block text-sm font-medium text-neutral-900 mb-1.5">
          Original Certificate PDF
        </label>
        <div
          className={clsx(
            "relative border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer",
            isDragging
              ? "border-green-500 bg-green-50"
              : file
              ? "border-green-400 bg-green-50"
              : "border-neutral-300 bg-neutral-50 hover:border-neutral-400 hover:bg-white"
          )}
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFileChange(f);
            }}
          />
          {file ? (
            <div className="flex flex-col items-center gap-2">
              <FileText className="w-8 h-8 text-green-700" />
              <p className="font-medium text-neutral-900 text-sm">{file.name}</p>
              <p className="text-xs text-neutral-500">
                {(file.size / 1024).toFixed(0)} KB
              </p>
              <button
                className="mt-1 btn-ghost text-xs py-1"
                onClick={(e) => {
                  e.stopPropagation();
                  setFile(null);
                  setStatus(null);
                  setError(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
              >
                <X className="w-3 h-3" />
                Remove
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white border border-neutral-200 flex items-center justify-center shadow-sm">
                <Upload className="w-5 h-5 text-neutral-400" />
              </div>
              <div>
                <p className="font-medium text-neutral-900 text-sm mb-0.5">
                  Drop the original PDF here
                </p>
                <p className="text-xs text-neutral-500">
                  or click to browse · PDF only · Max 10 MB
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200 animate-fade-in">
          <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* Verify button */}
      <button
        className="btn-primary w-full py-3"
        onClick={handleVerify}
        disabled={!file || !signature.trim() || loading || lookupLoading}
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Verifying…
          </>
        ) : (
          "Verify Certificate"
        )}
      </button>

      {/* Status result */}
      <StatusBanner />

      {/* Record details (shown when verified or mismatch) */}
      {recordData && status !== "INVALID_RECORD" && status !== "PENDING" && (
        <div className="card divide-y divide-neutral-100 animate-slide-up">
          <div className="px-4 py-3">
            <h3 className="text-sm font-semibold text-neutral-900">
              Blockchain Record
            </h3>
          </div>
          {[
            { label: "Certificate Reference", value: recordData.certRef, field: "certRef" },
            {
              label: "On-chain SHA-256 Hash",
              value: recordData.onChainHash,
              field: "onchain-hash",
              mono: true,
            },
            {
              label: "Uploaded File SHA-256 Hash",
              value: recordData.fileHash,
              field: "file-hash",
              mono: true,
            },
            { label: "Issuer Wallet", value: recordData.issuer, field: "issuer", mono: true },
            {
              label: "Block Time",
              value: recordData.blockTime
                ? formatDate(new Date(recordData.blockTime * 1000).toISOString())
                : "Unknown",
              field: "time",
            },
            {
              label: "Slot",
              value: recordData.slot?.toString() ?? "Unknown",
              field: "slot",
            },
          ].map(({ label, value, field, mono }) => (
            <div
              key={field}
              className={clsx(
                "px-4 py-3 flex items-start justify-between gap-3",
                field === "file-hash" && status === "MISMATCH" && "bg-red-50",
                field === "file-hash" && status === "VERIFIED" && "bg-green-50"
              )}
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs text-neutral-500 mb-0.5">{label}</p>
                <p
                  className={clsx(
                    "text-xs text-neutral-900 break-all leading-relaxed",
                    mono && "font-mono"
                  )}
                >
                  {value}
                </p>
              </div>
              <button
                className="btn-ghost p-1.5 flex-shrink-0"
                onClick={() => copyToClipboard(value, field)}
              >
                {copiedField === field ? (
                  <Check className="w-3 h-3 text-green-600" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
              </button>
            </div>
          ))}
          <div className="px-4 py-3">
            <a
              href={getExplorerUrl(signature.trim())}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost text-xs"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              View transaction on Solana Explorer
            </a>
          </div>
        </div>
      )}

      {/* Disclaimer */}
      <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200">
        <p className="text-xs text-neutral-500 leading-relaxed">
          <span className="font-medium text-neutral-700">
            What does verification prove?{" "}
          </span>
          A match confirms that the uploaded file is byte-for-byte identical to
          the file fingerprinted at registration time. It does not verify the
          real-world identity or legitimacy of the issuer. Even a re-export,
          metadata change, or compression will change the fingerprint.
        </p>
      </div>
    </div>
  );
}
