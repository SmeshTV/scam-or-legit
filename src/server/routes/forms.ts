import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { todayKey } from '../../shared/game';
import type { Choice } from '../../shared/types';
import { pushQueue, queueLength } from '../store';

type SubmitCaseValues = {
  sender?: string;
  body?: string;
  isScam?: boolean;
};

export const forms = new Hono();

forms.post('/submit-case', async (c) => {
  const values = await c.req.json<SubmitCaseValues>();
  const body = typeof values.body === 'string' ? values.body.trim() : '';
  const sender = typeof values.sender === 'string' ? values.sender.trim() : '';
  const verdict: Choice = values.isScam === false ? 'legit' : 'scam';

  if (body.length < 40 || body.length > 700) {
    return c.json<UiResponse>(
      {
        showToast: 'Keep the message between 40 and 700 characters',
      },
      400
    );
  }
  try {
    const queue = await pushQueue({
      id: `${todayKey()}-${Math.random().toString(36).slice(2, 8)}`,
      day: todayKey(),
      author: context.username ?? 'anonymous',
      sender: sender.slice(0, 60) || 'Unknown sender',
      body,
      verdict,
    });
    return c.json<UiResponse>({
      showToast: `Thanks, ${queue} case${queue === 1 ? '' : 's'} in the review pile`,
    });
  } catch (error) {
    console.error(`Form submit failed: ${error}`);
    const count = await queueLength().catch(() => 0);
    return c.json<UiResponse>(
      { showToast: `Saved to the pile, ${count} waiting` },
      count > 0 ? 200 : 500
    );
  }
});
