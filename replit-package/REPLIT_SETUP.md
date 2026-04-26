# RTCS Workflow Builder — Replit Setup

This is a self-contained Node.js app. Replit's job is **only** to run the server. Do **not** let the AI Agent rebuild the frontend — every UI file in `public/` is intentional and finished.

## Quick setup (5 minutes)

### 1. Create the Repl
1. Go to replit.com → **Create Repl**
2. Choose template: **Node.js** (NOT "Next.js", NOT "AI App")
3. Name it whatever you want

### 2. Upload these files
Drag the entire contents of this folder into the Replit file tree. You should end up with:

```
├── public/              ← all the .html, .jsx, .css, assets — DO NOT TOUCH
│   ├── index.html
│   ├── api.jsx
│   ├── app.jsx
│   ├── ... (all the other JSX/CSS files)
│   └── assets/
├── server.js
├── package.json
├── .replit
├── .env.example
└── REPLIT_SETUP.md  (this file)
```

### 3. Add your Anthropic API key
1. In the Replit sidebar, click **Secrets** (the lock icon 🔒)
2. Add a new secret:
   - Key: `ANTHROPIC_API_KEY`
   - Value: `sk-ant-...` (your key from console.anthropic.com)
3. Click **Add Secret**

### 4. Click Run
Replit will run `npm install` and start the server. You'll see:
```
✅ RTCS Workflow Builder running at http://localhost:3000
```

The webview will show the dashboard. You're done.

---

## If the Replit Agent tries to "help"

**If the AI Agent prompt appears, paste this verbatim:**

> Do not modify any files in the `public/` folder. Do not change any HTML, CSS, or JSX files. Do not add Tailwind, Next.js, Vite, or any frontend framework. Your only job is to make `server.js` work: serve `public/` as static files, and expose POST `/api/parse-transcript` which calls Anthropic's API. The setup is already complete — just click Run.

If it suggests "improvements" to the UI, decline. The frontend is finished.

---

## How it works

- `server.js` does two things: serves `public/` as static files, and provides one endpoint `/api/parse-transcript` that calls Anthropic.
- The frontend (`public/`) is fully static — opens directly in any browser without a server.
- All client folders, workflows, and SOPs persist in the **browser's localStorage**. This means each browser keeps its own data. Good enough for solo use.
- The AI parsing endpoint is the only thing that needs the server.

---

## When you outgrow localStorage

When you want client data to sync across devices/users, swap localStorage for a real database:

1. Add Replit DB (or Postgres/Supabase) — `npm install @replit/database`
2. Add CRUD endpoints in `server.js` for: `/api/clients`, `/api/workflows`, `/api/sops`
3. In `public/api.jsx`, find every `// REPLACE WITH FETCH` comment — they're already marked. Replace each function body with a `fetch()` call to the matching endpoint.

That's it. The UI doesn't change.

---

## Custom domain

In Replit: **Deployments → Create Deployment → Reserved VM** (or Autoscale). Then add your custom domain in the Deployment settings.

---

## Costs

- **Replit hosting**: free tier works for testing; ~$7/mo for always-on Reserved VM
- **Anthropic API**: Sonnet 4.5 is roughly $0.10–$0.30 per transcript parse depending on length. Switch to `claude-haiku-4-5` in `server.js` line ~58 to cut that ~5×.
