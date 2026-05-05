import './index.css';
import { StrictMode, useEffect, useState, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import type { DashboardResponse, InitResponse, ModStat, QueueItem } from '../shared/api';

const SEVERITY_COLOR: Record<number, string> = {
  1: 'bg-green-900 text-green-300',
  2: 'bg-blue-900 text-blue-300',
  3: 'bg-yellow-900 text-yellow-300',
  4: 'bg-orange-900 text-orange-300',
  5: 'bg-red-900 text-red-300',
};

const SEVERITY_DOT: Record<number, string> = {
  1: 'bg-green-400',
  2: 'bg-blue-400',
  3: 'bg-yellow-400',
  4: 'bg-orange-400',
  5: 'bg-red-500',
};

function timeAgo(ts: number) {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

function ModCard({ mod }: { mod: ModStat }) {
  const isActive = Date.now() - mod.lastActive < 5 * 60 * 1000;
  return (
    <div className="bg-gray-800 rounded-xl p-4 flex flex-col gap-2 border border-gray-700">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-green-400' : 'bg-gray-500'}`} />
          <span className="font-semibold text-white text-sm">u/{mod.username}</span>
        </div>
        <span className="text-xs text-gray-500">{timeAgo(mod.lastActive)}</span>
      </div>
      <div className="grid grid-cols-2 gap-2 mt-1">
        <div className="bg-gray-900 rounded-lg p-2 text-center">
          <div className="text-xl font-bold text-orange-400">{mod.actionsToday}</div>
          <div className="text-xs text-gray-500">today</div>
        </div>
        <div className="bg-gray-900 rounded-lg p-2 text-center">
          <div className="text-xl font-bold text-blue-400">{mod.actionsWeek}</div>
          <div className="text-xs text-gray-500">this week</div>
        </div>
      </div>
    </div>
  );
}

function QueueRow({ item }: { item: QueueItem }) {
  return (
    <div className="flex items-start gap-3 py-3 border-b border-gray-800 last:border-0">
      <div className={`mt-1 w-2 h-2 rounded-full flex-shrink-0 ${SEVERITY_DOT[item.severity]}`} />
      <div className="flex-1 min-w-0">
        <p className="text-sm text-white font-medium truncate">{item.title || '[No title]'}</p>
        <p className="text-xs text-gray-500">by u/{item.author} · {timeAgo(item.createdAt)}</p>
        {item.activeReviewers.length > 1 && (
          <p className="text-xs text-yellow-400 mt-0.5">
            ⚡ {item.activeReviewers.length} mods reviewing (collision risk)
          </p>
        )}
      </div>
      <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${SEVERITY_COLOR[item.severity]}`}>
        {item.severityLabel}
      </span>
    </div>
  );
}

export const App = () => {
  const [tab, setTab] = useState<'queue' | 'team'>('queue');
  const [init, setInit] = useState<InitResponse | null>(null);
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    try {
      const [initRes, dashRes] = await Promise.all([
        fetch('/api/init').then(r => r.json()),
        fetch('/api/dashboard').then(r => r.json()),
      ]);
      setInit(initRes);
      setDashboard(dashRes);
    } catch (e) {
      setError('Failed to load dashboard. Please refresh.');
      console.error('Dashboard fetch error:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
    const interval = setInterval(fetchDashboard, 30000);
    return () => clearInterval(interval);
  }, [fetchDashboard]);

  const queueItems = dashboard?.queueItems ?? [];
  const modStats = dashboard?.modStats ?? [];
  const criticalCount = queueItems.filter(q => q.severity >= 4).length;
  const collisionCount = queueItems.filter(q => q.activeReviewers.length > 1).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-950">
        <div className="text-center">
          <div className="text-4xl mb-3">🛡️</div>
          <p className="text-gray-400 text-sm">Loading ModPulse...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-950">
        <div className="text-center px-6">
          <div className="text-4xl mb-3">⚠️</div>
          <p className="text-red-400 text-sm">{error}</p>
          <button
            onClick={fetchDashboard}
            className="mt-4 text-xs text-orange-500 hover:text-orange-400 transition-colors"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white">

      {/* Header */}
      <div className="bg-gray-900 border-b border-gray-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl">🛡️</span>
          <div>
            <h1 className="font-bold text-white leading-none">ModPulse</h1>
            <p className="text-xs text-gray-500">r/{init?.subreddit}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {criticalCount > 0 && (
            <span className="bg-red-600 text-white text-xs px-2 py-0.5 rounded-full font-semibold">
              {criticalCount} critical
            </span>
          )}
          {collisionCount > 0 && (
            <span className="bg-yellow-600 text-white text-xs px-2 py-0.5 rounded-full font-semibold">
              {collisionCount} collision
            </span>
          )}
        </div>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-3 gap-px bg-gray-800 border-b border-gray-800">
        {[
          { label: 'In Queue', value: queueItems.length, color: 'text-white' },
          { label: 'Actions Today', value: dashboard?.totalActionsToday ?? 0, color: 'text-orange-400' },
          { label: 'Active Mods', value: modStats.filter(m => Date.now() - m.lastActive < 5 * 60 * 1000).length, color: 'text-green-400' },
        ].map(s => (
          <div key={s.label} className="bg-gray-900 px-3 py-3 text-center">
            <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
            <div className="text-xs text-gray-500">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-800">
        {(['queue', 'team'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${
              tab === t
                ? 'text-orange-400 border-b-2 border-orange-400'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            {t === 'queue'
              ? `🔍 Mod Queue (${queueItems.length})`
              : `👥 Mod Team (${modStats.length})`}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="p-4">
        {tab === 'queue' && (
          <div>
            {queueItems.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-4xl mb-3">✅</div>
                <p className="text-gray-400">Queue is clear!</p>
                <p className="text-xs text-gray-600 mt-1">
                  New posts will appear here automatically as they are submitted
                </p>
              </div>
            ) : (
              <div className="bg-gray-900 rounded-xl border border-gray-800 px-4">
                {queueItems.map(item => (
                  <QueueRow key={item.itemId} item={item} />
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'team' && (
          <div>
            {modStats.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-4xl mb-3">👥</div>
                <p className="text-gray-400">No mod activity yet</p>
                <p className="text-xs text-gray-600 mt-1">
                  Stats appear here as moderators take actions in the community
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {modStats
                  .sort((a, b) => b.actionsToday - a.actionsToday)
                  .map(mod => (
                    <ModCard key={mod.username} mod={mod} />
                  ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="text-center pb-8">
        <button
          onClick={fetchDashboard}
          className="text-xs text-gray-600 hover:text-gray-400 transition-colors"
        >
          ↻ Auto-refreshes every 30s · tap to refresh now
        </button>
      </div>

    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>
);