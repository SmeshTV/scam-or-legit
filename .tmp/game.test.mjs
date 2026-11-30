// test/game.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";

// src/shared/cases.ts
var cases = [
  {
    id: "c01",
    channel: "Text",
    sender: "+1 (628) 555-0144",
    body: "Northbank Fraud Desk: your card ended 4417 was declined in Tashkent. Reply STOP to cancel or call us back on this number and confirm the 4-digit code we just texted you.",
    verdict: "scam",
    difficulty: 1,
    signals: [
      { label: "Asks you to read back a one-time code", weight: 45 },
      { label: "Unsolicited fraud claim about a card", weight: 25 },
      { label: "Callback number comes from the same text", weight: 20 },
      { label: "Urgency with a foreign transaction", weight: 10 }
    ],
    tip: "A bank already knows your card. It never needs the code it just sent you."
  },
  {
    id: "c02",
    channel: "Email",
    sender: "no-reply@parcelwise.example",
    subject: "Parcel 8842 held: customs fee 2.40",
    body: "Your parcel is waiting at the border. Pay the 2.40 release fee within 24 hours or the package returns to sender. Track: parcelwise.example/track/8842",
    verdict: "scam",
    difficulty: 2,
    signals: [
      { label: "Tiny fee designed to catch careless cards", weight: 30 },
      { label: "Deadline measured in hours", weight: 25 },
      { label: "Domain does not match the courier you ordered from", weight: 25 },
      { label: "Link instead of checking the app yourself", weight: 15 }
    ],
    tip: "Open the shop or courier app yourself and look at the order there."
  },
  {
    id: "c03",
    channel: "Chat",
    sender: "kdb_support_official",
    body: "Hi! You won the weekly creator payout on our platform. Fill this form with your bank IBAN and the SMS code and the money lands today, no fees.",
    verdict: "scam",
    difficulty: 1,
    signals: [
      { label: "You never entered anything", weight: 30 },
      { label: "Asks IBAN plus SMS code together", weight: 40 },
      { label: "Promises same-day money", weight: 15 },
      { label: "Handle built from a support word", weight: 15 }
    ],
    tip: "Payouts go to the balance you already have, never to a form."
  },
  {
    id: "c04",
    channel: "Email",
    sender: "receipts@ledgerly.example",
    subject: "Your invoice for November",
    body: "Attached is your monthly invoice for the Ledgerly workspace, 29.00. Auto-debit runs on the 5th. Billing settings: ledgerly.example/billing",
    verdict: "legit",
    difficulty: 2,
    signals: [
      { label: "Domain matches the product you pay for", weight: -30 },
      { label: "No request for codes or card digits", weight: -30 },
      { label: "Amount matches a plan you chose", weight: -20 },
      { label: "No countdown pressure", weight: -15 }
    ],
    tip: "Routine billing that asks nothing from you is the boring, normal kind."
  },
  {
    id: "c05",
    channel: "Call",
    sender: 'Caller ID: "Security Office"',
    body: "The caller says they are from the payment security office and that your account is being emptied by a courier. They ask you to install a remote access app so they can freeze it for you.",
    verdict: "scam",
    difficulty: 1,
    signals: [
      { label: "Remote access app requested", weight: 45 },
      { label: "They picked the call and the topic", weight: 20 },
      { label: "Fear about money moving right now", weight: 20 },
      { label: "Caller ID can be typed by anyone", weight: 10 }
    ],
    tip: "Hang up, then call the number printed on your own card."
  },
  {
    id: "c06",
    channel: "Chat",
    sender: "mate_ermek",
    body: "Bro your stream clip went to our class group, everyone is laughing. Also can you lend me 4000 for a taxi, my card is frozen till Monday, I will send it back tonight.",
    verdict: "scam",
    difficulty: 2,
    signals: [
      { label: "Money request with a deadline excuse", weight: 35 },
      { label: "Hook built around something of yours", weight: 20 },
      { label: "Account may be cloned from your friends list", weight: 25 },
      { label: "Promise to repay immediately", weight: 15 }
    ],
    tip: "Call the friend on a number you already have before sending anything."
  },
  {
    id: "c07",
    channel: "Text",
    sender: "+1 (415) 555-0192",
    body: "Your driver licence file needs one photo of the back side to stay active. Send here or the file closes on Friday.",
    verdict: "scam",
    difficulty: 2,
    signals: [
      { label: "Asks for document photos by text", weight: 35 },
      { label: "Government process moved to a phone number", weight: 30 },
      { label: "Friday deadline", weight: 20 },
      { label: "No case number you can verify", weight: 15 }
    ],
    tip: "Agencies tell you where to go, they do not collect documents over SMS."
  },
  {
    id: "c08",
    channel: "Email",
    sender: "security@stackshift.example",
    subject: "New sign-in from Almaty",
    body: "We noticed a new device signing into your Stackshift account on 29 Nov at 07:12. If this was not you, change your password here: stackshift.example/security. This link expires in 24 hours.",
    verdict: "legit",
    difficulty: 2,
    signals: [
      { label: "Explains an event without asking for a code", weight: -30 },
      { label: "Link goes to the same domain you use", weight: -25 },
      { label: "Offers a safe default: ignore if it was you", weight: -20 },
      { label: "Ordinary expiry window, not a threat", weight: -10 }
    ],
    tip: "Even real notices should be opened by typing the site yourself."
  },
  {
    id: "c09",
    channel: "Comment",
    sender: "growth_guy_247",
    body: "Saw your post. I run a side income channel, 300 a week from your phone, no experience. DM me the word READY and I will show the method.",
    verdict: "scam",
    difficulty: 1,
    signals: [
      { label: "Income promised with no skill", weight: 35 },
      { label: "Moves you into private chat", weight: 25 },
      { label: "Scripted trigger word", weight: 20 },
      { label: "Comment found you, not the reverse", weight: 15 }
    ],
    tip: "If the method pays, they sell it quietly, not in replies."
  },
  {
    id: "c10",
    channel: "Text",
    sender: "+7 (7xx) 555-0110",
    body: "Clinic Nokha: your lab results are ready, the nurse will call between 12 and 14. Reply 1 to confirm.",
    verdict: "legit",
    difficulty: 2,
    signals: [
      { label: "You have an appointment with them", weight: -30 },
      { label: "Nothing sensitive requested", weight: -25 },
      { label: "Reply confirms a call, no payment", weight: -20 },
      { label: "No fear language at all", weight: -15 }
    ],
    tip: "Routine service messages ask for time, not money or codes."
  },
  {
    id: "c11",
    channel: "Chat",
    sender: "hr_vacancy_kz",
    body: "Remote packaging job, 2 hours a day, we send materials. Small deposit of 900 to reserve your kit, refunded with your first salary.",
    verdict: "scam",
    difficulty: 1,
    signals: [
      { label: "You pay before you earn", weight: 45 },
      { label: "Refund promise", weight: 25 },
      { label: "Easy work, high pay framing", weight: 15 },
      { label: "No company you can look up", weight: 15 }
    ],
    tip: "Real employers pay you. Any deposit is the actual product."
  },
  {
    id: "c12",
    channel: "Email",
    sender: "billing@hostmarket.example",
    subject: "Payment failed for your hosting",
    body: "Your card was declined for the plan renewal of 7.99. Update the card in your dashboard so the site stays online: hostmarket.example/dash/billing",
    verdict: "legit",
    difficulty: 3,
    signals: [
      { label: "Asks you to edit the dashboard, not send card data", weight: -35 },
      { label: "Amount matches a plan you own", weight: -25 },
      { label: "Domain is the service you already pay", weight: -25 },
      { label: "Failure is on their side and stated plainly", weight: -10 }
    ],
    tip: "Declined-card notices that never ask for the card number are usually honest."
  },
  {
    id: "c13",
    channel: "Text",
    sender: "+1 (206) 555-0173",
    body: "Package delivery: address incomplete, pay 1.19 redelivery fee here bit.ly/3xKq2 to keep the parcel moving tonight.",
    verdict: "scam",
    difficulty: 2,
    signals: [
      { label: "Link shortener hiding the destination", weight: 35 },
      { label: "Micro payment to card", weight: 25 },
      { label: "Same evening deadline", weight: 20 },
      { label: "No waybill you recognise", weight: 15 }
    ],
    tip: "Short links are a wrapper. Long-press to see where it really goes."
  },
  {
    id: "c14",
    channel: "Chat",
    sender: "vault_support_bot",
    body: "Verification needed to keep your wallet active. Enter your 12 words into this form, it is only for our system check.",
    verdict: "scam",
    difficulty: 1,
    signals: [
      { label: "Requests the recovery phrase", weight: 50 },
      { label: "Calls it a verification step", weight: 25 },
      { label: "Threatens account going inactive", weight: 15 },
      { label: "No support team ever needs those words", weight: 10 }
    ],
    tip: "Seed phrases are the money itself. Nothing legitimate asks for them."
  },
  {
    id: "c15",
    channel: "Comment",
    sender: "moderator_team_kz",
    body: "Your post breaks rule 4. Appeal here within 2 hours or the account is removed: tinyurl appeal form.",
    verdict: "scam",
    difficulty: 2,
    signals: [
      { label: "Moderation done by comment instead of tools", weight: 30 },
      { label: "Two hour threat", weight: 30 },
      { label: "Off-platform shortened link", weight: 25 },
      { label: "Account name borrows an official word", weight: 15 }
    ],
    tip: "Real moderation notices appear inside the platform you were banned on."
  },
  {
    id: "c16",
    channel: "Email",
    sender: "news@buildweekly.example",
    subject: "This week in shipping: 6 articles",
    body: "Your weekly digest from Build Weekly. Read in browser or manage preferences: buildweekly.example/newsletter",
    verdict: "legit",
    difficulty: 2,
    signals: [
      { label: "You subscribed to this list", weight: -35 },
      { label: "One-click unsubscribe present", weight: -30 },
      { label: "Asks nothing, sells nothing", weight: -20 },
      { label: "No deadline or threat", weight: -10 }
    ],
    tip: "Newsletters are boring on purpose. The fear is the tell."
  },
  {
    id: "c17",
    channel: "Text",
    sender: "+1 (312) 555-0166",
    body: "Tax authority refund pending 41 200. Provide IBAN and the code from this message to receive it before month end.",
    verdict: "scam",
    difficulty: 1,
    signals: [
      { label: "Refund needs your code", weight: 45 },
      { label: "Government refund out of nowhere", weight: 25 },
      { label: "Month end pressure", weight: 15 },
      { label: "Agency never refunds over SMS", weight: 15 }
    ],
    tip: "Refunds arrive to the account they already hold on file."
  },
  {
    id: "c18",
    channel: "Call",
    sender: 'Caller ID: "Fellow student, dorm office"',
    body: "Someone calls your group chat number saying water pipes in the dorm are being replaced and asks everyone to confirm their room number and the SMS code to register.",
    verdict: "scam",
    difficulty: 2,
    signals: [
      { label: "Collection through a chat call", weight: 25 },
      { label: "Wants the SMS code", weight: 40 },
      { label: "Plausible errand as cover", weight: 20 },
      { label: "No written notice anywhere", weight: 10 }
    ],
    tip: "Facilities problems come as posted notices, not as a code request."
  },
  {
    id: "c19",
    channel: "Chat",
    sender: "dev_jobs_remote",
    body: "Junior React role, paid trial task of 4 hours, we need your GitHub and the login token for our repo bot. Start tomorrow.",
    verdict: "scam",
    difficulty: 3,
    signals: [
      { label: "Asks for an access token", weight: 40 },
      { label: "Trial before any contract", weight: 20 },
      { label: "No company page or interview", weight: 20 },
      { label: "Instant start date", weight: 15 }
    ],
    tip: "Employers give you access. They never take yours."
  },
  {
    id: "c20",
    channel: "Email",
    sender: "support@ledgerly.example",
    subject: "Re: invoice question",
    body: "Thanks for writing in. I checked the plan and the 29.00 covers five seats until December. Anything else you want adjusted? Reply here and we will sort it.",
    verdict: "legit",
    difficulty: 3,
    signals: [
      { label: "Thread continues a conversation you started", weight: -40 },
      { label: "Named support person, no links", weight: -25 },
      { label: "Nothing asked except a reply", weight: -20 },
      { label: "Consistent with your own account", weight: -10 }
    ],
    tip: "Real support answers the question you actually asked."
  },
  {
    id: "c21",
    channel: "Text",
    sender: "+1 (646) 555-0181",
    body: "We are deleting duplicate accounts today. Confirm your login and the 6 digit code to keep your profile and 1200 bonus points.",
    verdict: "scam",
    difficulty: 1,
    signals: [
      { label: "Login plus code in one go", weight: 45 },
      { label: "Deletion threat with a deadline", weight: 25 },
      { label: "Bonus points bait", weight: 15 },
      { label: "Service you use does not text like this", weight: 15 }
    ],
    tip: "Account cleanups happen in settings, not in a text reply."
  },
  {
    id: "c22",
    channel: "Chat",
    sender: "trading_mentor_live",
    body: "Free signal group, 12 members made 800 last week. Send 50 to activate your slot, next call in 20 minutes.",
    verdict: "scam",
    difficulty: 1,
    signals: [
      { label: "Pay to join a free group", weight: 40 },
      { label: "Unsourced profit numbers", weight: 25 },
      { label: "Twenty minute window", weight: 20 },
      { label: "Guaranteed tone about markets", weight: 15 }
    ],
    tip: "Guarantees are the tell. Nobody can promise a market."
  },
  {
    id: "c23",
    channel: "Email",
    sender: "alerts@stackshift.example",
    subject: "Your storage is 95% full",
    body: "Stackshift storage for team Ledger is at 95%. Manage files or add storage in your dashboard: stackshift.example/dash/storage",
    verdict: "legit",
    difficulty: 3,
    signals: [
      { label: "Action stays inside the product", weight: -30 },
      { label: "Names a team you belong to", weight: -25 },
      { label: "No payment demand in the message", weight: -25 },
      { label: "No punishment if you ignore it", weight: -10 }
    ],
    tip: "A quota notice tells you a fact. A scam tells you a deadline."
  },
  {
    id: "c24",
    channel: "Text",
    sender: "+1 (702) 555-0138",
    body: "Your relative is at our clinic and needs urgent transfer of 60 for the procedure. They gave us this number. Do not call them, they cannot speak now.",
    verdict: "scam",
    difficulty: 2,
    signals: [
      { label: "Blocks you from verifying by phone", weight: 45 },
      { label: "Money for a stranger with urgency", weight: 25 },
      { label: "Emotional story as the whole proof", weight: 20 },
      { label: "Number arrived unsolicited", weight: 10 }
    ],
    tip: "Call your relative directly. Any answer other than that is the scam."
  },
  {
    id: "c25",
    channel: "Chat",
    sender: "marketplace_seller_92",
    body: "Item is yours. Pay here on this page I made for you, it is faster than the platform checkout and I can ship today.",
    verdict: "scam",
    difficulty: 2,
    signals: [
      { label: "Pulls you off protected checkout", weight: 45 },
      { label: "Custom payment page", weight: 25 },
      { label: "Speed offered as the reason", weight: 20 },
      { label: "Loses your buyer dispute rights", weight: 10 }
    ],
    tip: "Leaving the platform checkout is how buyer protection disappears."
  },
  {
    id: "c26",
    channel: "Comment",
    sender: "study_helper_04",
    body: "I made a spreadsheet of all past practice tests, it is in the pinned sheet of our course group. Ask the curator for access, no link here.",
    verdict: "legit",
    difficulty: 3,
    signals: [
      { label: "Refuses to paste a link", weight: -35 },
      { label: "Points to a channel you are already in", weight: -25 },
      { label: "Involves a person you can check", weight: -25 },
      { label: "No money and no urgency", weight: -10 }
    ],
    tip: "The safest link is the one you never click."
  },
  {
    id: "c27",
    channel: "Email",
    sender: "it-desk@campus-services.example",
    subject: "Password reset request",
    body: "If you did not request a password reset, no action is needed. Otherwise use the reset page in your student portal.",
    verdict: "legit",
    difficulty: 2,
    signals: [
      { label: "Says ignoring it is fine", weight: -35 },
      { label: "No attachment and no form", weight: -25 },
      { label: "Points to a portal you navigate yourself", weight: -25 },
      { label: "Reports an event you can verify", weight: -10 }
    ],
    tip: "Security notices that tell you to do nothing are the good kind."
  },
  {
    id: "c28",
    channel: "Text",
    sender: "+1 (917) 555-0125",
    body: "Last step for your payout: we need a 15% tax transfer first, then the full amount releases today.",
    verdict: "scam",
    difficulty: 1,
    signals: [
      { label: "Pay to get paid", weight: 50 },
      { label: "Tax taken as a percentage", weight: 20 },
      { label: "Same-day release promise", weight: 15 },
      { label: "Real tax is withheld, not wired", weight: 15 }
    ],
    tip: "Taxes are subtracted from what you receive, never sent ahead."
  },
  {
    id: "c29",
    channel: "Chat",
    sender: "friend_from_gym",
    body: "Sending you the video of your lift, it is 400 MB so I put it on my drive. Install this file to unpack it.",
    verdict: "scam",
    difficulty: 2,
    signals: [
      { label: "Asks you to install a file", weight: 40 },
      { label: "Video sent as an app, not a link", weight: 25 },
      { label: "Size used to justify the extra step", weight: 20 },
      { label: "Friend account may be hijacked", weight: 15 }
    ],
    tip: "A video is never an executable."
  },
  {
    id: "c30",
    channel: "Email",
    sender: "orders@toolhouse.example",
    subject: "Order 55931 shipped",
    body: "Your order shipped with Postlink, tracking number inside. Receipt attached. Nothing more to do.",
    verdict: "legit",
    difficulty: 1,
    signals: [
      { label: "Follows a purchase you made", weight: -35 },
      { label: "Tracking number you can look up yourself", weight: -25 },
      { label: "Explicitly no action needed", weight: -25 },
      { label: "No request for payment details", weight: -10 }
    ],
    tip: "Shipping notices describe the past. Scams describe a deadline."
  },
  {
    id: "c31",
    channel: "Call",
    sender: 'Caller ID: "Bank hotline 116"',
    body: "The caller reads your full name and last four digits, then asks you to move your money to a safe account they opened for you.",
    verdict: "scam",
    difficulty: 3,
    signals: [
      { label: "Safe account is the whole trick", weight: 45 },
      { label: "Personal data came from a leak, not the bank", weight: 25 },
      { label: "Legitimate hotlines never move your money", weight: 25 },
      { label: "Number on caller ID is spoofable", weight: 10 }
    ],
    tip: "Knowing your name is not proof. Moving money for you never happens."
  },
  {
    id: "c32",
    channel: "Chat",
    sender: "event_ticket_kz",
    body: "Sold out event, but I have one spare. Transfer to this card, then I send the QR after.",
    verdict: "scam",
    difficulty: 2,
    signals: [
      { label: "Payment to a card, not a platform", weight: 40 },
      { label: "You carry all the risk first", weight: 25 },
      { label: "Scarcity as the reason to hurry", weight: 20 },
      { label: "No refund path", weight: 15 }
    ],
    tip: "Pay through the ticketing page even if it is less convenient."
  },
  {
    id: "c33",
    channel: "Text",
    sender: "+1 (305) 555-0197",
    body: "We have been given the wrong number. Ignore this, sorry for the trouble.",
    verdict: "legit",
    difficulty: 3,
    signals: [
      { label: "Asks nothing at all", weight: -40 },
      { label: "Apologises and stops", weight: -30 },
      { label: "No link, no code, no amount", weight: -25 },
      { label: "The follow up bait is what never comes", weight: -10 }
    ],
    tip: "Wrong-number texts are only dangerous when they keep talking."
  },
  {
    id: "c34",
    channel: "Email",
    sender: "verify@paymob-team.example",
    subject: "Confirm your merchant profile",
    body: "Your store payout is paused. Upload a photo of your ID and the front of your card here paymob-verify.example to resume within 12 hours.",
    verdict: "scam",
    difficulty: 2,
    signals: [
      { label: "Payout paused as a threat", weight: 30 },
      { label: "Collects ID plus card image", weight: 40 },
      { label: "Lookalike domain with an extra word", weight: 25 },
      { label: "Twelve hour clock", weight: 10 }
    ],
    tip: "Document harvesting is worth more to them than any fee."
  },
  {
    id: "c35",
    channel: "Chat",
    sender: "server_mod_one",
    body: "Hey, this is the mod team. We are not asking for anything, just a reminder that staff never message first for money or codes.",
    verdict: "legit",
    difficulty: 2,
    signals: [
      { label: "Announces the scam rule instead of running it", weight: -40 },
      { label: "Asks for nothing", weight: -30 },
      { label: "No link and no deadline", weight: -20 },
      { label: "You can verify it on the server", weight: -10 }
    ],
    tip: "The message that wants nothing is usually the one that means it."
  },
  {
    id: "c36",
    channel: "Comment",
    sender: "qr_promo_cafe",
    body: "Scan the stand QR at our counter for the free coffee today, one per cup, no card needed.",
    verdict: "legit",
    difficulty: 3,
    signals: [
      { label: "Physical QR at a place you are standing in", weight: -35 },
      { label: "Explicitly says no card details", weight: -30 },
      { label: "Small offer, no urgency", weight: -20 },
      { label: "You chose to walk up, they did not reach you", weight: -10 }
    ],
    tip: "A QR you scan on purpose in a real place is a different animal from one sent to you."
  }
];

// src/shared/game.ts
var TOTAL_CASES = cases.length;
var caseOfTheDay = (day) => {
  let hash = 0;
  for (let i = 0; i < day.length; i += 1) {
    hash = (hash * 31 + day.charCodeAt(i)) % 1000003;
  }
  return cases[hash % cases.length] ?? cases[0];
};
var todayKey = (now = /* @__PURE__ */ new Date()) => now.toISOString().slice(0, 10);
var tomorrowKey = (now = /* @__PURE__ */ new Date()) => {
  const next = new Date(now.getTime() + 24 * 60 * 60 * 1e3);
  return next.toISOString().slice(0, 10);
};
var minutesUntilNextDay = (now = /* @__PURE__ */ new Date()) => {
  const next = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
  );
  return Math.max(0, Math.round((next.getTime() - now.getTime()) / 6e4));
};
var BASE = 100;
var SPEED_WINDOW_MS = 2e4;
var scoreVote = (opts) => {
  if (!opts.correct) {
    return { base: 0, speedBonus: 0, crowdBonus: 0, total: 0 };
  }
  const difficultyMultiplier = 1 + (opts.difficulty - 1) * 0.5;
  const base = Math.round(BASE * difficultyMultiplier);
  const speedBonus = opts.secondsTaken * 1e3 < SPEED_WINDOW_MS ? 25 : 0;
  const crowdBonus = opts.crowdAgreed ? 0 : 60;
  return {
    base,
    speedBonus,
    crowdBonus,
    total: base + speedBonus + crowdBonus
  };
};
var advanceStreak = (state, day, now = /* @__PURE__ */ new Date()) => {
  if (state.lastDay === day) {
    return state;
  }
  const prev = /* @__PURE__ */ new Date(`${state.lastDay ?? "1970-01-01"}T00:00:00Z`);
  const cur = /* @__PURE__ */ new Date(`${day}T00:00:00Z`);
  const gapDays = Math.round((cur.getTime() - prev.getTime()) / 864e5);
  const streak = gapDays === 1 ? state.streak + 1 : 1;
  void now;
  return { lastDay: day, streak, best: Math.max(state.best, streak) };
};
var resultCard = (opts) => {
  const row = opts.correct ? "1/1" : "0/1";
  const icon = opts.correct ? opts.beatCrowd ? "hard mode win" : "nailed it" : "learned something";
  return [
    `Scam or Legit #${opts.day}`,
    row + "  " + opts.points + " pts  streak " + opts.streak,
    icon
  ].join("\n");
};

// test/game.test.ts
test("every case is unique and complete", () => {
  const ids = new Set(cases.map((c) => c.id));
  assert.equal(ids.size, cases.length, "duplicate case ids");
  for (const c of cases) {
    assert.ok(c.body.length > 40, `${c.id} body too short`);
    assert.ok(c.signals.length >= 3, `${c.id} needs at least three signals`);
    assert.ok(c.tip.length > 10, `${c.id} missing tip`);
    for (const s of c.signals) {
      const sign = c.verdict === "scam" ? 1 : -1;
      assert.equal(
        Math.sign(s.weight),
        sign,
        `${c.id} signal "${s.label}" has the wrong sign for a ${c.verdict} case`
      );
    }
  }
});
test("case mix stays playable", () => {
  const scams = cases.filter((c) => c.verdict === "scam").length;
  const legit = cases.length - scams;
  assert.ok(scams >= 15 && legit >= 8, "need a believable mix of both sides");
});
test("same day gives the same case for everyone", () => {
  const day = "2026-12-03";
  assert.equal(caseOfTheDay(day).id, caseOfTheDay(day).id);
});
test("day rotation covers different cases", () => {
  const seen = /* @__PURE__ */ new Set();
  for (let i = 0; i < 14; i += 1) {
    const d = new Date(Date.UTC(2026, 11, 1 + i));
    seen.add(caseOfTheDay(todayKey(d)).id);
  }
  assert.ok(seen.size >= 5, "two weeks should not show the same case twice");
});
test("scoring rewards difficulty, speed and disagreeing with the crowd", () => {
  const easy = scoreVote({
    correct: true,
    secondsTaken: 40,
    crowdAgreed: true,
    difficulty: 1
  });
  const hard = scoreVote({
    correct: true,
    secondsTaken: 8,
    crowdAgreed: false,
    difficulty: 3
  });
  assert.equal(easy.total, 100);
  assert.equal(hard.total, 285);
  assert.equal(
    scoreVote({ correct: false, secondsTaken: 2, crowdAgreed: false, difficulty: 3 }).total,
    0
  );
});
test("streak continues on consecutive days only", () => {
  const start = { lastDay: "2026-12-01", streak: 3, best: 3 };
  assert.equal(advanceStreak(start, "2026-12-02").streak, 4);
  assert.equal(advanceStreak(start, "2026-12-05").streak, 1);
  assert.equal(advanceStreak(start, "2026-12-01").streak, 3);
  assert.equal(advanceStreak(start, "2026-12-05").best, 3);
});
test("day rollover and share card", () => {
  const now = /* @__PURE__ */ new Date("2026-12-03T23:45:00Z");
  assert.equal(todayKey(now), "2026-12-03");
  assert.equal(tomorrowKey(now), "2026-12-04");
  assert.equal(minutesUntilNextDay(now), 15);
  assert.match(
    resultCard({ day: "2026-12-03", correct: true, points: 125, streak: 4, beatCrowd: true }),
    /streak 4/
  );
});
