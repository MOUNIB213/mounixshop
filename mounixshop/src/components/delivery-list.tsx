
"use client";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { t } from "@/lib/i18n";
import type { DeliveryItem, Locale } from "@/lib/types";

export function DeliveryList({ items, locale }: { items: DeliveryItem[]; locale: Locale }) {
  const dict = t(locale);
  const [copied, setCopied] = useState<number | null>(null);
  return (
    <ul className="space-y-3">
      {items.map((item, i) => (
        <li key={i} className="flex flex-wrap items-center gap-3 rounded-2xl bg-navy-950 p-4 text-white">
          <span className="chip bg-electric-500 text-white">{item.type}</span>
          <code className="min-w-0 flex-1 break-all font-mono text-sm" dir="ltr">{item.value}</code>
          <button type="button" className="btn-primary !px-3 !py-2 text-sm"
            onClick={async () => { await navigator.clipboard.writeText(item.value); setCopied(i); setTimeout(() => setCopied(null), 1400); }}>
            {copied === i ? <Check size={15} /> : <Copy size={15} />} {copied === i ? dict.copied : dict.copy}
          </button>
        </li>
      ))}
    </ul>
  );
}
