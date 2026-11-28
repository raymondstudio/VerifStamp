import type { Metadata } from "next";
import "./globals.css";
import { WalletContextProvider } from "@/components/WalletContextProvider";

export const metadata: Metadata = {
  title: "VeriStamp | Certificate integrity on Solana",
  description:
    "Record PDF fingerprints on Solana Devnet and compare files with public transaction records.",
  openGraph: {
    title: "VeriStamp | Certificate integrity on Solana",
    description:
      "Record PDF fingerprints on Solana Devnet and compare files with public transaction records.",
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
