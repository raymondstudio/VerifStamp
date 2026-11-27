"use client";

import { useState, useEffect } from "react";
import { getRegistrations, deleteRegistration, clearRegistrations, RegistrationRecord } from "@/lib/storage";
import { formatDate, truncateSig } from "@/lib/crypto";
import { getExplorerUrl } from "@/lib/solana";
import {
  ExternalLink,
  Trash2,
  Copy,
  Check,
  Clock,
  CheckCircle,
  XCircle,
  Link as LinkIcon,
} from "lucide-react";
import { clsx } from "clsx";
import Link from "next/link";

export function RegistrationHistory() {
  const [records, setRecords] = useState<RegistrationRecord[]>([]);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    setRecords(getRegistrations());
  }, []);

  function handleDelete(id: string) {
    deleteRegistration(id);
    setRecords(getRegistrations());
  }

  function handleClearAll() {
    if (window.confirm("Clear all registration history? This cannot be undone.")) {
      clearRegistrations();
      setRecords([]);
    }
  }

  async function copyToClipboard(text: string, field: string) {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  }

  function StatusBadge({ status }: { status: RegistrationRecord["status"] }) {
    switch (status) {
      case "confirmed":
        return (
          <span className="badge badge-green">
            <CheckCircle className="w-3 h-3" />
            Confirmed
          </span>
        );
      case "pending":
        return (
          <span className="badge badge-yellow">
            <Clock className="w-3 h-3" />
            Pending
          </span>
        );
      case "failed":
        return (
          <span className="badge badge-red">
            <XCircle className="w-3 h-3" />
            Failed
          </span>
        );
    }
  }

  if (records.length === 0) {
    return (
      <div className="card-padded text-center py-16">
        <div className="w-12 h-12 rounded-xl bg-neutral-100 flex items-center justify-center mx-auto mb-4">
          <Clock className="w-6 h-6 text-neutral-400" />
        </div>
        <h3 className="font-medium text-neutral-900 mb-2">No registrations yet</h3>
        <p className="text-sm text-neutral-500 mb-6">
          Certificate registrations will appear here once you issue one.
        </p>
        <Link href="/issue" className="btn-primary text-sm">
          Issue a Certificate
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-neutral-500">
          {records.length} registration{records.length !== 1 ? "s" : ""} stored locally
        </p>
        <button
          className="btn-ghost text-xs text-red-600 hover:bg-red-50"
          onClick={handleClearAll}
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear all
        </button>
      </div>

      <div className="space-y-3">
        {records.map((record) => (
          <div key={record.id} className="card divide-y divide-neutral-100">
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm text-neutral-900">
                      {record.certRef}
                    </span>
                    <StatusBadge status={record.status} />
                  </div>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    {formatDate(record.registeredAt)}
                  </p>
                </div>
              </div>
              <button
                className="btn-ghost p-1.5 text-red-500 hover:bg-red-50 flex-shrink-0"
                onClick={() => handleDelete(record.id)}
                title="Delete"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Details */}
            <div className="px-4 py-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs text-neutral-400">Transaction</p>
                  <p className="text-xs font-mono text-neutral-700 truncate">
                    {truncateSig(record.signature, 12)}
                  </p>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    className="btn-ghost p-1"
                    onClick={() => copyToClipboard(record.signature, `sig-${record.id}`)}
                    title="Copy signature"
                  >
                    {copiedField === `sig-${record.id}` ? (
                      <Check className="w-3 h-3 text-green-600" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                  <a
                    href={getExplorerUrl(record.signature)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-ghost p-1"
                    title="View on Explorer"
                  >
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="px-4 py-3 flex items-center gap-2 flex-wrap">
              <Link
                href={record.verifyUrl}
                className="btn-primary text-xs py-1.5"
              >
                <LinkIcon className="w-3 h-3" />
                Verify
              </Link>
              <button
                className="btn-secondary text-xs py-1.5"
                onClick={() => copyToClipboard(record.verifyUrl, `url-${record.id}`)}
              >
                {copiedField === `url-${record.id}` ? (
                  <>
                    <Check className="w-3 h-3 text-green-600" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    Copy Link
                  </>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>

      <p className="text-xs text-neutral-400 text-center pt-2">
        Registration history is stored in your browser and is not shared with
        any server.
      </p>
    </div>
  );
}
