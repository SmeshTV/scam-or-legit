import { Hono } from 'hono';
import type { OnAppInstallRequest, TriggerResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { createDailyPost } from '../core/post';

export const triggers = new Hono();

triggers.post('/on-app-install', async (c) => {
  const input = await c.req.json<OnAppInstallRequest>();
  try {
    const post = await createDailyPost();
    return c.json<TriggerResponse>({
      status: 'success',
      message: `First case posted to r/${context.subredditName} as ${post.id} (trigger ${input.type})`,
    });
  } catch (error) {
    console.error(`Install trigger failed: ${error}`);
    return c.json<TriggerResponse>({
      status: 'error',
      message: 'App installed, but the first post failed. Use the subreddit menu to post one.',
    });
  }
});
