import { Hono } from 'hono';
import { createDailyPost } from '../core/post';

export const cron = new Hono();

// Fires once a day just after UTC midnight so the case and the board flip while
// most players are asleep. Reddit posts the payload shape, so read it loosely.
cron.post('/new-day', async (c) => {
  const payload = (await c.req.json().catch(() => ({}))) as {
    taskId?: string;
  };
  try {
    const post = await createDailyPost();
    return c.json({
      status: 'success',
      message: `Daily case posted as ${post.id} (task ${payload.taskId ?? 'new-day'})`,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unknown error';
    return c.json({ status: 'error', message });
  }
});
