-- Renames every leaderboard name that breaks the rules to 'Player 1', 'Player 2', and so on.
-- Run once in the Supabase SQL editor (project qccwbnvioyaybjbvmfdj). Safe to run again.
-- If a clean name already reads 'Player 1', pick a different number first.

with flagged as (
  select name, row_number() over (order by name) as n
  from public.leaderboard
  where regexp_replace(lower(translate(name, '013457@$!|', 'oieastsi')), '[^a-z]', '', 'g') ~ '(nigg|assblaster|fuck|fck|shit|bitch|btch|cunt|nigger|nigga|faggot|fag|retard|rape|rapist|nazi|hitler|porn|dick|cock|pussy|whore|slut|bastard|kike|spic|chink|gook|wetback|tranny|dyke|twat|wank|prick|jizz|anal|anus|boob|tits|penis|vagina|sex|sexy|nude|nsfw|hentai|molest|pedo|pedophile|incest|terrorist|kys|stfu|gtfo|motherfucker|bullshit|cocksucker|dildo|dipshit|shitface|scum|spic|asshole|arsehole|dumbass|jackass|motherfuck)'
)
update public.leaderboard l
set name = 'Player ' || f.n
from flagged f
where l.name = f.name;

-- Check: this should return no rows afterwards.
select name from public.leaderboard
where regexp_replace(lower(translate(name, '013457@$!|', 'oieastsi')), '[^a-z]', '', 'g') ~ '(nigg|assblaster|fuck|fck|shit|bitch|cunt|nigger|nigga|faggot|retard|rape|nazi|hitler|porn|dick|cock|pussy|whore|slut|bastard|kike|spic|chink|wetback|tranny|twat|asshole|dumbass|jackass|motherfuck)';
