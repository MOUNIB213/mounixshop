
import type { Category, Coupon, Product } from "./types";
import { applyMargin } from "./env";

export const demoCategories: Category[] = [
  { id: "c1", slug: "gaming", nameAr: "الألعاب", nameEn: "Gaming", image: "/images/gaming.webp", sort: 1 },
  { id: "c2", slug: "streaming", nameAr: "الاشتراكات والبث", nameEn: "Streaming & Subscriptions", image: "/images/streaming.webp", sort: 2 },
  { id: "c3", slug: "gift-cards", nameAr: "بطاقات الهدايا", nameEn: "Gift Cards", image: "/images/giftcards.webp", sort: 3 },
  { id: "c4", slug: "accounts", nameAr: "الحسابات الرقمية", nameEn: "Digital Accounts", image: "/images/hero.webp", sort: 4 },
];

type Seed = [string,string,string,string,string,Product["type"],number,number,boolean,number,boolean];
const seeds: Seed[] = [
  ["game-credits-1000","رصيد ألعاب 1000 نقطة","Game Credits 1000","gaming","/images/gaming.webp","code",850,120, true,10,true],
  ["game-pass-month","اشتراك ألعاب شهري","Game Pass Monthly","gaming","/images/gaming.webp","account",1199,45,true,0,true],
  ["stream-premium-month","اشتراك بث مميز — شهر","Premium Streaming — 1 Month","streaming","/images/streaming.webp","account",649,200,true,0,true],
  ["music-premium-3m","اشتراك موسيقى — 3 أشهر","Music Premium — 3 Months","streaming","/images/streaming.webp","url",1499,80,true,1,false],
  ["gift-card-10","بطاقة هدية 10$","Gift Card $10","gift-cards","/images/giftcards.webp","gift_card",980,300,true,0,true],
  ["gift-card-25","بطاقة هدية 25$","Gift Card $25","gift-cards","/images/giftcards.webp","gift_card",2450,150,true,0,false],
  ["gift-card-50","بطاقة هدية 50$","Gift Card $50","gift-cards","/images/giftcards.webp","gift_card",4900,0,false,0,false],
  ["vpn-year","اشتراك VPN — سنة","VPN Subscription — 1 Year","accounts","/images/hero.webp","code",2399,60,true,0,true],
  ["cloud-storage-2tb","تخزين سحابي 2TB — سنة","Cloud Storage 2TB — 1 Year","accounts","/images/hero.webp","account",5999,25,true,0,false],
  ["ai-tools-month","أدوات ذكاء اصطناعي — شهر","AI Tools — 1 Month","accounts","/images/streaming.webp","account",1999,40,true,0,true],
  ["game-skin-pack","حزمة مظاهر ألعاب","Game Skins Pack","gaming","/images/gaming.webp","code",499,500,true,2,false],
  ["edu-course-access","وصول دورات تعليمية — 6 أشهر","Learning Courses — 6 Months","streaming","/images/streaming.webp","url",3499,35,true,0,false],
];
export const demoProducts: Product[] = seeds.map((s, i) => ({
  id: `demo-${i + 1}`, providerId: "demo", providerProductId: s[0], slug: s[0],
  nameAr: s[1], nameEn: s[2],
  descriptionAr: `${s[1]} — تسليم رقمي فوري بعد تأكيد الدفع، مع ضمان استبدال عند وجود مشكلة في البيانات المسلّمة.`,
  descriptionEn: `${s[2]} — instant digital delivery after payment confirmation, with replacement warranty.`,
  categorySlug: s[3], image: s[4], type: s[5],
  providerPriceCents: s[6], priceCents: applyMargin(s[6]),
  compareAtCents: Math.ceil(applyMargin(s[6]) * 1.2),
  currency: "USD", minQty: 1, maxQty: 10, available: s[8], stock: s[7],
  bonusQty: s[9], deliveryMethod: s[5] === "gift_card" ? "code" : s[5],
  featured: s[10], visible: true,
  updatedAt: new Date(Date.now() - i * 86400000).toISOString(),
}));

export const demoCoupons: Coupon[] = [
  { code: "WELCOME10", kind: "percent", value: 10, minOrderCents: 500, maxDiscountCents: 2000,
    startsAt: "2026-01-01T00:00:00Z", endsAt: "2027-12-31T23:59:59Z", usageLimit: 1000, usedCount: 3, active: true, source: "internal" },
  { code: "MOUNIX5", kind: "fixed", value: 500, minOrderCents: 3000,
    startsAt: "2026-01-01T00:00:00Z", endsAt: "2027-12-31T23:59:59Z", usageLimit: 500, usedCount: 1, active: true, source: "internal" },
];
