// Checks that spoken phrases are read as money in / money out by the parser.
// Needs the dev server running (npm run dev) and no OPENAI_API_KEY, so the built-in reader is used.
// Usage: node scripts/check-voice-parser.mjs [http://localhost:3000]
const base = process.argv[2] || 'http://localhost:3000';

const cases = [
  ['Received 5000 from Rahul', 'income'],
  ['Got my salary 50000', 'income'],
  ['Salary 50000', 'income'],
  ['Rahul paid me 2000', 'income'],
  ['Mom sent me 1000 on UPI', 'income'],
  ['Earned 3000 from freelancing', 'income'],
  ['Got back 500 refund from Amazon', 'income'],
  ['Papa se 2000 mila', 'income'],
  ['200 rupees lunch at food court, paid UPI', 'expense'],
  ['Paid salary to maid 5000', 'expense'],
  ['Spent 450 on Swiggy', 'expense'],
  ['Petrol 1040 by card', 'expense'],
];

let failed = 0;
for (const [message, want] of cases) {
  const res = await fetch(`${base}/api/parse-transaction`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });
  const { data } = await res.json();
  const ok = data?.type === want;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${want.padEnd(7)} got ${String(data?.type).padEnd(7)} ₹${data?.amount}  ${data?.category}  "${message}"`);
}
console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
