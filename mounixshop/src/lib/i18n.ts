
import type { Locale } from "./types";
export const locales: Locale[] = ["ar", "en"];
export function isLocale(v: string): v is Locale { return v === "ar" || v === "en"; }
const dict = {
  ar: {
    tagline: "سوقك الرقمي الذكي", home: "الرئيسية", products: "المنتجات", categories: "التصنيفات",
    search: "ابحث عن منتج…", cart: "السلة", account: "حسابي", login: "تسجيل الدخول", register: "إنشاء حساب",
    logout: "تسجيل الخروج", admin: "لوحة الإدارة", wallet: "المحفظة", orders: "طلباتي",
    heroTitle: "منتجات رقمية تصل إليك في ثوانٍ", heroSub: "أكواد وبطاقات هدايا وحسابات واشتراكات من موردين موثوقين، بتسليم فوري وآمن ودعم عربي.",
    shopNow: "تسوّق الآن", featured: "منتجات مميزة", bestSellers: "الأكثر طلبًا", newest: "أُضيف حديثًا",
    offers: "عروض وقسائم", addToCart: "أضف إلى السلة", buyNow: "اشترِ الآن", available: "متاح", unavailable: "غير متاح",
    instantDelivery: "تسليم فوري", securePayment: "دفع آمن", support: "دعم عربي", warranty: "ضمان الاستبدال",
    quantity: "الكمية", total: "الإجمالي", checkout: "إتمام الشراء", coupon: "كود الخصم", apply: "تطبيق",
    payWithWallet: "الدفع من المحفظة", manualPayment: "دفع يدوي بإثبات", balance: "الرصيد",
    emptyCart: "سلتك فارغة", continueShopping: "تابع التسوق", remove: "حذف", price: "السعر",
    sortNewest: "الأحدث", sortPriceAsc: "السعر: من الأقل", sortPriceDesc: "السعر: من الأعلى",
    all: "الكل", filterAvailable: "المتاح فقط", demoBanner: "وضع تجريبي: بيانات محلية للمعاينة، اربط Supabase وGoodKey للإنتاج",
    delivery: "بيانات التسليم", copy: "نسخ", copied: "نُسخ", status: "الحالة", date: "التاريخ",
    email: "البريد الإلكتروني", password: "كلمة المرور", name: "الاسم", confirm: "تأكيد",
    forgotPassword: "نسيت كلمة المرور؟", noAccount: "ليس لديك حساب؟", haveAccount: "لديك حساب؟",
    deposit: "إضافة رصيد", transactions: "المعاملات", notifications: "الإشعارات",
    policies: "السياسات والشروط", about: "عن المتجر", contact: "الدعم والتواصل",
    bonus: "كمية مجانية إضافية", stock: "المتوفر", previous: "السابق", next: "التالي",
    orderPlaced: "تم إنشاء طلبك", viewOrder: "عرض الطلب", processing: "قيد التنفيذ",
    pending: "بانتظار المراجعة", delivered: "تم التسليم", failed: "فشل", refunded: "تم الاسترداد",
  },
  en: {
    tagline: "Your Digital Marketplace", home: "Home", products: "Products", categories: "Categories",
    search: "Search products…", cart: "Cart", account: "My account", login: "Sign in", register: "Create account",
    logout: "Sign out", admin: "Admin", wallet: "Wallet", orders: "My orders",
    heroTitle: "Digital products delivered in seconds", heroSub: "Codes, gift cards, accounts and subscriptions from trusted providers — instant, secure delivery.",
    shopNow: "Shop now", featured: "Featured", bestSellers: "Best sellers", newest: "New arrivals",
    offers: "Offers & coupons", addToCart: "Add to cart", buyNow: "Buy now", available: "Available", unavailable: "Unavailable",
    instantDelivery: "Instant delivery", securePayment: "Secure payment", support: "Arabic support", warranty: "Replacement warranty",
    quantity: "Quantity", total: "Total", checkout: "Checkout", coupon: "Coupon code", apply: "Apply",
    payWithWallet: "Pay with wallet", manualPayment: "Manual payment with proof", balance: "Balance",
    emptyCart: "Your cart is empty", continueShopping: "Continue shopping", remove: "Remove", price: "Price",
    sortNewest: "Newest", sortPriceAsc: "Price: low to high", sortPriceDesc: "Price: high to low",
    all: "All", filterAvailable: "Available only", demoBanner: "Demo mode: local sample data — connect Supabase and GoodKey for production",
    delivery: "Delivery data", copy: "Copy", copied: "Copied", status: "Status", date: "Date",
    email: "Email", password: "Password", name: "Name", confirm: "Confirm",
    forgotPassword: "Forgot password?", noAccount: "No account yet?", haveAccount: "Already have an account?",
    deposit: "Add funds", transactions: "Transactions", notifications: "Notifications",
    policies: "Policies & terms", about: "About", contact: "Support",
    bonus: "Free bonus quantity", stock: "In stock", previous: "Previous", next: "Next",
    orderPlaced: "Your order was placed", viewOrder: "View order", processing: "Processing",
    pending: "Pending review", delivered: "Delivered", failed: "Failed", refunded: "Refunded",
  },
} as const;
export type Dict = (typeof dict)["ar"];
export function t(locale: Locale): Dict { return dict[locale] as Dict; }
export function otherLocale(locale: Locale): Locale { return locale === "ar" ? "en" : "ar"; }
