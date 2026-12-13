# Secret Santa draw

A small site for a Secret Santa among friends who live far apart.

- Each person opens the link, picks their name, enters their email and sees who they gift.
- The server makes the draw once (one random loop: nobody gets themselves, no two people swap, and Avisheik never gets Madhumitha) and keeps it in the database. The pairs are never in the code or the page, so nobody can peek, the organiser included.
- Each name and each email can be used only once. Coming back with the same name and email (on any device) shows the same match.

## Deploy on Vercel

1. Import this GitHub repo at vercel.com/new (no build settings needed).
2. In the project, open **Storage**, add **Upstash for Redis** (free) and connect it to the project. It adds `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
3. In **Settings > Environment Variables**, add `ADMIN_KEY` with a password only you know.
4. Redeploy. Share the `*.vercel.app` link.

## Organiser

Open the site with `#organiser` at the end of the link. With your `ADMIN_KEY` you can reset one name (if someone picked the wrong name; matches stay the same) or wipe everything and make a fresh draw.

## Changing names

Edit `NAMES` and `FORBIDDEN` in `api/_lib.js`, then use "Wipe everything and redraw".
