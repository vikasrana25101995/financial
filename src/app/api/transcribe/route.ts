import { NextResponse } from 'next/server';
import { getAuthenticatedUserId } from '@/lib/auth-actions';
import { takeAiQuota } from '@/lib/ai-limits';

// Voice notes for browsers without working speech recognition (Brave, Firefox): audio in, text out via OpenAI.
export async function POST(request: Request) {
  // Spends OpenAI credits: signed-in users only, within their plan's monthly limit.
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ success: false, error: 'Sign in to use voice notes' }, { status: 401 });
  }
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ success: false, error: 'Voice notes need OPENAI_API_KEY set on the server.' }, { status: 500 });
  }

  const audio = (await request.formData()).get('audio');
  if (!(audio instanceof File) || !audio.type.startsWith('audio/') || audio.size > 10_000_000) {
    return NextResponse.json({ success: false, error: 'Send a voice note under 10 MB' }, { status: 400 });
  }
  const quota = await takeAiQuota(userId, 'voice');
  if (!quota.ok) return NextResponse.json({ success: false, error: quota.message }, { status: 429 });

  const body = new FormData();
  body.append('file', audio, audio.name);
  body.append('model', 'whisper-1');
  const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body,
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    console.warn(`OpenAI transcription failed (${res.status}): ${json?.error?.message ?? 'unknown error'}`);
    return NextResponse.json({ success: false, error: "Couldn't turn that into text. Try again." }, { status: 502 });
  }
  return NextResponse.json({ success: true, text: (json?.text ?? '').trim() });
}
