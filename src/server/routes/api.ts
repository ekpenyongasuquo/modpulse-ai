import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import type {
  InitResponse,
  DashboardResponse,
  HeartbeatResponse,
  ModStat,
  QueueItem,
  ErrorResponse,
} from '../../shared/api';

export const api = new Hono();

// ─── HELPERS ─────────────────────────────────────────────────────────────────
async function getModStats(): Promise<ModStat[]> {
  const raw = await redis.get('all_modstats');
  if (!raw) return [];
  try { return JSON.parse(raw); } catch { return []; }
}

async function getQueueItems(): Promise<QueueItem[]> {
  const raw = await redis.get('all_queue');
  if (!raw) return [];
  try { return JSON.parse(raw); } catch { return []; }
}

// ─── INIT ────────────────────────────────────────────────────────────────────
api.get('/init', async (c) => {
  const { postId, subredditName } = context;
  if (!postId) {
    return c.json<ErrorResponse>({ status: 'error', message: 'Missing postId' }, 400);
  }
  try {
    const username = await reddit.getCurrentUsername();
    return c.json<InitResponse>({
      type: 'init',
      postId,
      username: username ?? 'anonymous',
      isMod: true,
      subreddit: subredditName ?? '',
    });
  } catch (error) {
    return c.json<ErrorResponse>({ status: 'error', message: String(error) }, 400);
  }
});

// ─── DASHBOARD ───────────────────────────────────────────────────────────────
api.get('/dashboard', async (c) => {
  try {
    const modStats = await getModStats();
    const queueItems = await getQueueItems();

    queueItems.sort((a, b) => b.severity - a.severity);

    const totalActionsToday = modStats.reduce((sum, m) => sum + m.actionsToday, 0);

    return c.json<DashboardResponse>({
      type: 'dashboard',
      modStats,
      queueItems: queueItems.slice(0, 20),
      totalActionsToday,
      subreddit: context.subredditName ?? '',
    });
  } catch (error) {
    return c.json<ErrorResponse>({ status: 'error', message: String(error) }, 400);
  }
});

// ─── HEARTBEAT ───────────────────────────────────────────────────────────────
api.post('/heartbeat', async (c) => {
  try {
    const { itemId } = await c.req.json<{ itemId: string }>();
    const username = await reddit.getCurrentUsername();
    if (!username || !itemId) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Missing params' }, 400);
    }
    await redis.set(`reviewing:${itemId}:${username}`, '1');
    await redis.expire(`reviewing:${itemId}:${username}`, 30);
    return c.json<HeartbeatResponse>({ type: 'heartbeat', ok: true });
  } catch (error) {
    return c.json<ErrorResponse>({ status: 'error', message: String(error) }, 400);
  }
});

// ─── LOG MOD ACTION ──────────────────────────────────────────────────────────
api.post('/log-action', async (c) => {
  try {
    const { username, targetId } = await c.req.json<{
      username: string;
      action: string;
      targetId: string;
    }>();

    const modStats = await getModStats();
    const now = Date.now();
    const existing = modStats.find(m => m.username === username);

    if (existing) {
      existing.actionsToday += 1;
      existing.actionsWeek += 1;
      existing.lastActive = now;
    } else {
      modStats.push({ username, actionsToday: 1, actionsWeek: 1, avgResponseTime: 0, lastActive: now });
    }

    await redis.set('all_modstats', JSON.stringify(modStats));

    if (targetId) {
      const queue = await getQueueItems();
      const updated = queue.filter(q => q.itemId !== targetId);
      await redis.set('all_queue', JSON.stringify(updated));
    }

    return c.json({ ok: true });
  } catch (error) {
    return c.json<ErrorResponse>({ status: 'error', message: String(error) }, 400);
  }
});

// ─── SEED DEMO DATA ──────────────────────────────────────────────────────────
api.post('/seed', async (c) => {
  try {
    const mods: ModStat[] = [
      { username: 'mod_alpha', actionsToday: 14, actionsWeek: 67, avgResponseTime: 4, lastActive: Date.now() - 2 * 60 * 1000 },
      { username: 'mod_beta', actionsToday: 8, actionsWeek: 41, avgResponseTime: 9, lastActive: Date.now() - 12 * 60 * 1000 },
      { username: 'mod_gamma', actionsToday: 23, actionsWeek: 98, avgResponseTime: 2, lastActive: Date.now() - 30 * 1000 },
    ];

    const queue: QueueItem[] = [
      { itemId: 'post_001', itemType: 'post', title: 'How to get free Reddit coins hack 2026', author: 'spammer99', createdAt: Date.now() - 5 * 60 * 1000, severity: 5, severityLabel: 'Critical', activeReviewers: ['mod_alpha', 'mod_beta'] },
      { itemId: 'post_002', itemType: 'post', title: 'My dog just passed away, feeling lost', author: 'saduser42', createdAt: Date.now() - 18 * 60 * 1000, severity: 2, severityLabel: 'Low', activeReviewers: [] },
      { itemId: 'post_003', itemType: 'post', title: 'Buy cheap followers NOW - DM me!!!', author: 'promo_bot', createdAt: Date.now() - 3 * 60 * 1000, severity: 4, severityLabel: 'High', activeReviewers: ['mod_gamma'] },
      { itemId: 'post_004', itemType: 'comment', title: 'You are all idiots and deserve to [removed]', author: 'angryuser7', createdAt: Date.now() - 45 * 60 * 1000, severity: 4, severityLabel: 'High', activeReviewers: [] },
      { itemId: 'post_005', itemType: 'post', title: 'Weekly discussion thread - share your thoughts!', author: 'gooduser1', createdAt: Date.now() - 60 * 60 * 1000, severity: 1, severityLabel: 'Safe', activeReviewers: [] },
      { itemId: 'post_006', itemType: 'post', title: 'Check out this investment opportunity [link]', author: 'cryptobro', createdAt: Date.now() - 8 * 60 * 1000, severity: 3, severityLabel: 'Medium', activeReviewers: [] },
    ];

    await redis.set('all_modstats', JSON.stringify(mods));
    await redis.set('all_queue', JSON.stringify(queue));

    return c.json({ ok: true, message: 'Demo data seeded!' });
  } catch (error) {
    return c.json({ ok: false, error: String(error) }, 400);
  }
});