# SR Creation Portfolio — Supabase Setup Guide

## Step 1: Create Supabase Project
1. Go to https://supabase.com and sign up / log in
2. Click "New Project" → name it "srcreation"
3. Set a strong database password → click "Create"
4. Wait ~2 minutes for it to provision

## Step 2: Get Your Keys
1. In your project dashboard → go to Settings → API
2. Copy:
   - Project URL  (looks like: https://abcdefgh.supabase.co)
   - anon / public key  (long string starting with eyJ...)
3. Open the file: `js/supabase.js`
4. Replace:
   - `'https://YOUR_PROJECT.supabase.co'`  →  your Project URL
   - `'YOUR_ANON_KEY'`  →  your anon key

## Step 3: Create Database Tables
Go to Supabase → SQL Editor → paste and run this SQL:

```sql
-- Gallery table
create table gallery (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  category text not null default 'portrait',
  media_url text not null,
  media_type text not null default 'image',
  featured boolean default false,
  created_at timestamp with time zone default now()
);

-- Services table
create table services (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text,
  icon text default 'fa-camera',
  price text,
  sort_order int default 0
);

-- Testimonials table
create table testimonials (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  role text,
  avatar_url text,
  message text not null,
  stars int default 5
);

-- Contact messages
create table contacts (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  email text not null,
  subject text,
  service text,
  message text not null,
  read boolean default false,
  created_at timestamp with time zone default now()
);

-- Site settings (key-value)
create table settings (
  id uuid default gen_random_uuid() primary key,
  key text unique not null,
  value text
);
```

## Step 4: Set Row Level Security (RLS) Policies
Run this SQL to allow public reads and authenticated writes:

```sql
-- Enable RLS
alter table gallery enable row level security;
alter table services enable row level security;
alter table testimonials enable row level security;
alter table contacts enable row level security;
alter table settings enable row level security;

-- Public can read gallery, services, testimonials, settings
create policy "Public read gallery" on gallery for select using (true);
create policy "Public read services" on services for select using (true);
create policy "Public read testimonials" on testimonials for select using (true);
create policy "Public read settings" on settings for select using (true);
-- Anyone can insert contacts (contact form)
create policy "Public insert contacts" on contacts for insert with check (true);

-- Authenticated admin can do everything
create policy "Admin all gallery" on gallery for all using (auth.role() = 'authenticated');
create policy "Admin all services" on services for all using (auth.role() = 'authenticated');
create policy "Admin all testimonials" on testimonials for all using (auth.role() = 'authenticated');
create policy "Admin all contacts" on contacts for all using (auth.role() = 'authenticated');
create policy "Admin all settings" on settings for all using (auth.role() = 'authenticated');
```

## Step 5: Create Admin User
1. In Supabase → Authentication → Users → "Invite user"
2. Enter your email and set a password
3. That's your admin login for the portfolio!

## Step 6: Create Storage Bucket (for photo uploads from device)
1. In Supabase → Storage → "New bucket"
2. Name it exactly: `portfolio`
3. Check "Public bucket" → Create
4. Go to Storage → Policies → Add policy for `portfolio` bucket:
   - Allow public reads: `true`
   - Allow authenticated uploads: `auth.role() = 'authenticated'`

Or run this SQL:
```sql
insert into storage.buckets (id, name, public) values ('portfolio', 'portfolio', true);

create policy "Public read storage" on storage.objects for select using (bucket_id = 'portfolio');
create policy "Auth upload storage" on storage.objects for insert with check (bucket_id = 'portfolio' AND auth.role() = 'authenticated');
create policy "Auth delete storage" on storage.objects for delete using (bucket_id = 'portfolio' AND auth.role() = 'authenticated');
```

## Step 7: Open Your Portfolio
- Open `index.html` in your browser to see the portfolio
- Open `admin/login.html` to access the admin panel
- Login with the email/password you created in Step 5

## Features
- Public Portfolio: Hero, Gallery with filter & lightbox, Services, About, Testimonials, Contact form
- Admin Dashboard: Manage gallery (add/edit/delete photos & videos), services, testimonials, messages, site settings
- All data stored in Supabase — no backend server needed!
