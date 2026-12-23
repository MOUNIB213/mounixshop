
import { hasSupabase } from "../env";
import { store } from "../store";
import { supabaseAdmin } from "../supabase/server";
import type { AppNotification } from "../types";

const texts: Record<string, [string, string, string, string]> = {
  order_created: ["تم إنشاء طلبك", "Order created", "طلبك قيد المعالجة الآن.", "Your order is being processed."],
  payment_confirmed: ["تم تأكيد الدفع", "Payment confirmed", "استلمنا دفعتك بنجاح.", "We received your payment."],
  delivered: ["تم تسليم طلبك", "Order delivered", "بيانات التسليم جاهزة في صفحة الطلب.", "Delivery data is ready on the order page."],
  failed: ["تعذّر تنفيذ الطلب", "Order failed", "فشل التنفيذ وتمت إعادة المبلغ إلى محفظتك.", "Fulfilment failed and your wallet was refunded."],
  refunded: ["تم الاسترداد", "Refunded", "أُعيد المبلغ إلى محفظتك.", "The amount was returned to your wallet."],
  deposit_approved: ["أُضيف رصيد", "Funds added", "تم قبول إيداعك وإضافة الرصيد.", "Your deposit was approved."],
};
export async function notify(userId: string, kind: keyof typeof texts) {
  const [titleAr, titleEn, bodyAr, bodyEn] = texts[kind];
  if (hasSupabase) {
    const admin = supabaseAdmin();
    if (admin) {
      await admin.from("notifications").insert({
        user_id: userId, kind, title_ar: titleAr, title_en: titleEn, body_ar: bodyAr, body_en: bodyEn,
      });
      return;
    }
  }
  const n: AppNotification = {
    id: crypto.randomUUID(), userId, titleAr, titleEn, bodyAr, bodyEn,
    read: false, createdAt: new Date().toISOString(),
  };
  store.notifications.unshift(n);
}
export async function listNotifications(userId: string): Promise<AppNotification[]> {
  if (hasSupabase) {
    const admin = supabaseAdmin();
    if (admin) {
      const { data } = await admin.from("notifications").select("*")
        .eq("user_id", userId).order("created_at", { ascending: false }).limit(50);
      return (data ?? []).map((r) => ({
        id: r.id, userId: r.user_id, titleAr: r.title_ar, titleEn: r.title_en,
        bodyAr: r.body_ar, bodyEn: r.body_en, read: r.read, createdAt: r.created_at,
      }));
    }
  }
  return store.notifications.filter((n) => n.userId === userId);
}
