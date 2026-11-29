-- Paste into Supabase SQL Editor once. All tables are private: service_role only.
-- Owner verified on server using Supabase Auth and OWNER_EMAIL; never expose service key.
create extension if not exists pgcrypto;

create table if not exists public.owner_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  posts_per_day int not null default 2 check (posts_per_day between 0 and 10),
  videos_per_day int not null default 1 check (videos_per_day between 0 and 10),
  active_days int[] not null default '{0,1,2,3,4,5,6}',
  publishing_paused boolean not null default false,
  language text not null default 'ar' check (language in ('ar','en')),
  updated_at timestamptz not null default now(),
  constraint valid_days check(active_days <@ array[0,1,2,3,4,5,6] and cardinality(active_days)>0)
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default '' check (char_length(title)<=180),
  content text not null default '' check (char_length(content)<=3000),
  type text not null default 'text' check(type in ('text','video')),
  media_urn text,
  status text not null default 'draft' check(status in ('draft','review','approved','scheduled','publishing','published','rejected','failed')),
  version int not null default 1,
  approved_version int,
  approved_at timestamptz,
  scheduled_at timestamptz,
  posted_at timestamptz,
  linkedin_post_id text,
  linkedin_post_url text,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exact_approval check(status not in ('approved','scheduled','publishing','published') or (approved_version=version and approved_at is not null))
);
create index if not exists posts_owner_created_idx on public.posts(user_id,created_at desc);
create index if not exists posts_due_idx on public.posts(scheduled_at) where status='scheduled';

create table if not exists public.linkedin_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  person_id text not null,
  display_name text,
  access_token_enc text not null,
  expires_at timestamptz,
  scopes text,
  updated_at timestamptz not null default now()
);

alter table public.owner_settings enable row level security;
alter table public.posts enable row level security;
alter table public.linkedin_accounts enable row level security;
-- No public/anon/authenticated policies: backend service_role performs authorized operations.

create or replace function public.posts_maintain() returns trigger language plpgsql set search_path = public as $$
begin
 new.updated_at := now();
 if (new.title,new.content,new.type,new.media_urn) is distinct from (old.title,old.content,old.type,old.media_urn) then
   if old.status in ('publishing','published') then raise exception 'Cannot edit publishing or published post'; end if;
   new.version := old.version+1;
   new.approved_version := null;
   new.approved_at := null;
   new.scheduled_at := null;
   new.status := 'draft';
 end if;
 return new;
end;$$;
drop trigger if exists post_edit_guard on public.posts;
create trigger post_edit_guard before update on public.posts for each row execute function public.posts_maintain();

create or replace function public.approve_post(p_id uuid,p_user uuid,p_version int)
returns public.posts language plpgsql security definer set search_path = public as $$
declare found_row public.posts;
begin
 update public.posts set status='approved',approved_version=version,approved_at=now(),last_error=null
 where id=p_id and user_id=p_user and version=p_version and status in ('draft','review','rejected','failed') and length(trim(content))>0
 returning * into found_row;
 if not found then raise exception 'Approval failed: post missing, changed, or empty'; end if;
 return found_row;
end;$$;

create or replace function public.schedule_post(p_id uuid,p_user uuid,p_when timestamptz)
returns public.posts language plpgsql security definer set search_path = public as $$
declare s public.owner_settings; p public.posts; n int; daily_limit int; weekday int;
begin
 select * into s from public.owner_settings where user_id=p_user for update;
 if not found then raise exception 'Settings missing'; end if;
 if s.publishing_paused then raise exception 'Publishing is paused'; end if;
 if p_when <= now()+interval '1 minute' then raise exception 'Schedule must be in the future'; end if;
 select * into p from public.posts where id=p_id and user_id=p_user for update;
 if not found or p.status<>'approved' or p.approved_version is distinct from p.version then raise exception 'Explicit approval required before scheduling'; end if;
 if p.type='video' and (p.media_urn is null or p.media_urn !~ '^urn:li:video:[A-Za-z0-9_-]+$') then raise exception 'Video media URN required before scheduling'; end if;
 weekday:=extract(dow from p_when at time zone 'Asia/Riyadh')::int;
 if not (weekday=any(s.active_days)) then raise exception 'Posting disabled on this weekday'; end if;
 daily_limit:= case when p.type='video' then s.videos_per_day else s.posts_per_day end;
 if daily_limit=0 then raise exception 'Daily publishing limit is zero'; end if;
 select count(*) into n from public.posts where user_id=p_user and type=p.type and id<>p_id
   and status in ('scheduled','publishing','published')
   and (coalesce(scheduled_at,posted_at) at time zone 'Asia/Riyadh')::date=(p_when at time zone 'Asia/Riyadh')::date;
 if n>=daily_limit then raise exception 'Daily publishing limit reached'; end if;
 if exists(select 1 from public.posts where user_id=p_user and id<>p_id and status='scheduled' and scheduled_at=p_when) then raise exception 'Another post is scheduled at this exact time'; end if;
 update public.posts set status='scheduled',scheduled_at=p_when,last_error=null where id=p_id returning * into p;
 return p;
end;$$;

create or replace function public.claim_due_posts(p_limit int default 10)
returns setof public.posts language plpgsql security definer set search_path = public as $$
begin
 return query with eligible as (
   select p.id from public.posts p join public.owner_settings s on s.user_id=p.user_id
   where p.status='scheduled' and p.approved_version=p.version and p.approved_at is not null and p.scheduled_at<=now()
   and s.publishing_paused=false
   order by p.scheduled_at asc limit least(greatest(p_limit,1),20) for update of p skip locked
 )
 update public.posts p set status='publishing' from eligible e where p.id=e.id returning p.*;
end;$$;

revoke all on function public.approve_post(uuid,uuid,int) from public,anon,authenticated;
revoke all on function public.schedule_post(uuid,uuid,timestamptz) from public,anon,authenticated;
revoke all on function public.claim_due_posts(int) from public,anon,authenticated;
grant execute on function public.approve_post(uuid,uuid,int) to service_role;
grant execute on function public.schedule_post(uuid,uuid,timestamptz) to service_role;
grant execute on function public.claim_due_posts(int) to service_role;

-- v1.1: owner-supplied engagement CSV snapshots; never fabricated API stats.
create table if not exists public.post_metrics (
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  views bigint not null default 0 check (views>=0),
  likes bigint not null default 0 check (likes>=0),
  comments bigint not null default 0 check (comments>=0),
  reposts bigint not null default 0 check (reposts>=0),
  origin text not null default 'manual_csv' check (origin='manual_csv'),
  recorded_at timestamptz not null default now(),
  primary key (user_id,post_id)
);
alter table public.post_metrics enable row level security;

-- History with no private post text, only actions and version identifiers.
create table if not exists public.post_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  previous_status text,
  status text not null,
  version int not null,
  happened_at timestamptz not null default now()
);
create index if not exists post_events_user_idx on public.post_events(user_id,happened_at desc);
alter table public.post_events enable row level security;

create or replace function public.track_post_events() returns trigger language plpgsql set search_path=public as $$
begin
  if tg_op='INSERT' then
    insert into public.post_events(user_id,post_id,previous_status,status,version)
    values(new.user_id,new.id,null,new.status,new.version);
  elsif (old.status,old.version) is distinct from (new.status,new.version) then
    insert into public.post_events(user_id,post_id,previous_status,status,version)
    values(new.user_id,new.id,old.status,new.status,new.version);
  end if;
  return new;
end;$$;
drop trigger if exists track_post_changes on public.posts;
create trigger track_post_changes after insert or update on public.posts
  for each row execute function public.track_post_events();

-- Move an already-approved scheduled item without losing approval or racing limits.
create or replace function public.reschedule_post(p_id uuid,p_user uuid,p_when timestamptz)
returns public.posts language plpgsql security definer set search_path=public as $$
declare s public.owner_settings; p public.posts; n int; daily_limit int; weekday int;
begin
 select * into s from public.owner_settings where user_id=p_user for update;
 if not found or s.publishing_paused then raise exception 'Publishing is paused or settings missing'; end if;
 if p_when <= now()+interval '1 minute' then raise exception 'Choose a future date and time'; end if;
 select * into p from public.posts where id=p_id and user_id=p_user for update;
 if not found or p.status<>'scheduled' or p.approved_version is distinct from p.version or p.approved_at is null then raise exception 'Scheduled post approval missing'; end if;
 weekday:=extract(dow from p_when at time zone 'Asia/Riyadh')::int;
 if not (weekday=any(s.active_days)) then raise exception 'Posting disabled this weekday'; end if;
 daily_limit:=case when p.type='video' then s.videos_per_day else s.posts_per_day end;
 select count(*) into n from public.posts where user_id=p_user and type=p.type and id<>p_id
  and status in ('scheduled','publishing','published')
  and (coalesce(scheduled_at,posted_at) at time zone 'Asia/Riyadh')::date=(p_when at time zone 'Asia/Riyadh')::date;
 if n>=daily_limit then raise exception 'Daily limit reached'; end if;
 if exists(select 1 from public.posts where user_id=p_user and id<>p_id and status='scheduled' and scheduled_at=p_when) then raise exception 'Time slot is already booked'; end if;
 update public.posts set scheduled_at=p_when where id=p_id returning * into p;
 return p;
end;$$;
revoke all on function public.reschedule_post(uuid,uuid,timestamptz) from public,anon,authenticated;
grant execute on function public.reschedule_post(uuid,uuid,timestamptz) to service_role;

-- Optional Shotstack renders are bound to this private owner and a saved video draft.
create table if not exists public.video_renders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  provider_id text not null,
  provider_env text not null default 'stage' check(provider_env in ('stage','v1')),
  status text not null default 'queued',
  duration int not null check(duration in (15,30,60,90)),
  aspect_ratio text not null check(aspect_ratio in ('9:16','16:9','1:1')),
  output_url text,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists renders_owner_post_idx on public.video_renders(user_id,post_id,created_at desc);
alter table public.video_renders enable row level security;

-- Additional indexes for foreign-key relations (safe to rerun).
create index if not exists post_events_post_id_idx on public.post_events(post_id);
create index if not exists post_metrics_post_id_idx on public.post_metrics(post_id);
create index if not exists video_renders_post_id_idx on public.video_renders(post_id);

-- Daily drafts prepared for Riyadh workdays.
alter table public.posts add column if not exists daily_for date;

alter table public.posts drop constraint if exists posts_daily_workday;
alter table public.posts add constraint posts_daily_workday
  check (daily_for is null or (type = 'text' and extract(dow from daily_for) between 0 and 4));

create unique index if not exists posts_owner_daily_for_idx
  on public.posts (user_id, daily_for) where daily_for is not null;

create or replace function public.save_linkedin_daily_draft(
  p_owner uuid, p_day date, p_title text, p_content text
)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  local_today date := (now() at time zone 'Asia/Riyadh')::date;
  saved_id uuid;
begin
  if p_day is null or p_day not between local_today and local_today + 7
    or extract(dow from p_day) not between 0 and 4 then
    raise exception 'Daily drafts are only available on upcoming Riyadh workdays';
  end if;
  if not exists (select 1 from public.owner_settings where user_id = p_owner for update) then
    raise exception 'Owner settings missing';
  end if;

  select id into saved_id from public.posts where user_id = p_owner and daily_for = p_day;
  if found then
    return saved_id;
  end if;

  if coalesce(char_length(trim(p_title)), 0) not between 1 and 180
    or coalesce(char_length(trim(p_content)), 0) not between 1 and 3000 then
    raise exception 'Invalid daily draft title or content';
  end if;

  if exists (
    select 1 from public.posts where user_id = p_owner
      and (lower(regexp_replace(title, '[^[:alnum:]]', '', 'g')) =
           lower(regexp_replace(p_title, '[^[:alnum:]]', '', 'g'))
        or lower(regexp_replace(content, '[^[:alnum:]]', '', 'g')) =
           lower(regexp_replace(p_content, '[^[:alnum:]]', '', 'g')))
  ) then
    raise exception 'Daily draft repeats a saved post';
  end if;

  insert into public.posts (user_id, daily_for, title, content, type, status)
  values (p_owner, p_day, trim(p_title), trim(p_content), 'text', 'draft')
  returning id into saved_id;
  return saved_id;
end;
$$;

revoke all on function public.save_linkedin_daily_draft(uuid, date, text, text)
  from public, anon, authenticated;
grant execute on function public.save_linkedin_daily_draft(uuid, date, text, text)
  to service_role;
