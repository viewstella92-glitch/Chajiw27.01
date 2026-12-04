import { NextResponse } from "next/server";
import { getCharInfo } from "../../../lib/char-data";

// Character card data: verified sources only, no AI, no credits.
export async function GET(req) {
  const c = new URL(req.url).searchParams.get("c") || "";
  const chars = Array.from(c);
  if (chars.length !== 1 || !/\p{Script=Han}/u.test(chars[0])) {
    return NextResponse.json({ error: "ต้องเป็นตัวอักษรจีน 1 ตัว" }, { status: 400 });
  }
  try {
    const info = await getCharInfo(chars[0]);
    return NextResponse.json(info, { headers: { "Cache-Control": "public, s-maxage=2592000, stale-while-revalidate=86400" } });
  } catch (e) {
    console.warn("char data failed:", e?.message || e);
    return NextResponse.json({ error: "โหลดข้อมูลตัวอักษรไม่สำเร็จ" }, { status: 503 });
  }
}
