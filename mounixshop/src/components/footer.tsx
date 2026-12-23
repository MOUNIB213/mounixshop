
import Link from "next/link";
import { Headset, ShieldCheck, Zap } from "lucide-react";
import { t } from "@/lib/i18n";
import type { Locale } from "@/lib/types";

export function Footer({ locale }: { locale: Locale }) {
  const dict = t(locale);
  return (
    <footer className="relative overflow-hidden bg-navy-950 text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-4">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xl font-black">
            <span className="grid size-10 place-items-center rounded-2xl bg-electric-500"><Zap size={20} /></span>
            Mounix<span className="text-electric-400">Shop</span>
          </div>
          <p className="text-sm leading-7 text-slate-300">
            {locale === "ar"
              ? "منصة تجارة رقمية تجمع المنتجات والخدمات والاشتراكات في تجربة موحدة، آمنة وقابلة للتوسع."
              : "A digital marketplace for products, services and subscriptions — unified, secure and scalable."}
          </p>
        </div>
        <nav className="space-y-2 text-sm">
          <h3 className="font-black">{dict.products}</h3>
          <Link className="block text-slate-300 hover:text-white" href={`/${locale}/products`}>{dict.all}</Link>
          <Link className="block text-slate-300 hover:text-white" href={`/${locale}/products?category=gaming`}>{locale === "ar" ? "الألعاب" : "Gaming"}</Link>
          <Link className="block text-slate-300 hover:text-white" href={`/${locale}/products?category=streaming`}>{locale === "ar" ? "الاشتراكات" : "Subscriptions"}</Link>
          <Link className="block text-slate-300 hover:text-white" href={`/${locale}/products?category=gift-cards`}>{locale === "ar" ? "بطاقات الهدايا" : "Gift cards"}</Link>
        </nav>
        <nav className="space-y-2 text-sm">
          <h3 className="font-black">{dict.account}</h3>
          <Link className="block text-slate-300 hover:text-white" href={`/${locale}/account/orders`}>{dict.orders}</Link>
          <Link className="block text-slate-300 hover:text-white" href={`/${locale}/account/wallet`}>{dict.wallet}</Link>
          <Link className="block text-slate-300 hover:text-white" href={`/${locale}/cart`}>{dict.cart}</Link>
        </nav>
        <div className="space-y-3 text-sm text-slate-300">
          <h3 className="font-black text-white">{dict.contact}</h3>
          <p className="flex items-center gap-2"><Headset size={16} /> support@mounixshop.example</p>
          <p className="flex items-center gap-2"><ShieldCheck size={16} /> {dict.securePayment} · {dict.instantDelivery}</p>
          <Link className="block hover:text-white" href={`/${locale}/policies`}>{dict.policies}</Link>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} MounixShop — A smarter way to shop digital.
      </div>
    </footer>
  );
}
