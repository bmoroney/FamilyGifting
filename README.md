# Family Secret Santa 🎅

A spinning-wheel gift exchange for the family. Everyone picks who they're
buying for; nobody draws themselves, and the server makes each pick so no two
people can draw the same person.

## Changing who's in the exchange

Edit `src/family.json` and put each person's photo in `public/images/`.
Picks are saved per year, so a new Christmas starts fresh on its own.

## Running locally

```sh
npm install
npm run dev      # app at http://localhost:5173, API on port 3000
```

Picks are saved in `data/assignments.json`. Set `ADMIN_PASSWORD` to try the
reset button locally, for example `ADMIN_PASSWORD=test npm run dev`.

## Deploying on Railway

1. New project → Deploy from GitHub repo → pick this repo.
2. Add a volume to the service, mounted at `/data`. Picks are kept there,
   so they survive redeploys.
3. Under Variables, set `ADMIN_PASSWORD` (needed for Dad's reset button).
4. Under Settings → Networking, generate a domain.

Railway runs `npm run build` and then `npm start`. Each push to `main` redeploys.
