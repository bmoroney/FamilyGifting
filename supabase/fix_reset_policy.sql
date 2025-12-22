-- Run this in your Supabase SQL Editor to allow the "Reset" button to work!

create policy "Allow anon delete assignments"
on public.assignments
for delete
to anon
using (true);
