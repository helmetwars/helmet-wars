-- Renames one leaderboard name to 'Player 6'. Run once in the Supabase SQL editor (project qccwbnvioyaybjbvmfdj).
update public.leaderboard set name = 'Player 6' where name = 'ngiagaaaaa';

-- Check: this should return no rows.
select name from public.leaderboard where name = 'ngiagaaaaa';
