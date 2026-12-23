
"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Landmark, Upload } from "lucide-react";
import { t } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import type { Locale, PaymentRecord, WalletTx } from "@/lib/types";

export function WalletClient({ locale, balanceCents, transactions, payments }: {
  locale: Locale; balanceCents: number; transactions: WalletTx[]; payments: PaymentRecord[];
}) {
  const dict = t(locale);
  const router = useRouter();
  const [method, setMethod] = useState("bank-transfer");
  const [amount, setAmount] = useState("10");
  const [proofName, setProofName] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMessage("");
    const res = await fetch("/api/payments/manual", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ method, amountCents: Math.round(Number(amount) * 100), proofName: proofName || undefined }),
    });
    const body = await res.json();
    setBusy(false);
    if (body.ok) {
      setMessage(locale === "ar" ? "استلمنا طلب الإيداع. سيراجعه المشرف ويضيف الرصيد عند القبول." : "Deposit request received for admin review.");
      router.refresh();
    } else {
      setMessage(locale === "ar" ? "تعذّر إرسال الطلب. تحقق من المبلغ." : "Could not submit. Check the amount.");
    }
  };
  return (
    <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
      <section className="card h-fit space-y-5 p-6">
        <div>
          <p className="font-bold text-slate-500">{dict.balance}</p>
          <p className="mt-1 text-4xl font-black text-electric-600">{formatMoney(balanceCents, "USD", locale)}</p>
        </div>
        <form onSubmit={submit} className="space-y-4 border-t border-mist-200 pt-5">
          <h2 className="flex items-center gap-2 text-xl font-black"><Landmark className="text-electric-500" /> {dict.deposit}</h2>
          <label className="block"><span className="mb-2 block font-bold">{locale === "ar" ? "وسيلة الدفع" : "Payment method"}</span>
            <select value={method} onChange={(e) => setMethod(e.target.value)} className="input">
              <option value="bank-transfer">{locale === "ar" ? "تحويل بنكي" : "Bank transfer"}</option>
              <option value="ccp">{locale === "ar" ? "حساب بريدي CCP" : "CCP"}</option>
              <option value="baridimob">BaridiMob</option>
              <option value="crypto">Crypto</option>
            </select></label>
          <label className="block"><span className="mb-2 block font-bold">{locale === "ar" ? "المبلغ ($)" : "Amount ($)"}</span>
            <input type="number" min="1" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} className="input" dir="ltr" /></label>
          <label className="block"><span className="mb-2 flex items-center gap-2 font-bold"><Upload size={16} /> {locale === "ar" ? "إثبات الدفع" : "Payment proof"}</span>
            <input type="file" accept="image/*,.pdf" className="input"
              onChange={(e) => setProofName(e.target.files?.[0]?.name ?? "")} /></label>
          <p className="text-sm leading-7 text-slate-500">
            {locale === "ar"
              ? "ادفع خارج المنصة بالوسيلة المختارة، ثم أرفق الإثبات هنا. يُضاف الرصيد بعد مراجعة المشرف وقبوله."
              : "Pay outside the platform, attach proof, and funds are added after admin approval."}
          </p>
          {message && <p className="rounded-2xl bg-blue-50 p-4 font-bold text-blue-700">{message}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? dict.processing : dict.deposit}</button>
        </form>
        {payments.length > 0 && (
          <ul className="space-y-2 border-t border-mist-200 pt-4 text-sm">
            {payments.map((p) => (
              <li key={p.id} className="flex justify-between gap-2">
                <span>{p.method} · {formatMoney(p.amountCents, p.currency, locale)}</span>
                <span className="font-bold">{p.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="card h-fit p-6">
        <h2 className="text-2xl font-black">{dict.transactions}</h2>
        {transactions.length === 0
          ? <p className="mt-4 text-slate-500">{locale === "ar" ? "لا معاملات بعد." : "No transactions yet."}</p>
          : <ul className="mt-4 divide-y divide-mist-200">{transactions.map((tx) => (
              <li key={tx.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className={`chip ${tx.amountCents >= 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>{tx.type}</span>
                <span className="flex-1 text-sm text-slate-500" dir="ltr">{tx.reference}</span>
                <span className={`font-black ${tx.amountCents >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                  {tx.amountCents >= 0 ? "+" : "−"}{formatMoney(Math.abs(tx.amountCents), "USD", locale)}
                </span>
                <span className="text-sm text-slate-400">{new Date(tx.createdAt).toLocaleDateString(locale === "ar" ? "ar-DZ" : "en-US")}</span>
              </li>))}</ul>}
      </section>
    </div>
  );
}
