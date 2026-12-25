-- A profile picture: a small square JPEG that travels with the name. Kept in the row, not in
-- Storage, so the rules for the profile cover it and deleting the account deletes it.
alter table public.users
  add column avatar text
  check (char_length(avatar) <= 60000 and avatar ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$');
grant update (avatar) on public.users to authenticated;
