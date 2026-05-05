import { reddit } from '@devvit/web/server';

export const createPost = async () => {
  return await reddit.submitCustomPost({
    title: '🛡️ ModPulse — Mod Health Dashboard',
  });
};