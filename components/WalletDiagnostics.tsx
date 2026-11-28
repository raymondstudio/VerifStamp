"use client";

import { useCallback, useEffect, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { WalletReadyState } from "@solana/wallet-adapter-base";
import { assertDevnetConnection, SOLANA_NETWORK } from "@/lib/solana";

const MINIMUM_ISSUANCE_LAMPORTS = 10_000;

type RpcState = "checking" | "ready" | "error";

export function WalletDiagnostics({
  onReadinessChange,
}: {
  onReadinessChange?: (ready: boolean) => void;
}) {
  const { connection } = useConnection();
  const { connected, publicKey, wallets } = useWallet();
  const [rpcState, setRpcState] = useState<RpcState>("checking");
  const [rpcError, setRpcError] = useState<string | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [walletNetworkConfirmed, setWalletNetworkConfirmed] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const phantom = wallets.find(({ adapter }) => adapter.name === "Phantom");
  const phantomInstalled = phantom?.readyState === WalletReadyState.Installed;
  const phantomUnsupported = phantom?.readyState === WalletReadyState.Unsupported;

  useEffect(() => {
    setWalletNetworkConfirmed(false);
  }, [connected, publicKey]);

  useEffect(() => {
    let active = true;
    setRpcState("checking");
    setRpcError(null);
    setBalance(null);

    async function checkNetworkAndBalance() {
      try {
        await assertDevnetConnection(connection);
        if (!active) return;
        setRpcState("ready");

        if (connected && publicKey) {
          const lamports = await connection.getBalance(publicKey, "confirmed");
          if (active) setBalance(lamports);
        }
      } catch (error) {
        if (!active) return;
        setRpcState("error");
        setRpcError(
          error instanceof Error
            ? error.message
            : "Could not reach the configured Solana RPC endpoint."
        );
      }
    }

    void checkNetworkAndBalance();
    return () => {
      active = false;
    };
  }, [connection, connected, publicKey, refreshVersion]);

  const transactionReady =
    connected &&
    rpcState === "ready" &&
    balance !== null &&
    balance >= MINIMUM_ISSUANCE_LAMPORTS &&
    walletNetworkConfirmed;

  const handleReadinessChange = useCallback(
    (ready: boolean) => onReadinessChange?.(ready),
    [onReadinessChange]
  );

  useEffect(() => {
    handleReadinessChange(transactionReady);
  }, [handleReadinessChange, transactionReady]);

  const balanceMessage =
    !connected
      ? "Connect a wallet to read its Devnet balance."
      : balance === null
      ? rpcState === "checking"
        ? "Checking balance…"
        : "Balance unavailable."
      : `${(balance / 1_000_000_000).toFixed(6)} SOL`;

  return (
    <section className="card-padded space-y-4" aria-labelledby="wallet-diagnostics-heading">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="wallet-diagnostics-heading" className="font-semibold text-neutral-950">
            Wallet and network check
          </h2>
          <p className="mt-1 text-sm text-neutral-500">
            This page checks the app&apos;s RPC cluster and your public wallet status.
          </p>
        </div>
        <button
          className="btn-secondary px-3 py-1.5 text-xs"
          onClick={() => setRefreshVersion((version) => version + 1)}
        >
          Check again
        </button>
      </div>

      <dl className="divide-y divide-neutral-100 text-sm">
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-neutral-500">Phantom installed</dt>
          <dd className={phantomInstalled ? "font-medium text-green-800" : "font-medium text-amber-800"}>
            {phantomInstalled ? "YES" : "NO"}
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-neutral-500">Wallet connected</dt>
          <dd className={connected ? "font-medium text-green-800" : "font-medium text-neutral-700"}>
            {connected ? "YES" : "NO"}
          </dd>
        </div>
        {publicKey && (
          <div className="flex justify-between gap-4 py-2">
            <dt className="text-neutral-500">Public address</dt>
            <dd className="max-w-[65%] break-all text-right font-mono text-xs text-neutral-800">
              {publicKey.toBase58()}
            </dd>
          </div>
        )}
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-neutral-500">Application network</dt>
          <dd className="font-medium text-neutral-800">
            {rpcState === "checking"
              ? "Checking RPC…"
              : rpcState === "ready"
              ? `${SOLANA_NETWORK} (confirmed)`
              : "Network check failed"}
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-neutral-500">Phantom network</dt>
          <dd className="max-w-[65%] text-right text-neutral-700">
            {walletNetworkConfirmed
              ? "Devnet confirmed by you"
              : "Not readable by this app"}
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-neutral-500">Application RPC</dt>
          <dd className={rpcState === "ready" ? "font-medium text-green-800" : "font-medium text-amber-800"}>
            {rpcState === "checking"
              ? "Checking"
              : rpcState === "ready"
              ? "Connected to Devnet"
              : "Unavailable"}
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-neutral-500">Devnet SOL balance</dt>
          <dd className="font-mono text-neutral-800">{balanceMessage}</dd>
        </div>
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-neutral-500">Transaction readiness</dt>
          <dd className={transactionReady ? "font-medium text-green-800" : "font-medium text-amber-800"}>
            {transactionReady ? "Ready" : "Needs attention"}
          </dd>
        </div>
      </dl>

      {rpcError && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {rpcError}
        </p>
      )}
      {!phantomInstalled && (
        <p className="text-sm text-amber-800">
          {phantomUnsupported
            ? "Phantom is not supported in this browser. Use a supported desktop browser or select another compatible wallet."
            : "Phantom was not detected. Install the browser extension and refresh this page. Other compatible Solana wallets may still appear in the connect dialog."}
        </p>
      )}
      {connected && balance !== null && balance < MINIMUM_ISSUANCE_LAMPORTS && (
        <p className="text-sm text-amber-800">
          Your Devnet balance is insufficient for a transaction fee. Obtain free test SOL from the{" "}
          <a
            className="underline"
            href="https://faucet.solana.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Solana Faucet
          </a>
          .
        </p>
      )}
      {connected && (
        <label className="flex items-start gap-2 text-sm text-neutral-700">
          <input
            type="checkbox"
            className="mt-1 accent-green-800"
            checked={walletNetworkConfirmed}
            onChange={(event) => setWalletNetworkConfirmed(event.target.checked)}
          />
          <span>
            I enabled Testnet Mode in Phantom and selected Solana Devnet. The wallet does not expose its selected network to websites, so VeriStamp cannot verify this setting directly.
          </span>
        </label>
      )}
      {rpcState === "error" && (
        <p className="text-sm text-neutral-600">
          Check your internet connection and confirm that NEXT_PUBLIC_SOLANA_RPC_URL points to a working Devnet RPC endpoint.
        </p>
      )}
    </section>
  );
}
