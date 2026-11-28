"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ConnectionProvider,
  useWallet,
  WalletProvider,
} from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import { PhantomWalletAdapter } from "@solana/wallet-adapter-phantom";
import type { WalletError } from "@solana/wallet-adapter-base";
import { SOLANA_RPC_URL } from "@/lib/solana";

// Import wallet adapter styles
import "@solana/wallet-adapter-react-ui/styles.css";

interface WalletFeedback {
  error: string | null;
  clearError: () => void;
  reportError: (message: string) => void;
}

const WalletFeedbackContext = createContext<WalletFeedback>({
  error: null,
  clearError: () => undefined,
  reportError: () => undefined,
});

export function useWalletFeedback() {
  return useContext(WalletFeedbackContext);
}

function WalletConnectionRuntimeLogger() {
  const { connected, connecting, publicKey, wallet } = useWallet();
  const { error, reportError } = useWalletFeedback();
  const previousState = useRef<{
    connected: boolean;
    connecting: boolean;
    publicKey: string | null;
  } | null>(null);

  useEffect(() => {
    const currentState = {
      connected,
      connecting,
      publicKey: publicKey?.toBase58() ?? null,
    };
    const previous = previousState.current;

    if (previous && !previous.connecting && connecting) {
      console.info("[VeriStamp wallet] Connection function invoked", {
        wallet: wallet?.adapter.name ?? null,
      });
    }

    if (previous?.connecting && !connecting) {
      if (connected) {
        console.info("[VeriStamp wallet] Connection request resolved", {
          wallet: wallet?.adapter.name ?? null,
        });
      } else {
        console.error("[VeriStamp wallet] Connection request rejected or ended without connecting.");
        if (!error) {
          reportError(
            "The wallet did not complete the connection. Unlock Phantom, approve its request, and try again."
          );
        }
      }
    }

    if (currentState.publicKey && previous?.publicKey !== currentState.publicKey) {
      console.info("[VeriStamp wallet] Public key received", {
        publicKey: currentState.publicKey,
      });
    }

    if (
      previous &&
      (previous.connected !== connected ||
        previous.connecting !== connecting ||
        previous.publicKey !== currentState.publicKey)
    ) {
      console.info("[VeriStamp wallet] React connection state updated", currentState);
    }

    previousState.current = currentState;
  }, [connected, connecting, error, publicKey, reportError, wallet]);

  return null;
}

export function WalletContextProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [error, setError] = useState<string | null>(null);
  const wallets = useMemo(
    () => [new PhantomWalletAdapter()],
    []
  );
  const handleWalletError = useCallback(
    (walletError: WalletError) => {
      console.error("[VeriStamp wallet] Wallet adapter error:", walletError);
      const message = walletError.message || "The wallet request failed.";
      if (/rejected|cancelled|canceled|declined/i.test(message)) {
        console.error("[VeriStamp wallet] Connection request rejected", walletError);
      }
      setError(
        /rejected|cancelled|canceled|declined/i.test(message)
          ? "The wallet request was rejected. Approve the request in Phantom or try connecting again."
          : message
      );
    },
    []
  );
  const reportError = useCallback((message: string) => setError(message), []);
  const feedback = useMemo(
    () => ({
      error,
      clearError: () => setError(null),
      reportError,
    }),
    [error, reportError]
  );

  return (
    <ConnectionProvider endpoint={SOLANA_RPC_URL}>
      <WalletProvider
        wallets={wallets}
        autoConnect
        onError={handleWalletError}
      >
        <WalletFeedbackContext.Provider value={feedback}>
          <WalletModalProvider>
            <WalletConnectionRuntimeLogger />
            {children}
          </WalletModalProvider>
        </WalletFeedbackContext.Provider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
