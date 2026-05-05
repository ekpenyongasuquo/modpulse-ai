// ModPulse Shared Types

export type ModStat = {
  username: string;
  actionsToday: number;
  actionsWeek: number;
  avgResponseTime: number; // minutes
  lastActive: number; // unix timestamp
};

export type QueueItem = {
  itemId: string;
  itemType: 'post' | 'comment';
  title: string;
  author: string;
  createdAt: number;
  severity: 1 | 2 | 3 | 4 | 5; // 1=safe, 5=critical
  severityLabel: 'Safe' | 'Low' | 'Medium' | 'High' | 'Critical';
  activeReviewers: string[]; // collision radar
};

export type InitResponse = {
  type: 'init';
  postId: string;
  username: string;
  isMod: boolean;
  subreddit: string;
};

export type DashboardResponse = {
  type: 'dashboard';
  modStats: ModStat[];
  queueItems: QueueItem[];
  totalActionsToday: number;
  subreddit: string;
};

export type HeartbeatResponse = {
  type: 'heartbeat';
  ok: boolean;
};

export type TriageResponse = {
  type: 'triage';
  itemId: string;
  severity: 1 | 2 | 3 | 4 | 5;
  severityLabel: 'Safe' | 'Low' | 'Medium' | 'High' | 'Critical';
  reason: string;
};

export type ErrorResponse = {
  status: 'error';
  message: string;
};