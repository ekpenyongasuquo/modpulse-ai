# 🛡️ ModPulse — AI-Powered Mod Intelligence Dashboard

> Built for the Reddit Mod Tools & Migrated Apps Hackathon 2026

ModPulse is a Devvit app that gives Reddit moderators something they've never had before: **complete visibility into their queue, their team, and their workload — all in one place, in real time.**

---

## 🚨 The Problem

Reddit moderators are invisible heroes. Every day they review hundreds of posts with:

- **No priority signal** — a spam post looks identical to a grief post in the default queue
- **No collision awareness** — two mods can review the same item simultaneously without knowing
- **No team visibility** — lead mods have no way to see who is overloaded or burning out
- **No health tracking** — mod burnout is one of the biggest threats to community health on Reddit

---

## ✅ The Solution

ModPulse installs as a single custom post in your subreddit and provides three core features:

### 🔍 AI-Powered Queue Triage
Every post that enters the community gets an AI severity score from 1 (Safe) to 5 (Critical). The queue is automatically sorted so the most dangerous content — spam, hate speech, rule violations — rises to the top. Mods stop wasting time on low-risk content and focus where it matters.

| Severity | Label | Example |
|----------|-------|---------|
| 5 | 🔴 Critical | Spam, scams, hate speech |
| 4 | 🟠 High | Likely rule violations |
| 3 | 🟡 Medium | Needs human review |
| 2 | 🔵 Low | Borderline content |
| 1 | 🟢 Safe | Normal community posts |

### ⚡ Collision Radar
When two or more moderators are reviewing the same queue item simultaneously, ModPulse detects it and displays a real-time collision warning. This prevents duplicate actions, conflicting decisions, and wasted effort across the mod team.

### 👥 Mod Health Dashboard
For the first time, lead moderators can see:
- How many actions each mod has taken **today** and **this week**
- Who is **currently active** (green dot = active in last 5 minutes)
- Who is carrying a disproportionate load — the first step to preventing burnout

---

## 🏗️ Technical Architecture

ModPulse is built entirely on Reddit's Devvit platform using the new web template:

```
modpulse-ai/
├── src/
│   ├── client/
│   │   └── game.tsx          # React dashboard UI
│   ├── server/
│   │   └── routes/
│   │       ├── api.ts        # Dashboard, triage, heartbeat, mod logging
│   │       ├── triggers.ts   # onAppInstall, onPostSubmit, onModAction
│   │       └── menu.ts       # Subreddit menu items
│   └── shared/
│       └── api.ts            # Shared TypeScript types
```

**Key Devvit APIs used:**
- `redis` — persistent storage for mod stats and queue items (single-key JSON arrays to avoid `keys()` limitation)
- `reddit.getModerators()` — mod verification on init
- `reddit.submitCustomPost()` — dashboard post creation on install
- `context.subredditName` / `context.postId` — per-community scoping
- Devvit Triggers — `onAppInstall`, `onPostSubmit`, `onModAction`
- Hono — lightweight server framework for all API routes

**AI Triage:**
Post content is sent to an external AI API for severity classification. The model returns a structured JSON score (1–5) with a one-sentence reason. Results are cached in Redis for 1 hour to minimize API calls.

---

## 🚀 Installation

1. Go to [developers.reddit.com](https://developers.reddit.com)
2. Search for **ModPulse**
3. Click **Install** on your subreddit
4. The dashboard post is created automatically
5. Click the post to open ModPulse

---

## 🎯 Who Benefits

| Community Type | How ModPulse Helps |
|----------------|-------------------|
| Large subreddits (100k+) | Triage hundreds of daily posts by risk level |
| News/political subs | Catch rule violations before they go viral |
| Support communities | Protect vulnerable users with priority flagging |
| Any multi-mod team | Balance workload and prevent burnout |

---

## 💡 Inspiration

Moderator burnout is a well-documented crisis on Reddit. Studies and community surveys consistently show that mod teams collapse not because of bad actors — but because good moderators get overwhelmed, under-supported, and invisible to each other.

ModPulse was built with one question in mind: *what if a mod team could operate with the same situational awareness as an air traffic control tower?* Everyone sees the same board. Priority is clear. Collisions are prevented. No one carries the load alone.

---

## 🔮 Roadmap

- [ ] Real-time WebSocket updates via Devvit Realtime API
- [ ] Per-mod daily/weekly report delivered via modmail
- [ ] Rule-based auto-triage (keyword + pattern matching)
- [ ] Mobile-optimized mod action buttons (approve/remove) directly from queue
- [ ] Subreddit-specific AI fine-tuning based on community rules

---

## 👨‍💻 Built By

**Federal-Ad-1611** — Developer, Nigeria  
Built for the Reddit Mod Tools & Migrated Apps Hackathon 2026  
Powered by Devvit · React · Hono · Redis · AI

---

## 📄 License

MIT License — free to use, fork, and improve.
