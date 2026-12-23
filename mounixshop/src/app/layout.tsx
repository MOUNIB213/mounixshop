
import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: { default: "MounixShop — Your Digital Marketplace", template: "%s | MounixShop" },
  description: "Digital products, gift cards, accounts and subscriptions with instant secure delivery.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ar" dir="rtl"><body>{children}</body></html>;
}
