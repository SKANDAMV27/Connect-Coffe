# Connect Coffee bot on the office web server

The bot moves from Railway to the office web server (122.166.114.36), next to the ASKworX services.
It uses the host PostgreSQL and the host Caddy, and answers at https://connect.askworx.in. The admin
panel stays on Vercel.

## One-time setup

Everything runs as the Linux user **connect-coffee** (SSH port 22). The bot's files sit in `~/connect`.

1. **Admin (sudo):** the database `connect_coffee_db` and its user `connect_coffee` exist. Still to do:
   `sudo usermod -aG docker connect-coffee`, and this Caddy block:
   ```caddyfile
   connect.askworx.in {
   	reverse_proxy 127.0.0.1:8094
   }
   ```
   `sudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy`
2. **DNS (BigRock, askworx.in):** A record `connect` -> 122.166.114.36.
3. **Settings:** the source is in `~/connect/src` (the repository's `bot/` folder); `~/connect/.env`
   (chmod 600) is `deploy/server/.env.example` filled in from Railway's Variables page.
4. **Build first** (no start yet): `cd ~/connect/src && docker compose -f compose.server.yml --env-file ~/connect/.env build`

## The switch (one copy only)

The bot sends offers and broadcasts on its own schedule, so two copies send everything twice.

1. **Stop the Railway connect-bot service** (remove the active deployment).
2. **Database:** `pg_dump --format=custom --no-owner --no-acl -f ~/connect/railway.dump "<Railway DATABASE_PUBLIC_URL>"`,
   then `pg_restore --no-owner --no-acl -d "<DATABASE_URL from ~/connect/.env>" ~/connect/railway.dump`.
3. **Uploads:** copy Railway's `/app/uploads` into `~/connect/uploads`, then
   `docker run --rm -v connect-coffee_bot-uploads:/u -v ~/connect/uploads:/from alpine sh -c 'cp -a /from/. /u/ && chown -R 10001 /u'`.
4. **Start:** `docker compose -f compose.server.yml --env-file ~/connect/.env up -d --wait`;
   `curl https://connect.askworx.in/healthz` answers `ok`.
5. **Meta** (developers.facebook.com → Connect Coffee Bot → WhatsApp → Configuration): callback URL
   `https://connect.askworx.in/webhook`, the same verify token; Verify and save.
6. **Admin panel (Vercel):** `VITE_API_URL=https://connect.askworx.in`, redeploy, sign in.
7. Send the cafe number a WhatsApp message and check the reply and the panel.

Back to Railway if something is wrong: stop this copy (`cc stop`), start Railway, and set the Meta
callback URL and `VITE_API_URL` back.

## Day to day

```sh
alias cc='docker compose -p connect-coffee -f ~/connect/src/compose.server.yml --env-file ~/connect/.env'
cc ps; cc logs -f --tail 100
cc up -d --build --wait      # after new source is copied into ~/connect/src
```

Backups: a daily `pg_dump` of `connect_coffee_db`, plus the `connect-coffee_bot-uploads` volume, copied
off the server.
