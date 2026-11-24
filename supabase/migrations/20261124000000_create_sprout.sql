-- Sprout's initial schema. Apply once to a Supabase project as postgres.
-- No app credentials or demo users are included. All app access requires sign-in.
begin;

-- Internal validation helpers are deliberately outside the exposed public schema.
create schema if not exists sprout_private;
revoke all on schema sprout_private from public, anon, authenticated;

create table public.profiles (
  id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  initials text not null check (char_length(btrim(initials)) between 1 and 4),
  avatar_url text check (char_length(avatar_url) <= 2048)
);

-- Text content IDs preserve the existing curated restaurant slugs and mock IDs.
-- New content gets UUID-shaped text IDs by default; user IDs are actual Auth UUIDs.
create table public.gardens (
  id text primary key default gen_random_uuid()::text check (char_length(btrim(id)) between 1 and 128),
  name text not null check (char_length(btrim(name)) between 1 and 200),
  categories text not null default '',
  price text not null default '' check (price ~ '^\${0,4}$'),
  description text,
  photo_url text
);

create table public.memberships (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  garden_id text not null references public.gardens(id) on delete cascade,
  joined_at timestamptz not null default now(),
  last_visited_at timestamptz,
  primary key (user_id, garden_id)
);
create index memberships_garden_idx on public.memberships(garden_id);

create table public.ideas (
  id text primary key default gen_random_uuid()::text check (char_length(btrim(id)) between 1 and 128),
  garden_id text not null references public.gardens(id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  text text not null check (char_length(btrim(text)) between 1 and 280),
  status text not null default 'seed' check (status in ('seed', 'selected', 'implemented')),
  created_at timestamptz not null default now(),
  selected_at timestamptz,
  implemented_at timestamptz,
  flower_style text not null default 'daisy',
  constraint ideas_lifecycle check (
    (status = 'seed' and selected_at is null and implemented_at is null)
    or (status = 'selected' and selected_at is not null and implemented_at is null)
    or (status = 'implemented' and selected_at is not null and implemented_at is not null)
  ),
  constraint ideas_dates check (
    (selected_at is null or selected_at >= created_at)
    and (implemented_at is null or implemented_at >= selected_at)
  )
);
create index ideas_garden_status_idx on public.ideas(garden_id, status, created_at desc);
create index ideas_author_idx on public.ideas(author_id);

create function sprout_private.valid_poll_options(options jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
begin
  if jsonb_typeof(options) is distinct from 'array' then return false; end if;
  if jsonb_array_length(options) not between 2 and 20 then return false; end if;
  if exists (
    select 1 from jsonb_array_elements(options) o
    where jsonb_typeof(o) is distinct from 'object'
       or jsonb_typeof(o->'id') is distinct from 'string'
       or jsonb_typeof(o->'label') is distinct from 'string'
       or char_length(btrim(o->>'id')) not between 1 and 128
       or char_length(btrim(o->>'label')) not between 1 and 200
  ) then return false; end if;
  return (select count(*) = count(distinct o->>'id') from jsonb_array_elements(options) o);
end;
$$;

create table public.polls (
  id text primary key default gen_random_uuid()::text check (char_length(btrim(id)) between 1 and 128),
  garden_id text not null references public.gardens(id) on delete cascade,
  question text not null check (char_length(btrim(question)) between 1 and 280),
  options jsonb not null check (sprout_private.valid_poll_options(options)),
  created_at timestamptz not null default now(),
  closes_at timestamptz check (closes_at is null or closes_at > created_at)
);
create index polls_garden_idx on public.polls(garden_id, created_at desc);

create table public.poll_votes (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  poll_id text not null references public.polls(id) on delete cascade,
  option_id text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, poll_id)
);
create index poll_votes_counts_idx on public.poll_votes(poll_id, option_id);

create table public.replies (
  id text primary key default gen_random_uuid()::text check (char_length(btrim(id)) between 1 and 128),
  author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  idea_id text references public.ideas(id) on delete cascade,
  poll_id text references public.polls(id) on delete cascade,
  text text not null check (char_length(btrim(text)) between 1 and 2000),
  created_at timestamptz not null default now(),
  constraint replies_one_target check (num_nonnulls(idea_id, poll_id) = 1)
);
create index replies_idea_idx on public.replies(idea_id, created_at);
create index replies_poll_idx on public.replies(poll_id, created_at);
create index replies_author_idx on public.replies(author_id);

create table public.reactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('water', 'seed_upvote', 'reply_upvote')),
  idea_id text references public.ideas(id) on delete cascade,
  reply_id text references public.replies(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint reactions_valid_target check (
    (kind in ('water', 'seed_upvote') and idea_id is not null and reply_id is null)
    or (kind = 'reply_upvote' and idea_id is null and reply_id is not null)
  )
);
create unique index reactions_one_per_idea on public.reactions(user_id, kind, idea_id) where idea_id is not null;
create unique index reactions_one_per_reply on public.reactions(user_id, reply_id) where reply_id is not null;
create index reactions_idea_counts_idx on public.reactions(idea_id, kind);
create index reactions_reply_counts_idx on public.reactions(reply_id);

-- Definer triggers can lock parent records without granting app users UPDATE on
-- ideas/polls. Locks serialize validation against concurrent owner changes.
create function sprout_private.validate_reaction()
returns trigger language plpgsql security definer set search_path = '' as $$
declare idea_status text;
begin
  if new.kind in ('water', 'seed_upvote') then
    select status into idea_status from public.ideas where id = new.idea_id for share;
    if idea_status is distinct from (case when new.kind = 'water' then 'selected' else 'seed' end) then
      raise exception 'Reaction is not allowed at this idea stage' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;
create trigger reactions_validate before insert or update on public.reactions
for each row execute function sprout_private.validate_reaction();

create function sprout_private.validate_reply()
returns trigger language plpgsql security definer set search_path = '' as $$
declare idea_status text;
begin
  if new.idea_id is not null then
    select status into idea_status from public.ideas where id = new.idea_id for share;
    if idea_status is null or idea_status = 'seed' then
      raise exception 'Replies require a selected or implemented idea' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;
create trigger replies_validate before insert or update on public.replies
for each row execute function sprout_private.validate_reply();

create function sprout_private.validate_vote()
returns trigger language plpgsql security definer set search_path = '' as $$
declare poll_options jsonb; closing timestamptz;
begin
  select options, closes_at into poll_options, closing from public.polls where id = new.poll_id for share;
  if poll_options is null or not exists (
    select 1 from jsonb_array_elements(poll_options) o where o->>'id' = new.option_id
  ) then
    raise exception 'Invalid poll option' using errcode = '23514';
  end if;
  if closing is not null and closing <= clock_timestamp() then
    raise exception 'This poll has closed' using errcode = '23514';
  end if;
  new.updated_at := clock_timestamp();
  return new;
end;
$$;
create trigger poll_votes_validate before insert or update on public.poll_votes
for each row execute function sprout_private.validate_vote();

create function sprout_private.protect_poll_options()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.options is distinct from old.options and exists (
    select 1 from public.poll_votes where poll_id = old.id
  ) then
    raise exception 'Cannot change options after voting starts' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger polls_protect_options before update on public.polls
for each row execute function sprout_private.protect_poll_options();

-- Remove Supabase's default API grants before granting only supported operations.
revoke all on table public.profiles, public.gardens, public.memberships, public.ideas,
  public.polls, public.poll_votes, public.replies, public.reactions from public, anon, authenticated;
grant usage on schema public to authenticated;
grant select on table public.profiles, public.gardens, public.memberships, public.ideas,
  public.polls, public.poll_votes, public.replies, public.reactions to authenticated;
grant insert (id, name, initials, avatar_url), update (name, initials, avatar_url) on public.profiles to authenticated;
grant insert (user_id, garden_id), update (last_visited_at), delete on public.memberships to authenticated;
grant insert (id, garden_id, author_id, text) on public.ideas to authenticated;
grant insert (user_id, poll_id, option_id), update (option_id) on public.poll_votes to authenticated;
grant insert (id, author_id, idea_id, poll_id, text) on public.replies to authenticated;
grant insert (user_id, kind, idea_id, reply_id), delete on public.reactions to authenticated;
-- Only trusted administration can seed gardens/polls or select/implement ideas.
grant all on table public.profiles, public.gardens, public.memberships, public.ideas,
  public.polls, public.poll_votes, public.replies, public.reactions to service_role;

alter table public.profiles enable row level security;
alter table public.gardens enable row level security;
alter table public.memberships enable row level security;
alter table public.ideas enable row level security;
alter table public.polls enable row level security;
alter table public.poll_votes enable row level security;
alter table public.replies enable row level security;
alter table public.reactions enable row level security;

create policy profiles_read on public.profiles for select to authenticated using (true);
create policy profiles_create_self on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy profiles_update_self on public.profiles for update to authenticated
using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy gardens_read on public.gardens for select to authenticated using (true);
create policy ideas_read on public.ideas for select to authenticated using (true);
create policy ideas_submit_self on public.ideas for insert to authenticated
with check (author_id = (select auth.uid()) and status = 'seed' and selected_at is null and implemented_at is null);
create policy polls_read on public.polls for select to authenticated using (true);
create policy replies_read on public.replies for select to authenticated using (true);
create policy replies_submit_self on public.replies for insert to authenticated with check (author_id = (select auth.uid()));

create policy memberships_read_self on public.memberships for select to authenticated using (user_id = (select auth.uid()));
create policy memberships_join_self on public.memberships for insert to authenticated with check (user_id = (select auth.uid()));
create policy memberships_visit_self on public.memberships for update to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy memberships_leave_self on public.memberships for delete to authenticated using (user_id = (select auth.uid()));

create policy votes_read_self on public.poll_votes for select to authenticated using (user_id = (select auth.uid()));
create policy votes_insert_self on public.poll_votes for insert to authenticated with check (user_id = (select auth.uid()));
create policy votes_change_self on public.poll_votes for update to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy reactions_read_self on public.reactions for select to authenticated using (user_id = (select auth.uid()));
create policy reactions_insert_self on public.reactions for insert to authenticated with check (user_id = (select auth.uid()));
-- Historical support can be removed by its author without changing idea status.
create policy reactions_remove_self on public.reactions for delete to authenticated using (user_id = (select auth.uid()));

-- Aggregate-only RPC intentionally bypasses RLS on private interaction records.
-- It returns no user IDs, limits scope to one garden, and requires an Auth user.
-- Missing rows mean zero. Count rows have target_type idea/reply/poll and kind
-- water/seed_upvote/reply_upvote/vote; option_id is only populated for poll votes.
create function public.garden_engagement(p_garden_id text)
returns table (target_type text, target_id text, kind text, option_id text, total bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign-in required' using errcode = '42501'; end if;
  return query
    select 'idea'::text, r.idea_id, r.kind, null::text, count(*)
    from public.reactions r join public.ideas i on i.id = r.idea_id
    where i.garden_id = p_garden_id group by r.idea_id, r.kind
    union all
    select 'reply'::text, r.reply_id, r.kind, null::text, count(*)
    from public.reactions r join public.replies reply on reply.id = r.reply_id
    left join public.ideas i on i.id = reply.idea_id
    left join public.polls p on p.id = reply.poll_id
    where coalesce(i.garden_id, p.garden_id) = p_garden_id group by r.reply_id, r.kind
    union all
    select 'poll'::text, v.poll_id, 'vote'::text, v.option_id, count(*)
    from public.poll_votes v join public.polls p on p.id = v.poll_id
    where p.garden_id = p_garden_id group by v.poll_id, v.option_id;
end;
$$;
revoke all on function public.garden_engagement(text) from public, anon, authenticated;
grant execute on function public.garden_engagement(text) to authenticated;
revoke all on all functions in schema sprout_private from public, anon, authenticated;
-- The poll CHECK invokes its validator for trusted administrative writes.
grant usage on schema sprout_private to service_role;
grant execute on function sprout_private.valid_poll_options(jsonb) to service_role;

commit;
