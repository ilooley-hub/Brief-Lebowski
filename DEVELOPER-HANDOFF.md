# The Brief Lebowski — Developer Handoff for Nino

## What Is This?

The Brief Lebowski is an internal tool for ScreenCloud's marketing and design team. It's a conversational AI agent (powered by Claude) that collects creative brief information from CS/Sales teams through a chat interface, then generates structured briefs and publishes them to Notion and Slack.

The agent has the personality of "The Dude" from The Big Lebowski — laid-back but persistent about getting complete information.

**Tech stack:** Next.js 14 (App Router) · TypeScript · Tailwind CSS · Supabase · Anthropic Claude API · Notion SDK · Slack Web API

---

## What's Built

### Core Chat Experience (working)
- 6 request types: Launchpad, Webinar, Event, Website Edit, Case Study, Other
- Each type has its own question flow and system prompt
- Streaming Claude responses with "The Dude" personality
- Image upload — users can attach logos/brand assets, Claude analyzes them (extracts colors, fonts, visual style)
- Brand color auto-lookup — when a company name is given, the agent searches for and suggests hex brand colors
- Live progress sidebar — shows a checklist of required/optional fields, items check off in real time as Claude confirms them
- Brief generation — formatted brief output between `---BRIEF_START---` / `---BRIEF_END---` markers
- Hex color swatches rendered inline in chat messages

### Integrations (code written, credentials needed)
- **Notion auto-push** — When a brief is confirmed, it auto-creates a Notion page with the full brief content, type tag, and uploaded images
- **Slack brief posting** — Briefs are also posted to a dedicated Slack channel as rich Block Kit messages
- **Slack → Notion comment sync** — Thread replies in Slack are automatically added as comments on the corresponding Notion page (uses Slack message metadata to map threads to pages)
- **Image upload to Notion** — Files uploaded during the conversation are uploaded to Vercel Blob and embedded as image blocks on the Notion page

### Database (schema ready, not yet applied)
- Full migration at `supabase/migrations/0001_initial_schema.sql`
- 7 tables: requests, request_fields, assets, conversations, reviews, outputs, notifications
- Row-Level Security policies on all tables
- Currently NOT used by the app — conversations are client-side only. DB will be needed for Sprint 2+ (history, dashboard, review workflow)

### Auth (scaffolded, not active)
- Supabase Auth with Google SSO is scaffolded
- Auth redirect is **commented out** in `src/lib/supabase/middleware.ts` — needs Google SSO configured in Supabase before enabling

---

## What Nino Needs To Do

### 1. Notion Integration Setup

**Create a Notion Integration:**
1. Go to https://www.notion.so/my-integrations
2. Click "New integration"
3. Name: `The Brief Lebowski`
4. Select the ScreenCloud workspace
5. Under **Capabilities**, enable: Read content, Update content, **Insert comments**
6. Submit → copy the **Internal Integration Secret** (starts with `ntn_` or `secret_`)

**Share the database:**
1. Open the Notion database that will hold briefs (the board with a "Backlog" column)
2. Click "..." (top right) → "Connections" → "Add connections"
3. Find "The Brief Lebowski" and add it

**Get the Database ID:**
1. Open the database in a browser
2. URL format: `https://www.notion.so/workspace/XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX?v=...`
3. The 32-character string is the Database ID

**Add to `.env.local`:**
```
NOTION_TOKEN=ntn_XXXXXXXXXXXX
NOTION_DATABASE_ID=XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```

---

### 2. Slack App Setup

**Create the Slack App:**
1. Go to https://api.slack.com/apps → "Create New App" → "From scratch"
2. Name: `Brief Lebowski`, select the ScreenCloud workspace

**Add Bot Scopes (OAuth & Permissions → Bot Token Scopes):**
- `chat:write` — post messages
- `reactions:write` — add checkmark reactions on synced comments
- `channels:history` — read messages to fetch thread metadata
- `users:read` — resolve display names for comment sync
- `metadata.message:read` — read message metadata (Notion page ID mapping)

**Install & Configure:**
1. Click "Install to Workspace" → Authorize
2. Copy the **Bot User OAuth Token** (`xoxb-...`)
3. Go to "Basic Information" → copy the **Signing Secret**
4. Create a Slack channel for briefs (e.g. `#creative-briefs`)
5. Invite the bot to that channel: `/invite @Brief Lebowski`
6. Get the channel ID: right-click channel → "View channel details" → scroll to bottom

**Add to `.env.local`:**
```
SLACK_BOT_TOKEN=xoxb-XXXXXXXXXXXX
SLACK_SIGNING_SECRET=XXXXXXXXXXXX
SLACK_CHANNEL_ID=CXXXXXXXXXX
```

**Enable Event Subscriptions (for Slack→Notion comment sync):**
1. Go to "Event Subscriptions" in the Slack App config
2. Toggle ON
3. Set Request URL to: `https://<deployed-domain>/api/slack/events`
   - For local dev: use ngrok (`ngrok http 3000`) and use the ngrok URL
4. Under "Subscribe to bot events", add: `message.channels`
5. Save

---

### 3. Vercel Blob Storage

**Set up Vercel Blob for file uploads:**
1. Go to the Vercel Dashboard for the project
2. Go to Storage → Create → Blob
3. Link the Blob store to the project
4. The `BLOB_READ_WRITE_TOKEN` is automatically set in production

**For local dev:**
1. Go to the Blob store settings in Vercel Dashboard
2. Copy the read-write token
3. Add to `.env.local`:
```
BLOB_READ_WRITE_TOKEN=vercel_blob_rw_XXXXXXXXXXXX
```

This is needed so uploaded images (logos, brand assets) can be embedded on Notion pages.

---

### 4. Run the Database Migration (when ready)

The migration file is at `supabase/migrations/0001_initial_schema.sql`. It creates 7 tables with RLS.

**Option A — Supabase Dashboard:**
1. Go to SQL Editor in Supabase Dashboard
2. Paste the contents of the migration file
3. Run it

**Option B — Supabase CLI:**
```bash
npx supabase db push
```

> Note: The DB isn't actively used yet. The current app is stateless (conversations live in browser memory). The DB will be needed when we add brief history, dashboard, and review workflows.

---

### 5. Google SSO (when ready)

1. Set up Google OAuth in Supabase: Dashboard → Authentication → Providers → Google
2. Add the Google Client ID and Secret
3. Uncomment the auth redirect in `src/lib/supabase/middleware.ts` (line ~33)

---

## Current `.env.local` Status

| Variable | Status |
|----------|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | Configured |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Configured |
| `SUPABASE_SERVICE_ROLE_KEY` | Configured |
| `ANTHROPIC_API_KEY` | Configured |
| `NEXT_PUBLIC_APP_URL` | Configured (localhost:3000) |
| `NOTION_TOKEN` | **Needs setup** |
| `NOTION_DATABASE_ID` | **Needs setup** |
| `SLACK_BOT_TOKEN` | **Needs setup** |
| `SLACK_SIGNING_SECRET` | **Needs setup** |
| `SLACK_CHANNEL_ID` | **Needs setup** |
| `BLOB_READ_WRITE_TOKEN` | **Needs setup** (auto-set on Vercel) |
| `RESEND_API_KEY` | Not needed yet |
| `RESEND_FROM_ADDRESS` | Not needed yet |

---

## How To Run Locally

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Open http://localhost:3000
# Navigate to /requests/new to start a brief
```

**Note:** The project lives on Google Drive, which breaks npm symlinks. The `package.json` scripts already work around this by calling `node node_modules/next/dist/bin/next` directly instead of using `npx next`.

---

## Project Structure (key directories)

```
src/
├── app/
│   ├── (app)/                    # Authenticated routes
│   │   ├── requests/new/         # Type selector + chat interface
│   │   │   └── [type]/           # Per-type conversation pages
│   │   │       ├── ChatWindow.tsx
│   │   │       ├── ConversationShell.tsx
│   │   │       └── ProgressSidebar.tsx
│   │   └── dashboard/            # Placeholder
│   ├── (auth)/                   # Login + OAuth callback
│   └── api/
│       ├── conversation/         # Claude streaming endpoint
│       ├── brief/publish/        # Notion + Slack publish
│       ├── slack/events/         # Slack webhook handler
│       └── health/               # Health check
├── lib/
│   ├── agent/
│   │   ├── prompts/              # System prompts (6 files, one per type)
│   │   ├── tools/brand-colors.ts # Brand color lookup tool
│   │   ├── field-schemas.ts      # Field definitions per type
│   │   └── parse-field-markers.ts
│   ├── notion/
│   │   ├── publish-brief.ts      # Markdown → Notion blocks + page creation
│   │   └── add-comment.ts        # Notion comment creation
│   ├── slack/
│   │   ├── post-brief.ts         # Block Kit message builder
│   │   └── verify-request.ts     # Signature verification
│   └── supabase/
│       ├── server.ts             # Server-side Supabase clients
│       ├── upload-asset.ts       # Image upload to Vercel Blob
│       └── middleware.ts         # Session refresh + auth redirect (disabled)
└── types/
    ├── database.ts               # Supabase type definitions
    └── index.ts                  # Shared types (RequestType, etc.)
```

---

## Questions?

Reach out to Ilan for product context. The codebase is fully TypeScript with strict types — run `npm run typecheck` to verify everything compiles.
