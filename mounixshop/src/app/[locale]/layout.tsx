
import { notFound } from "next/navigation";
import { CartProvider } from "@/components/cart";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { ScrollFx } from "@/components/scroll-fx";
import { currentUser } from "@/lib/auth";
import { isDemoMode } from "@/lib/env";
import { isLocale, t } from "@/lib/i18n";

export default async function LocaleLayout({
  children, params,
}: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const user = await currentUser();
  return (
    <div lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className="min-h-screen">
      <CartProvider>
        {isDemoMode && (
          <div className="bg-amber-400 px-4 py-2 text-center text-sm font-bold text-navy-950">
            {t(locale).demoBanner}
          </div>
        )}
        <Header locale={locale} user={user} />
        <main>{children}</main>
        <Footer locale={locale} />
        <ScrollFx />
      </CartProvider>
    </div>
  );
}
