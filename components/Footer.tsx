import Link from "next/link";
import { Shield } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-neutral-200 bg-white py-8 px-4">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-neutral-400">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-5 h-5 bg-green-800 rounded">
            <Shield className="w-3 h-3 text-white" />
          </div>
          <span className="font-medium text-neutral-600">VeriStamp</span>
          <span>·</span>
          <span>Trust the certificate. Verify the proof.</span>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="https://explorer.solana.com/?cluster=devnet"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-neutral-700 transition-colors"
          >
            Solana Explorer
          </Link>
          <span>Solana Devnet</span>
        </div>
      </div>
    </footer>
  );
}
