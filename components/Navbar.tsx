"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Shield, Menu, X } from "lucide-react";
import { useState } from "react";
import { WalletButton } from "./WalletButton";
import { clsx } from "clsx";

const navLinks = [
  { href: "/issue", label: "Issue" },
  { href: "/verify", label: "Verify" },
  { href: "/history", label: "History" },
  { href: "/getting-started", label: "Help" },
];

export function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-neutral-200">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2 font-semibold text-neutral-950 hover:opacity-80 transition-opacity"
        >
          <div className="flex items-center justify-center w-7 h-7 bg-green-800 rounded-md">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <span className="text-sm font-semibold tracking-tight">
            VeriStamp
          </span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={clsx(
                "px-3 py-1.5 text-sm rounded-md transition-colors",
                pathname === link.href
                  ? "text-neutral-950 font-medium bg-neutral-100"
                  : "text-neutral-500 hover:text-neutral-950 hover:bg-neutral-50"
              )}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {/* Devnet badge */}
          <span className="hidden sm:inline-flex badge badge-green text-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-green-600 animate-pulse" />
            Devnet
          </span>

          {/* Wallet button */}
          <WalletButton />

          {/* Mobile menu toggle */}
          <button
            className="md:hidden btn-ghost p-2"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            {menuOpen ? (
              <X className="w-4 h-4" />
            ) : (
              <Menu className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-neutral-200 bg-white px-4 py-3 space-y-1 animate-fade-in">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              className={clsx(
                "block px-3 py-2 text-sm rounded-md transition-colors",
                pathname === link.href
                  ? "text-neutral-950 font-medium bg-neutral-100"
                  : "text-neutral-500 hover:text-neutral-950 hover:bg-neutral-50"
              )}
            >
              {link.label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}
