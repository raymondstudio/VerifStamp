"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { WalletReadyState } from "@solana/wallet-adapter-base";
import { Wallet, ChevronDown, LogOut, Copy, Check } from "lucide-react";
import { useState, useRef, useEffect, useCallback } from "react";
import { truncateSig } from "@/lib/crypto";
import Link from "next/link";
import { useWalletFeedback } from "./WalletContextProvider";

export function WalletButton() {
  const {
    connected,
    publicKey,
    disconnect,
    connecting,
    wallet,
    wallets,
    select,
    connect,
  } = useWallet();
  const { setVisible } = useWalletModal();
  const { error, clearError, reportError } = useWalletFeedback();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const phantom = wallets.find(({ adapter }) => adapter.name === "Phantom");
  const phantomInstalled = phantom?.readyState === WalletReadyState.Installed;

  const requestConnection = useCallback(async () => {
    const adapterName = wallet?.adapter.name ?? null;
    console.info("[VeriStamp wallet] Wallet adapter state before connection", {
      selectedWallet: adapterName,
      readyState: wallet?.readyState ?? null,
      adapterConnected: wallet?.adapter.connected ?? false,
      connected,
      connecting,
      publicKey: publicKey?.toBase58() ?? null,
    });

    if (!wallet) {
      console.error("[VeriStamp wallet] Cannot connect: no wallet adapter is selected.");
      reportError("Select an installed Solana wallet before connecting.");
      return;
    }

    try {
      await connect();
    } catch (connectionError) {
      console.error("[VeriStamp wallet] Connection request rejected", connectionError);
      const message =
        connectionError instanceof Error
          ? connectionError.message
          : "The wallet request failed.";
      reportError(
        /rejected|cancelled|canceled|declined/i.test(message)
          ? "The wallet request was rejected. Approve the request in Phantom or try connecting again."
          : message
      );
    }
  }, [
    connect,
    connected,
    connecting,
    publicKey,
    reportError,
    wallet,
  ]);

  const connectableWallet = wallets.find(
    ({ readyState }) =>
      readyState === WalletReadyState.Installed ||
      readyState === WalletReadyState.Loadable
  );
  const preferredWallet =
    phantom &&
    (phantom.readyState === WalletReadyState.Installed ||
      phantom.readyState === WalletReadyState.Loadable)
      ? phantom
      : connectableWallet;

  function handleConnectClick() {
    console.info("[VeriStamp wallet] Connect button clicked");
    clearError();

    if (connecting) return;

    if (
      wallet &&
      (wallet.readyState === WalletReadyState.Installed ||
        wallet.readyState === WalletReadyState.Loadable)
    ) {
      void requestConnection();
      return;
    }

    if (preferredWallet) {
      console.info("[VeriStamp wallet] Wallet adapter state before connection", {
        selectedWallet: wallet?.adapter.name ?? null,
        readyState: wallet?.readyState ?? null,
        phantomReadyState: phantom?.readyState ?? null,
        connected,
        connecting,
        publicKey: publicKey?.toBase58() ?? null,
      });
      select(preferredWallet.adapter.name);
      return;
    }

    console.info("[VeriStamp wallet] No installed wallet adapter is ready; opening wallet picker.", {
      phantomReadyState: phantom?.readyState ?? null,
      availableWallets: wallets.map(({ adapter, readyState }) => ({
        name: adapter.name,
        readyState,
      })),
    });
    setVisible(true);
  }

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  if (!connected || !publicKey) {
    return (
      <div className="relative">
        <button
          className="btn-primary py-1.5 text-xs"
          onClick={handleConnectClick}
          disabled={connecting}
          aria-busy={connecting}
        >
          <Wallet className="w-3.5 h-3.5" />
          {connecting ? "Connecting…" : "Connect Wallet"}
        </button>
        {mounted &&
          (error ||
            phantom?.readyState === WalletReadyState.Unsupported ||
            !phantomInstalled) && (
            <div className="absolute right-0 mt-2 w-72 rounded-lg border border-neutral-200 bg-white p-3 text-xs shadow-lg z-50">
              {error ? (
                <p role="alert" className="text-red-700">
                  {error}
                </p>
              ) : phantom?.readyState === WalletReadyState.Unsupported ? (
                <p className="text-amber-800">
                  Phantom is not supported in this browser. Use a supported desktop browser or a compatible Solana wallet.
                </p>
              ) : (
                <p className="text-neutral-700">
                  Phantom was not detected. Install the browser extension and refresh this page.
                </p>
              )}
              <Link
                href="/getting-started"
                className="inline-block mt-2 text-green-800 underline"
                onClick={clearError}
              >
                Wallet setup and troubleshooting
              </Link>
            </div>
          )}
      </div>
    );
  }

  const address = publicKey.toBase58();

  async function copyAddress() {
    await navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="relative" ref={ref}>
      <button
        className="btn-secondary py-1.5 text-xs"
        onClick={() => setDropdownOpen(!dropdownOpen)}
      >
        <span className="w-2 h-2 rounded-full bg-green-500" />
        {truncateSig(address, 4)}
        <ChevronDown className="w-3 h-3 text-neutral-400" />
      </button>

      {dropdownOpen && (
        <div className="absolute right-0 mt-2 w-52 card shadow-lg py-1 z-50 animate-fade-in">
          <div className="px-3 py-2 border-b border-neutral-100">
            <p className="text-xs text-neutral-500 mb-1">Connected wallet</p>
            <p className="font-mono text-xs text-neutral-900 break-all">
              {truncateSig(address, 6)}
            </p>
          </div>
          <button
            className="w-full text-left px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-50 flex items-center gap-2 transition-colors"
            onClick={copyAddress}
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-green-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            {copied ? "Copied!" : "Copy address"}
          </button>
          <button
            className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
            onClick={async () => {
              try {
                await disconnect();
                clearError();
              } catch (disconnectError) {
                console.error("Wallet disconnect failed:", disconnectError);
              }
              setDropdownOpen(false);
            }}
          >
            <LogOut className="w-3.5 h-3.5" />
            Disconnect
          </button>
        </div>
      )}
    </div>
  );
}
