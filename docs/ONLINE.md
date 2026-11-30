# Online play

One small Node server (`server/`) runs the matches and also serves the game. Players only send what
they press; the server decides movement, hits, damage, items and score.

## On your own network

```bash
npm run online
```

It prints an address such as `http://192.168.1.20:8787`. Friends on the same Wi-Fi open it, one
person creates a room, and the others type the code. macOS may ask to allow incoming connections.

Some Wi-Fi networks (schools, hotels, guest networks) stop devices reaching each other. A local
server cannot get around that.

## How the game gets through

1. It tries a **WebSocket** on the same web port as the page.
2. If the network or a proxy refuses that (no connection within 3.5 s, or no answer), it switches by
   itself to **ordinary web requests** (`/ws/http/...`), which look like any web page's traffic. Players
   on either kind can share a room. This path is a little slower: roughly the network's round trip
   plus 30 ms.
3. If the line drops, the game reconnects by itself and takes the same place back. The server holds a
   place for 25 seconds.

A network that blocks the game's address altogether cannot be got around, and the game does not try.

## Friends

Each browser has a friend code (six letters or numbers, on the home page under Friends). Give it to a
friend, and type theirs in to add them. No account is needed. The list and names are kept in that
browser only. While a friend is in a room, the home page shows the room code with a Join button; the
page asks the server every 15 seconds, and the server answers only for the codes asked about. The
friend code itself is never sent to people in a room.

Friends are seen only while they are in a room, so a friend on the menu shows as not in a room. A new
version of the game needs the server and the page redeployed together: until the server is updated,
friend checks and Join show "out of date".

## Any Wi-Fi: a public server

Put the same server on a public host with HTTPS. Everyone then connects outward to it over the
ordinary secure web port, which nearly every network allows. Nobody connects to anybody's computer.
Without this step, only people who can reach the computer running the server can play together.

**Done on 2026-11-29:** https://helmet-wars.onrender.com (Render, free plan). The page at
https://helmet-wars.vercel.app uses it. After changing `shared/` or `server/`, push, then use Manual
Deploy in the Render dashboard and redeploy the page.

- `render.yaml` describes the service for Render: in Render choose New, Blueprint, and pick
  the repository. Free plans sleep when idle and take a while to wake.
- Before opening it to the public, note that the server does not check who owns a cosmetic.
- The `Dockerfile` builds the game and server. A host that runs containers and supports WebSockets
  can use it as is. It has not been tried in Docker yet.
- The server reads `PORT`, and answers `/health`.
- Open the host's address to play; nothing else to configure.
- If the page is hosted somewhere else (for example Vercel), build it with
  `VITE_ONLINE_SERVER=wss://your-server/ws`. The game tries that server first, then the machine
  that served the page.

## Limits for now

- Rooms live in memory: restarting the server ends them. Run one copy only.
- Up to 8 players a room. Friends can join a running match with the code.
- Closing or reloading the page loses your place; only a dropped line is rejoined.
- There are no accounts, so the server cannot check who owns a cosmetic, and coins and XP are still
  kept in each browser.
- Shots are judged against where targets were on the shooter's screen, up to a quarter of a second.
- Not tested: real internet delay, packet loss, a real restrictive network (blocking was simulated),
  phones, more than two people at once.
