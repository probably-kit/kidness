# KidNess

KidNess is a hobby cattery website in Finnish, English and Russian. Visitors can read about the cattery and browse published kittens. The owner manages listings and photos in the Russian admin panel.

## Local startup

Install Node.js 24 or later and npm. Docker Compose is optional. From the repository root:

```powershell
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Set a local PostgreSQL password in `.env` and use the same credentials in `DATABASE_URL`. URL-encode special characters in the connection string password. Keep the environment file outside version control.

Start PostgreSQL with `docker compose up -d --wait postgres` or run `npm exec tsx -- scripts/local-postgres.ts` in a separate terminal. The no-Docker command keeps its database in `.local/postgres` and needs that terminal to stay open.

```powershell
npm run build
npm exec tsx -- api/src/migrate.ts
npm exec tsx -- api/src/owner.ts
npm exec tsx -- api/src/server.ts
```

For the built app, set `SITE_ORIGIN` to the URL you open, for example `http://localhost:3190` with `PORT=3190` in this workspace. Open `/fi` for the public site or `/admin` for the owner panel. Use localhost for browser testing and HTTPS for a hosted environment.

The owner command prompts for a login and a password of at least 12 characters. It hides password entry, creates or updates the single account, and clears that owner's existing sessions. Re-run it for a password reset.

For hot reload, run `npm run dev -w web` separately, use the Vite origin as `SITE_ORIGIN`, and leave the API on port 3000 for Vite's proxy. Rebuild the shared workspace after changing its contracts.

Migrations run in order and track what was applied. Re-run the migration command after pulling changes. Back up the database and photos together before upgrading. Keep `PHOTO_DIRECTORY` private and writable by the API.

## Checks

```powershell
npm run typecheck
npm run lint
npm test
npm run check:content
npm run build
npm exec playwright test
```

The PostgreSQL integration tests launch disposable local databases. The Playwright suite uses installed Microsoft Edge, a separate local PostgreSQL instance, generated owner credentials, and temporary uploads. On Windows, run these checks in a terminal that permits PostgreSQL subprocesses and file moves inside the test directory.

## Acceptance results

All seven Edge tests passed, including public routes in Finnish, English and Russian, language switching, and the mobile owner workflow from sign-in through publication, photo management, deletion and sign-out.

Edge passed automated axe WCAG AA checks on Finnish Home, English Breed and health, Russian Contact, and Russian owner login at 320px. The sampled views fit the viewport, and keyboard navigation moved focus from the skip link to the main landmark. The local, unthrottled 390px Finnish Home run recorded LCP of 380 ms and CLS of 0. Field INP and manual screen-reader checks remain pending.

## GitHub Pages preview

```powershell
npm exec tsx -- scripts/build-pages.ts
```

The static preview is written to `.local/pages` with localized directory indexes and the `/kidness/` base path. It uses noindex and the configured Pages preview URL. Its catalogue stays empty and the owner panel and writable API require the full Node.js app. Contacts show localized pending labels until supplied. Building the preview does not publish it.

## Backup and restore

Run a nightly backup after pausing API mutations. Keep the database backup and private photo directory together under a shared timestamp. Encrypt the pair, store it off-host, and retain 30 daily backups.

- For a logical backup, use a PostgreSQL client compatible with the server, such as the container's `pg_dump` in custom format. Archive `PHOTO_DIRECTORY` from the same paused-write interval before resuming the app. Restore with `pg_restore` into a clean database and extract the matching photo archive to an empty private directory.
- For a cold backup, stop PostgreSQL cleanly after stopping the API. Copy the full database data directory or Docker volume and the photo directory while both are inactive. Restore into a clean, separate PostgreSQL instance with the same major version, platform and data-directory permissions. Keep this instance isolated from the live app and its photo store until verified.
- Point a separate API instance at the restored database and photo directory. Run `DELETE FROM sessions;` on the restored database, compare kitten and photo counts, verify cover positions and publication flags, sign in, and open a known published kitten and its cover. Check that a draft and its media are inaccessible publicly. Switch the live app only after these checks pass.

A cold restore drill on isolated PostgreSQL recovered one published fixture kitten and its cover, matched the restored WebP bytes, cleared prior sessions, and verified owner sign-in and public listing and photo access.

## Before launch

Confirm contact details, public domain and hosting, approved coat colours, publication permission for the chosen photos and any initial kitten listings, the final client text and its outstanding questions, and supported upload formats for the owner's phone. The current coat options are provisional. The local customer questionnaire is in `CUSTOMER-QUESTIONS.md` in the working copy. Deployment requires separate approval.
