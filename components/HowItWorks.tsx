import { FileText, Hash, Database, CheckCircle } from "lucide-react";

const steps = [
  {
    icon: FileText,
    step: "01",
    title: "Upload your certificate",
    desc: "Connect a Solana wallet and upload the original PDF. VeriStamp reads the file locally — it never leaves your device.",
  },
  {
    icon: Hash,
    step: "02",
    title: "Fingerprint is generated",
    desc: "A SHA-256 cryptographic fingerprint is computed directly in your browser. Even a single pixel change produces a completely different fingerprint.",
  },
  {
    icon: Database,
    step: "03",
    title: "Record stored on Solana",
    desc: "The fingerprint — not the file — is written to a Solana Memo transaction signed by your wallet. The record is public and permanent.",
  },
  {
    icon: CheckCircle,
    step: "04",
    title: "Anyone can check the file",
    desc: "Share the QR code or verification link. The verifier uploads the original PDF and VeriStamp compares its fingerprint to the blockchain record.",
  },
];

export function HowItWorks() {
  return (
    <section className="py-16 px-4 bg-neutral-50 border-t border-neutral-200">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <p className="section-label mb-3">How it works</p>
          <h2 className="text-2xl font-semibold text-neutral-950">
            Four steps from issue to verify
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {steps.map(({ icon: Icon, step, title, desc }) => (
            <div key={step} className="card-padded flex gap-4">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 rounded-lg bg-green-50 border border-green-200 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-green-800" />
                </div>
              </div>
              <div>
                <p className="text-xs font-mono text-neutral-400 mb-1">{step}</p>
                <h3 className="text-sm font-semibold text-neutral-950 mb-1.5">
                  {title}
                </h3>
                <p className="text-sm text-neutral-500 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 p-4 rounded-xl bg-amber-50 border border-amber-200">
          <p className="text-sm text-amber-800">
            <span className="font-medium">Important: </span>
            Verification proves the uploaded file is identical to the registered
            original. Even a re-export, metadata change or compression will
            change the fingerprint and cause a mismatch. Always use the exact
            original digital file.
          </p>
        </div>
      </div>
    </section>
  );
}
