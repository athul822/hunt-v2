Go to Supabase and sign up or sign in.
In the dashboard, click New Project and select/create your organization.
Fill in the details:
Name: Hunt App
Database Password: Generate a secure password and save it somewhere safe. : byrT?m75EBJ?em7
Region: Choose a region close to your target users (e.g., Mumbai or Singapore if you are in India).
Click Create new project and wait a couple of minutes for the database to provision.

Step 2: Get your API URL and Anon Key
Once the project is ready:

Click on the Settings (gear icon) at the bottom of the left sidebar.
Select API under the project settings list.
Under the Project API keys section:
Copy the Project URL (e.g. https://xxxxxx.supabase.co).
Copy the anon public key (make sure it's the anon key, not the service_role key).
Open the 

.env
 file in your codebase and paste them:
env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here

Step 3: Run the Database Setup (SQL Editor)
You need to set up the profiles table, enable Row-Level Security (RLS), and configure a trigger to auto-create profile records when users register via email.

Click on the SQL Editor (the SQL icon) on the left sidebar.
Click New query (or New blank query).
Paste the following SQL script:
sql
-- 1. Create the profiles table
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  display_name text,
  username text unique not null,
  avatar_url text,
  role text default 'user' check (role in ('user', 'admin')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
-- 2. Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
-- 3. Create RLS Policies
-- Allow anyone to search profiles
create policy "Allow public read access to profiles" 
  on public.profiles for select 
  using (true);
-- Allow users to update only their own profile (Phase 2 Task 1)
create policy "Allow users to update own profile" 
  on public.profiles for update 
  using (auth.uid() = id);
-- Allow users to insert their own profile
create policy "Allow users to insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);
-- 4. Create a trigger function to auto-create a profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    -- Default username to email prefix + random suffix to ensure uniqueness
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1) || '_' || substring(md5(random()::text) from 1 for 4)),
    new.raw_user_meta_data->>'full_name'
  );
  return new;
end;
$$ language plpgsql security definer;
-- 5. Bind the trigger to the auth.users table
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
Click Run at the bottom-right of the SQL editor. You should see a "Success" message.
Step 4: Configure Email Signups (Optional but recommended for testing)
By default, Supabase requires users to click a confirmation link sent to their email before they can sign in. To disable this for easy testing:

Click on Authentication in the left sidebar, then click Providers in the sub-menu.
Expand the Email provider.
Toggle Confirm email to OFF (disabled).
Click Save.
Now, when users register in your app, they will be signed in immediately without needing to verify their email address.

Step 5: Create the Contests Table & Storage Bucket
1. Open the SQL Editor in Supabase, create a new query, and run the following script to set up the contests table and enable RLS:

```sql
-- 1. Create the contests table
create table public.contests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 50),
  description text,
  creator_id uuid references public.profiles(id) on delete cascade not null,
  latitude double precision not null,
  longitude double precision not null,
  search_latitude double precision not null,
  search_longitude double precision not null,
  radius int default 500 check (radius between 100 and 2000),
  treasure_photo_url text not null,
  clue text not null,
  validation_type text default 'code' check (validation_type in ('code', 'ar')),
  secret_code text,
  ar_anchor_image_url text,
  ar_text text,
  ar_verified boolean default false,
  difficulty text default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  status text default 'active' check (status in ('draft', 'active', 'completed', 'cancelled')),
  max_participants int default 10 check (max_participants between 2 and 100),
  expires_at timestamptz default (now() + interval '24 hours'),
  created_at timestamptz default now(),
  proximity_clues jsonb
);

-- 2. Enable Row Level Security (RLS)
alter table public.contests enable row level security;

-- 3. Create RLS Policies
-- Allow public read access to active contests
create policy "Allow public read access to active contests"
  on public.contests for select
  using (status = 'active');

-- Allow users to insert their own contests
create policy "Allow users to insert their own contests"
  on public.contests for insert
  with check (auth.uid() = creator_id);

-- Allow users to update only their own contests
create policy "Allow creators to update own contests"
  on public.contests for update
  using (auth.uid() = creator_id);
```

2. (Optional) Supabase Storage is **NOT** required for now. Image uploads (Treasure photos & Target photos) are processed via the free image hosting API (`freeimage.host`) during the testing phase, so you do not need to configure any Supabase Storage buckets or policies.

### Step 6: Create the Contest Participants Table
Run the following SQL in your Supabase SQL Editor to support players joining hunts:

```sql
-- 1. Create the contest_participants table
create table public.contest_participants (
  id uuid primary key default gen_random_uuid(),
  contest_id uuid references public.contests(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  joined_at timestamptz default now(),
  status text default 'joined' check (status in ('joined', 'playing', 'completed', 'abandoned')),
  completed_at timestamptz,
  unique(contest_id, user_id)
);

-- 2. Enable Row Level Security (RLS)
alter table public.contest_participants enable row level security;

-- 3. Create RLS Policies
-- Allow anyone to read participant status
create policy "Allow public read access to participants"
  on public.contest_participants for select
  using (true);

-- Allow users to join a contest
create policy "Allow users to join contests"
  on public.contest_participants for insert
  with check (auth.uid() = user_id);

-- Allow users to update their own participation status
create policy "Allow users to update own participation"
  on public.contest_participants for update
  using (auth.uid() = user_id);
```


alter table public.contests add column proximity_clues jsonb;

### Step 7: Checkpoint Hunt — Schema Migration

Run the following SQL in your Supabase SQL Editor to add checkpoint game mode support:

```sql
-- 1. Add game_type to contests (defaults to 'direct' for all existing hunts)
ALTER TABLE public.contests
  ADD COLUMN IF NOT EXISTS game_type text DEFAULT 'direct'
    CHECK (game_type IN ('direct', 'checkpoint'));

-- 2. Add checkpoints JSONB column (stores ordered array of checkpoint objects)
ALTER TABLE public.contests
  ADD COLUMN IF NOT EXISTS checkpoints jsonb DEFAULT NULL;

-- 3. Add checkpoint traversal order
ALTER TABLE public.contests
  ADD COLUMN IF NOT EXISTS checkpoint_order text DEFAULT 'sequential'
    CHECK (checkpoint_order IN ('sequential', 'any'));

-- 4. Track per-player checkpoint progress in participants table
ALTER TABLE public.contest_participants
  ADD COLUMN IF NOT EXISTS checkpoint_progress jsonb DEFAULT '[]'::jsonb;
```

**Checkpoint object shape** (stored in `contests.checkpoints`):
```json
[
  {
    "order": 1,
    "label": "Checkpoint 1",
    "latitude": 12.345,
    "longitude": 78.901,
    "radius": 30,
    "clue": "Look for the red door near the fountain",
    "verificationType": "auto",
    "arAnchorImageUrl": null,
    "arText": null
  }
]
```
