import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { createDailyPost } from '../core/post';
import { promoteQueueEntry, queueLength, rejectQueueEntry } from '../store';

export const menu = new Hono();

menu.post('/post-create', async (c) => {
  try {
    const post = await createDailyPost();
    return c.json<UiResponse>({
      navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
    });
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<UiResponse>({ showToast: 'Could not create the daily case' }, 400);
  }
});

menu.post('/queue-count', async (c) => {
  try {
    const count = await queueLength();
    return c.json<UiResponse>({
      showToast: `${count} community case${count === 1 ? '' : 's'} waiting for review`,
    });
  } catch (error) {
    console.error(`Error reading queue: ${error}`);
    return c.json<UiResponse>({ showToast: 'Queue is unavailable right now' }, 400);
  }
});

menu.post('/submit-form', async (c) => {
  return c.json<UiResponse>({
    showForm: {
      name: 'submitCase',
      form: {
        title: 'Submit a message for tomorrow',
        description:
          'Paste a message that fooled you or that you clearly spotted. Remove real names, links and long number runs.',
        acceptLabel: 'Send to review',
        fields: [
          {
            name: 'sender',
            label: 'Who sent it',
            type: 'string',
            required: true,
            placeholder: 'Text from a +1 number',
          },
          {
            name: 'body',
            label: 'The message',
            type: 'paragraph',
            required: true,
            placeholder: 'At least 40 characters, as it arrived',
          },
          {
            name: 'isScam',
            label: 'Was it a scam?',
            type: 'boolean',
            defaultValue: true,
          },
        ],
      },
    },
  });
});

menu.post('/approve-case', async (c) => {
  try {
    const result = await promoteQueueEntry('', context.username ?? 'mod');
    return c.json<UiResponse>({ showToast: result.message }, result.ok ? 200 : 400);
  } catch (error) {
    console.error(`Approve failed: ${error}`);
    return c.json<UiResponse>({ showToast: 'Could not promote that case' }, 500);
  }
});

menu.post('/reject-case', async (c) => {
  try {
    const result = await rejectQueueEntry('');
    return c.json<UiResponse>({ showToast: result.message }, result.ok ? 200 : 400);
  } catch (error) {
    console.error(`Reject failed: ${error}`);
    return c.json<UiResponse>({ showToast: 'Could not remove that case' }, 500);
  }
});
