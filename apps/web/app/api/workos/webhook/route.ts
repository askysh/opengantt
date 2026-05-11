import { NextResponse, type NextRequest } from "next/server";
import { workos } from "@/lib/workos";
import { decrement, increment } from "@/lib/capacity";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const secret = process.env.WORKOS_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "webhook secret not configured" }, { status: 500 });
  }
  const sigHeader = req.headers.get("workos-signature");
  if (!sigHeader) {
    return NextResponse.json({ error: "missing signature" }, { status: 400 });
  }
  const payload = await req.text();
  let event: { event: string; data?: unknown };
  try {
    event = (await workos().webhooks.constructEvent({
      payload,
      sigHeader,
      secret
    })) as typeof event;
  } catch (err) {
    return NextResponse.json(
      { error: "invalid signature", detail: (err as Error).message },
      { status: 400 }
    );
  }

  switch (event.event) {
    case "user.created": {
      const next = await increment(1);
      return NextResponse.json({ ok: true, count: next });
    }
    case "user.deleted": {
      const next = await decrement();
      return NextResponse.json({ ok: true, count: next });
    }
    default:
      return NextResponse.json({ ok: true, ignored: event.event });
  }
}
