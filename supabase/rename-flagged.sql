-- Renames every leaderboard name the name filter refuses to 'Player' plus four characters.
-- Run once in the Supabase SQL editor (project qccwbnvioyaybjbvmfdj). Safe to run again.
-- Players whose names are renamed see "Your name was flagged, change it" the next time they open the menu.

update public.leaderboard
set name = 'Player' || substr(md5(name), 1, 4)
where regexp_replace(lower(translate(name, '013457@$!|', 'oieastsi')), '[^a-z]', '', 'g') ~ '(anus|arsehole|asshole|bastard|bitch|boob|btch|bullshit|chink|cock|cocksucker|cunt|dick|dildo|dipshit|dumbass|dyke|fag|faggot|fck|fuck|gook|gtfo|hentai|hitler|incest|jihad|jizz|kike|kys|molest|motherfucker|nazi|nigga|nigger|nsfw|nude|pedo|pedophile|penis|porn|prick|pussy|rape|rapist|retard|shit|shitface|slut|spic|stfu|terrorist|tits|tranny|twat|vagina|wank|wetback|whore)';

-- Check: this should return no rows afterwards.
select name from public.leaderboard
where regexp_replace(lower(translate(name, '013457@$!|', 'oieastsi')), '[^a-z]', '', 'g') ~ '(anus|arsehole|asshole|bastard|bitch|boob|btch|bullshit|chink|cock|cocksucker|cunt|dick|dildo|dipshit|dumbass|dyke|fag|faggot|fck|fuck|gook|gtfo|hentai|hitler|incest|jihad|jizz|kike|kys|molest|motherfucker|nazi|nigga|nigger|nsfw|nude|pedo|pedophile|penis|porn|prick|pussy|rape|rapist|retard|shit|shitface|slut|spic|stfu|terrorist|tits|tranny|twat|vagina|wank|wetback|whore)';
