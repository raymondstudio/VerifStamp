"use client";

import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { RegistrationHistory } from "@/components/RegistrationHistory";

export default function HistoryPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-12">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-neutral-950 mb-2">
            Registration History
          </h1>
          <p className="text-neutral-500 text-sm">
            Your recent certificate registrations stored locally in this
            browser.
          </p>
        </div>
        <RegistrationHistory />
      </main>
      <Footer />
    </div>
  );
}
