"use client";

import { useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { IssueCertificate } from "@/components/IssueCertificate";
import { WalletDiagnostics } from "@/components/WalletDiagnostics";

export default function IssuePage() {
  const [walletReady, setWalletReady] = useState(false);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-12">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-neutral-950 mb-2">
            Register a Certificate
          </h1>
          <p className="text-neutral-500 text-sm">
            Upload a PDF certificate to generate a cryptographic fingerprint
            and record it permanently on Solana Devnet.
          </p>
        </div>
        <div className="space-y-6">
          <WalletDiagnostics onReadinessChange={setWalletReady} />
          <IssueCertificate walletReady={walletReady} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
