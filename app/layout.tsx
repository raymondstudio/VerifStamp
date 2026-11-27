import type { Metadata } from "next";
import "./globals.css";
import { WalletContextProvider } from "@/components/WalletContextProvider";

export const metadata: Metadata = {
  title: "VeriStamp — Blockchain Certificate Verification",
  description:
    "Issue and verify tamper-evident digital certificates on Solana. Trust the certificate. Verify the proof.",
  openGraph: {
    title: "VeriStamp — Blockchain Certificate Verification",
    description:
      "Issue and verify tamper-evident digital certificates on Solana.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white antialiased">
        <WalletContextProvider>{children}</WalletContextProvider>
      </body>
    </html>
  );
}
