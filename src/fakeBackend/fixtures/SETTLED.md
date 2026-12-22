# What the fake data shows once it has settled

Nothing here waits on a clock. A screen is settled when the reads below have
answered. Start a capture then, on every build.

## Start screen (`/`)

The showcase index, signed in. There is no login.

It waits for two reads, both answered immediately:

1. `GET /health/startup` — `ready: true`.
2. `GET /api/v1/git-credentials` — the account in `account.ts`
   (`username` `fake-user`).

Once settled the heading is **thefactory-ui showcase** and the line under it
is **Signed in as fake-user**. Until the second read answers, the line is
**Signing in…**. No images.

A build without `VITE_API_BASE_URL` and `VITE_BEARER_TOKEN` is the ordinary
showcase and does not show that line.

## Run slots (`GET /api/v1/process-runs/slots`)

Answered immediately from `FAKE_RUN_SLOTS` in `workQueue.ts`:

- cap 10, working 7
- `waiting` empty
- `planningWaiting` empty

That is the supervisor queue's snapshot (seven of ten, nobody in line). It
does not change over time. A process-run page's own slot states are drawn
from the fixtures passed into that scene, not from this route.
