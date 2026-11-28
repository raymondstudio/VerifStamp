"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { ConnectionProvider, WalletProvider } from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import { PhantomWalletAdapter } from "@solana/wallet-adapter-phantom";
import type { WalletError } from "@solana/wallet-adapter-base";
import { SOLANA_RPC_URL } from "@/lib/solana";

// Import wallet adapter styles
import "@solana/wallet-adapter-react-ui/styles.css";

interface WalletFeedback {
  error: string | null;
  clearError: () => void;
}

const WalletFeedbackContext = createContext<WalletFeedback>({
  error: null,
  clearError: () => undefined,
});

export function useWalletFeedback() {
  return useContext(WalletFeedbackContext);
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
      console.error("Wallet adapter error:", walletError);
      const message = walletError.message || "The wallet request failed.";
      setError(
        /rejected|cancelled|canceled|declined/i.test(message)
          ? "The wallet request was rejected. Approve the request in Phantom or try connecting again."
          : message
      );
    },
    []
  );
  const feedback = useMemo(
    () => ({ error, clearError: () => setError(null) }),
    [error]
  );

  return (
    <ConnectionProvider endpoint={SOLANA_RPC_URL}>
      <WalletProvider
        wallets={wallets}
        autoConnect={false}
        onError={handleWalletError}
      >
        <WalletFeedbackContext.Provider value={feedback}>
          <WalletModalProvider>{children}</WalletModalProvider>
        </WalletFeedbackContext.Provider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
