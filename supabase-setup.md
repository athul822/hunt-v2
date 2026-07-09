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