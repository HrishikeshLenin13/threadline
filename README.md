# Threadline

A text-only community feed built with Next.js, TypeScript and PostgreSQL. Read the latest conversations, publish a post, leave a comment, like a post or open a member’s profile. Search filters the current view by author or text.

**Deployment status** · Configured for Netlify. Publication is pending.

![Desktop feed in light mode](docs/desktop.png)

<p><img src="docs/mobile.png" width="285" alt="Mobile feed in dark mode"> <img src="docs/profile.png" width="285" alt="A member profile on a phone"></p>

## Shared editing

Every signed-in member can edit or delete **any** post. This is intentional for the MarkTrack exercise. Editing changes the body and edit time while leaving the original author and publication time intact. Deletion requires confirmation and cascades to comments and reactions. Anyone with an account can remove demo content, so this model is appropriate only for a shared exercise.

## How it works

- Next.js App Router renders the feed on the server. The React client handles the composer, search, profile links, theme preference, accessible Radix menus, dialogs and optimistic likes with rollback. Geist, Tailwind CSS and Lucide provide the visual system.
- The same-origin JSON endpoint in `app/api/route.ts` validates input, checks sessions and limits attempts. Passwords are hashed with salted scrypt. Random session tokens live in HTTP-only, SameSite cookies with Secure on HTTPS. PostgreSQL holds only their SHA-256 digests. Sessions expire after 30 days.
- Drizzle ORM talks to Neon over HTTP. `lib/feed.ts` batches the reads and exposes public author fields only. Posts sort newest first. This small community loads its feed and replies together. A larger deployment would need cursor pagination.
- `db/schema.ts` defines users with unique email addresses, expiring sessions, authored posts, comments and reactions. The reaction key pairs a user with a post. The limits table stores expiring counters. Schema history is in `drizzle/`.

## Local setup

Use Node.js 22.18 or later in the 22.x line and an empty Neon Postgres database or development branch. From a fresh clone run

```sh
npm ci
cp .env.example .env
```

Set these values locally. Keep the file out of version control.

| Name | Purpose |
| --- | --- |
| DATABASE_URL | Private Neon PostgreSQL connection string with SSL. The only variable needed by the deployed application. |
| DEMO_ONE | Seed and browser test password for alex@example.com |
| DEMO_TWO | Seed and browser test password for maya@example.com |
| PW_CHANNEL | Optional installed Playwright browser channel, e.g. chrome |

Use two different random demo passwords of 12–128 characters. Generate each independently with `openssl rand -hex 16`. Run

```sh
npm run migrate
npm run seed
npm run dev
```

Open [localhost:3000](http://localhost:3000). On a fresh database the seed inserts 12 fictional members, 60 posts, 123 comments and 311 likes. Deterministic IDs and conflict handling let it run again without duplicating records or changing passwords. It restores missing seed rows, so avoid reseeding after reviewers begin. Run `npm run generate` after changing the Drizzle schema and review the generated SQL before migrating.

## Checks

Use a seeded development branch for tests. Keep the reviewer passwords available in the environment. The tests start the production build on loopback port 3187 and clean up their own temporary posts and account.

```sh
npm run typecheck
npm run lint
npm run build
npx playwright install chromium
npm test
```

With Chrome already installed, run `PW_CHANNEL=chrome npm test` in place of the last two commands. Tests exercise validation, session persistence, mobile interactions, shared editing, cross-account consistency, comments, reactions, failed writes, profile counts and unauthenticated requests.

## Netlify

Import this repository from GitHub on a Netlify Free team. Choose `main` and the repository root. The checked-in `netlify.toml` specifies Node 22, `npm run build` and `.next`. Use Netlify’s Next.js runtime. Add **DATABASE_URL** to the site environment before deploying and ensure it is available to functions. Never prefix it with NEXT_PUBLIC_. The existing Threadline Neon database is already migrated and seeded. A new database needs the migration and seed commands above once.

After deployment, test the HTTPS address in a private browser window. Sign in as each reviewer, create a disposable post, edit it from the second account, refresh and remove it. Check the site again after the database has been idle. Update the deployment status above with the live URL. Keep demo passwords out of the repository.
