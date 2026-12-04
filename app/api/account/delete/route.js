import { NextResponse } from "next/server";
import { serverClient, verifiedUser, usingSecretKey } from "../../../../lib/supabase-server";

// Deletes the signed-in person's account and everything stored for it online
// (user_data is removed with the user). Required by the app stores.
export async function POST(req) {
  const user = await verifiedUser(req);
  if (!user) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  if (!usingSecretKey()) return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าเซิร์ฟเวอร์" }, { status: 503 });
  const db = serverClient();
  const { error } = await db.auth.admin.deleteUser(user.id);
  if (error) return NextResponse.json({ error: "ลบบัญชีไม่สำเร็จ" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
