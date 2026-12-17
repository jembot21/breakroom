# BreakRoom

BreakRoom is a sandbox mission playground: choose an allowlisted diagnostic, Python, URL inspection, or benchmark mission and watch its output land live.

## Local run

```bash
npm install
npm run dev
```

With no `VITE_CONVEX_URL`, the app runs in demo mode with an in-memory mock executor. It works without an account or login.

## Convex setup

Run `npx convex dev`, set `INSTABOX_API_KEY` and `INSTABOX_MACHINE_ID` in Convex environment variables, then set `VITE_CONVEX_URL` for the frontend. The Convex schema and functions are in `convex/`.

## Deploy sketch

Build with `npm run build`, host the `dist/` directory on Vercel or Convex static hosting, and deploy the Convex functions alongside it.

## Safety model

Missions are an allowlist. Server-side commands are fixed and built only from validated parameters. Python snippets are capped at 2,000 characters and reject common filesystem, process, socket, dynamic import, eval, and exec tokens. URL inspection accepts HTTP(S), public hosts, and ports 80/443 only. Execution is capped at 20 seconds and output is capped at 8,000 characters. The real isolation boundary is the Instabox sandbox.
