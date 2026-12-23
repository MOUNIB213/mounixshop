
import { errorStatus, fail, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { listNotifications } from "@/lib/services/notifications";
import { store } from "@/lib/store";

export async function GET() {
  try {
    const user = await requireUser();
    return ok(await listNotifications(user.id));
  } catch (e) {
    const message = e instanceof Error ? e.message : "failed";
    return fail(message, errorStatus(message));
  }
}
export async function POST() {
  try {
    const user = await requireUser();
    store.notifications.forEach((n) => { if (n.userId === user.id) n.read = true; });
    return ok({ read: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "failed";
    return fail(message, errorStatus(message));
  }
}
