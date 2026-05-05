import { Hono } from 'hono';
import type { TriggerResponse } from '@devvit/web/shared';
import { context, redis, reddit } from '@devvit/web/server';
import { createPost } from '../core/post';

export const triggers = new Hono();

// App install → create dashboard post
triggers.post('/on-app-install', async (c) => {
  try {
    const post = await createPost();
    return c.json<TriggerResponse>({
      status: 'success',
      message: `ModPulse dashboard created in r/${context.subredditName}`,
    }, 200);
  } catch (error) {
    return c.json<TriggerResponse>({ status: 'error', message: String(error) }, 400);
  }
});

// Track new posts entering mod queue
triggers.post('/on-post-submit', async (c) => {
  try {
    const body = await c.req.json<any>();
    const post = body?.post;
    if (!post) return c.json({ ok: true });

    const queueItem = {
      itemId: post.id,
      itemType: 'post',
      title: post.title ?? '',
      author: post.author ?? '',
      createdAt: Date.now(),
      severity: 3,
      severityLabel: 'Medium',
      activeReviewers: [],
    };

    await redis.set(`queue:${post.id}`, JSON.stringify(queueItem));
    await redis.expire(`queue:${post.id}`, 60 * 60 * 24); // 24 hours

    return c.json({ ok: true });
  } catch (error) {
    return c.json({ ok: false, error: String(error) });
  }
});

// Track mod actions (approve, remove, ban, etc.)
triggers.post('/on-mod-action', async (c) => {
  try {
    const body = await c.req.json<any>();
    const { moderatorUsername, action, targetId } = body ?? {};
    if (!moderatorUsername) return c.json({ ok: true });

    const key = `modstat:${moderatorUsername}`;
    const raw = await redis.get(key);
    const now = Date.now();

    const stat = raw
      ? JSON.parse(raw)
      : { username: moderatorUsername, actionsToday: 0, actionsWeek: 0, avgResponseTime: 0, lastActive: now };

    stat.actionsToday += 1;
    stat.actionsWeek += 1;
    stat.lastActive = now;

    await redis.set(key, JSON.stringify(stat));
    await redis.expire(key, 60 * 60 * 24 * 7);

    if (targetId) await redis.del(`queue:${targetId}`);

    return c.json({ ok: true });
  } catch (error) {
    return c.json({ ok: false, error: String(error) });
  }
});