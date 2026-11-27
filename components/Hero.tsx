import Link from "next/link";
import { Shield, ArrowRight, CheckCircle, Upload, Link as LinkIcon } from "lucide-react";

export function Hero() {
  return (
    <section className="pt-20 pb-16 px-4">
      <div className="max-w-4xl mx-auto text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-green-50 border border-green-200 text-green-800 text-xs font-medium mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-green-600 animate-pulse" />
          Running on Solana Devnet
        </div>

        {/* Headline */}
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold text-neutral-950 leading-tight tracking-tight mb-5">
          Certificate verification{" "}
          <span className="text-green-800">you can trust</span>
        </h1>

        <p className="text-lg text-neutral-500 max-w-2xl mx-auto mb-10 leading-relaxed">
          VeriStamp records a cryptographic fingerprint of every certificate on
          the Solana blockchain. Anyone can independently verify authenticity —
          no emails, no phone calls.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-16">
          <Link href="/issue" className="btn-primary text-sm px-6 py-3">
            Issue a Certificate
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link href="/verify" className="btn-secondary text-sm px-6 py-3">
            Verify a Certificate
          </Link>
        </div>

        {/* Trust points */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto">
          {[
            {
              icon: Shield,
              label: "Tamper-evident",
              desc: "SHA-256 fingerprints are immutable once recorded on-chain",
            },
            {
              icon: Upload,
              label: "No uploads",
              desc: "Documents never leave your browser — only the fingerprint is recorded",
            },
            {
              icon: LinkIcon,
              label: "Independently verifiable",
              desc: "Anyone can verify without contacting the issuing organization",
            },
          ].map(({ icon: Icon, label, desc }) => (
            <div
              key={label}
              className="text-left p-4 rounded-xl bg-neutral-50 border border-neutral-200"
            >
              <div className="w-8 h-8 rounded-lg bg-green-50 border border-green-200 flex items-center justify-center mb-3">
                <Icon className="w-4 h-4 text-green-800" />
              </div>
              <p className="text-sm font-medium text-neutral-900 mb-1">
                {label}
              </p>
              <p className="text-xs text-neutral-500 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
