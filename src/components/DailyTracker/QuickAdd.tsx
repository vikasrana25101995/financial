'use client';

import React, { useRef, useState } from 'react';
import { Mic, Square, Camera, ImageIcon, PenLine, Receipt, LoaderCircle, MessageSquareText, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from '@/components/Expenses/CORE/constants';
import { INCOME_CATEGORIES, PAYMENT_METHODS as INCOME_PAYMENT_METHODS } from '@/components/Income/CORE/constants';
import type { ParsedTransaction } from '@/lib/transaction-parser';

export type Mode = 'voice' | 'snap' | 'form';
type Flow = ParsedTransaction['type']; // 'expense' = money out, 'income' = money in

const CATEGORIES: Record<Flow, string[]> = { expense: EXPENSE_CATEGORIES, income: INCOME_CATEGORIES };
const PAY_METHODS: Record<Flow, string[]> = { expense: PAYMENT_METHODS, income: INCOME_PAYMENT_METHODS };
const DEFAULT_PAY: Record<Flow, string> = { expense: 'UPI', income: 'Bank Transfer' };

function FlowToggle({ value, onChange }: { value: Flow; onChange: (f: Flow) => void }) {
  const opts = [
    { id: 'expense' as Flow, label: 'Money out', Icon: ArrowUpRight, on: 'bg-rose-600 text-white' },
    { id: 'income' as Flow, label: 'Money in', Icon: ArrowDownLeft, on: 'bg-emerald-600 text-white' },
  ];
  return (
    <div role="radiogroup" aria-label="Money in or out" className="grid grid-cols-2 gap-1 bg-muted p-1 rounded-lg">
      {opts.map(({ id, label, Icon, on }) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={value === id}
          onClick={() => onChange(id)}
          className={`flex items-center justify-center gap-1.5 text-sm py-1.5 rounded-md font-medium transition-colors ${
            value === id ? on : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Icon className="h-4 w-4" aria-hidden /> {label}
        </button>
      ))}
    </div>
  );
}

interface Props {
  currency: string;
  todaySpent?: string; // shows the card header with today's total; omit when the page shows it already
  parseMessage: (text: string, image?: string) => Promise<ParsedTransaction[] | null>;
  saveParsedTransaction: (t: ParsedTransaction) => Promise<boolean>;
  mode?: Mode; // fixes the mode and hides the Speak/Snap/Type tabs (the caller shows its own buttons)
  onSaved?: () => void;
}

export const MODES: { id: Mode; label: string; Icon: typeof Mic; tone: string }[] = [
  { id: 'voice', label: 'Speak', Icon: Mic, tone: 'bg-primary/10 text-primary dark:text-emerald-300 ring-primary' },
  { id: 'snap', label: 'Snap', Icon: Camera, tone: 'bg-violet-500/10 text-violet-700 dark:text-violet-300 ring-violet-500' },
  { id: 'form', label: 'Type', Icon: PenLine, tone: 'bg-amber-500/10 text-amber-800 dark:text-amber-300 ring-amber-500' },
];

const SOURCE_LABEL: Record<Mode | 'sms', string> = { voice: 'From voice', snap: 'From snapshot', form: 'From form', sms: 'From message' };

const today = () => new Date().toISOString().split('T')[0];

// Phone photos are 5-12 MB; shrink to <=1280px JPEG before upload.
function shrinkImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(img.src);
      resolve(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => reject(new Error('That file is not an image'));
    img.src = URL.createObjectURL(file);
  });
}

export default function QuickAdd({ currency, todaySpent, parseMessage, saveParsedTransaction, mode: fixedMode, onSaved }: Props) {
  const [chosenMode, setMode] = useState<Mode>('voice');
  const mode = fixedMode ?? chosenMode;
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<ParsedTransaction | null>(null);
  const [queue, setQueue] = useState<ParsedTransaction[]>([]); // remaining line items from one snapshot
  const [total, setTotal] = useState(1);
  const [source, setSource] = useState<Mode | 'sms'>('form');

  // voice
  const recRef = useRef<any>(null); // SpeechRecognition or MediaRecorder: both stop with .stop()
  const recordOnly = useRef(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');

  // snap
  const [preview, setPreview] = useState<string | null>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  // form
  const [form, setForm] = useState<{ type: Flow; amount: string; name: string; category: string }>({ type: 'expense', amount: '', name: '', category: EXPENSE_CATEGORIES[0] });
  const [smsOpen, setSmsOpen] = useState(false);
  const [smsText, setSmsText] = useState('');

  const runParse = async (text: string, from: Mode | 'sms', image?: string) => {
    setBusy(true);
    try {
      const data = await parseMessage(text, image);
      if (data?.length) {
        setDraft(data[0]);
        setQueue(data.slice(1));
        setTotal(data.length);
        setSource(from);
      }
    } finally {
      setBusy(false);
    }
  };

  // Fallback when the browser can't turn speech into text itself: record audio, transcribe it on the server.
  const startRecorder = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      toast.error("Your browser can't record audio. Use Snap or Type instead.");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      toast.error('Allow microphone access to use voice input');
      return;
    }
    const rec = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    rec.ondataavailable = e => chunks.push(e.data);
    const cap = setTimeout(() => rec.state === 'recording' && rec.stop(), 60_000); // a spoken expense never needs a minute
    rec.onstop = async () => {
      clearTimeout(cap);
      stream.getTracks().forEach(t => t.stop());
      setListening(false);
      const type = rec.mimeType || 'audio/webm';
      const blob = new Blob(chunks, { type });
      if (blob.size < 1000) return; // tapped stop straight away
      const ext = type.includes('mp4') ? 'mp4' : type.includes('ogg') ? 'ogg' : 'webm';
      const body = new FormData();
      body.append('audio', blob, `voice.${ext}`);
      setBusy(true);
      try {
        const data = await (await fetch('/api/transcribe', { method: 'POST', body })).json();
        if (!data.success) toast.error(data.error || "Couldn't hear that. Try again.");
        else if (!data.text) toast.error("Couldn't hear that. Try again.");
        else {
          setTranscript(data.text);
          await runParse(data.text, 'voice');
        }
      } catch {
        toast.error("Couldn't hear that. Try again.");
      } finally {
        setBusy(false);
      }
    };
    recRef.current = rec;
    setTranscript('');
    rec.start();
    setListening(true);
  };

  const toggleVoice = () => {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    // Brave ships the speech API but blocks the Google service behind it, so every try ends in a 'network' error.
    const SR = recordOnly.current || (navigator as any).brave
      ? null
      : (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      startRecorder();
      return;
    }
    const rec = new SR();
    rec.lang = navigator.language || 'en-IN';
    rec.interimResults = true;
    rec.continuous = false;
    let finalText = '';
    rec.onresult = (e: any) => {
      finalText = Array.from(e.results).map((r: any) => r[0].transcript).join(' ');
      setTranscript(finalText);
    };
    rec.onerror = (e: any) => {
      if (e.error === 'not-allowed') toast.error('Allow microphone access to use voice input');
      else if (e.error === 'network' || e.error === 'service-not-allowed') {
        recordOnly.current = true; // speech service unreachable here: record and transcribe from now on
        toast.error('Voice switched to recording mode. Tap the mic again.');
      }
      else if (e.error !== 'no-speech' && e.error !== 'aborted') toast.error("Couldn't hear that. Try again.");
    };
    rec.onend = () => {
      setListening(false);
      if (finalText.trim()) runParse(finalText, 'voice');
    };
    setTranscript('');
    recRef.current = rec;
    rec.start();
    setListening(true);
  };

  const onPickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await shrinkImage(file);
      setPreview(dataUrl);
      await runParse('', 'snap', dataUrl);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const onFormNext = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(form.amount);
    if (!amount || amount <= 0) {
      toast.error('Enter an amount');
      return;
    }
    const name = form.name.trim() || form.category;
    setDraft({
      type: form.type, name, amount, currency, category: form.category, date: today(),
      payment_method: DEFAULT_PAY[form.type], merchant: name, notes: ''
    });
    setQueue([]);
    setTotal(1);
    setSource('form');
  };

  // Moves to the next line item; true when there was one.
  const next = () => {
    if (!queue.length) return false;
    setDraft(queue[0]);
    setQueue(queue.slice(1));
    return true;
  };

  const onDiscard = () => {
    if (!next()) setDraft(null);
  };

  const onSave = async () => {
    if (!draft) return;
    if (!draft.amount || draft.amount <= 0) {
      toast.error('Enter an amount');
      return;
    }
    const category = draft.category.trim() || 'Other';
    const payment_method = draft.payment_method.trim() || DEFAULT_PAY[draft.type];
    if (await saveParsedTransaction({ ...draft, category, payment_method })) {
      if (next()) return;
      setDraft(null);
      setTranscript('');
      setPreview(null);
      setSmsText('');
      setForm({ type: 'expense', amount: '', name: '', category: EXPENSE_CATEGORIES[0] });
      onSaved?.();
    }
  };

  const set = (patch: Partial<ParsedTransaction>) => setDraft(d => (d ? { ...d, ...patch } : d));

  return (
    <div className={fixedMode ? 'flex flex-col gap-4' : 'bg-card border border-border rounded-xl p-5 flex flex-col gap-4 shadow-sm'}>
      {todaySpent && (
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold">Add expense</h3>
          <span className="text-xs text-muted-foreground">Today · {todaySpent} spent</span>
        </div>
      )}

      {!draft ? (
        <>
          {!fixedMode && <div role="tablist" className="grid grid-cols-3 gap-2 sm:gap-3">
            {MODES.map(({ id, label, Icon, tone }) => (
              <button
                key={id}
                role="tab"
                aria-selected={mode === id}
                onClick={() => setMode(id)}
                className={`flex flex-col items-center justify-center gap-1.5 rounded-xl py-4 sm:py-5 text-sm font-medium transition-all hover:-translate-y-0.5 ${tone} ${
                  mode === id ? 'ring-2' : 'opacity-80 hover:opacity-100'
                }`}
              >
                <Icon className="h-6 w-6" aria-hidden /> {label}
              </button>
            ))}
          </div>}

          {mode === 'voice' && (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <button
                onClick={toggleVoice}
                disabled={busy}
                aria-label={listening ? 'Stop recording' : 'Start recording'}
                className={`h-20 w-20 rounded-full flex items-center justify-center transition-colors disabled:opacity-50 ${
                  listening ? 'bg-red-500 text-white animate-pulse' : 'bg-primary text-primary-foreground hover:bg-primary/90'
                }`}
              >
                {busy ? <LoaderCircle className="h-7 w-7 animate-spin" /> : listening ? <Square className="h-7 w-7" /> : <Mic className="h-8 w-8" />}
              </button>
              <p className="text-sm text-muted-foreground">
                {busy ? 'Reading your expense…' : listening ? 'Listening… tap to stop' : 'Tap and say what you spent'}
              </p>
              <p className="text-sm italic min-h-5 max-w-md">
                {transcript ? `“${transcript}”` : <span className="text-muted-foreground not-italic">“200 rupees lunch at food court, paid UPI”</span>}
              </p>
            </div>
          )}

          {mode === 'snap' && (
            <div className="flex flex-col gap-3">
              <div className="h-40 border border-dashed border-border rounded-lg flex flex-col items-center justify-center gap-2 text-muted-foreground overflow-hidden">
                {busy ? (
                  <><LoaderCircle className="h-6 w-6 animate-spin" /><span className="text-xs">Reading your receipt…</span></>
                ) : preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview} alt="Receipt preview" className="h-full w-full object-contain" />
                ) : (
                  <><Receipt className="h-7 w-7" /><span className="text-xs">Bill, receipt, or UPI screenshot</span></>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" disabled={busy} onClick={() => cameraRef.current?.click()}><Camera className="h-4 w-4" /> Camera</Button>
                <Button variant="outline" disabled={busy} onClick={() => galleryRef.current?.click()}><ImageIcon className="h-4 w-4" /> Gallery</Button>
              </div>
              <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={onPickImage} />
              <input ref={galleryRef} type="file" accept="image/*" hidden onChange={onPickImage} />
            </div>
          )}

          {mode === 'form' && (
            <form onSubmit={onFormNext} className="flex flex-col gap-3">
              <FlowToggle
                value={form.type}
                onChange={type => setForm(f => ({ ...f, type, category: CATEGORIES[type][0] }))}
              />
              <Input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                placeholder={`${currency} 0`}
                aria-label="Amount"
                value={form.amount}
                onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                className="h-12 text-2xl font-semibold text-center"
                autoFocus
              />
              <Input
                placeholder={form.type === 'income' ? 'From? Salary' : 'What for? Lunch'}
                aria-label="Title"
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              />
              <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Category">
                {CATEGORIES[form.type].map(cat => (
                  <button
                    type="button"
                    key={cat}
                    role="radio"
                    aria-checked={form.category === cat}
                    onClick={() => setForm(f => ({ ...f, category: cat }))}
                    className={`text-xs px-3 py-1 rounded-full border transition-colors ${
                      form.category === cat ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <Button type="submit" className="h-10">Continue</Button>

              <button type="button" onClick={() => setSmsOpen(o => !o)} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 self-start">
                <MessageSquareText className="h-3.5 w-3.5" /> {smsOpen ? 'Hide message paste' : 'Paste a bank SMS instead'}
              </button>
              {smsOpen && (
                <div className="flex flex-col gap-2">
                  <textarea
                    rows={3}
                    aria-label="Bank SMS or transaction message"
                    placeholder="Your a/c XX1234 was debited for Rs 1,500.00 by transfer to Amazon Pay"
                    value={smsText}
                    onChange={e => setSmsText(e.target.value)}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() => (smsText.trim() ? runParse(smsText, 'sms') : toast.error('Paste a message first'))}
                  >
                    {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : 'Read message'}
                  </Button>
                </div>
              )}
            </form>
          )}
        </>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Check and save{total > 1 && ` · ${total - queue.length} of ${total}`}</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground">{SOURCE_LABEL[source]}</span>
          </div>
          <FlowToggle
            value={draft.type}
            onChange={type => set({
              type,
              // keep custom typed values; only swap values that belong to the other flow's preset list
              category: CATEGORIES[draft.type].includes(draft.category) && !CATEGORIES[type].includes(draft.category) ? CATEGORIES[type][0] : draft.category,
              payment_method: PAY_METHODS[draft.type].includes(draft.payment_method) && !PAY_METHODS[type].includes(draft.payment_method) ? DEFAULT_PAY[type] : draft.payment_method,
            })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-muted-foreground">Amount ({currency})</Label>
              <Input type="number" step="0.01" min="0" value={draft.amount || ''} onChange={e => set({ amount: parseFloat(e.target.value) || 0 })} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-muted-foreground">Title</Label>
              <Input value={draft.name} onChange={e => set({ name: e.target.value })} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-muted-foreground">Category</Label>
              <Input list="qa-categories" placeholder="Pick or type" value={draft.category} onChange={e => set({ category: e.target.value })} />
              <datalist id="qa-categories">{CATEGORIES[draft.type].map(c => <option key={c} value={c} />)}</datalist>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-muted-foreground">{draft.type === 'income' ? 'Received via' : 'Paid with'}</Label>
              <Input list="qa-pay-methods" placeholder="Pick or type" value={draft.payment_method} onChange={e => set({ payment_method: e.target.value })} />
              <datalist id="qa-pay-methods">{PAY_METHODS[draft.type].map(p => <option key={p} value={p} />)}</datalist>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-muted-foreground">Date</Label>
              <Input type="date" value={draft.date} onChange={e => set({ date: e.target.value })} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-muted-foreground">{draft.type === 'income' ? 'From' : 'Merchant'}</Label>
              <Input value={draft.merchant} onChange={e => set({ merchant: e.target.value })} />
            </div>
          </div>
          <div className="flex gap-2 mt-1">
            <Button onClick={onSave} className="flex-1 h-10">Save {draft.type === 'income' ? 'income' : 'expense'}</Button>
            <Button variant="outline" onClick={onDiscard} className="h-10 px-5">{queue.length ? 'Skip' : 'Discard'}</Button>
          </div>
        </div>
      )}
    </div>
  );
}
