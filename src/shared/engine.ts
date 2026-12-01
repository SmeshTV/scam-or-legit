import type { Signal } from './cases';

type Pattern = {
  label: string;
  weight: number;
  test: RegExp;
};

// Heuristics for community-submitted messages. Everything here is a wording or
// link-shape pattern, no real brands, and it only ever produces an explanation
// list plus a suggested verdict for the moderator to confirm.
const scamPatterns: Pattern[] = [
  {
    label: 'Requests a one-time code from SMS or an app',
    weight: 45,
    test: /\b(otp|one[- ]?time|verification code|code (from|in) (the )?(sms|message)|2fa code)\b/i,
  },
  {
    label: 'Asks for card, IBAN or password details',
    weight: 40,
    test: /\b(cvv|cvc|card number|full card|iban|password|seed phrase|12 words|recovery phrase)\b/i,
  },
  {
    label: 'Move money to a "safe" or "verification" account',
    weight: 45,
    test: /\b(safe account|security account|protect(ing)? your (funds|money)|temporary account|verification (account|balance))\b/i,
  },
  {
    label: 'Pay a small fee to unlock something',
    weight: 30,
    test: /\b(customs|release|redelivery|delivery|tax|clearance|activation|service) (fee|payment|charge)\b/i,
  },
  {
    label: 'Deadline measured in hours',
    weight: 20,
    test: /\b(within|in) (the next )?\d{1,3} ?(minutes|hours|min|hrs)\b|\b(before (midnight|tonight|today))\b|\b(24|48)[- ]hour\b/i,
  },
  {
    label: 'Threat of loss: blocked, suspended, deleted, closed',
    weight: 20,
    test: /\b(blocked|suspended|locked|frozen|deactivated|deleted|closed|terminated|will expire)\b/i,
  },
  {
    label: 'Remote access or screen sharing requested',
    weight: 40,
    test: /\b(teamviewer|anydesk|rustdesk|screen share|remote (access|desktop)|install (this|the) app)\b/i,
  },
  {
    label: 'Money promised for nothing: job, payout, refund, prize',
    weight: 25,
    test: /\b(you (have|won)|congratul|payout|refund|bonus (points|money)|earn \$?\d+|\$\d+ (per|a) (day|week)|no experience)\b/i,
  },
  {
    label: 'Pay to receive money, deposit first',
    weight: 40,
    test: /\b(deposit (first|of)|send (a )?(small )?(amount|fee|tax)|reserve (your|a) (slot|kit)|processing fee)\b/i,
  },
  {
    label: 'Link shortener or lookalike domain',
    weight: 25,
    test: /\b(bit\.ly|tinyurl|cutt\.ly|is\.gd|rb\.gy|s\.ddg|t\.co|shorturl)\b|https?:\/\/\d{1,3}(\.\d{1,3}){3}|\b[a-z0-9-]*(bank|pay|secure|verify|support)[a-z0-9-]*\.(top|xyz|shop|online|click|icu|live|buzz|cyou|sbs)\b/i,
  },
  {
    label: 'Asks to keep it secret or skip normal checks',
    weight: 25,
    test: /\b(do not (tell|share|call)|don'?t tell|keep (this|it) (secret|private)|skip (the )?(verification|check)|reply here only)\b/i,
  },
  {
    label: 'Unsolicited contact from "support" or "security"',
    weight: 20,
    test: /\b(support|security|fraud|compliance)\s?(desk|team|department|office)\b/i,
  },
  {
    label: 'Payment moved off the platform that protects you',
    weight: 30,
    test: /\b(transfer (to|via) (this|my) (card|account)|pay (me )?directly|outside (the )?(app|platform)|wire (to|me))\b/i,
  },
];

const legitPatterns: Pattern[] = [
  {
    label: 'Asks for nothing: no code, no payment, no link',
    weight: -35,
    test: /^(?:(?!code|password|fee|pay|transfer|click|http|iban|cvv).){40,}$/is,
  },
  {
    label: 'Points to a dashboard or app you open yourself',
    weight: -25,
    test: /\b(sign in (to|in your)|your (dashboard|account|portal)|open the app|in the app)\b/i,
  },
  {
    label: 'Says ignoring it is fine',
    weight: -25,
    test: /\b(if (this was|it was) not you|no action (is )?needed|you can ignore|otherwise disregard)\b/i,
  },
  {
    label: 'Routine service message about a real order or appointment',
    weight: -20,
    test: /\b(your order|shipment|delivery (is|has)|appointment|invoice|receipt|subscription renewal)\b/i,
  },
  {
    label: 'Amount matches something you already chose',
    weight: -15,
    test: /\b(plan|monthly|annual|seat|per month)\b.{0,40}\$?\d{1,4}([.,]\d{2})?\b/i,
  },
];

export type Analysis = {
  signals: Signal[];
  score: number;
  suggested: 'scam' | 'legit';
};

export const analyze = (text: string): Analysis => {
  const signals: Signal[] = [];

  for (const pattern of scamPatterns) {
    if (pattern.test.test(text)) {
      signals.push({ label: pattern.label, weight: pattern.weight });
    }
  }
  for (const pattern of legitPatterns) {
    if (pattern.test.test(text)) {
      signals.push({ label: pattern.label, weight: pattern.weight });
    }
  }

  if (signals.length === 0) {
    signals.push({ label: 'No strong pattern found, read it line by line', weight: 0 });
  }

  const score = signals.reduce((total, signal) => total + signal.weight, 0);
  return {
    signals: signals.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)),
    score,
    suggested: score >= 30 ? 'scam' : 'legit',
  };
};

export const tipsFor = (suggested: 'scam' | 'legit'): string =>
  suggested === 'scam'
    ? 'Verify through the app or the number you already have, never through the message.'
    : 'Nothing in it asks for money or codes, that is what boring and normal looks like.';
