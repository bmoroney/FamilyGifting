-- Create the participants table
create table public.participants (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  image text not null, -- Stores the public path to the image (e.g., '/images/dad.jpg')
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create the assignments table
create table public.assignments (
  id uuid default gen_random_uuid() primary key,
  giver_id uuid references public.participants(id) not null,
  receiver_id uuid references public.participants(id) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(giver_id), -- A person can only give one gift
  unique(receiver_id) -- A person can only receive one gift
);

-- Enable RLS (Row Level Security)
alter table public.participants enable row level security;
alter table public.assignments enable row level security;

-- Policies (Keep it simple for this family app: Public read, Anon insert)
create policy "Allow public read access to participants"
  on public.participants for select
  to anon
  using (true);

create policy "Allow public read access to assignments"
  on public.assignments for select
  to anon
  using (true);

create policy "Allow anon insert to assignments"
  on public.assignments for insert
  to anon
  with check (true);

-- Initial Data Seed (Optional: Only run if you want to preload)
-- insert into public.participants (name, image) values
--   ('Mom', '/images/mom.jpg'),
--   ('Dad', '/images/dad.jpg'),
--   ('Jack', '/images/jack.jpg'),
--   ('Brendan', '/images/brendan.jpg'),
--   ('Grace', '/images/grace.jpg');
