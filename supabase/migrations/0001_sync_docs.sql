-- One JSON document per player profile, owned by the family's account.
-- The app merges documents record-by-record (newest wins), so the
-- server only has to store them.
create table if not exists public.sync_docs (
  owner_id   uuid        not null references auth.users (id) on delete cascade,
  profile_id text        not null,
  doc        jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (owner_id, profile_id)
);

alter table public.sync_docs enable row level security;

create policy "own docs: select" on public.sync_docs
  for select using (auth.uid() = owner_id);
create policy "own docs: insert" on public.sync_docs
  for insert with check (auth.uid() = owner_id);
create policy "own docs: update" on public.sync_docs
  for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "own docs: delete" on public.sync_docs
  for delete using (auth.uid() = owner_id);
