import { NextResponse } from 'next/server';
import { syncPlan, validSignature } from '@/lib/razorpay';

export async function POST(req: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: 'Webhook secret not set' }, { status: 500 });

  const body = await req.text();
  if (!validSignature(body, req.headers.get('x-razorpay-signature') ?? '', secret)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  const event = JSON.parse(body);
  const subscriptionId: string | undefined = event.payload?.subscription?.entity?.id;
  if (event.event?.startsWith('subscription.') && subscriptionId) await syncPlan(subscriptionId);
  return NextResponse.json({ received: true });
}
