-- Okumeow production schema for Supabase (idempotent — safe to run in SQL Editor).
-- Includes Auth profiles, Friendships, Book Logs (with quotes & tags), Pro-gated Blog Posts,
-- Book Club memberships, indexes, strict RLS policies, and the Avatars storage bucket.

-- ---------- 1. Profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null default '',
  bio text not null default '',
  location text not null default '',
  website text not null default '',
  avatar_url text,
  is_pro boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists location text not null default '';
alter table public.profiles add column if not exists website text not null default '';
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists is_pro boolean not null default false;
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

alter table public.profiles enable row level security;

drop policy if exists "Profiles are readable by signed-in users" on public.profiles;
drop policy if exists "Profiles are readable publicly" on public.profiles;
create policy "Profiles are readable publicly"
  on public.profiles for select
  to anon, authenticated
  using (true);

drop policy if exists "Users insert their own profile" on public.profiles;
create policy "Users insert their own profile"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Users update their own profile" on public.profiles;
create policy "Users update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- ---------- 2. Friendships ----------
create table if not exists public.friendships (
  id bigint generated always as identity primary key,
  requester_id uuid not null references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  check (requester_id <> addressee_id),
  unique (requester_id, addressee_id)
);

create index if not exists friendships_addressee_idx on public.friendships (addressee_id);
create index if not exists friendships_requester_idx on public.friendships (requester_id);

alter table public.friendships enable row level security;

drop policy if exists "Members read their friendships" on public.friendships;
create policy "Members read their friendships"
  on public.friendships for select
  to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));

drop policy if exists "Users send friend requests" on public.friendships;
create policy "Users send friend requests"
  on public.friendships for insert
  to authenticated
  with check ((select auth.uid()) = requester_id and status = 'pending');

drop policy if exists "Addressee accepts requests" on public.friendships;
create policy "Addressee accepts requests"
  on public.friendships for update
  to authenticated
  using ((select auth.uid()) = addressee_id)
  with check ((select auth.uid()) = addressee_id);

drop policy if exists "Members remove friendships" on public.friendships;
create policy "Members remove friendships"
  on public.friendships for delete
  to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));

-- Helper used by policies: are these two users accepted friends?
create or replace function public.are_friends(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester_id = a and f.addressee_id = b) or (f.requester_id = b and f.addressee_id = a))
  );
$$;

-- ---------- 3. Book Logs (Library, Reviews, Quotes & Tags — always free) ----------
create table if not exists public.book_logs (
  user_id uuid not null references public.profiles (id) on delete cascade,
  book_id text not null,
  book jsonb not null,
  shelf text check (shelf in ('read', 'want_to_read')),
  is_favorite boolean not null default false,
  rating numeric(2, 1) check (rating >= 0.5 and rating <= 5),
  review text,
  read_date text,
  is_reread boolean not null default false,
  tags text[] not null default '{}',
  quotes jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

alter table public.book_logs add column if not exists read_date text;
alter table public.book_logs add column if not exists is_reread boolean not null default false;
alter table public.book_logs add column if not exists tags text[] not null default '{}';
alter table public.book_logs add column if not exists quotes jsonb not null default '[]'::jsonb;

create index if not exists book_logs_user_updated_idx on public.book_logs (user_id, updated_at desc);

alter table public.book_logs enable row level security;

drop policy if exists "Read own and friends logs" on public.book_logs;
create policy "Read own and friends logs"
  on public.book_logs for select
  to authenticated
  using ((select auth.uid()) = user_id or public.are_friends((select auth.uid()), user_id));

drop policy if exists "Write own logs" on public.book_logs;
create policy "Write own logs"
  on public.book_logs for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Update own logs" on public.book_logs;
create policy "Update own logs"
  on public.book_logs for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Delete own logs" on public.book_logs;
create policy "Delete own logs"
  on public.book_logs for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ---------- 4. Blog Posts (Okumeow Pro members only for publishing) ----------
create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  book_id text not null,
  book jsonb not null,
  title text not null check (char_length(trim(title)) > 0),
  body text not null check (char_length(trim(body)) >= 10),
  tags text[] not null default '{}',
  rating numeric(2, 1) check (rating >= 0.5 and rating <= 5),
  contains_spoilers boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists blog_posts_created_idx on public.blog_posts (created_at desc);
create index if not exists blog_posts_user_idx on public.blog_posts (user_id, created_at desc);

alter table public.blog_posts enable row level security;

drop policy if exists "Blog posts are publicly readable" on public.blog_posts;
create policy "Blog posts are publicly readable"
  on public.blog_posts for select
  to anon, authenticated
  using (true);

drop policy if exists "Pro users publish own blog posts" on public.blog_posts;
create policy "Pro users publish own blog posts"
  on public.blog_posts for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.is_pro = true
    )
  );

drop policy if exists "Pro users update own blog posts" on public.blog_posts;
create policy "Pro users update own blog posts"
  on public.blog_posts for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own blog posts" on public.blog_posts;
create policy "Users delete own blog posts"
  on public.blog_posts for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ---------- 5. Book Club Memberships ----------
create table if not exists public.book_club_members (
  user_id uuid not null references public.profiles (id) on delete cascade,
  club_id text not null,
  joined_at timestamptz not null default now(),
  primary key (user_id, club_id)
);

alter table public.book_club_members enable row level security;

drop policy if exists "Users read own club memberships" on public.book_club_members;
create policy "Users read own club memberships"
  on public.book_club_members for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users join clubs" on public.book_club_members;
create policy "Users join clubs"
  on public.book_club_members for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users leave clubs" on public.book_club_members;
create policy "Users leave clubs"
  on public.book_club_members for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ---------- 6. Explicit Data API Grants ----------
grant select on public.profiles, public.blog_posts to anon;
grant select, insert, update, delete on
  public.profiles,
  public.friendships,
  public.book_logs,
  public.blog_posts,
  public.book_club_members
  to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- ---------- 7. Signup Helpers ----------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    lower(coalesce(new.raw_user_meta_data ->> 'username', 'okuyucu_' || substr(new.id::text, 1, 8))),
    coalesce(new.raw_user_meta_data ->> 'display_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.username_available(name text)
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.profiles where username = lower(name));
$$;
grant execute on function public.username_available(text) to anon, authenticated;

-- Allows an authenticated user to permanently delete their own account (required by App Store & Play Store).
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public, auth as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;
  delete from auth.users where id = uid;
end;
$$;
revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;

-- ---------- 8. Avatars Storage Bucket & Policies ----------
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "Avatar images are publicly readable" on storage.objects;
create policy "Avatar images are publicly readable"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'avatars');

drop policy if exists "Users upload own avatar" on storage.objects;
create policy "Users upload own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users update own avatar" on storage.objects;
create policy "Users update own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users delete own avatar" on storage.objects;
create policy "Users delete own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
