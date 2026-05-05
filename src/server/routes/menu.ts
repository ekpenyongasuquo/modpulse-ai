import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context, redis } from '@devvit/web/server';
import { createPost } from '../core/post';

export const menu = new Hono();

// Create dashboard post
menu.post('/post-create', async (c) => {
  try {
    const post = await createPost();
    return c.json<UiResponse>(
      { navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}` },
      200
    );
  } catch (error) {
    return c.json<UiResponse>({ showToast: 'Failed to create post' }, 400);
  }
});

// Seed demo data
menu.post('/seed-demo', async (c) => {
  try {
    // Seed mod stats
    const mods = [
      { username: 'mod_alpha', actionsToday: 14, actionsWeek: 67, avgResponseTime: 4, lastActive: Date.now() - 2 * 60 * 1000 },
      { username: 'mod_beta', actionsToday: 8, actionsWeek: 41, avgResponseTime: 9, lastActive: Date.now() - 12 * 60 * 1000 },
      { username: 'mod_gamma', actionsToday: 23, actionsWeek: 98, avgResponseTime: 2, lastActive: Date.now() - 30 * 1000 },
    ];

    for (const mod of mods) {
      await redis.set(`modstat:${mod.username}`, JSON.stringify(mod));
      await redis.expire(`modstat:${mod.username}`, 60 * 60 * 24 * 7);
    }

    // Seed queue items
    const queue = [
      { itemId: 'post_001', itemType: 'post', title: 'How to get free Reddit coins hack 2026', author: 'spammer99', createdAt: Date.now() - 5 * 60 * 1000, severity: 5, severityLabel: 'Critical', activeReviewers: ['mod_alpha', 'mod_beta'] },
      { itemId: 'post_002', itemType: 'post', title: 'My dog just passed away, feeling lost', author: 'saduser42', createdAt: Date.now() - 18 * 60 * 1000, severity: 2, severityLabel: 'Low', activeReviewers: [] },
      { itemId: 'post_003', itemType: 'post', title: 'Buy cheap followers NOW - DM me!!!', author: 'promo_bot', createdAt: Date.now() - 3 * 60 * 1000, severity: 4, severityLabel: 'High', activeReviewers: ['mod_gamma'] },
      { itemId: 'post_004', itemType: 'comment', title: 'You are all idiots and deserve to [removed]', author: 'angryuser7', createdAt: Date.now() - 45 * 60 * 1000, severity: 4, severityLabel: 'High', activeReviewers: [] },
      { itemId: 'post_005', itemType: 'post', title: 'Weekly discussion thread - share your thoughts!', author: 'gooduser1', createdAt: Date.now() - 60 * 60 * 1000, severity: 1, severityLabel: 'Safe', activeReviewers: [] },
      { itemId: 'post_006', itemType: 'post', title: 'Check out this investment opportunity [link]', author: 'cryptobro', createdAt: Date.now() - 8 * 60 * 1000, severity: 3, severityLabel: 'Medium', activeReviewers: [] },
    ];

    for (const item of queue) {
      await redis.set(`queue:${item.itemId}`, JSON.stringify(item));
      await redis.expire(`queue:${item.itemId}`, 60 * 60 * 24);
    }

    return c.json<UiResponse>({ showToast: '✅ Demo data seeded!' }, 200);
  } catch (error) {
    return c.json<UiResponse>({ showToast: `Error: ${String(error)}` }, 400);
  }
});