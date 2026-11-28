import { Suspense } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { VerifyCertificate } from "@/components/VerifyCertificate";

export default function VerifyPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-12">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-neutral-950 mb-2">
            Verify a Certificate
          </h1>
          <p className="text-neutral-500 text-sm">
            Open a verification link or provide a transaction signature, then
            upload the PDF. No wallet is needed to verify a certificate.
          </p>
        </div>
        <Suspense
          fallback={
            <p className="text-sm text-neutral-500">Loading verification form…</p>
          }
        >
          <VerifyCertificate />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
