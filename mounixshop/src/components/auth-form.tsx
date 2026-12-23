
"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { t } from "@/lib/i18n";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Locale } from "@/lib/types";

export function AuthForm({ locale, mode }: { locale: Locale; mode: "login" | "register" | "reset" }) {
  const dict = t(locale);
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const title = mode === "login" ? dict.login : mode === "register" ? dict.register : dict.forgotPassword;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError(""); setMessage("");
    const supabase = supabaseBrowser();
    try {
      if (!supabase) {
        // Demo mode session (disabled automatically in production).
        const res = await fetch("/api/auth/demo", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password: password || "demo-pass", name }),
        });
        if (!res.ok) throw new Error("demo_failed");
        router.push(`/${locale}/account`); router.refresh();
        return;
      }
      if (mode === "register") {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { data: { full_name: name }, emailRedirectTo: `${location.origin}/${locale}/auth/login` },
        });
        if (error) throw error;
        setMessage(locale === "ar" ? "أرسلنا رسالة تأكيد إلى بريدك. أكّد الحساب ثم سجّل الدخول." : "Confirmation email sent. Verify, then sign in.");
      } else if (mode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${location.origin}/${locale}/auth/login`,
        });
        if (error) throw error;
        setMessage(locale === "ar" ? "أرسلنا رابط استعادة كلمة المرور إلى بريدك." : "Password reset link sent.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push(`/${locale}/account`); router.refresh();
      }
    } catch {
      setError(locale === "ar" ? "تعذّر إتمام العملية. تحقق من البيانات وحاول مجددًا." : "Something went wrong. Check your details and retry.");
    } finally { setBusy(false); }
  };

  return (
    <div className="relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden">
        <Image src="/images/streaming.webp" alt="" fill sizes="100vw" className="parallax-img scale-110 object-cover opacity-25" data-parallax="10" />
      </div>
      <div className="relative mx-auto max-w-md px-4 py-16">
        <form onSubmit={submit} className="card space-y-5 p-8">
          <h1 className="text-3xl font-black text-navy-900">{title}</h1>
          {mode === "register" && (
            <label className="block"><span className="mb-2 block font-bold">{dict.name}</span>
              <input required value={name} onChange={(e) => setName(e.target.value)} className="input" autoComplete="name" /></label>
          )}
          <label className="block"><span className="mb-2 block font-bold">{dict.email}</span>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input" autoComplete="email" dir="ltr" /></label>
          {mode !== "reset" && (
            <label className="block"><span className="mb-2 block font-bold">{dict.password}</span>
              <input required type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)}
                className="input" autoComplete={mode === "register" ? "new-password" : "current-password"} dir="ltr" /></label>
          )}
          {message && <p className="rounded-2xl bg-emerald-50 p-4 font-bold text-emerald-700">{message}</p>}
          {error && <p role="alert" className="rounded-2xl bg-red-50 p-4 font-bold text-red-600">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full !py-4">{busy ? dict.processing : title}</button>
          <div className="flex flex-wrap justify-between gap-2 text-sm font-bold text-electric-600">
            {mode === "login" && <Link href={`/${locale}/auth/reset`}>{dict.forgotPassword}</Link>}
            {mode !== "register"
              ? <Link href={`/${locale}/auth/register`}>{dict.noAccount} {dict.register}</Link>
              : <Link href={`/${locale}/auth/login`}>{dict.haveAccount} {dict.login}</Link>}
          </div>
        </form>
      </div>
    </div>
  );
}
