# Hackathon log

- **Project:** BreakRoom
- **Event:** Build Break
- **What it does:** A local-first sandbox mission playground that runs allowlisted diagnostics, Python, URL inspection, and benchmark missions with live output and run history.
- **Live app:** https://jembot21.github.io/breakroom/
- **Repo:** https://github.com/jembot21/breakroom
- **Frontend:** GitHub Pages (React + Vite)
- **Convex deployment:** https://calculating-fennec-925.convex.cloud
- **Components:** none
- **Partner stack:** convex, instabox
- **Convex features:** schema, tables, indexes, queries, mutations, actions
- **Auth:** none
- **AI models:** none
- **Started:** 2026-12-17T06:19:00Z
- **Last updated:** 2026-12-17T07:56:00Z

## Partner evidence

- **Convex:** run schema, realtime query, mutations, and action wiring (`convex/schema.ts`, `convex/runs.ts`, `convex/execute.ts`)
- **Instabox:** optional sandbox execution path and environment configuration (`convex/execute.ts`, `convex/missionLogic.ts`)

## Log

### 2026-12-17 - working tree
Built BreakRoom v1 with a local demo executor, allowlisted mission UI, responsive terminal output, run history, Convex backend with scheduled executor action and Instabox wake/exec path, and safety validation (`src/main.tsx`, `src/missions.ts`, `src/demoStore.ts`, `convex/schema.ts`, `convex/runs.ts`, `convex/execute.ts`).

### 2026-12-17 - deployed
Convex production deployed, frontend published via GitHub Pages workflow, public repo created for Build Break Week 1 submission.
