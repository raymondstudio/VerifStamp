"use client";

import { useState, useCallback, useRef } from "react";
import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import {
  Upload,
  FileText,
  X,
  Loader2,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  Copy,
  Check,
  Download,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { hashFile, generateCertRef, truncateHash } from "@/lib/crypto";
import { buildMemoString, buildVeriStampTransaction } from "@/lib/memo";
import {
  assertDevnetConnection,
  getExplorerUrl,
  SOLANA_NETWORK,
} from "@/lib/solana";
import { saveRegistration } from "@/lib/storage";
import { clsx } from "clsx";
import Link from "next/link";

type Step =
  | "idle"
  | "file-selected"
  | "hashing"
  | "awaiting-signature"
  | "submitting"
  | "confirming"
  | "success"
  | "error";

interface SuccessData {
  certRef: string;
  hash: string;
  signature: string;
  issuer: string;
  verifyUrl: string;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const MINIMUM_ISSUANCE_LAMPORTS = 10_000;

export function IssueCertificate({ walletReady }: { walletReady: boolean }) {
  const { publicKey, sendTransaction, connected } = useWallet();
  const { setVisible } = useWalletModal();
  const { connection } = useConnection();

  const [step, setStep] = useState<Step>("idle");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<{ certRef: string; hash: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<SuccessData | null>(null);
  const [historyWarning, setHistoryWarning] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewRequestRef = useRef(0);
  const isTransactionInProgress =
    step === "awaiting-signature" ||
    step === "submitting" ||
    step === "confirming";

  function validateFile(f: File): string | null {
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
      return "Only PDF files are accepted.";
    }
    if (f.size > MAX_FILE_SIZE) {
      return `File is too large. Maximum size is 10 MB (this file is ${(f.size / 1024 / 1024).toFixed(1)} MB).`;
    }
    if (f.size === 0) {
      return "The selected file appears to be empty.";
    }
    return null;
  }

  async function handleFileChange(f: File) {
    const validationError = validateFile(f);
    if (validationError) {
      setError(validationError);
      return;
    }
    const requestId = ++previewRequestRef.current;
    setFile(f);
    setPreview(null);
    setError(null);
    setStep("hashing");
    try {
      const hash = await hashFile(f);
      if (requestId !== previewRequestRef.current) return;
      setPreview({ certRef: generateCertRef(), hash });
      setStep("file-selected");
    } catch (previewError) {
      if (requestId !== previewRequestRef.current) return;
      console.error("Could not prepare certificate preview:", previewError);
      setError(
        previewError instanceof Error
          ? previewError.message
          : "Could not read the selected PDF."
      );
      setStep("file-selected");
    }
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) handleFileChange(dropped);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  async function handleRegister() {
    if (!file || !preview || !publicKey) return;
    setError(null);

    try {
      if (!walletReady) {
        throw new Error(
          "Complete the wallet and Devnet checks above before registering."
        );
      }
      await assertDevnetConnection(connection);
      const balance = await connection.getBalance(publicKey, "confirmed");
      if (balance < MINIMUM_ISSUANCE_LAMPORTS) {
        throw new Error(
          "Your Devnet balance is insufficient. Obtain free test SOL from https://faucet.solana.com/ and check the balance again."
        );
      }

      const { hash, certRef } = preview;

      // 2. Build memo
      const memoString = buildMemoString(certRef, hash);

      // 3. Build transaction
      setStep("awaiting-signature");
      const { blockhash, lastValidBlockHeight } =
        await connection.getLatestBlockhash("confirmed");

      const tx = buildVeriStampTransaction(memoString, publicKey, blockhash);

      // 4. Sign and send via wallet adapter
      let signature: string;
      try {
        setStep("submitting");
        signature = await sendTransaction(tx, connection, {
          skipPreflight: false,
          preflightCommitment: "confirmed",
        });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Unknown error";
        if (
          msg.includes("User rejected") ||
          msg.includes("rejected") ||
          msg.includes("cancelled")
        ) {
          setStep("file-selected");
          setError("Transaction cancelled. You can try again.");
          return;
        }
        throw err;
      }

      // 5. Confirm
      setStep("confirming");
      const confirmation = await connection.confirmTransaction(
        { signature, blockhash, lastValidBlockHeight },
        "confirmed"
      );

      if (confirmation.value.err) {
        throw new Error(
          `Transaction failed on-chain: ${JSON.stringify(confirmation.value.err)}`
        );
      }

      // 6. Build verify URL
      const baseUrl =
        typeof window !== "undefined"
          ? `${window.location.origin}/verify`
          : "/verify";
      const verifyUrl = `${baseUrl}?sig=${signature}`;

      // 7. Save to localStorage
      try {
        saveRegistration({
          id: signature,
          certRef,
          hash,
          signature,
          issuer: publicKey.toBase58(),
          registeredAt: new Date().toISOString(),
          verifyUrl,
          status: "confirmed",
        });
        setHistoryWarning(null);
      } catch (storageError) {
        console.error("Could not save registration history:", storageError);
        setHistoryWarning(
          "The transaction is confirmed, but this browser could not save it to local history. Keep the verification link or signature."
        );
      }

      setSuccessData({
        certRef,
        hash,
        signature,
        issuer: publicKey.toBase58(),
        verifyUrl,
      });
      setStep("success");
    } catch (err: unknown) {
      console.error("Registration error:", err);
      const msg = err instanceof Error ? err.message : "An unexpected error occurred.";
      setError(msg);
      setStep(file ? "file-selected" : "idle");
    }
  }

  async function copyToClipboard(text: string, field: string) {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  }

  function downloadQR() {
    const svg = document.getElementById("veristamp-qr");
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([svgData], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `veristamp-${successData?.certRef || "qr"}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function reset() {
    previewRequestRef.current += 1;
    setStep("idle");
    setFile(null);
    setPreview(null);
    setError(null);
    setHistoryWarning(null);
    setSuccessData(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  // ── Success screen ────────────────────────────────────────────────────────
  if (step === "success" && successData) {
    return (
      <div className="space-y-5 animate-slide-up">
        {historyWarning && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
            <p className="text-sm text-amber-800">{historyWarning}</p>
          </div>
        )}
        {/* Success header */}
        <div className="card-padded border-green-200 bg-green-50">
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-700 flex-shrink-0 mt-0.5" />
            <div>
              <h2 className="font-semibold text-green-900 mb-1">
                Certificate Registered
              </h2>
              <p className="text-sm text-green-800">
                The certificate fingerprint has been permanently recorded on
                Solana Devnet. Transaction confirmed.
              </p>
            </div>
          </div>
        </div>

        {/* Details */}
        <div className="card divide-y divide-neutral-100">
          {[
            { label: "Certificate Reference", value: successData.certRef, field: "certRef" },
            {
              label: "SHA-256 Fingerprint",
              value: successData.hash,
              field: "hash",
              mono: true,
              truncate: true,
            },
            {
              label: "Transaction Signature",
              value: successData.signature,
              field: "signature",
              mono: true,
              truncate: true,
            },
            { label: "Issuer Wallet", value: successData.issuer, field: "issuer", mono: true, truncate: true },
          ].map(({ label, value, field, mono, truncate }) => (
            <div key={field} className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-neutral-500 mb-0.5">{label}</p>
                <p
                  className={clsx(
                    "text-sm text-neutral-900 break-all",
                    mono && "font-mono"
                  )}
                >
                  {truncate ? truncateHash(value, 12) : value}
                </p>
              </div>
              <button
                className="btn-ghost p-1.5 flex-shrink-0"
                onClick={() => copyToClipboard(value, field)}
                title="Copy"
              >
                {copiedField === field ? (
                  <Check className="w-3.5 h-3.5 text-green-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          ))}
        </div>

        {/* QR Code */}
        <div className="card-padded">
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">
            QR Code & Verification Link
          </h3>
          <div className="flex flex-col sm:flex-row gap-6 items-start">
            <div className="bg-white p-3 border border-neutral-200 rounded-lg flex-shrink-0">
              <QRCodeSVG
                id="veristamp-qr"
                value={successData.verifyUrl}
                size={160}
                level="M"
                marginSize={1}
              />
            </div>
            <div className="flex-1 space-y-3 min-w-0">
              <div>
                <p className="text-xs text-neutral-500 mb-1.5">
                  Verification URL
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-xs bg-neutral-50 border border-neutral-200 rounded-md px-3 py-2 font-mono break-all">
                    {successData.verifyUrl}
                  </code>
                  <button
                    className="btn-ghost p-1.5 flex-shrink-0"
                    onClick={() => copyToClipboard(successData.verifyUrl, "url")}
                  >
                    {copiedField === "url" ? (
                      <Check className="w-3.5 h-3.5 text-green-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  className="btn-secondary text-xs py-2"
                  onClick={downloadQR}
                >
                  <Download className="w-3.5 h-3.5" />
                  Download QR
                </button>
                <a
                  href={getExplorerUrl(successData.signature)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary text-xs py-2"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  View on Explorer
                </a>
                <a
                  href={successData.verifyUrl}
                  className="btn-primary text-xs py-2"
                >
                  Open Verify Page
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
          <p className="text-xs text-amber-800 leading-relaxed">
            <span className="font-medium">Note: </span>
            Verification requires the exact original digital file. Any
            modification — including re-exporting, metadata changes, or
            compression — will produce a different fingerprint and cause a
            mismatch. This proves file integrity relative to this registered
            record, not the real-world identity of the issuer.
          </p>
        </div>

        <button className="btn-secondary w-full" onClick={reset}>
          Register Another Certificate
        </button>
      </div>
    );
  }

  // ── Main form ─────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {/* Connect wallet prompt */}
      {!connected && (
        <div className="card-padded text-center border-dashed">
          <p className="text-sm text-neutral-500 mb-4">
            Connect a Solana wallet, switch Phantom to Devnet, and check your balance before issuing.
          </p>
          <button className="btn-primary" onClick={() => setVisible(true)}>
            Connect Wallet
          </button>
          <p className="mt-3 text-xs text-neutral-500">
            New to Phantom?{" "}
            <Link className="text-green-800 underline" href="/getting-started">
              Follow the wallet setup guide
            </Link>
            .
          </p>
        </div>
      )}

      {/* Drop zone */}
      <div
        className={clsx(
          "relative border-2 border-dashed rounded-xl p-10 text-center transition-colors cursor-pointer",
          isDragging
            ? "border-green-500 bg-green-50"
            : file
            ? "border-green-400 bg-green-50"
            : "border-neutral-300 bg-neutral-50 hover:border-neutral-400 hover:bg-white",
            (!connected || isTransactionInProgress) &&
              "opacity-50 pointer-events-none"
        )}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          disabled={isTransactionInProgress}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFileChange(f);
          }}
        />
        {file ? (
          <div className="flex flex-col items-center gap-2">
            <FileText className="w-10 h-10 text-green-700" />
            <p className="font-medium text-neutral-900 text-sm">{file.name}</p>
            <p className="text-xs text-neutral-500">
              {(file.size / 1024).toFixed(0)} KB
            </p>
            <button
              className="mt-2 btn-ghost text-xs py-1"
              disabled={isTransactionInProgress}
              onClick={(e) => {
                e.stopPropagation();
                reset();
              }}
            >
              <X className="w-3 h-3" />
              Remove
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white border border-neutral-200 flex items-center justify-center shadow-sm">
              <Upload className="w-6 h-6 text-neutral-400" />
            </div>
            <div>
              <p className="font-medium text-neutral-900 text-sm mb-1">
                Drop your PDF here
              </p>
              <p className="text-xs text-neutral-500">
                or click to browse · PDF only · Max 10 MB
              </p>
            </div>
          </div>
        )}
      </div>

      {preview && (
        <section
          className="card divide-y divide-neutral-100"
          aria-label="Certificate preview"
        >
          <div className="px-4 py-3">
            <h2 className="text-sm font-semibold text-neutral-900">
              Certificate preview
            </h2>
            <p className="mt-1 text-xs text-neutral-500">
              Review this reference and fingerprint. Only these values are written on-chain; your PDF stays in this browser.
            </p>
          </div>
          <div className="px-4 py-3">
            <p className="text-xs text-neutral-500">Certificate reference</p>
            <p className="mt-1 font-mono text-sm text-neutral-900">{preview.certRef}</p>
          </div>
          <div className="px-4 py-3">
            <p className="text-xs text-neutral-500">SHA-256 fingerprint</p>
            <p className="mt-1 break-all font-mono text-xs text-neutral-900">{preview.hash}</p>
          </div>
        </section>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200 animate-fade-in">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* Status during processing */}
      {(step === "hashing" ||
        step === "awaiting-signature" ||
        step === "submitting" ||
        step === "confirming") && (
        <div className="card-padded">
          <div className="flex items-center gap-3">
            <Loader2 className="w-5 h-5 text-green-700 animate-spin flex-shrink-0" />
            <div>
              <p className="font-medium text-sm text-neutral-900">
                {step === "hashing" && "Computing SHA-256 fingerprint…"}
                {step === "awaiting-signature" &&
                  "Waiting for wallet approval…"}
                {step === "submitting" && "Submitting transaction…"}
                {step === "confirming" &&
                  "Confirming on Solana Devnet…"}
              </p>
              <p className="text-xs text-neutral-500 mt-0.5">
                {step === "awaiting-signature" &&
                  "Review and confirm the transaction in your wallet."}
                {step === "confirming" &&
                  "This usually takes a few seconds."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Register button */}
      <button
        className="btn-primary w-full py-3"
        onClick={handleRegister}
        disabled={
          !file ||
          !preview ||
          !walletReady ||
          !connected ||
          isTransactionInProgress ||
          step === "hashing"
        }
      >
        {step === "hashing" || isTransactionInProgress ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Processing…
          </>
        ) : (
          <>Register on Devnet</>
        )}
      </button>

      <p className="text-xs text-center text-neutral-400">
        The connected wallet will sign a Memo Program transaction on {SOLANA_NETWORK}. A small network fee will be deducted.{" "}
        <a
          href="https://faucet.solana.com"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-neutral-600"
        >
          Need Devnet SOL?
        </a>
      </p>
    </div>
  );
}
