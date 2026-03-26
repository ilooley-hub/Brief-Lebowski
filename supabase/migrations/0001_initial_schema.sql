-- ─────────────────────────────────────────────────────────────────────────────
-- The Brief Lebowski — Initial Schema
-- ─────────────────────────────────────────────────────────────────────────────

create extension if not exists "uuid-ossp";

-- ─── updated_at trigger ──────────────────────────────────────────────────────

create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ─── requests ─────────────────────────────────────────────────────────────────

create table public.requests (
  id                   uuid primary key default uuid_generate_v4(),
  title                text not null,
  type                 text not null check (type in (
                         'launchpad', 'webinar', 'event',
                         'website_edit', 'case_study', 'other'
                       )),
  objective            text,
  audience             text,
  owner_id             uuid references auth.users(id) on delete set null,
  requestor_id         uuid references auth.users(id) on delete set null,
  status               text not null default 'draft' check (status in (
                         'draft', 'submitted', 'in_review', 'approved',
                         'in_progress', 'blocked', 'delivered', 'archived'
                       )),
  priority_score       integer check (priority_score between 0 and 100),
  priority_explanation text,
  due_date             date,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index idx_requests_owner_id     on public.requests(owner_id);
create index idx_requests_requestor_id on public.requests(requestor_id);
create index idx_requests_status       on public.requests(status);
create index idx_requests_type         on public.requests(type);

create trigger trg_requests_updated_at
  before update on public.requests
  for each row execute procedure public.set_updated_at();

alter table public.requests enable row level security;

-- Requestor can see and edit their own requests
create policy "requestor_select" on public.requests
  for select using (auth.uid() = requestor_id);

create policy "requestor_insert" on public.requests
  for insert with check (auth.uid() = requestor_id);

create policy "requestor_update" on public.requests
  for update using (auth.uid() = requestor_id);

-- Owner (designer/PM) can see and update requests assigned to them
create policy "owner_select" on public.requests
  for select using (auth.uid() = owner_id);

create policy "owner_update" on public.requests
  for update using (auth.uid() = owner_id);

-- ─── request_fields ───────────────────────────────────────────────────────────
-- Key-value pattern: new field requirements per request type require no migrations

create table public.request_fields (
  id           uuid primary key default uuid_generate_v4(),
  request_id   uuid not null references public.requests(id) on delete cascade,
  field_key    text not null,
  field_value  text,
  field_type   text not null check (field_type in ('text', 'date', 'file', 'select'))
);

create index idx_request_fields_request_id on public.request_fields(request_id);

alter table public.request_fields enable row level security;

create policy "request_fields_access" on public.request_fields
  for all using (
    exists (
      select 1 from public.requests r
      where r.id = request_id
        and (r.requestor_id = auth.uid() or r.owner_id = auth.uid())
    )
  );

-- ─── assets ───────────────────────────────────────────────────────────────────

create table public.assets (
  id           uuid primary key default uuid_generate_v4(),
  request_id   uuid not null references public.requests(id) on delete cascade,
  asset_type   text not null,   -- e.g. 'logo', 'brand_guide', 'headshot', 'copy'
  file_url     text,            -- Supabase Storage URL: /requests/{request_id}/{filename}
  required     boolean not null default false,
  received     boolean not null default false,
  notes        text
);

create index idx_assets_request_id on public.assets(request_id);

alter table public.assets enable row level security;

create policy "assets_access" on public.assets
  for all using (
    exists (
      select 1 from public.requests r
      where r.id = request_id
        and (r.requestor_id = auth.uid() or r.owner_id = auth.uid())
    )
  );

-- ─── conversations ────────────────────────────────────────────────────────────
-- Each row is one agent turn. Full history is sent to Claude on each turn.

create table public.conversations (
  id           uuid primary key default uuid_generate_v4(),
  request_id   uuid not null references public.requests(id) on delete cascade,
  role         text not null check (role in ('agent', 'user', 'reviewer')),
  message_text text not null,
  timestamp    timestamptz not null default now(),
  action_taken text          -- e.g. 'brief_generated', 'email_sent', 'blocked'
);

create index idx_conversations_request_id on public.conversations(request_id);
create index idx_conversations_timestamp  on public.conversations(timestamp);

alter table public.conversations enable row level security;

create policy "conversations_access" on public.conversations
  for all using (
    exists (
      select 1 from public.requests r
      where r.id = request_id
        and (r.requestor_id = auth.uid() or r.owner_id = auth.uid())
    )
  );

-- ─── reviews ──────────────────────────────────────────────────────────────────

create table public.reviews (
  id           uuid primary key default uuid_generate_v4(),
  request_id   uuid not null references public.requests(id) on delete cascade,
  reviewer_id  uuid references auth.users(id) on delete set null,
  state        text not null default 'pending' check (state in (
                 'pending', 'approved', 'rejected', 'needs_info'
               )),
  comments     text,
  reviewed_at  timestamptz
);

create index idx_reviews_request_id  on public.reviews(request_id);
create index idx_reviews_reviewer_id on public.reviews(reviewer_id);

alter table public.reviews enable row level security;

create policy "reviews_access" on public.reviews
  for all using (
    exists (
      select 1 from public.requests r
      where r.id = request_id
        and (r.requestor_id = auth.uid() or r.owner_id = auth.uid())
    )
    or reviewer_id = auth.uid()
  );

-- ─── outputs ──────────────────────────────────────────────────────────────────

create table public.outputs (
  id                    uuid primary key default uuid_generate_v4(),
  request_id            uuid not null references public.requests(id) on delete cascade,
  brief_notion_page_id  text,
  figma_link            text,
  drive_link            text,
  generated_summary     text,
  generated_tasks       jsonb   -- structured task list from Claude, shape: [{title, owner, notes}]
);

create index idx_outputs_request_id on public.outputs(request_id);

alter table public.outputs enable row level security;

create policy "outputs_access" on public.outputs
  for all using (
    exists (
      select 1 from public.requests r
      where r.id = request_id
        and (r.requestor_id = auth.uid() or r.owner_id = auth.uid())
    )
  );

-- ─── notifications ────────────────────────────────────────────────────────────

create table public.notifications (
  id           uuid primary key default uuid_generate_v4(),
  request_id   uuid not null references public.requests(id) on delete cascade,
  recipient_id uuid references auth.users(id) on delete set null,
  type         text not null,   -- e.g. 'request_received', 'blocked', 'approved', 'stale_check'
  channel      text not null check (channel in ('email', 'slack')),
  sent_at      timestamptz,
  status       text not null default 'pending' check (status in ('pending', 'sent', 'failed'))
);

create index idx_notifications_recipient_id on public.notifications(recipient_id);
create index idx_notifications_status       on public.notifications(status);
create index idx_notifications_request_id   on public.notifications(request_id);

alter table public.notifications enable row level security;

create policy "notifications_access" on public.notifications
  for all using (recipient_id = auth.uid());
