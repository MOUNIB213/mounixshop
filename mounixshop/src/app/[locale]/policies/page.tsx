
import { notFound } from "next/navigation";
import { isLocale, t } from "@/lib/i18n";

export default async function PoliciesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const ar = locale === "ar";
  const sections = ar ? [
    ["شروط الاستخدام", "باستعمالك MounixShop توافق على شراء منتجات رقمية تُسلَّم إلكترونيًا. الأسعار المعروضة نهائية عند تأكيد الطلب، وتُعاين من المورد قبل الدفع."],
    ["التسليم", "يُسلَّم المنتج الرقمي داخل صفحة الطلب فور اكتمال التنفيذ، ويبقى محفوظًا في سجل مشترياتك. بيانات التسليم خاصة بصاحب الطلب وحده."],
    ["الاسترداد", "إذا فشل تنفيذ الطلب لدى المورد يُعاد المبلغ تلقائيًا إلى محفظتك. المنتجات المسلّمة بنجاح لا تُسترد إلا إذا ثبت خلل في البيانات، فيُستبدل المنتج أو يُسترد المبلغ."],
    ["الخصوصية", "نحفظ بيانات حسابك وطلباتك ومعاملاتك لتشغيل المتجر فقط، ولا نبيعها. بيانات التسليم الحساسة مشفرة ومقيدة بملكية الطلب."],
    ["الدفع اليدوي", "يُضاف الرصيد بعد مراجعة إثبات الدفع وقبوله من الإدارة. إرسال إثبات مزوّر يؤدي إلى تعليق الحساب."],
  ] : [
    ["Terms of use", "By using MounixShop you agree to buy digital products delivered electronically. Prices are confirmed by a provider quote before payment."],
    ["Delivery", "Digital products are delivered on the order page as soon as fulfilment completes and stay in your purchase history. Delivery data belongs to the order owner only."],
    ["Refunds", "If provider fulfilment fails, the amount returns to your wallet automatically. Successfully delivered products are replaced or refunded only if the data is faulty."],
    ["Privacy", "Account, order and transaction data is kept only to run the store and is never sold. Sensitive delivery data is encrypted and owner-restricted."],
    ["Manual payment", "Funds are added after admin review of payment proof. Forged proof leads to account suspension."],
  ];
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12">
      <h1 className="text-4xl font-black text-navy-900">{t(locale).policies}</h1>
      {sections.map(([title, body]) => (
        <section key={title} className="card p-6" data-reveal>
          <h2 className="text-2xl font-black">{title}</h2>
          <p className="mt-3 leading-8 text-slate-600">{body}</p>
        </section>
      ))}
    </div>
  );
}
