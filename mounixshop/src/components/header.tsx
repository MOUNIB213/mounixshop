
"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Globe, LayoutDashboard, Search, ShoppingCart, User, Wallet, Zap } from "lucide-react";
import { useState } from "react";
import { otherLocale, t } from "@/lib/i18n";
import type { Locale, SessionUser } from "@/lib/types";
import { useCart } from "./cart";

export function Header({ locale, user }: { locale: Locale; user: SessionUser | null }) {
  const dict = t(locale);
  const cart = useCart();
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const switchLocale = () => {
    const next = otherLocale(locale);
    router.push(pathname.replace(`/${locale}`, `/${next}`) || `/${next}`);
  };
  return (
    <header className="sticky top-0 z-40 border-b border-mist-200 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
        <Link href={`/${locale}`} className="flex items-center gap-2" aria-label="MounixShop">
          <span className="grid size-10 place-items-center rounded-2xl bg-gradient-to-br from-electric-400 to-navy-800 text-white shadow-lg shadow-electric-500/30">
            <Zap size={20} />
          </span>
          <span className="leading-tight">
            <span className="block text-lg font-black text-navy-900">Mounix<span className="text-electric-500">Shop</span></span>
            <span className="block text-[11px] font-bold text-slate-500">{dict.tagline}</span>
          </span>
        </Link>
        <form className="relative mx-2 hidden flex-1 md:block"
          onSubmit={(e) => { e.preventDefault(); router.push(`/${locale}/products?q=${encodeURIComponent(query)}`); }}>
          <Search size={18} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={dict.search}
            className="input ps-11" aria-label={dict.search} />
        </form>
        <nav className="ms-auto flex items-center gap-1 sm:gap-2">
          <Link href={`/${locale}/products`} className="hidden rounded-xl px-3 py-2 font-bold text-navy-900 hover:bg-mist-100 lg:block">{dict.products}</Link>
          {user?.role === "admin" && (
            <Link href={`/${locale}/admin`} className="rounded-xl p-2.5 text-navy-900 hover:bg-mist-100" aria-label={dict.admin}><LayoutDashboard size={20} /></Link>
          )}
          {user && (
            <>
              <Link href={`/${locale}/account/wallet`} className="rounded-xl p-2.5 text-navy-900 hover:bg-mist-100" aria-label={dict.wallet}><Wallet size={20} /></Link>
              <Link href={`/${locale}/account`} className="rounded-xl p-2.5 text-navy-900 hover:bg-mist-100" aria-label={dict.notifications}><Bell size={20} /></Link>
            </>
          )}
          <Link href={`/${locale}/cart`} className="relative rounded-xl p-2.5 text-navy-900 hover:bg-mist-100" aria-label={dict.cart}>
            <ShoppingCart size={20} />
            {cart.count > 0 && (
              <span className="absolute -end-0.5 -top-0.5 grid size-5 place-items-center rounded-full bg-electric-500 text-[11px] font-black text-white">{cart.count}</span>
            )}
          </Link>
          <button type="button" onClick={switchLocale} className="flex items-center gap-1 rounded-xl px-2.5 py-2 font-bold text-navy-900 hover:bg-mist-100">
            <Globe size={18} /> {locale === "ar" ? "EN" : "عربي"}
          </button>
          {user ? (
            <Link href={`/${locale}/account`} className="btn-primary !px-4 !py-2.5"><User size={18} /><span className="hidden sm:inline">{dict.account}</span></Link>
          ) : (
            <Link href={`/${locale}/auth/login`} className="btn-primary !px-4 !py-2.5">{dict.login}</Link>
          )}
        </nav>
      </div>
      <form className="px-4 pb-3 md:hidden"
        onSubmit={(e) => { e.preventDefault(); router.push(`/${locale}/products?q=${encodeURIComponent(query)}`); }}>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={dict.search} className="input" aria-label={dict.search} />
      </form>
    </header>
  );
}
