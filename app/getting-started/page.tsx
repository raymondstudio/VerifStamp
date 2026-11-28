import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { GettingStarted } from "@/components/GettingStarted";

export default function GettingStartedPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 md:py-12">
        <GettingStarted />
      </main>
      <Footer />
    </div>
  );
}
