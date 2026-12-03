import { EXPENSE_CATEGORIES } from '@/components/Expenses/CORE/constants';
import { INCOME_CATEGORIES } from '@/components/Income/CORE/constants';

export interface ParsedTransaction {
  type: 'expense' | 'income';
  name: string;
  amount: number;
  currency: string;
  category: string;
  date: string; // YYYY-MM-DD
  payment_method: string;
  merchant: string;
  notes: string;
}

// imageDataUrl: optional receipt/bill/UPI screenshot (data: URL). Requires OPENAI_API_KEY; no heuristic fallback for images.
// Returns one entry per line item: a bill listing Rent, Water and Electricity gives three, never the total.
// ai: false skips OpenAI and uses the built-in reader (signed-out callers, or over the monthly limit).
export async function parseTransactionMessage(message: string, imageDataUrl?: string, ai = true): Promise<ParsedTransaction[]> {
  const apiKey = ai ? process.env.OPENAI_API_KEY : undefined;
  const currentDate = new Date().toISOString().split('T')[0];

  if (apiKey) {
    try {
      const prompt = `You are an expert financial assistant. Parse the following bank transaction message, SMS text, spoken note, or the attached receipt/bill/payment screenshot into structured JSON.

If it lists several separate charges (e.g. a bill with Rent, Water, Electricity lines), return one transaction per charge with its own amount and category. Do NOT return the Total / Subtotal / Grand total / Amount due row as a transaction; only fall back to the total when no individual charges are shown. A single payment or message is one transaction.

Transaction Message: "${message}"

Output JSON schema: { "transactions": [ <transaction>, ... ] } where each <transaction> is:
{
  "type": "expense" | "income",
  "name": "string (Merchant name or source of income)",
  "amount": number (the transaction amount as a float/integer, no commas),
  "currency": "string (the 3-letter currency code, e.g., USD, INR, EUR, default to INR if not specified and looks like an Indian SMS, or USD)",
  "category": "string (choose from: Food, Grocery, Fuel, Rent, Electricity, Water, Internet, Shopping, Entertainment, Healthcare, Travel, Education, Gifts, Investment, Miscellaneous for expense; or Salary, Freelancing, Rental Income, Interest, Dividends, Business Income, Bonus, Other Income for income)",
  "date": "string (date of transaction in YYYY-MM-DD format, default to current local date if not specified. Current date: ${currentDate})",
  "payment_method": "string (choose from: UPI, Credit Card, Debit Card, Bank Transfer, Cash, Other)",
  "merchant": "string (Merchant or Payee, same as name)",
  "notes": "string (a brief description, e.g., 'Parsed from message')"
}

Output strictly valid JSON. Do not include any markdown wrappers or text outside the JSON.`;

      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{
            role: 'user',
            content: imageDataUrl
              ? [{ type: 'text', text: prompt }, { type: 'image_url', image_url: { url: imageDataUrl } }]
              : prompt
          }],
          temperature: 0.1,
          response_format: { type: 'json_object' }
        })
      });

      if (res.ok) {
        const json = await res.json();
        const contentStr = json.choices[0].message.content.trim();
        const parsed = JSON.parse(contentStr);
        const list: Record<string, string>[] = Array.isArray(parsed.transactions) ? parsed.transactions : [parsed];
        const items = list.map((content): ParsedTransaction => ({
          type: content.type === 'income' ? 'income' : 'expense',
          name: content.name || 'Unknown',
          amount: parseFloat(content.amount) || 0,
          currency: content.currency || 'INR',
          category: content.category || (content.type === 'income' ? 'Other Income' : 'Miscellaneous'),
          date: content.date || currentDate,
          payment_method: content.payment_method || 'Other',
          merchant: content.merchant || content.name || 'Unknown',
          notes: content.notes || 'Parsed via AI'
        }));
        if (items.length) return items;
      }
      // e.g. 429 "no credits remaining" or 401 bad key: log why, then fall back below.
      const err = await res.json().catch(() => null);
      console.warn(`OpenAI parsing failed (${res.status}): ${err?.error?.message ?? 'unknown error'}`);
    } catch (e) {
      console.warn('OpenAI parsing failed, using intelligent heuristic fallback', e);
    }
  }

  if (imageDataUrl) {
    throw new Error(apiKey ? 'Could not read that image. Try a clearer photo.' : 'Snapshot needs OPENAI_API_KEY set on the server.');
  }

  // Fallback Heuristic parsing
  return [parseHeuristically(message, currentDate)];
}

function parseHeuristically(message: string, currentDate: string): ParsedTransaction {
  const msgLower = message.toLowerCase();

  // 1. Determine Type
  let type: 'expense' | 'income' = 'expense';
  const creditWords = [
    // bank SMS wording
    'credited', 'received', 'deposited', 'added', 'refund', 'cashback', 'salary of', 'salary credited',
    // everyday spoken wording (voice notes)
    'salary', 'stipend', 'bonus', 'earned', 'income from', 'income of', 'got paid', 'got my salary', 'got salary',
    'got money', 'got back', 'paid me', 'sent me', 'gave me', 'transferred to me', 'returned my', ' mila', ' mili',
  ];
  const debitWords = ['debited', 'spent', 'paid', 'charged', 'sent', 'withdrawn', 'declined', 'txn of'];

  let creditIndex = -1;
  let debitIndex = -1;

  for (const word of creditWords) {
    const idx = msgLower.indexOf(word);
    if (idx !== -1 && (creditIndex === -1 || idx < creditIndex)) {
      creditIndex = idx;
    }
  }

  for (const word of debitWords) {
    const idx = msgLower.indexOf(word);
    if (idx !== -1 && (debitIndex === -1 || idx < debitIndex)) {
      debitIndex = idx;
    }
  }

  // Ties go to money in: "paid me" / "sent me" start where "paid" / "sent" do.
  if (creditIndex !== -1 && (debitIndex === -1 || creditIndex <= debitIndex)) {
    type = 'income';
  }

  // 2. Extract Amount
  let amount = 0;
  // Match patterns like Rs. 500, Rs 500, INR 500, USD 500, $500, 500.00
  const amountRegex = /(?:rs\.?|inr|usd|eur|gbp|a\/c|amt|val|sum|\$|€|£)\s*([\d,]+(?:\.\d{1,2})?)/i;
  const matchAmount = message.match(amountRegex);
  if (matchAmount) {
    amount = parseFloat(matchAmount[1].replace(/,/g, ''));
  } else {
    // Direct match for any floating/integer number if no currency word was found
    const genericAmountRegex = /\b\d+(?:\.\d{2})?\b/;
    const genericMatch = message.match(genericAmountRegex);
    if (genericMatch) {
      amount = parseFloat(genericMatch[0]);
    }
  }

  // 3. Currency detection
  let currency = 'INR';
  if (msgLower.includes('rs') || msgLower.includes('inr') || msgLower.includes('icici') || msgLower.includes('upi') || msgLower.includes('hdfc') || msgLower.includes('sbi')) {
    currency = 'INR';
  } else if (msgLower.includes('$') || msgLower.includes('usd')) {
    currency = 'USD';
  } else if (msgLower.includes('€') || msgLower.includes('eur')) {
    currency = 'EUR';
  } else if (msgLower.includes('£') || msgLower.includes('gbp')) {
    currency = 'GBP';
  }

  // 4. Extract Merchant/Source
  let merchant = 'Unknown';
  // Try to find merchant name following 'at', 'to', 'transfer to', 'vpa', 'info:'
  const merchantPatterns = [
    /spent\s+at\s+([a-zA-Z0-9\s\.\-\*&]+?)(?:\s+on|\s+using|\s+card|\s+ref|\s+vpa|\s+via|\s+avl|\s+bal|\b)/i,
    /transaction\s+at\s+([a-zA-Z0-9\s\.\-\*&]+?)(?:\s+on|\s+using|\s+card|\s+ref|\s+vpa|\s+via|\s+avl|\s+bal|\b)/i,
    /debited\s+for\s+.*?\s+to\s+([a-zA-Z0-9\s\.\-\*&]+?)(?:\s+on|\s+using|\s+card|\s+ref|\s+vpa|\s+via|\s+avl|\s+bal|\b)/i,
    /transfer\s+to\s+([a-zA-Z0-9\s\.\-\*&]+?)(?:\s+info|\s+on|\s+ref|\s+vpa|\s+via|\b)/i,
    /sent\s+to\s+([a-zA-Z0-9\s\.\-\*&]+?)(?:\s+on|\s+ref|\s+vpa|\s+via|\b)/i,
    /paid\s+to\s+([a-zA-Z0-9\s\.\-\*&]+?)(?:\s+on|\s+ref|\s+vpa|\s+via|\b)/i,
    /info:\s*([a-zA-Z0-9\s\.\-\*&]+?)(?:\s+on|\s+ref|\s+vpa|\s+via|\b)/i,
    /credited\s+by\s+([a-zA-Z0-9\s\.\-\*&]+?)(?:\s+on|\s+ref|\s+vpa|\s+via|\b)/i,
    /from\s+([a-zA-Z0-9\s\.\-\*&]+?)(?:\s+on|\s+ref|\s+vpa|\s+via|\b)/i
  ];

  for (const pattern of merchantPatterns) {
    const match = message.match(pattern);
    if (match && match[1]) {
      const candidate = match[1].trim();
      if (candidate.length > 2 && !['ref', 'vpa', 'card', 'upi', 'on', 'via'].includes(candidate.toLowerCase())) {
        merchant = candidate;
        break;
      }
    }
  }

  // If credit and no merchant found, try to look for sender info
  if (merchant === 'Unknown' && type === 'income') {
    if (msgLower.includes('salary')) {
      merchant = 'Salary Employer';
    } else {
      merchant = 'External Sender';
    }
  }

  // Clean merchant name if it contains bank abbreviations
  if (merchant.toLowerCase().startsWith('upi-')) {
    merchant = merchant.substring(4);
  }

  // 5. Payment Method
  let payment_method = 'Other';
  if (msgLower.includes('upi') || msgLower.includes('gpay') || msgLower.includes('phonepe') || msgLower.includes('paytm')) {
    payment_method = 'UPI';
  } else if (msgLower.includes('credit card') || msgLower.includes('ccard') || msgLower.includes('c-card')) {
    payment_method = 'Credit Card';
  } else if (msgLower.includes('debit card') || msgLower.includes('dcard') || msgLower.includes('d-card') || msgLower.includes('card ending')) {
    payment_method = 'Debit Card';
  } else if (msgLower.includes('netbanking') || msgLower.includes('a/c') || msgLower.includes('account') || msgLower.includes('transfer') || msgLower.includes('imps') || msgLower.includes('neft')) {
    payment_method = 'Bank Transfer';
  } else if (msgLower.includes('cash')) {
    payment_method = 'Cash';
  }

  // 6. Category mapping
  let category = type === 'income' ? 'Other Income' : 'Miscellaneous';
  const categoryKeywords: { [key: string]: string[] } = {
    // Expense Categories
    Food: ['swiggy', 'zomato', 'starbucks', 'mcdonald', 'kfc', 'domino', 'restaurant', 'cafe', 'food', 'dining', 'bakery', 'pizza', 'burger'],
    Grocery: ['grocery', 'supermarket', 'mart', 'zepto', 'blinkit', 'instamart', 'bigbasket', 'milk', 'vegetables', 'dairy', 'reliance fresh', 'dmart'],
    Fuel: ['petrol', 'diesel', 'fuel', 'shell', 'hpcl', 'bpcl', 'iocl', 'cng', 'station'],
    Rent: ['rent', 'landlord', 'house rent', 'accommodation'],
    Electricity: ['electricity', 'electricity bill', 'power', 'bescom', 'bses'],
    Water: ['water bill', 'water', 'tanker'],
    Internet: ['internet', 'wifi', 'broadband', 'jiofiber', 'airtel fiber'],
    Shopping: ['amazon', 'flipkart', 'myntra', 'shopping', 'zara', 'h&m', 'ajio', 'clothing', 'shoes', 'apparel', 'retail'],
    Entertainment: ['netflix', 'spotify', 'chatgpt', 'youtube', 'movie', 'cinema', 'bookmyshow', 'hotstar', 'prime video', 'disney', 'game', 'gaming'],
    Healthcare: ['hospital', 'pharmacy', 'medical', 'medicine', 'doctor', 'clinic', 'dentist', 'lab'],
    Travel: ['uber', 'ola', 'taxi', 'metro', 'irctc', 'railway', 'flight', 'bus', 'cab', 'makemytrip', 'indigo', 'ticket'],
    Education: ['school', 'college', 'tuition', 'course', 'udemy', 'coursera', 'book', 'stationery'],
    Gifts: ['gift', 'present', 'flowers', 'anniversary'],
    Investment: ['investment', 'stocks', 'mutual fund', 'zerodha', 'groww', 'indmoney', 'gold', 'crypto', 'coinswitch', 'wazirx', 'fixed deposit'],
    
    // Income Categories
    Salary: ['salary', 'wages', 'stipend', 'payroll', 'acme corp', 'tcs', 'infosys', 'wipro', 'hcl'],
    Freelancing: ['freelance', 'freelancing', 'upwork', 'fiverr', 'consulting', 'contract'],
    'Rental Income': ['rental income', 'house rent received', 'tenant'],
    Interest: ['interest', 'fd interest', 'saving interest'],
    Dividends: ['dividend', 'dividends'],
    'Business Income': ['business income', 'sales', 'revenue', 'invoice payment'],
    Bonus: ['bonus', 'incentive']
  };

  let matched = false;
  const merchantLower = merchant.toLowerCase();
  
  for (const cat of Object.keys(categoryKeywords)) {
    const keywords = categoryKeywords[cat];
    for (const kw of keywords) {
      if (merchantLower.includes(kw) || msgLower.includes(kw)) {
        category = cat;
        matched = true;
        break;
      }
    }
    if (matched) break;
  }

  // Ensure category matches list of permitted options
  const isExpenseCat = EXPENSE_CATEGORIES.includes(category);
  const isIncomeCat = INCOME_CATEGORIES.includes(category);
  
  if (type === 'income' && !isIncomeCat) {
    category = 'Other Income';
  } else if (type === 'expense' && !isExpenseCat) {
    category = 'Miscellaneous';
  }

  // 7. Date Detection
  let date = currentDate;
  // Patterns: DD-MM-YYYY, DD/MM/YYYY, DD-MM-YY, DD-MMM-YYYY
  const datePatterns = [
    /\b(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})\b/, // 20-08-2026
    /\b(\d{1,2})[-\/](\d{1,2})[-\/](\d{2})\b/, // 20-08-26
    /\b(\d{1,2})[-/\s]([a-zA-Z]{3})[-/\s](\d{4})\b/, // 20-Aug-2026 or 20 Aug 2026
    /\b(\d{1,2})[-/\s]([a-zA-Z]{3})[-/\s](\d{2})\b/ // 20-Aug-26
  ];

  for (const pattern of datePatterns) {
    const match = message.match(pattern);
    if (match) {
      try {
        let day = parseInt(match[1]);
        let monthStr = match[2];
        let yearStr = match[3];

        let month = 0;
        if (isNaN(parseInt(monthStr))) {
          // Month is letters, e.g. "Aug"
          const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
          const mIdx = months.indexOf(monthStr.toLowerCase().substring(0, 3));
          month = mIdx !== -1 ? mIdx + 1 : 1;
        } else {
          month = parseInt(monthStr);
        }

        let year = parseInt(yearStr);
        if (year < 100) {
          year += 2000; // Assume 20xx for 2-digit years
        }

        // Format: YYYY-MM-DD
        const mm = month < 10 ? `0${month}` : `${month}`;
        const dd = day < 10 ? `0${day}` : `${day}`;
        date = `${year}-${mm}-${dd}`;
        break;
      } catch (err) {
        // Fallback to today's date if parsing fails
      }
    }
  }

  return {
    type,
    name: merchant === 'Unknown' ? (type === 'income' ? 'Income Transaction' : 'Expense Transaction') : merchant,
    amount,
    currency,
    category,
    date,
    payment_method,
    merchant: merchant === 'Unknown' ? '' : merchant,
    notes: `Heuristically parsed from message: "${message.substring(0, 40)}${message.length > 40 ? '...' : ''}"`
  };
}
