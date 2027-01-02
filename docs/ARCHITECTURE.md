# Architecture

`thefactory-ui` is the shared UI package every `thefactory-*` app consumes. Its consumers are:

- **`thefactory-overseer-desktop`** — Electron renderer (React 19).
- **`thefactory-overseer-web`** — Vite + React 19 SPA.
- **Upcoming React Native mobile app** — shares `tokens/` and `headless/` verbatim, swaps `web/` for `native/`. Targets React 19 (RN 0.76+).

**The package is an "app without an app".** It ships the almost-complete scaffold — primitives, compounds, the full icon set, screen-level CSS, the project-icon picker registry, design tokens, and the consumer-facing UI conventions that bind them. A consuming app fills in **only data wiring** (contexts, services, routing, platform-specific I/O). One CSS tweak here propagates to desktop, web, and mobile at once; an icon added here is available to every consumer's project-icon picker; a screen pattern lifted here stops being three slightly-different copies.

When a new pattern surfaces in a consumer, it earns its keep in this package as soon as a second consumer would render it.

## The three-client model

`thefactory-ui` exists to serve a deliberate client architecture:

- **`thefactory-overseer-web` is the first-class client** and the source of all new behaviour — the only client with _both_ a big-screen and a small-screen (narrow viewport) experience.
- **`thefactory-overseer-desktop` (desktop) is big-screen only** — it mirrors web's big-screen methodology.
- **`thefactory-overseer-mobile` is small-screen only** — it mirrors web's small-screen methodology.

Desktop and mobile _stem from_ web: a big-screen behaviour built on web is translated to desktop, a small-screen behaviour to mobile. `thefactory-ui` is the shared layer that makes those translations cheap — tokens, headless logic, and the `web/` + `native/` primitive pairs are written once here so each consumer is mostly data wiring. When adding to this package, prefer additive, optional props so a change made for one client never breaks another.

The three clients mirror each other as closely as each host platform allows, and this package is what holds them together:

- **Tokens, headless hooks/stores, business logic, badge math, sanitisers and form state machines all live here.** Logic two clients need lives in `src/headless/` (or `src/tokens/` for visual primitives), never duplicated in a client.
- **`src/web/` and `src/native/` are presentation peers with identical public APIs** — same component name, same prop surface, same headless hook underneath, modulo platform-required differences (native `Modal` vs DOM `Modal`, etc.).
- **A shared piece lands here first, then clients pull it in.** Once a real second consumer exists, lifting is mandatory — but don't lift speculatively; a lift waiting on its second consumer is filed as a deferred feature naming that trigger.
- **Drift between clients is a bug in this package** — a diverging `useFoo` is a missing `src/headless/useFoo.ts`.

## Layer split

Four sub-layers, enforced by [scripts/check-uikit-boundaries.sh](../scripts/check-uikit-boundaries.sh) as `prebuild` and `pretest`. A future React Native client imports `tokens/` and `headless/` verbatim and only writes its own `native/` peer to `web/`.

| Layer        | Path            | Contents                                                  | May import              |
| ------------ | --------------- | --------------------------------------------------------- | ----------------------- |
| **tokens**   | `src/tokens/`   | Palette, semantic light/dark, metrics, motion, shadows    | Pure TS only            |
| **headless** | `src/headless/` | React-only state machines / hooks                         | React                   |
| **web**      | `src/web/`      | Tailwind primitives + compounds, icons, hand-authored CSS | React, `react-dom`, DOM |
| **native**   | `src/native/`   | RN equivalents of the same primitives + compounds         | React, `react-native`   |

```
consumers (thefactory-overseer-desktop, thefactory-overseer-web, RN app)
   │
   ▼
src/index.ts           ─── root barrel re-exports `./web` + `./headless` + `./tokens`
   │
   ├──► src/web/       ─── DOM + Tailwind components (Button, Modal, Markdown, …)
   │       └── styles/ ─── hand-authored CSS layers + generated tokens.css + screen CSS
   │
   ├──► src/headless/  ─── React-only logic
   │
   └──► src/tokens/    ─── pure TS; CSS variables generated from this
```

`src/fakeBackend/` sits outside this tree: see [Fake backend](#fake-backend-srcfakebackend).

## `thefactory-ui` vs `thefactory-tools` — what consumers import from where

`thefactory-ui` is the shared **UI / React** spine. `thefactory-tools` is the shared **backend-logic** package the Fastify backend is built on. A consumer app (web, desktop, mobile) gets:

- **From `thefactory-ui`** — tokens, primitives, compounds, headless hooks, the backend SDK surface (`thefactory-ui/headless/api`). This is the default; reach here first. Pure `thefactory-tools` helpers an app needs (the git/diff family — `parseUnifiedDiff`, `countPatchAddDel`, `generateHunkPatch`, `getFilePatch`, `getPRUrl`, `mergeUnstagedWithUntracked`; and the process readers — `processStepStates`, `processRunProgress`, `processParkChoices`, `stepChainSummary`, plus the `Process*` types) are re-exported from `thefactory-ui/headless`; import them there, so the app keeps a single dependency edge to `thefactory-ui` and `thefactory-tools` stays an internal detail of the spine.
- **From `thefactory-tools` directly** — _only_ pure, node-free helpers whose output must byte-match the backend's own derivation. Currently that is `getChatContextKey` / `getChatContext` from `thefactory-tools/utils`: they derive the `chatKey` used for routing and cost-aggregate lookups, so a client-side re-implementation that drifts from the backend silently breaks (it did — cost totals read `$0` because the client queried `projects/X` while the backend stored `/projects/X`). Each client re-exports these through its own `core/chats/chatKey.ts` shim.

The direct-`thefactory-tools` exception is deliberately narrow: pure functions, no node dependencies, and a hard "must match the backend exactly" justification. Everything else an app needs from `thefactory-tools` is routed through `thefactory-ui`'s re-export.

## Embedded project apps (the App view)

A project can ship its own **app surface** — a self-contained web app the Overseer embeds in its
**App** tab. `ProjectAppView` (`web/` = an `<iframe>`, `native/` = a `<WebView>`) renders it; the URL
comes from `useProjectAppView`, which mints a short-lived **view token** and points the frame at the
host route `…/projects/<id>/view/<file>?viewToken=…`. The host serves the project's `metadata.appDir`
(falling back to the checkout root) with `Cache-Control: no-store`. The app talks back to the host only
through the **`OverseerBridge` postMessage protocol** (`headless/utils/appBridge.ts`; the `data.*` / `settings.*` payloads are read by thefactory-tools' `projectAppDataQueryOf` / `projectAppDataPutOf` / `projectAppDataRefOf` / `projectAppSettings*Of`, the same readers the backend's App capture harness answers with) — `data.*`,
`files.*`, `activities.*`, `settings.*`, `live-data.*`, `user.current`, `toolCalls.*`, `work.start`, `nav.*`, `run.read`, `run.open`, `chat.discuss`/`chat.requestSidebar`,
`story.create`, etc.; the host holds every credential, the app never does.

### Unsaved changes (`overseer:app.dirty`)

An app tells the host its unsaved state, fire-and-forget, once at boot and whenever it changes (the
boot post is what clears a stale state after the app reloads itself inside a still-mounted frame):

```js
parent.postMessage({ type: 'overseer:app.dirty', payload: { dirty: true, message: '2 scenarios not saved.' } }, '*')
// …and { dirty: false } once saved or discarded. `message` is optional.
```

(On native the app posts the same object through `window.ReactNativeWebView.postMessage(JSON.stringify(…))`.)
`APP_DIRTY_TYPE` / `parseAppDirtyPayload` / `appDirtyLeaveMessage` (`headless/utils/appDirty.ts`) read it;
a payload without a boolean `dirty` is ignored. `useAppDirtyGuard(mountKey)` holds the state per mounted
app — a new `mountKey` (project + surface URL + remount key, so every host remount and project switch)
starts clean — and while dirty it blocks leaving through the shell's **leave guard** with the app's
message, or `APP_DIRTY_DEFAULT_MESSAGE` ("This app has unsaved changes. Leave anyway?").

The leave guard is generic: `LeaveGuardStore` (`headless/utils/leaveGuardStore.ts`) holds blockers
(`useLeaveBlocker(message | null)`) and runs a leave-intent at once or holds it for the person
(`useRequestLeave()(proceed)`); a confirmed leave runs with blocking suspended so the navigations it
makes go through. Hosts render the question in the forms' discard-style `ConfirmDialog` ("Unsaved
changes", one destructive **Leave**, X / Esc / back stays):

- **web / desktop** — `RouterLeaveGuard` (`thefactory-ui/web`) wraps the routes. It patches the router's
  navigator so any `navigate` / link to another pathname asks (a query-only change, e.g. an App deep-link,
  does not), intercepts back / forward (`popstate`, reverted and replayed on confirm), and adds
  `beforeunload` while anything blocks. The sidebar's project switch, which sets the active project before
  it navigates, goes through `useRequestLeave`. Desktop's main process answers the renderer's
  `beforeunload` (`will-prevent-unload`) with a native Leave / Stay box, since Electron would otherwise
  cancel the close silently.
- **native** — `LeaveGuard` (`thefactory-ui/native`) sits above the navigator and the nav drawer; the App
  screen routes its removal through `usePreventRemove` → `useRequestLeave`, and the drawer's project switch
  through `useRequestLeave`.

### Live data, the person, starting work and the URL (`live-data.*`, `user.current`, `work.start`, `nav.*`)

Requests (page → host, `{ id, type, payload }`) are answered with `buildBridgeResponse`; a notification
or a push has no `id` and gets no answer. None of them has a timeout on the host side.

**Declared source ids.** A project declares task live-data sources in its `package.json`
(`factory.liveData`, e.g. WarGames' `official-sources`); the backend stores each as
`<projectId>:<declared id>` and subscribes the project. An app names its sources by the **declared**
id; `projectSourceId` maps it (an id already under this project is kept, any other is prefixed, so an
app can never name another project's source), and `findAppSource` accepts only a source whose stored
id matches **and** whose `projectId` is this project. Answers name the source by its declared id again
(`declaredSourceId`). Logic: `headless/utils/appLiveData.ts`; dispatcher: `api/liveDataBridge.ts`.

| Message | Payload | Answer |
| --- | --- | --- |
| `live-data.read` | `{ sourceId? }` | Without `sourceId`: every subscribed source as before (`SubscribedRecords[]`, stored ids), each with `{ autoUpdate, freshnessMs, lastRefreshedAt }` added when the source is known. With `sourceId`: a one-entry array `[{ sourceId: <declared>, recordType, records, autoUpdate, freshnessMs, lastRefreshedAt }]` (`lastRefreshedAt` is `null` before the first refresh). |
| `live-data.refresh` | `{ sourceId }` | The backend's `RefreshResult` `{ sourceId: <declared>, recordType, itemCount, at, error? }`. It waits for the task, which can take minutes; a failed run is `error` in the result, not a rejected request. |
| `live-data.schedule` | `{ sourceId, autoUpdate, freshnessMs? }` | `{ autoUpdate, freshnessMs }` as stored. Sends only `{ autoUpdate, freshness? }`, the fields a task source accepts; a backend 400 comes back as the request's error. |
| `user.current` | — | `{ name, email?, username? }` from the stored git credentials (`GET /git-credentials`, redacted): the connected GitHub account (`tokenSource: 'oauth'`) first, else the first credential that names someone. `name` is the username — a credential's own `name` is its label ("GitHub OAuth (login)") and is used only when it has no username. None: error `No account connected`. (`utils/appUser.ts`, `api/userBridge.ts`.) |
| `toolCalls.slips` / `toolCalls.stats` | `{ sinceDays?, toolName?, kind?, agent?, limit? }` (fields of the wrong kind dropped) | The tool calls agents got wrong across every project (`GET /tool-call-slips`, newest first) or their counts overall, per kind, per agent · model and per tool (`GET /tool-call-slips/stats`) — `headless/api/toolCallsBridge.ts`. thefactory-tools' own App reads them on its Tool calls page. |
| `work.start` | `{ title, description, features?: [{ title, description }], processId?, files?: string[] }` | Shown to the person over the App view (`useAppWorkStart` → web `AppWorkStartDialog`, native `AppWorkStartSheet`): title, description and features, editable until Start makes the story, and the `files` that go with it listed in full (`WorkFilesList`, web + native). `files` are project-relative paths, git-ignored ones too, at most `STORY_FILES_MAX` (24); a path that is absolute, has a `..` or `\\` part, or a list over the limit is refused before anything shows. **Start** makes the story with them (`createStory` body `files`): the backend checks each against the checkout as an answer's files are (`.git`, notes, logins, `.env*` refused; ≤ 50 MB each, ≤ 200 MB together) and keeps a copy in `.factory/story-files/<storyId>/`, so every step agent of its runs — API and CLI alike — is handed exactly those bytes at the same paths, however the originals change later. A refused or missing file fails Start before the story is made, naming the file. **Start** makes a story, one feature per asked feature (none asked: the work as one feature, since a run works features), then `start-work` with `mode: 'process'` on exactly those features → `{ status: 'started', storyId, runId? }`. **Cancel** / X / dismissing the sheet → `{ status: 'declined' }`. It waits as long as the person takes (no ask expires); asks queue first come first shown (`AppWorkStartStore`). A failed Start keeps its progress (`startAppWork` carries on from the story it made, never a second one) and shows the error for another Start. When the App view unmounts or remounts (`mountKey`), every open ask is declined with `reason: 'The app was closed before an answer.'` — the page that asked is gone. |
| `nav.current` | — | The deep-link as before, plus `appUrl`: the absolute Overseer URL of the app's route (web / desktop `window.location.href`; mobile `Linking.createURL('projects/<id>/app', { queryParams })`, the `thefactory-overseer://` scheme). Without a deep-link the answer is `{ appUrl }` alone (apps already ignore an answer without `view`). |

**Pushes** (host → page, no `id`, `buildBridgePush`), delivered by `ProjectAppView`'s `pushes` channel
(`useAppBridgePushes(projectId)` → `AppPushChannel`):

- `overseer:live-data.changed { sourceId: <declared id>, status: 'fetching' | 'fresh' | 'error', at }` on
  the WS `liveData:updated` of one of this project's own sources (the event's `projectId`, or a stored id
  under the project when it names none). `at` is when the host received it. Global and other projects'
  sources are not pushed.
- `overseer:data.changed { collection }` on the WS `data:updated` (DataStorage record upsert / delete) of
  this project's records (`scope === projectId`); `collection` is the record `type` — what `data.*` calls
  `type`. The app's own `data.put` / `data.delete` produce one too.
- `overseer:run.changed { runId, storyId?, parentRunId? }` on the WS `process:run-update` of one of this
  project's runs, the first time it is seen and then only when its status, step, stop, ask or who holds
  the stop changes — never for a cost or clock tick (`AppRunChangeFilter`); once for a deleted run already
  pushed. A nested run names its parent, so an app following the top run reads it again with `run.read`.

**`overseer:nav.changed { view, params }`** (page notification). The app says where it is; the host
mirrors it in its own URL with the same encoding `nav.open` / `appDeepLinkFromParams` read
(`appDeepLinkQuery`; `parseAppDeepLink` turns number / boolean params into strings and drops route
params): web / desktop `setSearchParams(…, { replace: true })`, mobile `router.setParams(appDeepLinkParamsPatch(…))`
(stale params cleared). It is a query-only replace — no history entry, no iframe / WebView remount, no
leave-guard ask (the guard asks only on a pathname change). `ProjectAppView` handles it when given
`onNavChanged` and records the reported deep-link as the push baseline first, so the `deepLink` prop that
comes back from the URL change is **not** echoed to the app as `nav.open`.

**Agents.** Chat agents have no tool to refresh a live-data source or change its schedule yet (no
live-data names in thefactory-tools' `ALL_CHAT_AGENT_TOOLS`, no host extra tool in the backend).

**`overseer:feature.request { targetProjectId, title, summary?, description?, doneWhen?, references? }`**
(request). A request to ANOTHER project, confirmed by the person before it is sent: `useAppFeatureRequest`
(headless) queues the asks like `work.start` — none expires, a remount declines them — and
`AppFeatureRequestDialog` (web) / `AppFeatureRequestSheet` (native) show where it goes and let the person
edit title, summary, description and done-when lines (one per line, blank ones dropped on Send); the
`references` are listed, not editable. Send files it through `POST /feature-requests` from the app's
project (`featureRequestBody`). The answer is `{ status: 'sent', requestId }` or `{ status: 'declined',
reason? }`; a request to the app's own project is refused before it is shown.

**The progress strip above the app** (`AppRunStrip`, web and native; showcase scene `app-run-strip`). For one
root run of the project Overseer draws where it stands above the embedded app. `appRunStripRun` picks it: one that
waits for the person, else one that works, else the newest. Dev counts one-shot runs only (`isProcessOneShot(run.plan)`),
as its Processes tab has the others; Template has no such tab, so there every run counts and a badge on App always has
its run below it. It draws a thin bar, the step, what is happening now, and — Show all — its steps and a feed.
It is host UI and nothing of it goes over this bridge, so every template has it and an app can never answer a
permission for the person. `useAppRunStrip` picks the run from `useProcessRuns` and answers through `useProcessRun`,
the run page's own calls, only from a press and once per stop; a press shows at once and a refusal puts the ask back
with a word. `appRunStripView` (pure) words it: `plainActivityLines` turns the agents' transcripts (CLI or API) into
lines a person who does not read code follows, and leaves out what names a tool, file, id or command. Allow is
offered only when the strip can name the exact site or package; any other ask, and one that needs more than buttons,
opens the full run (`onOpenRun`). Try again on a run the person stopped revives it and then retries its step. An
ended run stays until dismissed (kept per project on the device, native takes the app's `storage`) or until the next.

**`overseer:stories.list` / `runs.list` / `requests.list`** (read-only, `dispatchWorkBridge`): summaries
of the project's stories, its root process runs, and the feature requests it sent
(`{ id, title, targetProjectId, status, references, updatedAt }` — what an app shows of where its
requests stand; nothing else of a request leaves the host).

**`overseer:projects.list` / `groups.list`** (read-only, `dispatchProjectsBridge`): every project the
person sees, and the groups they are in, each without the tools projects (`visibleProjects`,
`visibleGroups`). A project's `mainGroupId` names its group; the References app's Settings offer both
to tick.

**`overseer:chat.requestSidebar { runId?, message? }`** (request, read by `parseAppChatSidebar`). With
a `runId`, the host opens that process run's own chat (`openAppRunChat` → `POST /process-runs/:runId/chat`,
created the first time) — beside the app on web / desktop, as the chat sheet on mobile — sends `message`
into it when given (without waiting for the reply, as `chat.discuss` sends its seed) and answers
`{ context }`; without one it shows the project's chat as before and a `message` is dropped.

**`overseer:files.put` / `files.list` / `files.remove` / `files.save`** (requests, `dispatchFilesBridge`,
`headless/api/filesBridge.ts`). Files an app hands over, kept by the backend for the app's own project —
a project named in the payload is ignored — and saved to the person's device. thefactory-tools' readers
(`projectAppFilesPutOf` and its peers) check each payload before anything is sent, and a refusal, theirs
or the backend's, reaches the app as the sentence it is.

| Message | Payload | Answer |
| --- | --- | --- |
| `files.put` | `{ folder, files: [{ name, mediaType, base64 }] }` | `{ files }`, each `{ folder, name, mediaType, bytes, keptAt }` as kept |
| `files.list` | `{ folder? }` | the kept files, never their bytes |
| `files.remove` | `{ folder, name }` | `{ removed }` |
| `files.save` | `{ name, mediaType, base64 }`, `{ kept: { folder, name }, name? }`, or `{ document, format, name }` | `{ saved }` |

`files.save` ends in the platform's own save, the required `saveFile` (`SaveAppFile`) of
`useProjectDataBridge`: web and desktop pass `saveAppFile` (`thefactory-ui/web`), a browser download;
mobile passes its share sheet. A `document` (`StructuredDocument`) is made into a `pdf` or `word` file by the backend and not kept. A kept file is read with the authenticated client as a `Blob`, so on
native its bytes stay out of JS until they are written. `{ saved: false }` is the person cancelling,
which only the iOS share sheet tells: a download, and Android's share sheet, answer `true` once shown.
Nothing on the host side times out. A message is at most about 28 MB; the native `ProjectAppView` reads
it from JSON once.

**`overseer:run.read { runId }` or `{ storyId }`** (request, `dispatchRunBridge`). Where a run of the
app's own project stands, read live: `{ id, storyId?, title, state, step?, ask?, updatedAt }`, or `null`
once the run is gone or the story has none (a story's newest top run). `state` is `queued` (not started, or
waiting on other work), `running` (at work, or its agent manager holds the stop), `waiting` (on the person;
`ask` is the ask's title, `Sign off` at the sign-off gate, else the stop's message), `done`, `failed` or
`stopped`. `step` reads down the nested runs the current step is working, joined with ` · `
("Apply source revision r4 · Implement"); absent once it ended. Another project's run is refused
(`appRunStateOf`, `headless/utils/appRunState.ts`). The person-facing pages already show all of it, and a
chat agent reads runs with `getProcessRun`, so there is no new agent tool.

**`overseer:run.open { runId }`** (request, web, desktop and mobile `ProjectAppTab`). Opens the page of one of
the project's process runs, `/projects/<id>/process-runs/<runId>`: the host navigates (web) or pushes
the screen (mobile) and answers `{ ok: true }`; without a `runId` it answers an error. An app's run
rows open the run this way; its chat is one step further, on the run's page.

**`overseer:work.start { …, processId? }`.** An app may name the process its work runs by. Start then
opens the launch card straight away — no choice of a process run or the chat (`StartWorkTarget.processId`,
`useStartWork().open(target, 'process')`) — and the card keeps that process: `storyLaunchGrant` puts it in
the launch's args, marks the grant `processFixed` (the card hides its process-or-chat switch and a
suggestion never changes the process) and launches with it whatever the card sends. The person picks the
agent. (The launch card needs the app's providers, so it has no showcase scene.)

Showcase: `app-feature-request` (`from-reference`, `minimal`, `sending`, `send-failed`),
`app-work-start` (`features`, `no-features`, `files`, `file-missing`, `start-failed`), `tool-call-ask-rows`
(`start-feature-work-files`: the agent's `startFeatureWork` with `files`), `live-data-task-source`
(`schedule`). The Live data edit form of a task source (`sourceToForm` → `adapterKind: 'task'`) shows its
name and script read-only and saves only `{ freshness, autoUpdate }` (`formToSourcePatch`,
`LiveDataTaskSourceFields` web + native).

### Pointing at a page from a chat

A chat points at its project's app or at a website opened beside it (`useAppPointing` for the bar, the page and the composer's note rows; `useRemoteBrowser` for a website). Notes are the generated `ChatAppNote` (`AppNote` is its name here): a pick or mark becomes one through `withAppNote` (app) or `toChatAppNote` (website), both through thefactory-tools' `chatAppNoteOfPage`, so every note keeps its page (`source`) and who made it (`author`). Labels come from the tools' `appNoteTargetLabel` / `appNoteSourceLabel`; the UI keeps no copy. The agent's notes are those on its stored replies (`CompletionAssistantMessage.appNotes`, read by `agentAppNotesOf(messages)`), with what the socket's `chats:app-note` said since laid over them by `useLiveAgentAppNotes` (added / updated / removed; `shown` flashes the note): `useAppPointing` runs it for its `context`, so a host passes the chat's `context` and its `agentNotes` and nothing else. **Scopes for group and Overseer chats:** the backend holds a chat's browsers in a scope: a project's id, `group:<id>` for a group chat or a group run's chat, or the Overseer chat's own. `useRemoteBrowser({ projectId, context })` passes a project's id when the page is of a project (a project chat's own, or the one a person picked in the menu); with none (`''`) `REMOTE_BROWSER_ROUTES` takes the chat family, so a group or Overseer chat opens a website with no project picked, and the backend stamps the chat's group on its notes. Hosts never default to the group's first project. Scenes: `point-at-things`, `point-at-things-phone`, `agent-notes` (incl. `agent-live`); native `point-phone-*`.

**Shared host pieces.** `PageBesideChat` (web + native) is the one layout: the chat and the page each keep their place in the tree, so neither mounts again as the page opens, the space narrows or the chat shows; narrower than `PAGE_BESIDE_CHAT_MIN_WIDTH_PX` (exported) it is a phone, and `onNarrowChange` tells the host so it puts the bar under the page instead of above the composer. A group or Overseer chat passes its projects as the composer's `pointingProjects`: `ComposerAddMenu` asks which project in the same menu (the same sheet on native) and hands the choice to `onPointAtApp(projectId)` / `onOpenWebsite(projectId)` (`appPointingChoices`). A browser the agent shares goes in `AppPointingBar`'s `share` (the composer's `pointingShare`) while pointing at the app, else in `ChatBody`'s `agentShare`, under its latest message. **The app page:** after a note, `ProjectAppView` turns the bridge's picker on again when Keep picking is on. `useAppPagePlaces` asks the bridge's `overseer:locate` (thefactory-tools `assets/projectApp/bridge.js`) where picked elements sit now, on load, when notes come or go, and once a resize settles, so badges stay on what they point at; the same answer names the page (`appPageTitle`: the route inside the app, else the document title). An app note's `source.title` is the host's (`appPointingSource(deepLink)`), else that page name. `nextAppNoteId` gives ids no other note has, across messages and sends in flight.

### The in-app browser: Open here, recordings and local addresses

- **Open here.** An attached HTML page that left its file drops Pick (`attachmentPointingModes(…, onFile)`) and offers "Open here in the in-app browser" beside Back to the file (`AttachmentLeftActions`; each client's `onOpenHere`), which opens that page beside the chat as a website.
- **Recording.** Record on the website bar starts a recording of the page (`RemoteBrowserStore` `startRecording` / `stopRecording` under `useRemoteBrowser`, its `onRecorded` adding the clip to the composer; `remoteBrowserBarRecording`); while it runs the timer chip shows (`RecordingPill` through `useRemoteBrowserRecordingPill`: elapsed of 10:00, a warning near the end, Stop), and a recording stopped at its cap says so (`remoteBrowserRecordingNotice`, `remoteBrowserRecordingCapped`). The clip arrives as a chat file with its pages visited. Its viewer shows the Pages visited strip under the video (`RecordingPageStrip`, `recordingPageStrip`, a page's name from `recordingPageName`), and a moment note is named after the page it showed (`momentWithPage`, `notesPageEntries` in the notes panel).
- **Local addresses.** A page on this computer or its network is refused with `code: 'localAddress'` (`remoteBrowserLocalRefusalOf`); the bar then shows `RemoteBrowserLocalAddressBar` (web and native), naming the host with "Allow this local address", which posts the host to `allowed-hosts` (`allowLocalAddress`) and opens the page again.
- **Pointing again from a sent note.** Point at it again on a sent note opens its file with `earlier` set; `chatFileEarlierNotes` / `attachmentEarlierNotes` give the notes already sent on that file, shown faded under Earlier in the notes panel (`notesPanel` `earlier`), each saying whose message and when, their marks dimmed.
- **Routes.** `REMOTE_BROWSER_ROUTES` (`remoteBrowserApi.ts`) calls `/projects/:projectId/remote-browser/…` for a project's page and the chat-scoped `/remote-browser/…?context=` otherwise, for sessions, input, notes, recording start and stop and allowed hosts alike.

Showcase: `browserRecording` and the part 4 states of `attachmentPointing` (`attachmentPointingWeb`, native `browserRecordingViews`, `attachmentPointingViews`).

### Reporting an issue on Overseer itself

Web and desktop wrap their shell in `ReportIssueFrame` (`web/compound/reportIssue/`), passing how they open a chat, the project shown, the projects and the screen's name; it registers `ReportIssueShortcut` and `useReportIssueApi().open()` opens it from elsewhere (the command menu). The flow is the one decided on 12-09 (Start A, Bar A, Review A), kept as the `report-issue` scene with a Step control for the Design view:

- **Report mode.** The shortcut opens a new Assistant (`GENERAL`) chat context for the report's captures and recording, dims Overseer a little and docks `AppPointingBar` at the top (its `heading`, `where`, `modes`, `actions`, `trailing`, `notice` and `placement="top"`), pushing the page down. The bar, `OverseerPointingLayer` and `RecordingPill` are drawn in `document.body` above Overseer's own dialogs (`Modal` is `z-[1000]`; the layer `z-[1001]`, the bar and pill `z-[1002]`): the bar sits fixed over an in-flow slot of its height, and the layer covers the shell's place (`useViewRect`), so a pick or mark reaches a dialog too; `NoteForAgentPopoverHost` opens the note inside the layer. `OverseerPointingLayer` does Pick / Mark / Capture over Overseer itself through `useAppPointing`: a pick is the element under the pointer anywhere in the document (`overseerElementSelector`, the bridge's selector shape), never the report's own chrome (`data-report-issue`); its markup is `overseerPickMarkup` (input and text-area values left out, then `redactRecording`), so a typed key never reaches the note. Notes carry `source: {kind:'overseer', path, title}` and numbered badges (`AppPageNotes`). The bar, the review's Record again and the layer while in Capture (its Try again) are marked `data-window-capture`. On the desktop, `windowScreenAccess()` reads `window.windowCapture`; while it says `denied` Record is off and the bar shows Open settings. Capture uses `overseerCaptureAdapter(…, region)` (the desktop's window capture, else one frame of this tab), cut to the shell's place (`regionInPicture`) so the bar is not in the picture; the layer does not dim in Capture.
- **Recording.** Record calls `useReportIssue().record(new DisplayMediaHost())` inside its click, so `getDisplayMedia` runs in the gesture; while the screen is asked for (`starting`) Record and Record again wait, and a second press does nothing. The clip runs under `RecordingPill` (elapsed "of 5:00", amber "0:20 left" in the last 30 s, Mark this moment, Stop); marks are kept on the clip's clock and become notes on the clip's moments. While the clip runs the bar is away and Overseer is not dimmed (the clip shows it as it is); the notes keep their badges. Decided 12-09 with the board (Bar A's pill has only Mark this moment): Pick and Mark are not offered while recording, so notes carry no clip time; moments are marked with Mark this moment and noted in the review. At 5:00 the recorder stops on its own and the review says "Stopped at 5:00". While a clip runs, `projectAppRecordRelay` tells each `ProjectAppView` shown `overseer:record.start` with the clip's start, and feeds its `overseer:record.entries` through `projectAppRecordEntriesOf` into the recording's console, network and errors; the recording's source stays `overseer`.
- **Review.** `ReportIssueReviewSheet`: the clip, its marks (scrubber flags and rows with notes) and the notes; one tick per stream (`reportIssueStreamRows`, only Video at first); the Project picker (the project shown, or None); a message; Discard, Record again, Open in Assistant. Open in Assistant uploads the clip and bundle into the report's chat (`uploadRecording`), then `openAssistantWith(reportIssueSeed(…), context)`: text, notes and the recording carry the picked project, and the marks go as `appNotes` on the clip's moments; nothing is sent. A failed upload stays in the sheet with the reason and Try again; a clip already kept is not sent again (`uploadRecording`'s `clipPath` / `onClipKept`). Discard and the sheet's Close ask first ("Discard the recording?"). Notes alone go straight to the composer from the bar.

`reportIssueReducer` holds the steps (idle, pointing, recording, review, opening). Native has no report mode.

### Asset-freshness convention (REQUIRED for every app)

`index.html` is always fetched fresh — its URL carries a one-time `viewToken`, so it never caches. But
**external subresources referenced at stable names** (`app.js`, `style.css`) can be held **stale by the
embedding iframe/WebView across reloads even under `no-store`**, so app edits appear "not to deploy."
Every app surface MUST therefore guarantee fresh assets, one of three ways:

0. **Built apps are already fine** — a bundler (Vite/esbuild) emits **content-hashed** filenames
   (`app-a1b2c3.js`), which `index.html` references; a rebuild changes the name, so the frame can't serve a
   stale one. No extra work needed. The hazard below is specific to **hand-rolled / raw viewers served as-is**
   with stable filenames.
1. **Self-contained `index.html`** — inline the CSS (and ideally the app logic) into `index.html`, so there
   are no cacheable external files. `thefactory-knowledge`'s viewer inlines its CSS and the bulk of its app
   logic this way, but keeps two shared bridge scripts (`bridge.js`, `overseer-transport.js`) external and
   cache-busts them per option 2 below — so it is a **hybrid** of 1 + 2, not purely self-contained.
2. **Per-load cache-bust** — when external `app.js`/`style.css` are kept (e.g. a large hand-rolled viewer with
   no build step), load them with a per-load query so the URL changes every time. The canonical snippet (drop
   it in `<head>`, replacing the static `<link>`/`<script>` tags):

   ```html
   <script>
     ;(function () {
       var v = '?v=' + Date.now() // index.html is always fresh; bust the stable-named subresources too
       document.write(
         '<link rel="stylesheet" href="style.css' +
           v +
           '">' +
           '<scr' +
           'ipt src="app.js' +
           v +
           '" defer></scr' +
           'ipt>',
       )
     })()
   </script>
   ```

   (`thefactory-modeltrainer`'s viewer uses this.) `thefactory-knowledge`'s viewer uses a **synchronous
   variant** — same `document.write` cache-bust but _without_ `defer` — because its inline bootstrap consumes
   the bridge globals during parse, so the busted scripts must execute before it (defer would leave them
   undefined). Without one of these, a developer editing the app sees no change on reload and wrongly
   concludes the host didn't rebuild — it did; the iframe served a stale asset.

## CLI agents: runner-aware chat dispatch

A chat is **API-backed** by default and **CLI-backed** when it carries a `cliRunner` binding. The binding is persisted on the chat (`Chat.cliRunner = { tool, credentialId?, apiKeyCredentialId? }`) via `useChatCliRunner(ctx).attach/detach` → `attachChatCliRunner` / `detachChatCliRunner`.

`createChatsContext.sendMessage` forks on that binding:

- **API** (no `cliRunner`): append the user message via `addChatMessages`, then `sendCompletionWithTools` with an explicit `messages` array. The CLIENT owns the append; neither the route nor the SDK adds one.
- **CLI** (`cliRunner` set): `sendChatWithCli` with `runner: 'cli'` (the route STARTS the sandboxed run, answers `202 { runId }`, and detaches; the SDK appends the message and persists the reply back into the chat; progress streams on the `cli:run-update` WS topic). The composer does **not** pre-persist — the route owns it.

**Restarting a turn.** When a turn ends without a reply, the conversation's last message is the user's own — or the `Error` notice its failed turn left right under it — and `createChatsContext.restartLastTurn` re-triggers the agent on it — appending no second copy. The notice goes as the restart takes its place: the context drops it at once, and the server takes it off the stored chat as the turn starts (thefactory-tools `chatRestartMessages`, the rule `isRestartableChatTail` applies too). Because the two transports append at opposite ends, the restart forks the same way, and neither fork can be replaced by simply re-issuing the send:

- **API**: the same `sendCompletionWithTools` call as a send, with `messages` read from the chat and the `addChatMessages` step skipped. No new route.
- **CLI**: `restartChatWithCli` → `AgentRunnerTools.restartChatCompletionWithToolsCli`. Re-posting to `sendChatWithCli` would duplicate the message, and `retryChatCompletionWithTools` would delete the very message being re-run. The restart also always seeds the transcript and prompts a session the CLI still holds with a directive rather than the message text, since that session was already handed it by the attempt that failed.

The affordance is `describeLastUserMessageRestart` (`headless/utils/chatMessageRestart.ts`) — the same pure-describe shape as the delete control, rendered by `MessageRow` on web and native, on the user's row or under the failure notice (`isErrorNotice` + `previousRole`).

**Live preview of an API turn.** `completion:progress` names its chat and API turn (`chatContextId`, `turnId`); `createChatsContext` keeps one entry per chat with a send or restart in flight from this client and shows each event on the chat it names alone (`headless/utils/chatCompletionProgress.ts`: `parseCompletionProgressEvent`, `routeCompletionProgress` — the chat is pinned to the first turn it hears, so another turn's `done` never clears it). Two API turns in two chats each keep their own Working state and preview.

Two distinct runner shapes exist and must be mapped at the dispatch boundary: the chat-persisted `ChatCliRunner { tool, credentialId }` vs the dispatch `CliRunnerDispatchOptions { cli, authCredentialId }` (`tool → cli`, `credentialId → authCredentialId`) — see `headless/utils/cliRunner.ts`.

**One settings panel for every model.** `ChatSettingsDropdown` (web + native) shows the same controls whatever runs the chat — no transport flag, nothing greyed. Every completion setting takes effect on a CLI chat too (thefactory-tools `SANDBOX_AND_CLI_AGENTS.md`, "A chat's completion settings bound a CLI turn"): max turns and finish-on-errors bound the resident turn, and the number of messages, history summarization and message sanitization shape the history a CLI session starts from, as they shape every API request. The Tools section's line is one sentence for every model (`CHAT_TOOLS_HINT`, `headless/utils/chatToolTogglesConstants.ts`), rendered by the dropdown itself so no client can word it per transport.

**The model chip always names what the chat runs on.** `LLMConfigsContext` resolves `activeChatConfig` / `activeAgentRunConfig` (and their ids) with `activeLlmConfig` (`headless/utils/modelChip.ts`): the chosen config while it exists, else the first — exactly what a send runs on. A chosen id that was deleted, or never chosen on this device (a fresh browser), used to leave the chip reading "Select model…" while the chat ran on `configs[0]`. The agent-run choice is the server's, not the device's: `activeRunnerKind` and `activeAgentRunConfigId` are read from `GET /agent-runner/active` — whose `activeLlmConfigId` is the config agent runs use (the stored choice while it exists, else the first) — on sign-in and again on every WS `agentRunner:updated` (another device, or an agent's `chooseAgentRunner` / `chooseAgentLlmConfig`); picking writes through (`setActiveRunnerKind` / `setAgentRunLlmConfig`) and a refused write re-reads the server. A read already out when the person picks never overwrites the pick (`agentRunnerSelectionUpdate`, `headless/utils/agentRunnerSelection.ts`). It used to live in this browser's storage, so the Run chip could name a model process steps and launch cards never used. The agent-run CLI pick stays on the device: the Run button sends it with each run and nothing on the server reads it. What the chip says is `modelChipLabel` (same file) on both peers — provider (or CLI) and model on two lines, each cut with an ellipsis inside a `min-w-0` column (`numberOfLines` + `ellipsizeMode` natively), and both in full as the tooltip / accessible label; native names a CLI model by the same short label as web (`shortCliModelLabel`).

**A model for a job that may run on none — the project overview model.** Settings → LLMs → Project overviews (web, desktop and mobile) is the composer's `ModelChip` with Off beside API and CLI: the chip's optional `off` (`ModelChipOff`: `selected`, `onPick`) adds an Off segment, says "Off" (`MODEL_CHIP_OFF`, `modelChipLabel({ off })`) and hides the lists while it is selected; a switch to a side with nothing to choose says why under the switch (`cliSwitchError`). `ProjectOverviewModelField` (web + native) draws the chip and the help line from a `ProjectOverviewModelChipWiring`, which `useProjectOverviewModelChip` builds: every stored API config alike (keyless and local ones too, never a word about keys), every CLI switched on with its models (probed and filtered as the other chips do) and the effort switch (`useModelEffort`), read from and written to the user-global `projectOverviewModel` setting (`useProjectOverviewModelSetting`, content `{ model: ModelChoice | null }`, read with tools' `readProjectOverviewModelChoice`). The choice and the picks are pure (`headless/utils/projectOverviewModel.ts`: `projectOverviewModelView` — Off for a deleted config or a switched-off CLI, as the backend reads it — `projectOverviewApiChoice`, `projectOverviewCliChoice`, `projectOverviewCliModelChoice`, `projectOverviewEffortChoice`, `projectOverviewSwitch`). A CLI is stored without a model or login until one is picked, so it follows Settings' default model and active login. Showcase: `project-overview-model` (`playground/scenes/projectOverviewModel.tsx`).

**One "working" signal for every agent.** `usePendingToolGrants` also answers `isRunActive` — whether the SERVER is running a turn of the chat now: a CLI run in `running` status, or an API turn the server runs by itself (`GET /completions/turn`, kept live by `completion:turn` events, `chatTurnActivity`). Clients pass it as `ChatBody`'s `isBusy`, so a chat carried on after a decision shows the same "Working…" row and Stop whichever agent it runs on, on web, desktop and mobile.

**One ask list for every agent.** `usePendingToolGrants(ctx, runId?)` lists the chat's broker asks (`listPendingCliAgentActions({ chatContextId })`) — an API chat turn's and a CLI run's are the same records (the backend's "One approval path for every agent") — as one `PendingToolGrant[]`, each decided on its own through `decideCliAgentAction` with `decidedVia`, an always-allow's `grantScope` (`decisionGrantScope`) and the person's edits in `metadata.args`. A grant's `chatRunner` (`'api'` when the ask's run id is an API chat turn — thefactory-tools `isApiChatTurnId`) is only what a launch card names as "the same agent as this chat" (`launchRunnerLabel`); nothing about deciding depends on it, so the launch cards offer their note, model and agent pick on every transport. Every ask is decided on the row that shows it (`isActionDecidedOnRow`, `pendingToolGrants.ts`) except the named few that keep the composer's place (`pendingToolGrantsConstants.ts`): an answer the person gives — `USER_INPUT_ACTION_KINDS` (question, blocker, remedy) and `USER_INPUT_TOOL_NAMES` (`askUser`, `reportBlocked`, the credential and sign-in forms) — and the launches, `COMPOSER_LAUNCH_TOOL_NAMES` (`startFeatureWork`, `startGroupWork`, `acceptProjectFeatureRequest`); a tool nobody named goes to its row, and `pendingToolGrants.test.ts` walks every ask the backend raises in every chat scope against that list. Where the ask's card says more than the row (`toolAskRowView`, `toolAskRow.ts`), the row reads compact — the card's headline (the path, the host, the commit, the run) and "Cannot be undone" on a destructive one — and a click opens the very card the bottom view showed (`ToolAskRowCard`, web + native, over `ApprovalPanel`, reading the chat's project, group, title and links from `ChatActions`), deciding the same ask the same way; "Decide later" folds it back. Showcase: `tool-call-ask-rows`, `composer-asks` (`playground/scenes/askRows.tsx`). The rows: a CLI turn's transcript rows (`cliTranscriptToMessages`) and an API turn's stored rows (`storedChatAskRows`, by the row's `toolResult.actionId`) get the same `approvalId` / `awaitingDecision` / decided-row states and notes (whichever CLI wrote the transcript: Claude Code results in string or content-block form, Codex `mcp_tool_call` items one-shot or resident, Cursor ACP updates with the host's `hostOutcome` — an `errored` one shows the host's words), and the same toggles, "Always allow" and Resume (`useInlineApprovals`, `ToolApprovalFooter`) on web and native; the approval panel keeps the rest (`panelApprovalGrants`). "Always allow" is a split control (`AlwaysAllowControl`, web + native, view from `alwaysAllowChoiceView`): one click gives "Always allow in this chat", the chevron offers "Always allow everywhere" ("every chat, with any model or sign-in" — a rule is never tied to the sign-in it was given on, which the rules lists show as "Given on …" and filter by); `alwaysAllowScopes` on a grant says which are on offer (`cliAlwaysAllowScopes`: none for a `noPermanentGrant` ask, only everywhere for an ask raised outside any chat) and `grantCovers` whether it allows the whole tool or the one exact call. Saved rules: `ChatRulesPanel` ("Rules for this chat", in `ChatSettingsDropdown` via `rulesChatContextId`) and `SavedRulesSettings` (Settings → Saved rules: everywhere first, then project → chat, filters by project and sign-in), both over `useActionRules` and the `actionRules` view utils.

**A call that outlives the call budget looks the same on every agent.** A tool row whose result is a background job (`backgroundJobIdOf`) is typed `BACKGROUND_TOOL_RESULT_TYPE` on a CLI transcript row and on an API turn's stored row alike (`storedChatAskRows`), so it shows as running in the background. Its later result arrives as the same `backgroundResults` user message on both transports, which links back to the call's row.

**CLI grants are read per CHAT, not per run** — `listPendingCliAgentActions({ chatContextId })`. A gated tool call no longer holds its run open while it waits: the SDK raises the approval, waits ~20 s, and returns "still pending, call the same tool again", so the agent routinely finishes its turn with the prompt still waiting and retries on a LATER run. Reading approvals from one runId would make the prompt vanish the moment its run went terminal — i.e. hide exactly the thing the agent just told the user about. `runId` is still resolved (`listCliAgentRunSummaries({ chatContextId, status: 'running' })` — ids only, never transcripts) and returned as `cliRunId`, but only to say which run is currently EXECUTING; **consumers gate the run view on the returned id, never on their own live state**, which a reload loses. An API chat's asks are read the same way, so they survive a reload too, and the server carries the turn on when they are decided — no page has to be open. Both ask lists (pending, decided) are kept per chat for the app's life (`hooks/chatAsksCache.ts`), so returning to a chat paints its rows as last read instead of "did not run" while the re-read lands. CLI configs (auth-cache CRUD, default CLI, enabled set, login streaming, probes) live in `CliConfigsContext`/`useCliConfigs`, mirroring `LLMConfigsContext`.

**Check now reads a CLI login's plan usage beside its sign-in.** A login's Check now (`checkCliLogin`) runs its sign-in check (`POST /cli-runs/probe/auth`) and a fresh plan read (`POST /cli-runs/probe/plan-usage`) together — the backend answers with a reading under 60 s old instead, unless the login was signed in since, and still sends its word — and stays busy (`cliLoginChecks`, `utils/cliLoginCheckUtils.ts`) until `cli:plan-usage-read` says that read settled, when the plan windows are read again; any outcome but a reading leaves one line under the login until the next Check now. It stops waiting once the tools' longest read and 30 s more have passed, or when the socket comes back; the read's word is then still owed (`planWordOwed`), so if it comes after all it still leaves its line. `cli:subscription-windows-changed` reads the windows again, a burst costing one read in flight and one after it.

### Which tools a chat's agent may use

The chat settings **Tools** section is the per-conversation tool allowlist, and it means something on both transports.

Its rows come from `useChatToolCatalog(runner)` → `GET /tools/chat-catalog`, which the backend assembles from the arrays the runtime actually registers from (`ALL_CHAT_AGENT_TOOLS` for an API chat, the `CLI_AGENT_*_MCP_TOOL_NAMES` groups for a CLI chat). They are NOT derived from the chat's own stored settings — that was the old shape, and it made a tool the chat did not already carry impossible to switch on, showed every description as an empty string, and hid every backend-injected tool. `headless/utils/chatToolToggles.ts` owns the pure half (`buildChatToolToggles` / `applyChatToolToggle` / `resetChatToolToggles` / filter + group); the three client wrappers are prop passers.

The two transports keep **separate** allowlists on `CompletionSettings`, because their tool universes differ: `availableTools` for API, `cliAvailableTools` for CLI. Reusing `availableTools` for a CLI run would strip most of its built-ins — including tools no chat setting ever listed.

**A chat asks before it acts.** The allowlist says which tools EXIST; a second, independent axis says which of them stop for a human. `CompletionSettings.toolApprovalMode` (`'ask'` by default, and for every chat that never chose) is the **Run tools without asking** switch in the Tools section — `buildChatToolApprovalToggle` / `applyChatToolApprovalMode` in `chatToolToggles.ts`, rendered by both `ChatSettingsDropdown` peers. Off, the agent stops for approval before anything that acts — a story or file write, `spawnAgent`, any backend-supplied tool — while reads run straight through. On, it runs everything it is permitted to call. It is ONE switch on every transport: an API chat and a CLI chat read it through the same server policy (`buildToolApprovalPolicy`), and there is no per-tool auto-call column any more — which single tools run unasked beyond the switch is the person's "Always allow" rules. Settings stored with the old per-tool list are migrated on read (thefactory-tools `withOneToolApprovalSetting`). The CLI chat's per-turn/resident toggle is gone too: every chat turn runs resident.

The switch **cannot widen the allowlist**: `applyChatToolApprovalMode` writes only the mode, and a tool outside the chat's allowlist is never offered, so nothing downstream can make it callable. An unattended run (`startFeatureWork`) inverts the default — it does not ask for ordinary work, only for the small host-named critical set. See `SANDBOX_AND_CLI_AGENTS.md` §5b.

**Absence means unset, never deny-everything.** A missing or empty `cliAvailableTools` leaves the run with today's full built-in set, so every chat written before the field existed is unaffected. Enforcement happens at MCP **registration** (`createCliToolNameFilter` → `registerMcpToolsFromSchemas`), not at Claude Code's advisory `--allowedTools`: `McpServer` answers `tools/list` and `tools/call` from the same registry, so an unregistered name is genuinely undispatchable, and the boundary holds for codex and cursor too (neither reads an allowlist flag). The approval family (`askUser`, the `request*` tools) and the artifact family (`proposePr`, `proposeCommitToRealRepo`) are never filterable — a run that cannot ask a human fabricates instead, and one that cannot land its work cannot deliver. The resident session-pool key includes the allowlist, or a switched-off tool would keep being served by the session that still has it.

Scope caveat worth repeating to users: this bounds the **factory** tools an agent can reach. A CLI's own Read/Write/Edit/Bash are not MCP tools; the sandbox and the review gate are what bound those.

**Reset to defaults is the same on every model.** The Tools section's **Reset to defaults** puts back the chat TYPE's tool lists (`availableTools` and `cliAvailableTools` — a type that leaves the CLI list unset resets to the empty, self-healing "everything" reading) and its approval switch (absent → `'ask'`): `resetChatToolToggles(typeSettings)` in `chatToolToggles.ts`, fed by `ChatsContext.getChatTypeSettings(ctx)` — the type's settings from `getChatsSettings` with the same fallback `getEffectiveChatSettings` uses. `onResetTools` is required on both `ChatSettingsDropdown` peers, so no client can leave it off for one transport.

**Turns are unlimited unless the chat limits them.** `CompletionSettings.limitTurns` is the **Limit turns per run** switch; the **Max turns per run** slider (`CHAT_TURN_LIMIT_MIN`–`CHAT_TURN_LIMIT_MAX`) shows only while it is on. `buildChatTurnLimit` / `applyChatTurnLimit` (`chatTurnLimit.ts`) render and patch it for both peers; switching it on keeps the chat's `maxTurns`, or starts at `CHAT_TURN_LIMIT_START` (20). Every chat type defaults to off (thefactory-tools `DEFAULT_COMPLETION_SETTINGS`), and the API loop and a CLI turn's guard read the same switch. Settings stored before the switch existed are migrated on read (thefactory-tools `withTurnLimitSetting`: a `maxTurns` still at the old default of 20 becomes unlimited; any other number keeps its limit on). A one-off agent run started from `AgentsContext` keeps its cap (`limitTurns: true`, 50).

### Watching a CLI turn while it runs

A CLI turn takes minutes. It renders through the SAME vocabulary as an API turn — `cliTranscriptToMessages` maps the run's transcript onto `assistant` + `tool` `ChatMessageLike`s and `CliRunMessages` (web + native) renders them through the standard `MessageRow` / `ToolCallCard`. So the user sees each tool NAMED as it is called (running spinner → elapsed time on completion) and the reply filling in as it streams, not a bare spinner.

Under it sits one **activity line** — `describeCliRunActivity` in `headless/utils/cliRunActivity.ts`, rendered by `ThinkingRow`. It answers "what is it doing right now" in strict priority: **blocked on you** > booting the sandbox > running `<tool>` > working, with the elapsed / approximate-output-token readout appended. Blocked outranks everything on purpose: a run parked at the broker emits nothing, so without it a waiting run and a busy run were the same spinner. A blocked line names the tool and swaps the spinner for the teal hourglass the tool cards already use for `require_confirmation`; the row for the call itself is re-typed to `require_confirmation` too (`cliTranscriptToMessages`'s `awaitingApprovalToolNames`), so the badge lands on the exact operation. A row reads **Queued** (`pending`), never a spinner, when nothing is running it: a call made after one the user is asked about in the same message (the CLI sends calls one at a time), an ask decided here whose outcome has not arrived, and an approval no turn has picked up yet (`executedAt` unset — the resumed turn may still be starting). Every decided row says who settled it (`toolCall.decisionNote`, rendered under the row by both `ToolCallCard`s): "Approved by you", "Approved by you (approve all)", "Declined by you", or "Approved by rule: always allow `<tool>` in this chat" / "…everywhere" for a call a standing grant covered (`grantRuleText`, from the action's `grantScope`; none recorded reads as everywhere) — read from the action's `decidedBy`/`decidedVia` (`cliDecidedAsks`), and nothing for asks recorded before decisions were attributed. A call that came back "already carried out" ran nothing and is folded out, like the call that carried an approval out in a later turn. Every decision sends `decidedVia`: a card or panel decides as `card` (`PendingToolGrant.decide`'s default), a row Resume over several listed asks as `approve-all` (`inlineApprovalVia`); a Resume decides only the asks its rows list.

What is blocking comes from the SAME feed as the approval surface — `ChatBody` projects `usePendingToolGrants`' grants through `blockedOnFromGrants`. There is no second channel, so the line and the prompt cannot disagree. The tool's name comes from the broker action's `{ tool, args }` payload (`pendingActionToolName`), which is also what the grant is now labelled with — the action `kind` (`inspect-host-path`) groups permanent grants and does not identify the call.

**Three things keep the live view from going blank**, all in `useCliRunArtifact`:

- The run record is **never allowed to shrink** the transcript (`mergeCliRunTranscript`). Mid-run, the resident runner has not persisted its transcript yet, so `getCliAgentRun` answers with an empty one — taking it verbatim erased everything the user had watched.
- A **remount rehydrates** from `cliRunTranscripts`, a bounded in-memory per-run cache. The live trailing block hands over to the persisted inline row the moment the run's placeholder message lands, and navigating away tears the view down; neither can be recovered from the record.
- The not-ready retry (a just-started run whose record is not on disk) resets **only on a change of run**, never on a refetch. Resetting per retry both wiped the streamed entries and made the retry cap unreachable, so it polled forever.

Live entries are buffered and committed on one `CLI_TRANSCRIPT_FLUSH_MS` tick rather than per entry, and `applyChatLiveStatePatch` keeps the chats-context live-state map identity when a patch changes nothing — a streaming turn re-asserts the same `cliRunId` hundreds of times, and each one used to re-render every chat surface in the app.

`ChatBody.activeCliRunId` is the reload fallback: `liveState.cliRunId` only knows about a send this session made, so hosts pass the run `usePendingToolGrants` resolved from the backend. Clients wire that one prop; everything else is in the package.

**Known gap:** `ResidentCliSessionManager` (thefactory-tools) writes its transcript to the run record only at the terminal write — the per-turn runners flush as they stream (`createTranscriptFlusher`). Until it does the same, a genuine page RELOAD mid-run shows the run's activity from the reload onward, not the steps that preceded it.

### Diagnosing what a chat renders

**One header for chats and runs.** `ChatHeader` (web + native) draws `useChatHeaderView(context)` — the pure `chatHeaderView` (`headless/utils/chatHeader.ts`): the kind tile (`ChatKindTile`, `chatKindOf`, `CHAT_KIND_VIEW`), the title (a run chat's is `run.title`), the status pill of the run, story or feature it is about, a context line with the run's `DurationChip` and the `CostChip` (the run's spend for a run chat, the chat's own messages — `chatMessagesCost` — otherwise), the model chip and the settings gear. The gear opens `ChatSettingsMenu` over `chatSettingsMenuItems`: Notify me, Turn limit and tools (the `ChatSettingsDropdown` panel), Archive from list, the Developer rows — System prompt, Costs, Dynamic context, Debug — only with the **Show developer tools** preference (`userPreferences.showDeveloperTools`, Settings → Developer), then Clear messages… and Delete this chat…. Under a run, story or feature chat sits the `StepsStrip` (web + native): `processRunStripEntries`, `storyStripEntries` or `featureStripEntries` folded by `stepsStripView` — a long list (more than `STEPS_STRIP_FULL_MAX`) or any narrow strip keeps `✓ N done`, the current step with its attempt pill, the next step on a wide strip, and `+N more`; the chips open the whole list. The process run header (`RunHead` in both `ProcessPipeline` peers) uses the same `HeaderBar` layout and the same strip.

The chat settings menu's **Debug** row (Developer section) opens `ChatDebugModal` — one copyable JSON document answering "why does this chat look like this". `useChatDebugDump(ctx, isOpen)` gathers it: the chat record from `useChats`, every CLI run for `getChatContextKey(ctx)` from `listCliAgentRuns`, and the `cliShowThinking` preference the chat actually renders under. `buildChatDebugDump` (`headless/utils/chatDebugDump.ts`, pure) assembles four sections — a header (context key, the attached `cliRunner`, counts, the caps), the stored messages, and per run the **raw `transcript` entries verbatim** beside the `normalizeCliTranscript` steps and `cliTranscriptToMessages` messages those same entries produce.

Raw and interpreted sit side by side on purpose: a rendering bug is almost always a disagreement between what the CLI emitted and how the normalizer read it, and summarising the payloads away destroys the evidence. So payloads are **never rewritten** — they are embedded by reference. Bounding happens two ways instead: individual texts and serialized values are cut to `CHAT_DEBUG_TEXT_PREFIX_CHARS` (keeping their true `length`), and three shared character budgets (stored messages / raw transcript / interpreted views) admit each section whole or not at all, counting what did not fit rather than dropping it silently. Nothing is redacted for content — tool arguments and results are exactly what the agent saw.

The snapshot is deliberately not live: it is gathered when the modal opens and re-gathered only on Reload, so what the user copies is what they were looking at.

**One chat list.** `ChatList` (web + native) draws `useChatList(scope, seen)` — every chat of a project (or a group's own chats with what needs the person and what runs in its projects) as `chatListRow`s: kind tile, title, the run/story/feature pill, the line under it, an `InkBadge` for what waits (chat channel) and what runs (process ink for a working run, chat ink for a thinking agent), and a dot for unread messages. Filter chips All / Needs you / Running / Runs / Stories (`CHAT_LIST_FILTERS`, `matchesChatListFilter`), sections by `chatListSections` (a group's: Group chats, Needs you in this group, Running in this group — each row naming its project), ⋯ → Show archived chats. "Archive from list" is `useChats().hideChatFromList` / `showChatInList` — the list-only `Chat.listHiddenAt`, never `archivedAt` (which closes a chat); the context's `chatListNotice` becomes a toast with Undo where the list is mounted. The backend brings a hidden chat back when something new needs the person. A closed chat (`archivedAt` — a handed-over request, a finished run's chat) is history: closing settles what came before it (`chatNotifyCountsOf` reads it from its closing time), so it sits in the archived view beside the hidden ones (the row's `retired`, from `computeChatRowStatus`) and tells nothing on any chip or badge — until an ask waits in it or a message needs the person since it was closed; then it is listed, and counted, like an open chat while that lasts. Nothing reopens it, but the person can put it back: the header's Show in list again (`isChatArchivedFromList` picks the row in web, desktop and mobile) stamps `listShownAt`, and a closed chat put back after it was closed stays listed, still closed and quiet, until they archive it again (`isChatClosedToList`; `withChatListHidden` mirrors it optimistically). The Assistant's list applies the same rule: `assistantConversationRows` passes each conversation's `retired` to thefactory-tools `globalChatConversations`. Agent run chats and the assistant's conversations are not in it; a process run's own chat is listed only under Runs, with no badge — it counts on Processes (`chatChannelOf`).

**The Assistant.** `ASSISTANT_NAV_DEF` is the first nav item in every scope (web/desktop `Sidebar`, native `NavDrawer`'s `leadItem`), above a project's or group's tabs; its indicator is `assistantNavIndicator` — chat ink for what waits, moving while an agent replies, else a blue dot for a new reply (each conversation read at its notification level). Its page (`/assistant[/:contextKey]` on web/desktop, `/assistant[/timestamp]` on mobile) lists the `GENERAL` chats through `useAssistantConversations(seen, open)` → `assistantConversationRows` (thefactory-tools `globalChatConversations`: newest first, the list-hidden ones only in the archived view, which stays quiet) in `AssistantConversationList` (web + native): + opens a fresh `newGlobalChatContext()` — listed at the top until something is written in it, persisted by its first message, every other conversation untouched — and ⋯ toggles Archived. The open conversation is the normal chat body under `ChatHeaderConnected`; its settings menu (`chatSettingsMenuItems({ assistant: true })`) says Archive / Move back to conversations / Delete this conversation…, archiving being the same list-only hide with an assistant-worded `chatListHiddenNotice` / `chatListBackNotice`, and the header pill reads Archived. A conversation takes its title from the first thing the person writes in it (thefactory-tools `globalChatTitleFrom`). Agents start one with the `startAssistantConversation` host tool.

### Tool steps fold into one line

Two or more ordinary tool calls in a row read as one "N steps" line, closed until it is pressed (`toolStepLayout`, `ToolStepsFold`, web and native, in a chat and inside a CLI turn). One call stays its own row. A milestone, an ask or a call waiting on a decision, a run card, a message sent to another chat and a stored secret stay visible and split the run. A turn still writing leaves its trailing steps open. A fold's open state is keyed by chat (`toolStepFoldKey`), because the list stays mounted when the chat changes. The story chat and a run's docked chat stay separate conversations, and each folds on its own.

### Deleting a turn

`deleteLastChatMessage` is the only delete the backend offers, so the control is **last-message-only** on every runner. A CLI turn is ONE stored assistant message — the placeholder carrying `cliRunId` — plus rows derived from the run record: the tool calls and interim replies `CliRunMessages` renders have no chat message behind them and nothing to delete. So the control sits on the turn's block rather than on a derived row, and its label admits what it does (`Delete this agent turn — its whole run goes with it`). Deleting it takes the turn's whole visible detail with it and leaves the user's message deletable next, exactly as in an API chat. Without this the affordance rendered nowhere in a CLI chat: `MessageList` swaps `MessageRow` for `CliRunMessages` on any message with a `cliRunId`, so the agent's turn had no control — and since that turn is always the last message, neither did the user's.

`describeLastMessageDelete` + `refuseWhileRunActive` (`headless/utils/chatMessageDelete.ts`) own the rules. Deletion is **refused while the turn is in flight**, matching the API path (whose control is already disabled while a completion streams): the composer's Stop is how a run is ended, and removing the message a live runner is about to write back into would race it. The refusal reads from two independent sources — the list's session state (`isSending` / a pending bubble) and, inside `CliRunMessages`, the RUN RECORD's own status, so a turn started before a reload still refuses. `pendingCliRunId` is deliberately NOT one of them: it stays set after a run terminates so the run view keeps its mounted instance, and gating on it would make every finished turn permanently undeletable. The delete also clears the chat's live `cliRunId`, or the trailing live block would remount the very turn just deleted.

Should a run outlive its message anyway, `finalizeRunMessage` (thefactory-tools) writes nothing instead of re-appending: a missing placeholder means the user removed the turn (or cleared the chat), and resurrecting it there is precisely what they asked not to happen.

### Mid-run questions (`askUser`)

A sandboxed agent can park its run and ask the human a question. Mechanically it is the same broker round-trip — a `PendingAction` with `kind: 'question'` — but it is **answered with text, not approved**: the answer rides back as `decideCliAgentAction`'s `metadata: { answer }`. `headless/utils/agentQuestions.ts` owns the split (`isQuestionAction`, `parseQuestionPayload`, `answerDecision`, `declineDecision`, `partitionGrants`), the grant gains `question` + `answer(text)`, and `ChatBody` renders those grants inline as an `AgentQuestionCard` (web + native peers, same props) while the approval panel leaves them out — a question must never surface as an Allow/Deny prompt. Declining decides the action `denied` with an answer telling the agent to proceed on its own judgement. A malformed payload falls back to a generic prompt plus the raw payload rather than crashing. No client uses `window.prompt`. An API chat raises the same question through the same broker (the backend's `withAskUserTool`), so the card, its place in the conversation and its answer are the same whichever model the chat runs on.

The card **takes the composer's place** (the bottom slot that replaces the input, outranking the approval panel): the agent cannot go on without the answer, so a free-text message sent past it would be typed into a conversation that is not listening. Options are rich (`{ label, detail?, recommended? }`, the agent's pick marked "Agent’s pick") and each sends in one click; "Something else…" opens an inline answer box; "Let the agent decide" declines; "Not now — keep it waiting" sets it aside — giving the composer back — as a slim "Still waiting: …" row in the conversation (`MessageList`'s `tailContent`; `splitParkedAsks`, per chat, session-only) with an Answer button. An `answerKind` (`branch`, `file`, `story`, `feature`, `project`, `chat`, `process`) adds a picker filled from host data (`useContextPickerItems` over `useGit` / `useFiles` / `useStories` / `useProjects` / `useChats`, `useProcessPickerItems` over `useProcesses`; pure mappers in `questionPicker.ts`): filterable, the agent's own options marked and first (`withAgentPicks`), options no item stands for kept as one-click rows (`unmatchedOptions`), sent with one primary verb. Several open asks keep the pager. Once settled, the `askUser` row folds to a question→answer bubble (`answeredQuestionOf`, reading the row's `{ answer }` or the decided ask by `toolResult.actionId`).

### A chat's working context

The header's context chip reads `POST /chats/context-readout` and `chats:context-readout` through `useChatContextFill`, by way of `useChatHeaderView`, so every host gets it from the header it already draws. It shows once a turn has finished. Compact now is `POST /chats/compact-now`: the server holds the chat's turn while it runs, so the chat reads as working and Stop goes through `chat-abort`. `ChatBody` takes the chat's `contextBoundary` and draws a line above the first message still sent. Hidden checkpoints (`chats:context-checkpoint`) are kept outside React state for the Debug view alone, and a run marked `hiddenContextCheckpoint` is never what a chat is working on. The two settings sit under Advanced in `ChatSettingsDropdown`.

### A turn paused as stuck

A stuck question rides the `askUser` path with `stuck` on its payload, and `ChatBody` gives it the `StuckCard` in the composer's slot. Its answers are the tools' own words (`STUCK_ANSWER_LABELS`), because the host reads them back. Stop sends only from a second press, and a hint that says only an answer's word cannot go through the box, as the host would read it as that choice. A step stopped with nobody to ask shows the same evidence from its ledger entry, through `CirclingChip` and `CirclingNotice`.

### One card for every tool that waits on the person

Every non-launch approval renders one anatomy (`ToolAskCard`, web + native, from `toolAskCardView` / `gitChangeAskView` in `headless/utils/toolAskCard.ts`): the host's plain sentence of what it wants under a tool tile, the headline, "Why:" (the agent's `reason` argument), the thing itself (package, host, URL, message with target and wait-for-reply switch, new file with its lines, story/feature delete with what goes and what stays, or a git change's branch picker, commits, toggles, diff), the consequence, and [verb] [Not now] [Decide later]; a destructive ask gets a red header and a danger button. A reusable approval offers a scope radio (`toolAskScopeOptions`: Just this once / Always in this chat / Always, everywhere — the existing always-allow scopes). A decided card folds to one line in the conversation (`toolAskDecidedLine`). Every card but a launch's opens from its call's row (`ToolAskRowCard`); a reading of a file on this computer (`requestHostFileRead`) shows the path, size and lines the host read (`HOST_FILE_READ_ASK`). A git change card's `edits` may be `kind: 'branch'` (a pick among the project's branches — the backend re-reads the card for the pick and holds the change to the card the person saw) or `kind: 'toggle'` (sent as a boolean). A decision on the chat's open changes (`decideChatOpenChanges`: merge, pull request, approve and keep the branch, ask for changes, discard) is read from the card the host built before asking (`chatReviewAskView` → body `kind: 'review'`: the branch, where it goes, the file count and the first files; copy in `CHAT_REVIEW_ASK`); it is always asked with no "Always allow", a discard is a danger card, and a decision the review's gates refuse never reaches a card — its row shows the refusal, as does one approved after the changes moved ("The changes moved since you were asked — ask again."). Showcase: `chat-review-decision` (`playground/scenes/chatPausedRun.tsx`, `moved` among its states). Closing the chat's open changes as already on their base (`resolveChatOpenChangesToBase`) is read the same way (`chatToBaseAskView` → body `kind: 'review'` with a `note` on how they stand: the base holds them, a later commit replaced them, or the base lacks named files and approving closes them anyway — a danger card; copy in `CHAT_TO_BASE_ASK`); always asked, no "Always allow", and one asked without the person's word on changes the base lacks is refused before any card. Showcase: `chat-close-on-base`. An agent's answer to a feature's question (`submitFeatureQuestionAnswer`) is read from the host's card (`featureQuestionAskView` → body `kind: 'question'`: the question as the run asked it, its feature, and the agent's answer; copy in `FEATURE_QUESTION_ASK`): the answer is an editable box, sent back only when the person changed it (`featureQuestionAnswerMetadata` → `metadata.args.answer`), and Send waits while it is empty (`featureQuestionAnswerProblem`); always asked, no "Always allow". Showcase: `feature-question-answer`.

**A message into another chat.** `sendChatMessage` is shown on its tool row itself, before and after the decision — never only in a hover — by `SendChatMessageCard` (web + native) over `sendChatMessageView` (`headless/utils/sendChatMessageView.ts`, pure, reading the host's payload: the ask's `detail` over the agent's args, then the result): From → To (the target project's icon and title, then its chat), "Waits for reply" / "Held until the chat is free" / "Started a run", "Sent by the agent in <chat>, on your behalf", the message as the target will show it in an accent bubble (folded past 600 characters or 12 lines by `collapsedMessage`, which closes a cut code fence), and the outcome (`SEND_CHAT_MESSAGE_OUTCOME_LABEL`: Sent, or Not sent — you declined / it failed / cancelled). The card fills in names the payload left out from the loaded projects and the chats' ids (`chatTitleFromContextId`) and opens the target through the host's `onResourceLink` — without it the target is plain text, never a dead link; a request missing its target or message says so and offers the raw payload. A user turn another agent sent (`handoffFrom`) sits on the right like the person's own but in the accent's soft colours, its avatar the sender's initial and its line "↩ <Sender> handed this back" (`MessageRow`, web + native), so nobody reads it as typed by the person.

**A tool's preview is the chat's action surface.** The person sees what a tool did, and acts on it, without leaving the chat. `renderToolPreview` (web) / `renderToolPreviewNative` take the host's `ToolPreviewHooks` for what only the host can draw or reach — live run and request cards, evidence thumbnails, story and feature cards — and `onResourceLink`, which routes an `overseer://…` link clicked in a result (the host's `navigateToResource`); omitted, a result's links are inert labels. The generic `queryProjectData` / `updateProjectRecord` results render as "N records" over one chip per record (`toolResultResourceLinks`), each opening that record; a result without links falls back to the plain preview.

**A paused run's questions in its chat.** When a person's reply in a feature request's chat could not be matched to one of the questions its run paused on, the host posts a message carrying `openQuestionsCard`; `MessageRow` (web + native) draws it as `OpenQuestionsCard` — read live from the story (`openQuestionsCardView`: the run's features only, oldest first; "All answered." once none is open, wherever they were answered), each question with its answer box, answered through the feature's answer route (`useFeatureQuestionAnswers`), which carries the work on server-side. A reply that matched the one open question is taken as its answer by the server, on every model alike; a CLI send that started no run (`send-chat-with-cli` answering without a `runId`) is done at once, as an API send. Showcase: `paused-run-questions`.

### In-chat credential capture

An agent that needs credentials never asks for them in the conversation — the secret must not enter the transcript. It opens a **capture** (`credentialCaptureTools`, in process), the backend broadcasts the record on `credentialCapture:updated` (both on open, so the form appears, and on every resolution), and the chat renders a form for it. The user's fields go **from that form straight to `POST …/credential-captures/:id/submit`**, which stores them the same way the Settings flow does. The agent only ever learns that the capture resolved and which credential (`credentialId` / `credentialName`) it produced.

**`requestGitCredentials` blocks.** The tool call does not return when the form opens — it awaits `CredentialCaptureStore.waitFor(id, ttl)` and resolves on submit / cancel / expiry, so the agent's turn is parked on the human and continues by itself the moment they answer. Returning `awaiting-user` instantly is what made the flow read as "a form is open somewhere, goodbye": the turn ended and the submit had nothing to wake. The window is one hour, matching `askUser` — the user is being sent to another site to mint a PAT.

`useCredentialCaptures(ctx)` tracks the captures for one chat — rehydrated on mount from `listCredentialCaptures({ chatContextKey })`, then kept live over the websocket — and exposes `submit(id, fields)` / `cancel(id)` / `refresh(id)`. The mount fetch is what makes a reload survivable: a capture outlives the page, so without it a refresh would hide a form the agent is still waiting on. The listing serves **only still-requested** captures, so a reload cannot re-pin a form the user already answered. A refused submit or cancel re-reads the record before rethrowing, because the store ages an unfilled capture out to `expired` **on read**, not on a timer.

Every client feeds this into `ChatBody` next to `grants` — `credentialCaptures` + `onSubmitCredentialCapture` + `onCancelCredentialCapture`. The card is gated on both resolutions being wired, so a client that passes none of the three renders no form at all and the agent waits on a capture the user can never see.

The pure half lives in `headless/utils/credentialCaptures.ts`: the WS-payload guard, the awaiting/chat predicates, the feed upsert, form validation, the status → display mapping, and `capturesBlockedOn`; `userAsks` (in `agentQuestions.ts`) merges open forms with questions. **`captureSubmitBody` is the only function anywhere in the package that touches the secret**, and only to build the request body; `credentialCaptures.test.ts` pins that with a sentinel token asserted absent from every other helper's output. The capture record itself has no field a secret could serialize into — confirm against the generated type before adding to this flow.

**A Jira token's type is the same choice in both places.** Settings' `ProviderConnectionsForm` and the `ticket-connection` card offer With scopes (the default, the kind that can write) or Classic from `JIRA_TOKEN_TYPES`; a token with scopes also needs the site's cloud id, which `useJiraCloudIdLookup` asks the backend for once the site URL is an Atlassian one, leaving the field open to fill in by hand. Changing the type needs a new token, and changing the site clears the id, on the client and again on the backend. `captureHelp` follows the type, so the steps always match the token asked for.

**The card takes the composer's place, like an `askUser` question.** A capture parks the agent on the user exactly as a question does, so it is answered the same way: no approval in front of it (the backend auto-approves every capture tool — the form carries its purpose and IS the consent), and the card holds the composer's slot until it is saved or dismissed. `ChatBody` (web + native) builds one list of everything waiting on the user with `userAsks(questionGrants, captures)` — questions first, then open forms — and pages through it one at a time ("1 of 2 waiting on you"), rendering `AgentQuestionCard` or `CredentialCaptureCard` for the shown entry. The same placement covers every runner, CLI included, since nothing depends on finding the call's transcript row. `capturesBlockedOn` adds open forms to the live run's activity line, so it reads as waiting on the user rather than working.

Only captures still awaiting the user render at all. A resolved one is dropped: the tool call it belongs to has a real result in the transcript, which says what happened better than a spent form would.

Both peers map over the single `CREDENTIAL_CAPTURE_FIELDS` spec rather than hard-coding inputs, so they cannot drift on which fields exist, which are optional, or which one is masked (`type="password"` on web via `SecretInput`, `secureTextEntry` on native). `host` is the one optional field — it scopes the stored credential to a git host (`dev.azure.com`) and is omitted from the submit body when blank.

**A server card adds an MCP server (`requestMcpServer`, kind `mcp-server`).** The capture carries what the agent suggested in `mcpServer` (name, URL, scope), so the form opens on it; the sign-in type starts on Settings' default, and the choice of owner shows only on a capture with a project and a group. A token sign-in submits once and is answered. A browser sign-in submits the form, the backend adds the server and sets `mcpServer.serverId` on the still-open capture, and `isMcpSignInStep` moves the card to `McpServerSignInStep`, wired by `McpServerCaptureSignIn` to `useMcpServerSignIn`: the Settings sign-in, on its own store. Nothing on the client answers that card: the backend does when the browser comes back, wherever the sign-in was started. `onlyReads` is in no field and no submit body: that switch stays in Settings.

### Git credentials — one surface, every host

Settings → **Git Credentials** (`GitCredentialsSettings` on web/desktop, `GitCredentialsSettingsView` on mobile) is host-agnostic: GitHub OAuth is one method inside it, and a PAT for Azure DevOps, GitLab or Bitbucket is a first-class citizen. It was previously framed as "GitHub Credentials" throughout, which made a stored Azure DevOps credential invisible-by-labelling even when listed. Each row shows the credential's `host` via `formatGitCredentialHost`, which reduces a pasted remote URL to a bare host (stripping any `user:token@` userinfo, so a token in that field never reaches the page) and falls back to a sentence for records written before `host` existed — never `undefined`. `normalizeGitCredentialHost` runs the same reduction on the form's input, so what is stored matches what is displayed.

`GitCredentialsProvider` subscribes to the `gitCredentials:updated` ws topic and refetches on it, exactly as `OverseerGitProvider` does with `overseer:git-status-changed`. Without that the list was a snapshot taken at login, and a credential written by any route other than the Settings form — an in-chat capture, a GitHub OAuth device/redirect flow, another window — stayed invisible until a full reload. The event carries `{ action, credentialId }` only: the record holds a decrypted token, so the refetch (authenticated) is the read, never the broadcast. The backend emits it from every git-credential write path — POST/PATCH/DELETE, both OAuth landings, and the capture submit handler.

**A connection's token.** A credential may take its token from one of the person's provider connections (`tokenConnectionId`), read at each push, so renewing the connection renews the credential; it then holds no token of its own. The form's **Token** field (`GitCredentialTokenField`, web and native, on edit and on a pasted-token create) has two choices, Own token or Connection: Connection swaps the token box for a connection picker, and switching back to Own token brings the box back empty, with Save waiting for a token unless the credential already holds its own. The row says “Token from …” and, when the connection is gone or holds no token, why pushes with it fail, with Edit on the web (`gitCredentialTokenRow`; on a phone `GitCredentialTokenLines` goes in the row). Leaving a connection sends `tokenConnectionId: ''`. A gone connection's name is not kept by the backend, so its line says “a connection”. The words are in `GIT_CREDENTIAL_TOKEN_COPY`; the rules in `utils/gitCredentialToken.ts`.

- **Why Own token or Connection** (decided by the person on 31 December 2026). Three looks were offered on one board, web and phone, for a connection that works, is gone and holds no token: a Token field with two choices, one Token from picker listing the connections and This credential, and the token box itself saying where its token is from. The first was chosen; the other two are not built. Its states are the scene `git-credential-token` (`works`, `gone`, `no-token`, `list`, with the Connection choice as a control) and the native panel of the same id.

**Saving at once.** Save closes the form at once; `GitCredentialsProvider` shows the change on its row (`withGitCredentialEdit`) or lists a new credential (`pendingGitCredential`) before the backend answers. A save that fails puts the row back as it was, or takes the new one off, and says so in one short line, “… was not saved.”, with Try again, which runs the same save again (`saveError`, `retrySave`, `GIT_CREDENTIAL_SAVE_COPY`; web `GitCredentialsSettings`, native `GitCredentialSaveError` placed by the client under its list). The form no longer waits on the save or shows the backend's error itself. Scenes `git-credential-token` › `saving`, `not-saved`, native `?view=git-credential-token&state=saving|not-saved`.

### A launch's limits

`LaunchCapsFields` is the one limits section on the launch card, the group launch and the group story dialog: `spendCapUsd`, `wallClockMs`, `maxIterations`, `questionCap` and `checkTimeoutMs`, sent with the decision. Each starts from the agent's ask, else `proposal.defaultCaps`. An emptied field names no cap, so the agent's ask or the project's default still applies, and the field says which. `useProcessProposal` sends `maxIterations`, so nested nodes show the attempts under that limit. The project editor's `ProjectDefaultCapsField` writes `metadata.processDefaultCaps`. A limit in error stops the save: the field reports `processDefaultCapsError(fields)` through `onErrorChange`, web's `ProjectEditorForm` holds the submit back, scrolls to the limit and puts the cursor in it, and `withProcessDefaultCaps` keeps the limit the metadata held rather than dropping it. Mobile's own form does the same through the same prop. Showcase: `project-editor-limits`.

### Fake data in the product

Whether the code that makes an app's fake data possible is committed with the work ("Ship it") or used for proof only and left out when the work is merged ("Keep it out") is the person's call per launch (`FakeDataInProduct = 'ship' | 'keep-out'`, absent = `'ship'`; `headless/utils/fakeDataInProduct.ts`). The project editor's `ProjectFakeDataInProductField` (web + native, mounted under `ProjectDefaultCapsField` in both editors) writes `metadata.processFakeDataInProduct` explicitly, `'ship'` included, so a save sets it over a stored `'keep-out'`. A launch preview (`POST /processes/preview`, and the form preview's `proposal`) carries `fakeDataInProduct` — the project's value — only when the work is proved on the app's screens; `launchFakeDataOffered` reads it, and `LaunchFakeDataChoice` (web + native) shows it on `ApprovalPanel`'s launch card under the features, beside the setup feature "Fake data for the app", and on `ProcessRunLaunchPanel`. The start is the preview's, the person may switch, and the decision carries `fakeDataInProduct` (`launchFakeDataMetadata`; `processRunStartBody` passes it to `POST /process-runs`). No preview value, no row and nothing sent; work joining an open run sends none. Group launches do not offer it yet: their previews carry no per-leg value. Scenes: `launch-fake-data-in-product`, `project-fake-data-in-product`; native views of the same ids.

### Starting work — a process run or in this chat

Every start — a story's or a feature's Run, Accept & start work on a feature request, Start work on one accepted but not started, Start again — makes one choice, drawn by `WorkLaunchChooser` (web + native, options from `workLaunchOptions`, the project's last way — `metadata.workLaunchMode` via `useProjectWorkLaunch` — picked first). Hosts drive it with `useStartWork` (a story or feature) or `useFeatureRequestStart` (a request) and draw it with `StartWorkDialog`: in the chat starts at once (`startStoryWorkRequest` / `startRequestWork` / `startRequestAgain`, the person's active agent as `chatAgent`), a process run opens `StoryLaunchDock` — the same `ApprovalPanel` launch card an agent's `startFeatureWork` raises, fed a `storyLaunchGrant` whose Approve launches with the card's picks. `onStarted` hands the host where the work went (the chat, or the run's pipeline). On every launch card a `SegmentedControl` switches Process run / In this chat (decision metadata `mode`), and "Suggest setup" (`useLaunchSuggestion`, `LaunchSuggestionPanel`) asks the agent the launch runs on once for the setup — the CLI picked on the card or the agent asked for (`launchAgentPickSuggestionAgent`, body by `launchSuggestionBody`), else the API model — each setting with why; a CLI that cannot answer says why on the card. "Use these" sets the card (`launchSuggestionPicks`, `launchSuggestionProofEdits`) and never launches. A launch opened from a page runs on the person's active agent (`storyLaunchGrant`'s `agent`, from `useStartWork().chatAgent`) unless the card picks another. An agent's `acceptProjectFeatureRequest` is decided on its own card, not its row (`isToolAskDecidedOnRow`): the request and a `WorkLaunchChooser` starting on the agent's proposed way; Accept carries the pick as `args.mode` (`acceptRequestDecisionMetadata`). Scenes: `work-launch-choice`, `work-launch-request`, `work-launch-accept-ask`, `launch-suggestion`.

Requests are read from one account-global store keyed by id (`headless/hooks/featureRequestsStore.ts`): `useCrossProjectRequests` gives every request newest first, the pending / in-flight / badge counts, a project's outbox and inbox, the live record behind a `requestProjectFeature` result (`requestById`), and the person's actions (accept, start work, reject, mark delivered, hand over, start again), each writing the answer back into the store. The first view holding it reads the list and listens for `featureRequest:updated` (the full record); later ones share both (`holdFeatureRequests`), and `useFeatureRequestRecord(id)` reads one record.

### Processes — the pipeline surface

**Group stories — a feature across a group's projects, on the group's Stories tab.** A group's `stories` tab (`GROUP_TAB_DEFS`, icon `stories`) lists its group stories (backend `GET /groups/:groupId/group-stories`, a `GroupStoryView` each: its parts with project, story, status, features done, needs and step; the steps; why it cannot run; its latest group run), kept current by `useGroupStories(groupId)` on `groupStories:updated`, `stories:updated` and `process:group-run-update`. Web and native share one design: `GroupStoriesScreen` (rows like the project stories list — status, "x/y done" from `groupStoryProgress`, the part chips in step order with → between steps, Run or the live run's status) and `GroupStoryScreen` (header with the derived status, Run or the live run, Edit, Delete; then step columns, "Step 1 / Step 2 …", on native step sections, from `groupStoryStepColumns` — parts in a loop of needs listed with the problem). A project may hold several parts, run one after another: a part card says its place (`groupStoryPartPlace`, "2 of 2 in UI") and such parts are named by story too (`groupStoryPartName`). Linked stories (`linkViews`) sit in their own dashed panel under Parts, tracked only (`groupStoryLinksText`). Which other parts go first is the part stories' blockers on one another, written by the form's Needs. The one form (`GroupStoryFormDialog` / `GroupStoryFormFields`) gives each member project a block of its parts in run order — Add story, each part Use a story (`useGroupProjectStories`) / New story, moved up or down among its project's parts (`groupStoryFormMovedPart`, `groupStoryFormPartMoves`) or removed — plus its Needs among the other projects' parts (`groupStoryNeedOptions`), and the linked stories (`groupStoryFormWithLink`); `groupStoryFormProblems` keeps Save off with the first reason, `groupStoryFormRequest` is what it sends (needs by story id, or a new part's title). Launch previews name legs by story: `processGroupLaunchLegsByWave`. Run (`GroupStoryRunDialog`, preview `useGroupStoryRunPreview` with a branch picked per part where the project has no preselected one, the host's launch model chip, a cap per part; `useGroupStoryRun`) starts a group run that reports to the group story's own chat (`GROUP_STORY`); `groupStoryRunBlockedReason` disables Run while it is running, blocked or done. The group story's chat sits beside its page like a story's: the host docks it on a wide screen and, on a narrow one, passes `onOpenChat`, which puts Chat in the header (a bottom sheet on web, a pushed chat screen on native). Its prompt's `{{group_story_*}}` are filled by the host on send; a prompt viewer fills them with `useGroupStoryPromptLookup` (the page's part views through tools' `groupStoryPromptOf`), the same the host sends. `ProcessGroupPipeline`'s optional `onOpenChat` puts Chat in a group run's header (`ProcessGroupRunChatButton`, `useProcessGroupRunChat` → `POST /process-group-runs/:id/chat`), opening a chat for the whole group that the run's updates go to from then on. A part story's header links back with `PartOfGroupStoryChip` ("Part of <group> › <group story>", `useStoryGroupStories`). Showcase: `group-stories-list`, `group-story-page` (incl. `ordered-in-one-project`, `linked`, `only-links`), `group-story-form` (incl. `ordered`, `linked`), `part-of-group-story`, `group-story-run`, `group-run-chat`; native playground `group-story-page` / `group-story-form`.

**Group runs — work that landed outside the run, and resuming.** `processGroupBadge` reads a group run that ended with only some projects merged as "Partly done" (`PROCESS_GROUP_PARTLY_DONE_BADGE`; the engine now ends such a run `failed` with a summary in `group.error`, shown under the legs and on the chat card). A leg row (`processGroupLegRows`) carries `canMarkLanded` — thefactory-tools `processGroupLegLandingRefusal` allows it: stopped, skipped or not merged — and `landed` once marked ("Landed on main by e9b3c02 — merged by an agent from its run’s chat"). Both pipelines (web and native `ProcessGroupPipeline`) put "Mark as landed" on such a leg, opening `ProcessGroupLegLandingDialog` (web and native) over the shared `useProcessGroupLegLanding`: the person may name a commit, "Check" calls `checkProcessGroupLegLanding` and shows `processGroupLandingCheckView` (the commit, the base branch, where it was found, the story done — or every problem), and "Mark as landed" is enabled only by a check that proved it and records exactly that commit (`markProcessGroupLegLanded`). `processGroupResumeView(group, plans)` puts "Resume" in the header of an ended group run whose skipped legs can now start (confirm modal stating what starts once each merged prerequisite is rebuilt as its real plan says — built (the running server's own checkout in place when nothing reloads it), built in a scratch copy (that checkout under a watcher), only its API description refreshed, nothing, or not here — with the plan's reason; `reopenProcessGroupRun`), or says what a skipped leg still waits on. The plans come from `useProcessGroupRebuildPlans(legIds, planRebuild)` (`GET …/legs/:legId/rebuild-plan`) for `processGroupResumeRebuildLegIds(group)`; a plan not read yet reads "rebuilt if what needs it uses its build output". After a check proves a leg landed, the dialog states what follows for the legs that need it (`processGroupLandedNextView`: in a live group run, the leg's plan, read for `processGroupLandingPlanLegIds`; in an ended one, resume to start them). Wording is thefactory-tools `processGroupRebuildSummary` / `processGroupStartWords`, shared with the backend's cards. `useProcessGroupRun` gained `checkLanding`, `markLanded`, `planRebuild` and `reopen`; refusals land in its `actionError` like the park answers'. The park block (web and native `ProcessGroupParkReview`) renders whatever thefactory-tools `processGroupParkChoices` offers, so a prerequisite-build park (a failed or refused rebuild) shows Build it again, Skip the rebuild (`skip-rebuild` — the legs that need it start without it; the leg records who skipped it) and Stop with no UI change.

A **process** is the unit of agent work: a named sequence of steps (implement →
verify → report) with the loop edges that send a failed step back. The engine
and every pure reader live in `thefactory-tools`; this package ships the three
surfaces and the mapping that keeps them honest.

`useProcesses(projectId)` fronts the library — the shared definitions plus this
project's own, resolved so a project entry SHADOWS a global one by id. Saving
inside a project always writes the project's copy, so editing a shared process
from a project screen **forks** it rather than changing the library everyone
else uses; the row says which it is. `useProcesses` also reports the step kinds
this build can EXECUTE, and the editor offers only those — a kind the save
would refuse must never be selectable.

`useProcessRun(runId)` fronts one run and keeps it live on the
`process:run-update` topic. The server pushes the WHOLE record on every step
change, on purpose: a client that re-fetched per step would flicker through a
loading state on every node, which is most of what the user is watching.

**The runs list reaches past one project.** The Processes tab filters by story, status and ending, and widens to every project or a group (`useProcessRunListControls`, `processRunListQuery`). `useProcessRuns` takes a project id, nothing, or a `ProcessRunListRequest`. Story and status stay live on the socket; an ending filter re-reads, because how a run was left is the list route's decision. Rows name their project once the list is wider than one, and `onSelectRun` passes that project as its second argument.

**A run can belong to more than its home project.** A run is filed under one project (`projectId`) and may name a projects group (`groupId`) and further projects (`alsoProjectIds`); it shows in the list of each. A project scope holds every run that belongs to it. A group scope asks for its member projects' runs and the group's own in one read (`projectIds` + `orGroupId`; `groupId` alone for a group with no members), so a run filed before runs named a group still shows; the group is part of the store key. `process:run-update` names `groupId` and `alsoProjectIds` beside `projectId`, and `processRunUpdateAction` reads them from the event or the run: a run that enters a scope is put in, one a list holds that no longer belongs is dropped. A row always opens as its home project's run (`onSelectRun(run.id, run.projectId)`); in a project's list a run from another project carries a `ProjectChip` naming its home (`processRunHomeLabel`). Showcase: `project-runs` (`from-another-project`), native `?view=project-runs`.

**A step says what it is handed and what ends it.** `processStepToolsView` reads `processStepToolsAndExit` from `thefactory-tools`: the role's own offer, before a host withholds any. The names fold under one "N tools" line; a step that runs no agent says why it has none.

**A run a person ended reads as their decision, never as a crash.**
`processRunPersonEnding(run)` (`processView.ts`) names a run that failed on a
person's "no" — "Changes requested", "Rejected" or "Abandoned", with where and
their words — and `processRunBadge`, `processRunChipLabel` and
`processRunCardView` use it in place of "Stopped", so the run rows, chat cards
and pipeline headers agree; the pipeline's ended line (`RunEnding`) says it
too. A request for changes at a gate always sends the work back (the engine
adds a fix in front of a gate with none), so the park note composer has one
copy (`PARK_NOTE_COPY`, "Send back to be fixed"). A run an earlier build ended
on such a request (`processRunSendBackGateId`) offers **Send back for changes**
on its pipeline — `useProcessRun().sendBack()`, `POST /process-runs/:runId/send-back`
— and the story chip shows "Changes requested →" for it (`processStatusOverlay`,
which also carries the chip's `title`).

Three components, each with a `web/` + `native/` peer:

- **`ProcessPipeline`** REPLACES the message list for a run — the plan, where it
  is, which attempt, and what it is parked on, which is exactly what a
  transcript buries. Each step is ONE line (`processStepRowView` in
  `headless/utils/processStepRow.ts`): its status dot, its name — a feature step
  by its `DependencyBullet` alone — a one-line result read from what the step
  recorded (a review's verdict, "Waiting for you", "Not needed — nothing was sent
  back"), the standard time and cost chips, and a chevron only when it produced
  something. A skipped, not-needed or not-reached step is grey, dashed and inert:
  no chips, no chevron. The chevron opens a preview card of the step's output
  (`StepPreview`): a code review's verdict badge, severity counts and criteria
  tally (`codeReviewPreview`), a report's tiles (`reportPreviewTiles`), a
  feature's stages as chips (`processStageChips`), a checks list, or an agent
  attempt with its attempt chips. A preview or stage chip opens the full view in
  a right-hand side panel on web (`StepSidePanel`: the code review, report,
  checks, the verify proof or the chat via `renderAgentRun`; ↗ opens the host's
  full page through `onOpenAgentRun`, ✕ closes) and a pushed step screen on
  native (`StepScreen`, "‹ Pipeline" + ↗, the system back closes it). A step's
  filing is found by `stepFilingOf` (`useStepFiling`): the newest report of its
  author filed while its attempt ran. A report step reads `STEP_REPORT_AUTHORS`:
  its writer's final or feature report, or — for a step that names `documents`
  — the `document-report` the host filed from the run's own files (their front
  matter as a field table, then the body), shown as its markdown (showcase
  `document-report`). Drilling into a feature's own pipeline
  stays in-component with a breadcrumb (the stages row's ↗). There are no "Open
  the …" text links. The run head keeps words off its actions: a Group chip
  (`IconGroup`, tooltip `SIGNOFF_GROUP_CHIP_TITLE`) for a group's leg, an
  icon-only Stop while the run can still do work, and a ⋯ menu (`OverflowMenu`
  on web, `ActionMenu` on native) with Copy run link (web), Download report (at a
  sign-off) and Delete run… (which still confirms).
- **`ProcessRunChip`** is the chat card for the run `startFeatureWork` launched.
  **It reports; it never decides.** A parked run says a decision is pending and
  nothing more — which one, and the choices that answer it, live in the
  pipeline. A second door to the same decision is how two surfaces drift apart.
- **`ProcessesView`** is the library screen. Web takes a `narrow` prop and
  collapses to one pane; native is always one pane.

**The checks step.** A `check`-kind step — the seeded `checks` step right after
the implementing agent in `feature-default`, `fix-default` and
`feature-self-verified` — runs the project's non-agentic checks (build, type
check, lint, format, unit tests) as plain commands, no agent and no judgement.
Its node lists each command of its newest attempt under it (`ProcessCheckList`,
web + native, from `processCheckRows` in `headless/utils/processChecksView.ts`):
the label, ✓ / ✗ / ! / –, an "advisory" marker on a command whose failure does
not stop the step (lint, format), where it ran — a "sandbox" / "host" chip whose
hover (web) or accessibility label (native) says why a host run could not use the
sandbox (`ranInLabel` / `ranInDetail`) and, for a host run, which revision of
each dependency outside the checkout it built against, on which branch ("Built
against thefactory-tools on dev at 1a2b3c4 with uncommitted changes", or "main at
5d6e7f8 (a clean copy)" for a snapshot of its commit, `dependencyDetail`) — a
dashed "pre-existing" / "partly pre-existing" chip on a failure the change's base
shares, its hover or label saying how it compared (`baselineLabel` /
`baselineDetail`) — and its duration. The sign-off's check
chips say the same at the end of their detail and of an available check's last
run (`checkRanInSentence` in `checkMethods.ts`: "Ran in the sandbox." / "Ran on
the host — why"). A test command that counted its tests says so on its row
("Unit tests ✓ passed — 14 tests", `testCountLabel` in `testCounts.ts`, read from
the result's `testCount` before its summary); one that ran none is `skipped` by
tools with "0 tests ran", so its chip is never green. **A chip opens the tab its
check is in**: `reviewCheckGroups` (`runReview.ts`) splits a run's checks by the
method each rolls up into (`checkMethodFor`), so a project's unit-test COMMAND
sits in the Tests tab beside `tests` checks — split by `kind`, a green Tests chip
opened a tab its check was not in. The chips put what was checked first, in tab
order, and what was not — skipped, available, missing — last (`checkRowLayout`);
the Tests and Build tabs list only the methods that ran (`ranCheckMethods`) and
exist only when a check in them ran (`ranReviewChecks`), since the dashed chips
already say what did not. Each check there shows its command, and
`reviewCheckMeta`'s line — variant and why (`variantReason`: the default, or the
flavor source set the change touched), the modules it covered, test count, where
it ran, the out-of-tree revisions it built against and how a failure compares with
the base (`dependencyDetail`, `baselineDetail`). A test check is drawn by the same
**Tests display** as the Tests screen — `TestResultsList` (web + native; native's
`inline` lays it out inside a parent that already scrolls), fed by `checkTestResults`
(`testResults.ts`: each kept suite as `module › name` with its counts, time and
failing tests with their messages; else the failing tests the runner named, grouped
by file, and what passed under the command; totals from `testCount`; how many suites
the bounded record left out) — with its raw output folded beneath. All command
output renders in ONE terminal block, `TerminalOutput` (web + native): dark in both
themes, monospace, scrolling in its own container, with a copy button on web.
`terminalOutputView` (`terminalOutput.ts`) turns SGR colour and weight codes into
styled spans, drops every other escape sequence and control character, lets a
carriage return overwrite its line, and reads codes whose escape character was lost
(`[32m…[39m`) as codes when a reset among them says so — no raw escape sequence
reaches the screen. What a run could not
cover (`coverageNote` — tests in a directory no Gradle module includes) is said
in a note, and a command result recorded before checks kept their command and
output says so (`legacyNote`, `LEGACY_CHECK_RECORD_NOTE`) instead of reading as
an empty success. A `developer-verifier` step —
the self-verified process's one agent, which implements and proves the change
itself — is read as a verify attempt filed under its own run, exactly as the
tools' `processVerifyReview` reads it (`PROVING_AGENT_TYPES`) — and, when it
carried earlier attempts on, under theirs too (`earlierRunIds`, which also
loads the story's evidence in `useVerifyAttemptEvidence`). Every surface that
names a role does it through `agentRoleLabel` ("developer + verifier").

**A step's rules in the editor.** `processStepRules.ts` holds them, pure. A `check` step picks its checks (`ProcessChecksPick`, web + native): Default, Default plus…, Default without… or Only… (`processChecksModeChoices`, `withProcessChecksMode`), and for the three that name checks the project's scanned ids (`useProjectChecks`) as toggles (`processChecksPicker`, `withProcessCheckToggled`); a named id the scan lacks stays shown, marked unknown, so a refused save explains itself. The process's page says the pick under the step (`processStepChecksLabel`: "Default + test:e2e", "Only build, test"; nothing for the default). A `process` step runs a fixed id or the process a launch names in a text input (`ProcessStepSourcePick`, `withProcessStepSource` — `processFromInput` replaces `processId` and drops the fan-out); the page says "Runs the process the launch names in <label>" (`processFromInputLine`). Changing a step's kind drops what only another kind carries (`withProcessStepKind`); renaming an input moves the steps that take their process from it (`setProcessInput`). "Spend cap per run (USD)" writes `defaultSpendUsdCap` (`processSpendCapField`, `withProcessSpendCap`; the page shows `processSpendCapLine`). A loop's attempts are clamped to 1–1000 (`processLoopLimit`), and a loop the run takes on its own over 20 attempts in a process with no spend cap says so before a save (`processLoopRule`). The two limits mirror the tools' `PROCESS_LOOP_MAX_ITERATIONS_LIMIT` / `PROCESS_LARGE_REPEAT_ITERATIONS`, which no entry of the tools package exports. At launch, `ProcessRunLaunchPanel` draws each input some step takes its process from as a pick of the launchable processes, the launched one left out (`launchProcessPickers`), and starts the spend limit from the process's `defaultSpendUsdCap` over the project's default (`launchCapFields({ processSpendUsdCap })`, hint "Process default"); the person's value and the agent's ask still win. Scenes: `process-checks-pick`, `process-from-input`, `process-spend-cap`; native views of the same ids.

**The process the agent chose.** `startFeatureWork` may name a `processId`;
`startFeatureWorkGrantSummary` reads it (trimmed, on either transport) and both
`ApprovalPanel`s hand it to `useProcessProposal`, so the plan read before
approving is the one the launch will run — a story process forked to nest
`feature-self-verified`, or any definition.

**The launch card's shape.** The launch `ApprovalPanel` is bounded — at most
~62% of the window (web `max-h-[min(62vh,600px)]`, native `maxHeight` from
`useWindowDimensions`), with an expand toggle — with its header ("Needs you",
the story) and its decision (Decide later · No — cancel · Start work) pinned and
everything between scrolling; web `ChatBody`'s panel wrapper is shrinkable, so
the messages give way first. Unbounded, a story of a dozen features pushed the
decision off the screen with no way to reach it. In the body: the open-work
choice when there is one, then "How it runs" — a row of chips (how features are
worked, the model, "Isolated copy") — then `LaunchFeatureList` (web + native):
each feature ONCE (`launchFeatureRows` merges the proposal's per-feature chain
with its proof row), its proof as summary chips with "Edit" opening the kinds
and notes in place, warnings always shown, and its pipeline steps behind "Show
steps" (the story's tail after them). Then the notes, the agent's note and the
run note, each collapsed.

**How features are worked — the person's choice.** When the proposal works
features one by one (`proposalFeatureProcessId`), the launch `ApprovalPanel`
shows `FeatureProcessChooser` (web + native) — one chip naming the way chosen,
opening "Developer, then Verifier" and "Developer + verifier in one" (the story
process's own marked "Default") in a popover on web (fixed-positioned, so the
scrolling card never clips it) and in place under the chip on native, each with
its one plain line (`featureProcessOptions`, copy in `processFeatureProcessConstants`),
and a line saying a fix is made by a fixer and proven by a verifier either way.
It shows the story process's own feature process until the person picks
(`featureProcessChoice`); a pick re-fetches the proposal with
`featureProcessId`, so the nested pipeline shows the self-verified shape before
anything runs. The pick rides the decision as `{ featureProcessId }`
(`featureProcessMetadata`) — the same decision on every transport — and the
server validates it against the definitions that exist. Over open work, "add to
that process" hides the choice: the added features are worked the way that run
works its own. A pair the gate counted from a
developer-verifier's capture of its uncommitted workspace is captioned as the
code it held (`captureBuildCaption` with the pair's `counted`,
`CAPTURE_SAME_CODE_LABEL`), never as a wrong commit.

**How each feature is proven — the proof plan.** Whoever asks for a feature
decides what proves it: its `proofPlan` (thefactory-tools' kinds — unit tests,
checks, code review, before/after screens, live backend, manual — and notes on
what must be shown). The feature editor sets it beside the new Acceptance
Criteria field: `useFeatureForm` holds it as a `ProofPlanDraft`
(`toggleProofKind`, `setProofNotes`) and submits it canonical, an edit clearing
it with `{ kinds: [] }`; `ProofPlanEditor` (web, exported for both web clients'
`FeatureForm`s; native inside `FeatureForm`) says when the feature inherits its
story's plan or has none. The launch card's `LaunchFeatureList` (web + native) shows, per feature, from the preview's `proofPlans`
(`headless/utils/proofPlanView.ts` → `launchProofPlanRows`): each feature's
plan, where it came from ("Suggested — the feature has no plan" when today's
automatic choice stands in), every kind toggleable but one the host or process
cannot prove — struck through with why and held off (`disabled`; only an older
plan that still asks for it flags it, and it can be dropped) — what the
feature's or story's own plan asked for that was dropped (`dropped`,
`PROOF_PLAN_DROPPED_LINE`), notes, and "Save
these plans to the features" (forced, with a line saying why, when the work
joins an open run), and a warning on a feature the preview marks `looksUi`
while its plan asks for no before/after screens — or, when only its words say so
(`looksUiByWords`), a quiet hint instead (`uiHint`, `UI_CHANGE_WORDS_HINT`). `proofPlanMetadata` rides the decision as `{ proofPlans,
saveProofPlans }` on every transport. The story
sign-off marks each feature's plan per kind (`proofPlanMarkRows` over the
tools' `processRunProofPlanStanding`, on `FeatureSignoff.proofPlan`), drawn by
`ProofPlanMarks` (web + native) in `FeatureReviewSection`: met, not met,
unchecked with the reason, not judged yet, or yours to check. Tool previews
print a plan in a line (`proofPlanFieldText`).

**The branch the work goes off — the person's choice.** The launch preview
carries `baseBranches` (thefactory-tools `ProcessBaseBranchOptions`: the
checkout's `current` branch, the `preselected` one, and every local branch with
`dev` and `main` first; absent for a folder with no git of its own). The launch
`ApprovalPanel` shows `BaseBranchChooser` (web + native) in "How it runs" — one
chip ("Branch dev") opening the branches in a popover on web and in place on
native: `dev`, `main` and the current branch (tagged "Current") first, then
"Other branches", and a line saying the work starts from it and goes back into
it when approved (`baseBranchChoiceView`, copy in `processBaseBranchConstants`).
It shows the person's pick, else the branch the agent asked for
(`StartFeatureWorkGrantSummary.baseBranch`) when the project has it — saying so
when it does not — else the preselected one (`baseBranchChoice`); the choice
rides the decision as `{ baseBranch }` (`baseBranchMetadata`) on every
transport, and the server refuses a branch that no longer exists. Over open
work, "add to that process" and "a new process on its branch" replace the chip
with "Same branch as that run". A group launch (`GroupWorkLaunchPanel`) shows
the same chip on every leg, from that leg's preview `baseBranches`, and sends
every leg's branch as `{ legBaseBranches }` (`groupBaseBranchMetadata`).

**Starting a story that has open work.** The launch preview carries the story's
`openWork` (a run still going, parked, waiting at its sign-off, or finished and
not merged). The launch `ApprovalPanel` then shows `OpenWorkChooser` (web +
native) first in its body: which run, where it stands, the three ways on — add
to that run, a new process on its branch, a fresh branch (marked risky) — as one
row of choices (stacked on native), what the picked one entails, and the
warning for that state (`processOpenWorkView`). Start stays disabled
until one is picked; the pick rides the decision as `{ openWork, runId, state }`
(`processOpenWorkMetadata`), as the decision's metadata on every transport —
the choice is the person's and never the agent's. A run that took added work
tags each added step "Added <date>" and lists what came in, and what it closed,
set aside or reopened, above its pipeline (`processAmendmentView`). While the
open run is live (running, parked, waiting at its sign-off) only adding to it
is offered — no second run of a story starts beside it — and the chooser shows
that run as the host's live card (`renderProcessRun`, threaded from `ChatBody`
through `ApprovalStack` / `ApprovalPanel`, so it opens the run); when it can
take none of the work the chooser says so (`processOpenWorkView(...).blocked`)
and Start stays off. Features an earlier merged run already delivered are
listed under it ("Already done by …", `AlreadyDoneNote`, from the preview's
`alreadyDone`); a group launch lists them per leg and shows a leg's open run
by its card (`openRunId`). Showcase: `story-open-run`.

**Flaky tests.** A checks step's row carries a "N flaky" chip naming the tests
that failed in the full run and passed when their file ran again alone
(`checkFlakyChip`, on `ProcessCheckRow.flaky`); the sign-off's tests tab lists
the project's known flaky tests from its checks listing (`knownFlakes`,
`projectFlakeRows`, `ProjectFlakesList` web + native) — runs seen in, when last,
and the fix filed for one seen in 3 runs. Showcase: `process-check-list`
(`flaky-passed`, `flaky-and-failed`), `project-known-flakes`.

**Merged after regenerating.** An approved run whose merge re-conflicted only on
generated files that were rebuilt and checked merges with no second "Confirm the
merge"; the run's merge result and its sign-off record say "Merged after
regenerating <files>; checks passed at <sha>" (`processRegeneratedMergeNote` in
`processIntegrationView` and `processSignoffRecord`). Showcase:
`regenerated-merge`.

A park is answered with NAMED choices (`processParkChoices`), never a generic
"resume": the reasons a run parks are not interchangeable — nothing was
measured, the check said no, the retries ran out — and one button would hide
which one this is.
A pipeline reads a run's choices with `processRunParkChoices(run)`, which adds
what the run itself offers: at a checks park whose base branch moved on
(`run.baseMoved`, read by the backend on every read), "Bring in main (2 new
commits) and re-check"; after that conflicted, "Send to the developer to
resolve" or Stop. "Try again" says what it will do: inside a checks loop whose
work branch moved past the checks that failed (`run.workBranchTip`, read by the
backend for a parked run) its detail is "The branch changed since “Checks”
failed, so “Checks” runs again first." — rendered as given, no component logic.
Once it has, the retried step reads `rechecked` (`ProcessStepState.rechecked`
from thefactory-tools' `processStepStates`; `processNodeState` → a dashed, queued
marker, never the red of a failure) and its line says "Try again ran the checks
first — branch changed (597e5bd9)" (`PROCESS_STEP_RECHECKED`, the commit the
checks ran on) instead of the old attempt's error.
The run page does not say this at its top: "More about this run" (`RunDetails`,
web + native) leads with a folded "Base branch" line, laid out by
`processBaseMovedView(run)` and shown only once the base moved on or was brought
in. Its headline is "main has 2 new commits" (else "Brought in main · 2 times",
`PROCESS_BASE_MOVED_COPY`); opened, it says the work branch does not have them
yet, the newest time the base was brought in, and the same choice while the
park offers it (`onChooseBase` → the pipeline's resume). Hidden at a sign-off,
as before. `RunDetails` renders for this section alone.

**An agent waiting on you** (`step-waiting`, the ask on `park.ask`) gets its own
card in `ParkBlock` (web + native `WaitingCard`), laid out by
`headless/utils/processWaitingView.ts` → `processWaitingView(run)`: a heading by
kind ("The verifier needs network access", "The developer has a question", "The
developer is blocked"), the agent's own words, what exactly it asked for (host,
package, URL, tool), a link to its transcript, and the answers its kind takes —
each button with its one line (`allow` "Allow <host> and continue", `resolved`
"Issue resolved — Continue", `more-info` "Provide more info" / "Answer",
`delegate`, `abandon`) — the run's own `processRunParkChoices`, so where the
agent could not go on (`ask.agentFailed`) "Try again" leads, with
`RetryChoiceOptions` to carry its agent on or start fresh. "Provide more info" and "Answer" open `ParkNoteComposer`
with `waitingNoteCopy(kind)` and `required` (`parkNoteRequired`): the words ARE
the answer, so it will not send blank. That answer can also hand the agent files
(`answerTakesFiles`; `AnswerFiles`, web + native, under the note): "Attach file"
uploads through `useProcessRun().uploadAnswerFile` (the run chat's attachments)
— on native through the app's own picker (`ProcessPipeline`'s `pickAnswerFiles`,
which hands back `ChatAttachmentFile`s by `uri`) — and "From project" picks from
`loadAnswerProjectFiles` in `FileSelector`; up to `ANSWER_FILES_MAX`, each a
chip, sent as `resume(…, files)`. The question card in a chat takes them too, with an answer in the person's own words (`AgentQuestionCard`, web + native; the agent's options stay one click): `usePendingToolGrants` gives each question grant an `answerFiles` source for its chat (the chat's attachments; "From project" only where the chat has a project) and `grant.answer(text, files)` sends them in the decision's `metadata.files` (`answerDecision`); native's picker comes from the host (`ChatBody`'s `pickAnswerFiles`). Showcase: `playground/scenes/answerFiles.tsx` (`answer-files`, `question-card-files`). "Delegate to another agent" calls
`useProcessRun().delegate()` (`POST /process-runs/:runId/delegate`); the run
stays parked and the card then offers "Delegated to another agent — open the
chat", opened through the host's `onOpenChat(context)` — a prop on
`ProcessPipeline` and `ProcessRunsView` (web + native), wired by each client to
its own chat navigation, since this package never navigates. A story's mirror of
the park says "Waiting on you: <title>" and points into the nested run, where it
is answered. `isResumeParkChoice` separates the choices that go through resume
from `delegate`. A park reason this build no longer raises (an old
`step-question`) renders its stored message with Try again / Stop. The same
request also shows on the agent's chat composer; the backend resumes the run the
matching way whichever surface it is decided on, so the two never disagree. A
process agent's `reportBlocked` (its last-resort "I am blocked", which replaces
`askUser` in every process step) is a `blocker` ask: the pipeline card shows its
words — what blocks it, what it tried, what it needs from you — with no tool row,
and the chat composer answers it on the question card (`isQuestionAction` takes
the `blocker` kind, `parseQuestionPayload` reads its fields). An API step that
waits MID-STEP (`park.stepInFlight`, its entry still running) shows the same card
with the same choices; answering hands the decision to the same in-process agent.
Captures an attempt filed before it waited stay on the sign-off: its scope is
every ledger entry's run, waiting attempts included.

`headless/utils/processView.ts` is what stops the two peers drifting: one place
says what an outcome is called and which status tone it carries. The tones are
the package's own semantic set (`--status-<key>-*` on web, `status[key]` on
native), never invented names — **a colour that resolves to no token renders as
nothing at all, which looks deliberate and is therefore worse than being the
wrong colour.** Work an agent is doing right now carries its own `running` tone
(`PROCESS_LIVE_TONE`, sky blue): the "Running" and "Manager on it" pills, the
current step, the Processes list's Running heading, a running group leg, an
agent resolving a merge conflict, an agent run's status chip. `done` green is
only finished work, `review` gold only the sign-off, and `working` orange the
story status "Working" and the host's own merging and building.

Time and cost are never computed in a view. Every run arrives with `totals`
(derived from its ledger by thefactory-tools), and `processRunWorkMs` /
`processStepWorkMs` / `processRunSpend` / `processStepCostLabel` read them — a
step's time is every attempt's, and a clock ticks only while `totals.ticking`.
Each surface once had its own formula, and they disagreed by hours and by
dollars.

A time CHIP says the total; where it went is ONE details view,
`headless/utils/processTimeDetails.ts` → `processTimeDetailsView(time, workMs, manager?)`,
read off the `time` breakdown every total carries (`ProcessRunTotals.time`, a
step's, an attempt's — thefactory-tools splits each attempt from what its agent
runs recorded): **Agent thinking** and **Tools & commands** always, then
**Setup, checks & landing**, **Other** (time no record could place — never
forced into a part) and **Still running** when non-zero, each with its duration
and share, the three slowest tools (`mobileTestBuildApp ×3 — 4m 12s`), and time
**waiting on a person** beside the total, never in it. A run's time chip (its
header and its chat's) also passes `totals.manager`, adding one **Agent manager**
line — its turns' charge as `costChipLabel` words it (a subscription's share
unknown, never $0.00) and their work time, counted in the total. While a step runs, the
clock carried on since the totals were read is still running, so the parts
always add up to the chip. Every time chip opens it through `DurationChip` — a
hover/focus/pinned popover on web (`TimeDetailsPanel`), a long press opening a
bottom sheet on native (`TimeDetailsSheet`, so a press on the row still does
what it did): the pipeline's run head, each step and each inline sub-step, and
the sign-off's head, Overall and every feature (`RunReviewFacts.timeDetails`,
summed across scopes by `storySignoff` with the tools' `sumProcessTimeBreakdowns`).

A cost CHIP says one thing: the charge, in dollars (`costChipLabel`) — `$0.00`
is a real value only for a free model's work, and a spend cap reads
`$x of $cap`. A charge that is not known reads `$?` whatever the reason, alone
or after the stated charges (`$0.53 + $?`), never a `$0.00` it never was: a
plan's share (a plan can bill overage), a metered run still going (its runner
prices it with its terminal write), no known price, or counts a CLI has not
reported or never did. The details the chip opens say why
(`CostDetailsView.chargeReasons`, under the summary): the plan it ran on, from
`COST_PLAN_NAMES`; the model with no known price or no recorded billing; the
tool that left its counts out; a run still going — one sentence per cause, each
with its share in tokens (or turns) when the cost has several parts, and the
notes no longer repeat what a reason says. The sign-off's Cost tile reads the
same `$?` and lists the same reasons in its breakdown. The usage modal's
Charged cell reads `$?` the same way, with the reason under the row's label
(`UsageTableRow.chargeReason`: `On your Claude subscription; no known price for
4,000 tokens`), and a CLI capability check's cost (`probeCostLabel`), which opens
no details, says its plan beside it: `$? — included in your Claude subscription
up to its allowance` (`CliCapabilityCardPanel` on both clients). A CLI run's recorded `costUSD` is never read: before
billing was kept it held Claude Code's list-price estimate and Cursor's "no
price found" $0; a run's cost comes from its per-model rows and billing, read
through `thefactory-tools` `cliRunSpends` so a run's chip and its process
attempt's chip agree. Everything else a cost knows lives in ONE details view,
`headless/utils/costDetails.ts` → `costDetailsView(cost)`: the tokens a plan
included, the metered tokens with no known price (unknown, never $0), the list
value, why a `$?` charge is not known, a row per model with how it was paid
for, and notes on what the record cannot say (which model Cursor's Auto used).
Every chip opens it through `CostChip` — a hover/focus/pinned popover on web
(always a tab stop, so it is never put inside a `<button>`: a clickable row is a
stretched button with the chip beside it), a bottom sheet on native — whether the cost is a pipeline ledger cost, a CLI run
(`cliRunCost`) or a chat message's usage (`messageUsageCost`). The usage modal's
tables come from `useUsageBreakdown` on both clients, so a column, a ledger read
or a price estimate cannot exist on one and not the other. Prices are looked up
exactly as the backend charges them (`thefactory-tools` `getPrice`), never by a
near match.

Each details row names how its model was paid for (`Included in your Cursor
subscription`, `API key — billed per token`, `Free`). A count the CLI never
reported — every count of a Cursor resident turn, the output of a Claude Code
turn cut off before its `result` line — reads `Not reported by <tool>`, never 0,
and such a row has no list value. A list value that leaves some tokens out — a
row beside it without one; in the usage modal, the ledger's unlisted, unpriced or
not-reported tokens — reads `≈ $x for the tokens with a known price` in the
details and `$x (known prices only)` in the modal, so a part is never shown as
the whole.
A CLI turn's chat message carries the usage its run was stamped with — per-model
rows, billing, list value, written by the tools' CLI dispatch from the run
record — so a stored chat opens the same details as the run. The usage modal's
CURRENT table counts a CLI turn under each model its rows say ran, named as the
ledger names it (`Cursor · Composer 2.5 (subscription)`), never under the
`cli-agent/<cli>/<model>` tag its message carries. A landed review record — the
one a process step's chat opens — mirrors the run whose work it lands
(`mirrorOf`) and carries no spend of its own; its cost and duration are read off
that run (`cliRunSpendRecord`). The UI's cost math extends the tools'
(`processEntryCostFromSpends`, `sumProcessEntryCosts`) only with states the tools
never write — no billing recorded, a run still going — and the parity tests in
`costDetails.test.ts` hold the two alike on every row shape the tools do write.

The usage modal also says how sure each row's charge is — its **Charge** column
(`Confirmed`, `In plan`, `Unknown`, `Part unknown`, read as the ledger records
it: a plan's charge unknown since a plan can bill overage, a free model's a
confirmed nothing, a metered one confirmed only when stated over counts all
reported) — and, under a row's label, what its counts lack (`Cache not
reported · Interrupted`), from each row's `tokenFields`, not-reported marks and
recorded `incompleteReasons` (a CLI row's, kept on the run's `modelUsage` as
its ledger event records them; an API turn's on its message usage) through the
tools' `usageCompletenessReasons`, worded by
`USAGE_INCOMPLETE_REASON_LABELS`; a ledger row reads its
`tokenFieldsNotReported`, and a cell whose count a call left unavailable reads
`+ not reported`.

**Settings › Usage.** `useUsageSettings` (`hooks/useUsageSettings.ts`) holds the
scope (all projects, the active project or group), the range (`1 day` — the last
24 hours by hour — then 7 days to all time) and the split, and reads
`GET /usage` through `useUsageView` again on `usage:summaries-updated`, on socket
reopen and on `announceUsageChange` (a plan or key saved on this device).
`usagePageView` (`utils/usagePage.ts`) words the view once for both clients:
five tiles, the plan chips (`· $200 on the 27th`, `· ends 27 Dec`,
`· paused until 27 Jan`), why calls have no price (the "no plan set" reason
links to Settings › CLIs) and one table — What it was carries a
`Not made through Overseer (from <provider>)` row when a provider billed past
Overseer's own calls. Under the table, the Provider billing block
(`useProviderBilling`, worded by `providerBillingRows`) keeps one admin key per
provider account: saving shows `checking` at once and `key refused` when the
provider refuses it; a saved key reads `pulled` or `key stopped working`. Each
CLI sign-in's "Usage from <provider>" line (`providerBillingLine`) shows that
key's state and links to the block; the same `ProviderBillingLine` is exported
for the clients' LLM API-key rows. A CLI sign-in's plan (`cliPlanView`,
`utils/cliPlan.ts`, days in `utils/cliPlanDates.ts`) has "On this plan since",
"Renews on day" and, behind "Pause or end…", "Ends on" and "Resumes on"; the
fields are typed and checked by `useCliPlanFields` and saved optimistically
through `setCachePlan`. A first plan picked on a sign-in with uncovered runs
(`useUncoveredSignIns`, `GET /usage/uncovered-sign-ins`) starts on its first use;
a sign-in whose plan starts after earlier runs shows the offer to count them from
its first use. Scenes `usage-settings`, `cli-plans` and `provider-billing` (and
their native views) show every state; `usage-modal-provenance` shows the usage modal's Charge column and missing counts.

Settings › LLMs › CLI agents (`CliConfigForm`, web and native) shows one card per
CLI, collapsed until it is opened: today's header with a chevron
(`CliAgentCardHeader`), then one `CliLoginLine` per login with its sign-in, its
plan windows and its plan. What a collapsed card says is decided in
`utils/cliAgentCardUtils.ts` — `cliAgentCardNotice` for the image (a running
build over a refused start, over a failed build, over one seen here that
finished) and `cliLoginLineView` for a login. Updating, Re-authenticate and
Enable work without opening the card, and nothing opens a card by itself.
`useCliAgentCardsOpen` remembers the open cards per CLI in the device's app
settings (`UserPreferences.openCliAgentCards`); an open card's body is mounted
only while it is open. Scene `cli-agent-cards`, and its native view, show every
state collapsed and opened.

Every pricing panel words a price through `priceListEntryView`
(`headless/utils/priceList.ts`): its source and all five rates, a rate the
catalogue leaves out shown as the one the ledger bills it at — a cache rate at
the input rate, a one-hour write at the cache-write rate — so no client fills a
gap its own way.

A decided sign-off keeps its record on the step (`SignoffRecord`, from
`processSignoffRecord`): each decision says who took it and where, from the
`override`'s `decidedBy` / `decidedVia` — "by you · on web" (or desktop, mobile,
"in the agent’s chat", "on the feature’s question"), or "by the run’s chat agent
· proposeRunStart, approved by you" — and nothing for decisions recorded before
they were attributed. Every app says which it is (`ApiProvider`'s `client`), and
`useProcessRun` sends it as `decidedVia` on every answer and start of changes.

The story sign-off shows exactly what the verify gate judged
(`headless/utils/verifyProof.ts`): each feature's header comes from its verify
attempt's standing — passed, unchecked ("the reviewer approved, but the proof
could not be confirmed", with every reason), failed, or **accepted by you** (a
person's `override` at a park) — never from the CLI check rows, which stay
listed as their own rows. Counted before/after pairs come first, then new
screens (each beside its entry point on the base), then what did not count and
why. A dry verification always says what the live backend must send; a proof
whose reviewer never named its data — a code read, tests, a real fixture — says
nothing about data at all (`verifyProofHeader` gives it no title, detail or chip,
and `ProofBanner` shows only which builds its pairs had to come from). Each side
of a pair is captioned from its own build record, never from the commit it was
supposed to be built from.

**A run's own chat, and "Needs you" as cards.** One chat serves a whole run tree — the top run's (`run-<id>` topic; the server refuses a nested run its own). Every page of the tree carries its icon-only button (`RunChatButton`, web + native, `RUN_CHAT_OPEN_LABEL`, a dot while the chat has news — web reads the shared `useChatsSeen` map, native takes the host's `chatsSeen`): the run header at any depth, a drilled-into nested run's, and a step's panel (web `StepSidePanel`) or screen (native `StepScreen`). `useProcessRunChat(run)` finds the tree's top run (`resolveProcessRunChatRoot` climbs `parentRunId`, reading cached runs first; no root when a parent is gone or the links loop) and opens its chat (`open`, which creates it server-side). On web the chat docks beside the run in `RunChatDock` — the story chat's own `ChatSidebarPanel`: a flex sibling flush with the run's page column (no reserved padding, no overlay, so no strip between them), dragged at its left edge between the sidebar width (`--sidebar-w`) and half the window, kept at that width while the page stays open, its collapse chevron closing it — or, on a small screen (`narrow`, from `ProcessRunsView` / `ProcessGroupRunsView`), the story chat's `BottomSheet`; its body is the host's `renderChat(context, onClose)` (`ChatPanelBody` in overseer-web and thefactory-overseer-desktop with `dockedLabel` = `RUN_CHAT_TITLE`). Beside its run the chat's header is one slim row — collapse, "Run chat", the chat's own editable model chip, open in its own view (`ChatHeader` `dockedLabel`, web + native) — since the run's title, status and steps are on screen beside it; maximized on the Chat screen it gets its full header back. A narrow `ChatHeader` (any docked panel or sheet, the story chat's too) is two rows (`HeaderBar` `narrow` + `secondary`): collapse, the kind tile, the title — truncating but always given the room left — and the icon controls ("i", maximize, gear); then the pill, the meta line and the model chip, wrapping as needed. Untitled (the title in the app bar), the pill and meta take the title's place. Native's narrow header puts the model chip on the meta line under the title the same way. The page column is the positioning box for the step panel, so a step's panel opens beside the chat rather than under it. On native the host pushes the chat (`onOpenRunChat`). Asking an agent about a stopped step, and the sign-off's "Needs you" cards, stay on the top run's own page. The showcase records the header at each depth, the dock, the slim and narrow headers and the maximized chat (`run-header`, `run-chat-dock`, `docked-chat-header`). At the sign-off, `ProcessPipeline` provides `RunNeedsYouProvider` (headless), so the report's `NeedsYouSection` shows each item as a card (`runNeedsYouView`: title, body, how it was settled; the header says "N decisions left") with **Discuss** — the chat opened with the item quoted as its draft (`runNeedsYouDiscussDraft`, set through `useChats().setDraft` before the chat mounts, so the person edits it before sending) — and **✓**, fine as it is (`resolveNeedsYou`). Outside a sign-off the same section is the report's plain list. The chat's proposals (`proposeRunFeature`, `proposeFeatureChange`, `proposeRunStart`, `withdrawRunChange`, `proposeStepRerun`, `resolveNeedsYouItem`, and the run's own buttons — `answerRunPark` / `stopProcessRun` (answering the stop the run waits at, "Try again" among them, and the header's Stop: kind `park` / `stop`, the card titled by the step and nested run the host named — `nestedRunTitle` —, its chip and button the answer's own label, its effect the host's line, e.g. "Try again at “Checks” in “Read PDFs”: Run this step again."), `decideRunGate` (kind `gate`, green for approve, red for reject, titled by the gate, with the request's words and proof chips), `retryRunIntegration` (kind `land`), `resolveRunIntegrationConflict` (`resolve-conflict`, the files it resolves), `sendRunBackForChanges` (`send-back`, the request it goes back with) and `removeProcessRun` (`delete`, red, a danger button, the host's plain statement of what goes ending "This cannot be undone.", the branches deleted too) — the same cards whether the call came from the run's own chat or, naming the run by `runId`, from a project, group or general chat (a `Run` section then names it). **An approval that lands work shows — and lets the person change — exactly how it lands**: `RunProposalLandingEditor` (web + native) under the card's header, from the host's `landing` (`runProposalLanding`): the way (a segmented control over the ways offered), who it is committed as and the message, or the account a pull request is opened as and its title and description, starting at exactly what the card states (`runProposalLandingForm`) and, on another way, at that way's own words (`runProposalLandingWithMode` → thefactory-tools' `processIntegrationFormStart`, the function the sign-off's `IntegrationChooser` starts from too — re-exported through headless with `processIntegrationFormDecision` and `processIntegrationModesOffered`); what the sign-off's form would refuse disables approving (`runProposalLandingProblem`), and approving carries the whole landing as the person set it in the decision's `metadata.args` when they changed anything (`runProposalLandingEdits`), the generic edit path the GitHub setup card uses. A project with no git of its own shows one line, nothing to choose. A request for changes whose proof the host pre-set as the sign-off does shows it as "Proof required (as the sign-off pre-sets it)" — `requestChangesProofPreset` and `uiChangeScopeOf` now come from thefactory-tools, re-exported through headless, so the sign-off and the agent's card require the same. A group run's buttons — `answerGroupRunPark` (kind `group-park`: why it waits, the leg, how it is merged), `stopProcessGroupRun` (`group-stop`), `removeProcessGroupRun` (`group-delete`, red, danger), `markGroupLegLanded` (`group-landed`: the leg, the commit the server's landing check found with its subject, where it was found, the note) and `resumeEndedGroupRun` (`group-resume`: the legs it starts, the prerequisites built first, the agent) — and deleting a project's own process definition, `removeProcess` (`remove-process`, red, danger), use the same card.) take the composer's place as `RunProposalApprovalPanel`, kept compact because it is pinned in a ~360px drawer: one header row (kind chip, the feature's `DependencyBullet`, title, an icon to read the whole proposal in a wider `Modal` — a `BottomSheet` on native), the one-line effect, a "Show the details" toggle that opens the sections in a bounded scroll (each closed to one line — `runProposalView` sections: words as markdown, acceptance as numbered criteria via `runProposalCriteria`, proof as chips, summaries cut by `runProposalOneLine`), and a footer that always keeps the decision in reach ("Stage change" / "Add to this run (staged)" / "Stage re-run" / "Start work", "Not now", "Decide later"); the card is capped (`max-h-[min(55vh,480px)]`, and ChatBody's approval slot at 65%) so the messages above stay scrollable. A start's card lists exactly what the host stated it runs and on what (`runProposalHostDetail` → `runProposalStartDetail`). Their rows preview through the same view, one line per section. **Approving a change never starts work** — a step re-run included (its card: "Stages a re-run of <step> — nothing starts yet.", `RUN_PROPOSAL_RERUN.effect(step)`): it is staged on the run (`ProcessRun.pendingChanges`), and the pipeline shows `RunPendingChanges` above the steps (`runPendingChangesView`: "3 changes waiting to start: #14.1 reworked · #14.3 added · Re-run Code review" — a re-run has no feature number, its item's `name` says it, `RUN_PENDING_CHANGE_RERUN`; a start's card lists it as `Re-run “Code review”`; ✕ per change → `useProcessRun().withdrawChange`, and the primary "Start work on 2 changes" → `startChanges(changeIds)` — exactly the ids shown — enabled only at the sign-off, otherwise saying why). Approving the sign-off while changes wait is refused by the engine. Work a start adds shows as the pipeline's existing "Work added to this run" note and added step, and the status pill reads Running while it runs.

**A run that works in its own chat, and a colleague review as a run.** A step flagged `inChat` (`kind: 'agent'`) is turns of the run's own chat, so that chat is the step's conversation, its asks included. `runConversationView(run, pendingAsks)` (headless `processRunConversation`, keyed on `inChat`, never on the process) says where it stands — an ask waiting in the chat first, else its step working, else idle — and `runConversationOpenKey` names each time it falls due. On web with `renderChat` on a wide screen, `ProcessPipeline` docks the chat by itself once per key (closing it holds until it falls due anew), so an ask is answered on the chat's own card beside the run: no second approval UI. On a small screen (`narrow`), without `renderChat`, and on native, the page shows `RunConversationCard` (web + native) while it is due — “Review · Working”, or tinted “Review · Waiting for your answer” — a row that opens the chat (web: the sheet or `onOpenChat`; native: `onOpenRunChat`); with no way to open a chat it only says so. The in-chat step's row opens the run chat in place of a step panel (`isRunChatStep`). Hosts pass `renderChat` (web) and `onOpenRunChat` (native). A colleague review started as a process opens its run and no chat: the start answer is a union (`ColleagueReviewStartedInline` | `ColleagueReviewStartedInRun`), `reviewStartedDestination` gives `{ kind: 'run', projectId, runId }` for a run, and `GroupTicketsScreen` / `GroupTicketPageScreen` take a required `onOpenRun(projectId, runId)`; only an inline round marks the ticket's review chat open. Every stop of the run is on its page: the approval with the reply to edit (`RunReviewDecisionCard`), the push approval (`RunPushApprovalCard`, its intro by `reviewPushApprovalIntro`: conflicts resolved, a merged result fixed — row “Fixed”, no conflicted files — or both), the wait for the developer (`RunOutsideWaitCard`), and bringing the base in failing: `ParkBlock` shows the pull requests it stopped on (`reviewBranchStopRows` → `ReviewBranchRows`, failed checks with their output) above the stop's generic answers, where a step's `recoveries` are offered as ever — a way on that tries the step again takes an optional note (`ParkAnswerView.optionalNote`, “Add a note”), one that decides a gate with its own text opens that text to edit. While the run works, its round's approve-and-merge is on the page pull request by pull request (`RunReviewMergeProgress`, the `RunWorkingCard` the ticket page uses). A review run is found by the ticket it reviews (`run.ticketReview`; `ticketReviewLiveRun`, `useTicketReviewRun`), never by a chat. The ticket page shows the run's own card under its strip (`TicketReviewRunCard`), links a review whose latest round was reviewed in a run to that run (`GroupTicketPageView.reviewRun`, “Open run”) and offers the review chat only for an inline one. An inline review chat shows none of a run's cards: while the ticket has a run going, `ReviewChatSlot` is one `TicketRunLine` above the composer, which stays; with no run, the reply waiting to start the next round takes the composer's place. A message typed in a review run's own chat while it waits at its approval answers the approval as a note (`composerRunIdOfChat` → `composerMessageRoute`); typed in the inline review chat it is only sent. Showcase: `review-run-page`, `ticket-page-run`, `review-chat-slot` (web scenes and native views of the same ids).

**A change to the person's real repository has its own card — the same for every agentic model, CLI or API.** The backend's git change tools (`commitGitChanges`, `createGitBranch`, `moveGitBranch`, `mergeGitBranch`, `applyGitMergePlan`, `recoverGitText`, `pushGitBranch`, `openGitPullRequest`, … — `GIT_CHANGE_TOOL_NAMES`) are asked under their own kind, so `ApprovalPanel` (web + native) routes them (`isGitChangeGrant`) to `GitChangeApprovalPanel`, never to an inline row with "Always allow": the host's card (`gitChangeCard`, the payload's `detail` — never the agent's arguments alone) shows the headline, the warning line "This changes your real repository at <path>" in the stuck tone, the repository's absolute path, the branch, the run working on it with its live status (`useProcessRun`), who it is committed as, the arguments the card lets the person change (`card.edits` — a commit's or squash's message, a pull request's title and description; each starts as the host read it, `gitChangeEditValues`, and only the changed ones are sent as `metadata.args`, `gitChangeDecisionMetadata`), the host's facts, the commits it brings or drops (`CommitChip`s) and the exact diff (files, coloured patch, a note when cut). Approve is disabled while the run works on the branch (`gitChangeProblem` over thefactory-tools' `processRunWorksOnBranchNow`) or a required edit is empty, and reads "Approve — cannot be undone" in danger style for a `danger` card. Once carried out, the tool row's milestone shows the SHA read back from the repository (`gitChangeMilestone`, registered in `toolRowMilestone`) — with a link to the pull request `openGitPullRequest` opened, or to the host's page to open one from —, or why nothing changed. A run's page lists changes made to its work branch from outside it (`WorkBranchChangesNote`, web + native, over `processWorkBranchChangeRows`).

**Which model does the work — and changing it.** The run header shows the model its work runs on now through `RunModelControl` (web + native) over `processRunModelChipView` (headless `runModelChange.ts`: the model, named by what its latest attempt on it reported — `claude-opus-5-5` reads `Opus 5.5` through `modelDisplayName`; whether it can still change; a change waiting; when a pick applies). While the run is live it is the host's chooser chip — `ProcessPipeline`'s `renderModelChip` slot (`RunModelChipSlot`: `useRunModelChip` → `runModelChipSlot` over the launch-pick helpers, with the run's chat context and the picker's `note`), which the apps fill with their chat chip in chooser mode (`ModelChipConnected` / mobile `ModelChip` with `overrideModel` / `overrideCli` / `overrideApi`) — and each pick goes to `useProcessRun().setModel` → `PUT /process-runs/:runId/model` for the whole run tree. The picker opens with when a pick applies: "Takes effect when the current step finishes." while a step agent is at work (`totals.workingModels`), else that it applies now. A change waiting for the agent at work reads "Opus 5.5 → [Sonnet 5.5] from the next step". An ended run shows the read-only `RunModelChip`. A step row adds its own chip only when its latest attempt ran on another model than the run's now (`processStepModelChip`, from the attempt's stamped `ProcessLedgerEntry.model`). The run's chat keeps the editable chip every chat has in its header (`ChatHeaderConnected`): it changes what the chat runs on, never the run. An agent's `setRunModel` call is asked on the shared tool-ask card (`runProposalView`, kind `model`: "Opus 5.5 → Sonnet 5.5" and the pending-or-now sentence, `RUN_PROPOSAL_MODEL`). Showcase: `run-model-chip` and `run-chat-model-chip` (`playground/scenes/processModel.tsx`).

**A chat turn's changes: one sign-off, and a way to drop them.** A turn whose captured changes a later turn of the chat captured again (`supersededBy`), or that the person discarded (`discardedAt`), renders its `CliRunArtifactPanel` (web + native) as one line (`chatChangesNotice`, `CHAT_CHANGES_COPY`) and loads no preview, evidence or plan; the backend's `reviewUpdated` on that run is what makes an open panel re-read it. A pending one in apply mode offers **Discard** beside **Apply to project** (`useCliRunArtifact().discard`): discarded changes are never applied nor carried into the chat's next session.

**A group's plan gate.** `GroupPlanGate` (web + native) shows a group run's plan from `useGroupPlan` (`GroupPlanStore`): one panel per story the group plans, with what the person can do to it from `groupPlanLegActions` (headless `groupPlanHold.ts`) — Remove on every story while the plan is decided, with Reject at its gate and Replan once rejected. Remove is asked first: what happens to that story's plan, who leaves with it, and what is left (the stories that then start, the plans the group still waits on, or that the group ends: with no story left, or with only rejected ones, none of them marked `holdsGroup`). Reject asks the same way, and says the group ends when it was the last plan not rejected; the panel shows the group ended at once. A story the group does not plan again (`keptOutLegs`: already planned, or its open run followed) is a row under “Not planned again” (`GroupPlanKeptOutLegs`, `groupPlanKeptOutRows`) with why, Open its run and Remove, and Replan once that run is over (`replannable`); it stays listed, without buttons, under the approved line. A removed story the host marks `restorable` has Bring back (`GroupPlanRemovedLegs`), which goes at once and returns the ones that left with it as they were last read in the group (`groupPlanLegsKnown`). Every action shows at once and is taken back with the host's reason when refused. Scenes: `group-plan-hold`, `group-plan-kept-out`.

**The run's agent manager.** `processRunManagerView(run, now)` (headless, pure, over thefactory-tools' `processRunManagerParkState`, `processManagerHandledSummary`, `processManagerEscalationLabel`) reads the top-level run's `manager` record: the switch (`RunManagerChip` in the run head — `useProcessRun().setManager` → `PUT /process-runs/:runId/manager`; shown only while the run is live), what it is doing on the park (`RunManagerPanel`: "Manager is looking at this…", "Manager is holding this until … is merged.", or its card — why it needs you, what happened, what it found, what it tried, what it recommends, and "Talk it over in the run's chat"), its pre-read at the sign-off, and "Handled for you: N" (each intervention: what, because why, → how it came out, coloured by outcome). Shown at the top level of the pipeline only (web + native). The Manager chip's limits and Raise limits are those of the run that keeps the manager (`useProcessRunManagerHolder`): on a variant's own page its top-level run, read live, with no chip until it is read, and no raise once it ended. A raise refused because the run ended keeps its reason in the callout until the run is revived (`useRunManagerLimits`, `raisable`); showcase `run-manager-chip`. Decisions it took read "by the agent manager" in the sign-off record. The project form carries the project default (`metadata.processManager`, `projectManagerSettingsOf`, `PROCESS_MANAGER_AUTONOMY_OPTIONS`). Its run-chat messages are hand-offs (`handoffFrom: 'manager'`), rendered as such. **Its answers.** `processParkAnswersView` (headless) lays out a stop's answers for `ParkAnswers` (web + native, `useParkAnswers`): each is its own button and one press sends that answer — no card keeps a selected one, so no control sends an answer other than the one it names. The manager's pick is first, held or not; one answer `leads` as the main button. An answer the manager named in its own words carries what the stop calls it (`stopLabel`) under its name; an answer with no note stands for its choice, one with a note keeps the stop's own beside it — marked “Without the note” (`withoutNote`) when both read the same —, an answer that has both shows both lines (`parkAnswerSubs`), and two that send the same thing are one. An answer that carries words has an arrow on its button and opens them in place with Send and Edit first, the arrow turned down; every answer that goes at once has Add a note beside it (`addsNote`): `processAnswerNoteReach(run)` says whether the host tells the note to the agent that goes on or only keeps it with the decision, and the composer's field says the same (`parkAddedNoteCopy`). An answer given to all the runs on one cause says which of them did not take it: `useRunCauseGroup` keeps them for the page of the run answered (`RunMissedAnswers`, until each is closed), and `useCauseAnswers` for the supervisor drawer's cause card, which keeps where each run stands (`CauseRunStand`: on its way, taken, moved on or failed) so answers may overlap. An answer’s card stays while a run it missed took none since; the runs never answered, or whose answer did not go through, are offered on a card of their own, a last one as an ask of its own. A run answered alone shows it at once with Undo. The toast that names a missed run once the drawer is closed goes when the person signs out (`ToastMessage.signedInOnly`, `useSignedInToasts`). For that a host returns the promise of what it sent from `onAnswer`, rejected with the error it was answered with, and says nothing of its own when the answer is marked `together`; when the drawer is shut or on another tab by then, `onMissed` hands the host each run instead, said in the app's message (`causeMissedToast`) until it is closed. Only a refusal naming the stop as gone (`stopMovedOn`) says the run had moved on; any other failure says the answer did not go through. A group run's own stop is laid out by the same component (`processGroupParkAnswersView`, scene `group-stop-note`): a note is added in the answer's own row and goes with that answer alone, and its caption says who reads it (`GROUP_STOP_NOTE_REACH`) — the agent of the leg's new run, the legs still to start that need the one built or published, or no one. Its answer names the stop it was shown at and, for a provider refresh, the exact one shown (`processGroupResumeInput`); refused as that stop is gone, the group run is read again. So do the other buttons that act on a stop: a paused agent's, Publish now, Bring them in, a held group plan's Remove and Run approved legs, and a group sign-off's Complete and hand-off. Words given at a sign-off that no attempt of it keeps (the run's `stopAnswers`) are listed among its earlier decisions by `processSignoffRecord` (scene `sign-off-decisions`). Every answer given in the run, at whichever step and by whomever, is one folded line of More about this run (`processRunAnswers`, `RunAnswersList`, scene `run-answers`), read off the run's ledger and its `stopAnswers`; a nested run's answers are on that run's own page. A retry has its retry options on its own row, kept per answer and shown above the note while one is written, which is not sent while a spend raise cannot be used (`held`). The endings stay quiet links, and stopping the run asks first. While an answer is on its way the card names it (`processAnswerPendingLine`, “Filing the follow-ups…”) and its own button shows it, told apart by the answer pressed (`pressed`, its key). The card keeps the manager's answers while one is on its way, read from the run as it stood at the stop. A group's sign-off does the same (`groupSignOffPending`), a request for changes included. The run's own sign-offs (`StorySignoffReview`, `RunReportReview`) read the answer on its way from the run (`answering`), so every open page of it shows it. Approving work that merges asks how it comes in; cancelling that opens the answer again with the words it had (`parkAnswerReopened`). `processParkAnswersRecorded.test.ts` replays the recorded manager-answered cards by shape. **When the stop changes.** What is open at a stop belongs to it alone: `processStopRef(run)` names it (the run, when and why it stopped, what its agent asks), `ParkBlock` starts over at another one, and `useStopState` does the same for the sign-offs' and the group sign-off's own steps; a plan gate's answers are keyed by `groupPlanStopKey`, a group run's own stop by `processGroupStopKey`. `StopDrafts`, wrapped around the page and not a card, keeps the words that were open (`useStopDraft` in every field) and `UnsentStopWords` shows them; the next note opened starts with them, and nothing is sent until an answer is pressed; words written for another feature of the run name it (`place`) and start no note here. An answer names the `parkedAt` its card was opened at, so the host refuses one for an earlier stop (409, `stop-moved-on`, told from any other refusal by `stopMovedOn`): the page says why and shows the run the refusal answers, or reads it again. A group's sign-off and a group's plan name every stop they decide, as shown (`groupSignOffStops`, `groupPlanStops`). **When an answer is refused.** Every sender marks what is open as sent with its promise (`useStopDraftSent`); until that settles the store holds the words, so a field that closed meanwhile loses nothing. Refused, the words are back in the notice, and a form at the same stop opens as it was (`useStopForm`: the note, the proof change, the split and how the work comes in, `STOP_FORM`); once an answer went through they are gone for good. Both sign-offs decide through `useSignOffDecision`; a ticket's page (`GroupTicketPageScreen`) keeps the words of its review's card the same way. Scenes: `stop-changed`, `manager-pick` (`reworded-answers`, `reworded-with-note`, `same-name-with-note`, `answer-on-its-way`). **Waits.** While the manager holds a stop, `RunManagerBar` (web + native) lists what it waits on under “Waiting on” · “No time limit” (`RunManagerWaits`, rows from `processManagerWaitRows` over thefactory-tools' `processManagerWaits`): a condition's label (machine load, sandbox ready, check line free, branch merged) or the prerequisite story it waits for, its newest reading — read on from the label, so a story is named once, with commands in backticks drawn as code, such as the steps when a merged story is not running on this server yet; muted with “still waiting” while it cannot be read —, how long it waited, how the run goes on and why. It ends when the condition holds or the stop is answered; there is nothing to click. The manager's limits, cost so far and Raise limits sit in the `RunManagerChip` callout (`RunManagerLimits`); the run page has no Manager tab. Scene: `manager-condition-wait` (`playground/scenes/managerWaits.tsx`, the story waits as `story`, `story-not-merged`, `story-not-started`, `story-not-running` and `story-unread`, native `managerWaitsViews.tsx`), fake fixtures only.

**A missing capability is set up through a chat draft.** A chip whose method the project does not have (`unconfigured`, asking for a set-up — never a withheld capture, which only the user can allow; `capabilitySetupOffered`) offers **Set it up with the agent** (`SetUpWithAgentButton`, web + native: a chat icon and `CAPABILITY_SETUP_LABEL`) wherever it is explained: the sign-off evidence card's missing tab, every `CheckChipRow` popover or sheet, and `ChecksTab`'s set-up line and empty state — in place of the "Ask the agent to …" hand-off. It never sends anything: it opens a chat with an editable draft built by `capabilityChatDraft(capability, context)` (`headless/utils/capabilityChatDraft.ts`, pure) from what is known — the capability, the project's checks scan (`projectChecksSummaryLines` from the tools, the same words the run chat's brief carries), the platform and the capture approach's availability for UI tests, screens and walkthroughs, the common tools of the ecosystem as suggestions only, where the checks scan would detect the new command (`CAPABILITY_DETECTED_FROM`, mirroring `detectProjectChecks`; UI tests and captures say plainly the scan will not pick them up), and the ask: propose it as a feature added to the run before sign-off or as its own story, with acceptance criteria, the command or set-up, and a proof plan. Which chat: inside a run's pipeline, the run's own chat — `ProcessPipeline` (web + native) provides `RunChatDraftProvider` with its `openRunChat(draft)`, and `capabilitySetupHandler(useRunChatDraft(), …)` reads it in `StorySignoffReview` and in a process-owned `CliRunArtifactPanel` shown in a step panel; outside a process, the chat the run panel sits in, through the host's `onDraftMessage` (each client wires it to its composer's `onInputChange`). With neither — a step's run opened on its own page — no button shows.

**How approved work lands.** `IntegrationChooser` (web + native) is the approval
dialog: first the way (merge / merge as one commit / pull request, narrowed for a
group leg by `processRunIntegrationModes`), then its details, read for the run by
`useProcessIntegrationOptions` (`GET …/integration-options`) and held by the pure
`processIntegrationForm.ts`: for a merge or squash **Commit as** — every stored
credential with a name and an email as "Name <email> · account on host", the
project's marked default (`processIntegrationIdentityLabel`) — the **commit
message**, and **Build and type-check the result before it lands** (`checkMerge`,
`PROCESS_INTEGRATION_CHECK_MERGE`; starts on, or as the person last set it); for a pull request **Open it as** (the remote host's accounts) and its
**title and description**. Each starts from the person's last decision for that
way, else the server's defaults (`processIntegrationFormStart`), and a preview
shows how it will read where people look at it — "As it will show on GitHub":
the squash commit, or the merge commit (none when the base has not moved) and the
commits it brings, or the pull request, each with who made it
(`processIntegrationFormPreview`). `processIntegrationFormDecision` builds the
`ProcessIntegrationDecision` the resume (or retry) sends, or names what is
missing. A project with no git of its own has one way and no details.
`IntegrationResult` shows what landing came to — while a checked landing runs it
says the result is being built, and a landing's `checks` show as
`MergeChecksResult` (web + native: the summary, a `CheckChip` per check that ran,
and the failed checks' output in `TerminalOutput`; `mergeChecksView`); an agent's
landing card (`RunProposalLandingEditor`) offers the same `checkMerge` toggle and
carries it in the card's edits (`runProposalLandingEdits`). When the work conflicts with its
base it offers **Resolve with an agent** (primary; `useProcessRun().resolveIntegrationConflict`),
**Try again** and **Open a pull request instead**. While the agent resolves it the
result says so, naming the files; when the run waits at its `confirm-landing`
gate it shows the commit the checks ran on — the one that lands (`checks.checkedSha`,
falling back to the merge commit before any check recorded one) — the files and the checks, and the ordinary
sign-off Approve — prefilled with the earlier decision — lands it.

**Merging in the Git view.** `MergeBranchSheet` (web + native) merges a branch into
the current one: pick it, say how, merge. **Build and type-check the result before
merging** (`checkFirst`) starts on for a merge committed right away into the
repository's default branch (`mergeChecksOnByDefault` over `GitUnifiedBranch.isDefault`),
off otherwise, and cannot be on for a merge left staged. While it runs the sheet
shows what is happening and for how long; a result that fails stays in the sheet
with `MergeChecksResult`, the branch unmoved. `MergeOutcomeNotice` adds the checks'
summary under the outcome (`GitMergeOutcomeLine.checksNote`).

**Current and History.** `isProcessRunCurrent` (`processRunCurrent.ts`) decides
the Processes list's tabs (`useProcessRuns().current` / `history`), the nav
counts (`processTallyByProject`: approved work that has not landed counts as
waiting, work landing as running) and, through `processStatusOverlay`, the story
chips ("Not merged" / "Landing"): a run is Current while it works or waits, while
its approved work is landing or has not landed, or while it can still be sent
back for changes it ended on. Only work that landed (merged, or found already on
its base — `isProcessIntegrationLanded`), was let go, or had nothing to bring in is
History.

**Runs with no story, and variants.** A process with typed `inputs` starts from a form: `ProcessRunLaunchPanel` (web + native) is the card an agent's `startProcessRun` raises (`isStartProcessRunGrant`, routed by `ApprovalPanel`) and the same card from a page (`ProcessLaunchDock`, native `ProcessLaunchScreen`, opened from `ProcessRunsView`). `headless/utils/processLaunchForm.ts` holds the form: a draft per input, a row of refs per part of the project's serve stack (`processLaunchRepos`), what it sends (`processLaunchInputValues`) and its first problem (`processLaunchProblem`, the tools' `processInputsProblem` narrowed to find the field); `useProcessRunLaunch` keeps it in `processLaunchDrafts`, outside any screen, so a phone's pushed variant screen edits the same draft, and reads `POST /process-runs/preview` a moment behind typing. A run that fans out (`ProcessPlanStep.fanOut`) shows `ProcessVariantLanes`: a lane per variant, a cell per day of the launch's `days` input, how far it got being the last day its recordings' labels name (`processVariantDayOf`), else one recording a day. The report (`ProcessVariantReport`, `processVariantReport`) and the sign-off of any run with no story (`RunReportReview`) read `GET /process-runs/:runId/evidence` through `useProcessRunEvidence`: never `useReviewEvidence` with a story. The final report is the root group's newest report, the post the one its label names. A work branch that changed nothing (`nothingToMerge`) makes the decision Accept report, with no merge chooser, on every sign-off (`processNothingToMergeSignOff`). Only a recording `isWalkthroughProof` accepts counts: the Walkthrough chip, the tab and "How it was proven" read `signoffProofRecordings`, whichever step filed them. Showcase: `process-launch-form`, `variant-pipeline`, `variant-report`, `process-inputs-editor`; native at `?view=launch-form`, `variant-lanes`, `variant-report`, `variant-page` (`playground/native/variantViews.tsx`). A process or agent type that ships with Overseer (`seeded`) offers Copy, never Edit or Delete.

**The story sign-off page.** At a story's sign-off the run reads top to bottom:
its header, the pipeline (the steps, where the run's history lives), then
`StorySignoffReview` (web + native) below them, in three cards (with `ProcessCleanupCard` between the decision and "What this is" — see below):

- **Decision** — the verdict badge with its tally, "Story sign-off", the
  headline, and words only on the three decisions: **Approve story** (through
  `IntegrationChooser` when a work branch must say how it lands — see "How
  approved work lands" below), **Request
  changes** (`ParkNoteComposer`) and **Reject** (with a confirm). `onChoose`
  resolves `false` when the server refused, and the refusal shows inline in this
  card (`error`, the run's `actionError`) — `useProcessRun().resume` and
  `retryIntegration` now resolve whether they were accepted instead of failing
  silently. A group leg that cannot merge yet (`mergeHold`) offers no Approve
  and says what it waits on. Under the headline sits ONE attention list
  (`signoffDecisionItems` in `signoffDecision.ts`, drawn by `SignoffDecisionList`
  web + native): each item an icon, one line and chips — never a coloured box
  and never an underlined text link. The person's own request leads when the
  newest fix pass answers it (`signoffRequestOutcome`): "Your request “…” is met —
  1 before/after pair", each counted pair a thumbnail chip that opens the pair
  viewer, and the fix pass as its step chip, which opens the pipeline's side
  panel (native: the step screen) on that pass's verify attempt through the
  `onOpenStep` prop `ProcessPipeline` wires — or its row, without one; "is not
  met: …" from the pass's `unmetRequest`. Then what to act on
  (`signoffAttentionItems`): a section accepted without its Verify passing, or
  verified dry — each named by its `DependencyBullet`, with an eye icon ("See
  what Verify said") that opens that feature's row.
- **What this is** — `StorySpecCard` (web + native): the story's
  `DependencyBullet` and title, a checklist chip that opens every feature's
  acceptance criteria under its own chip (`signoffSpecCriteria`), and the
  description as markdown, clamped at three lines with a fade and a small
  chevron pill under it only when its measured height is more (web: scroll vs
  client height under a `ResizeObserver`; native: the content's `onLayout`
  height against the clamp, since markdown is several text blocks), then one row per fix pass and feature
  (`signoffFeatureRow`): its chip, title, proof-plan chips with their marks
  (`signoffProofChips`), "N of M criteria met" — the feature's `acceptance`
  lines matched to the code review's criteria (`judgeAcceptance`; "7 of 8
  criteria judged met · 1 not judged" when the review skipped some, never the
  review's own tally; that only for a feature listing no criteria) — the fix
  pass the person's request was about with its counted before/after pairs, its
  status, time and cost chips and a chevron that
  opens its acceptance criteria, `ProofPlanMarks` and the feature's own evidence
  (`FeatureReviewSection kind="embedded"`).
- **Evidence** — the story-wide chips ARE the tabs (`signoffEvidenceChips`):
  checked methods first in tab order, each opening the tab its proof is in;
  what was not checked last, dashed, opening its own explanation. Report opens
  `SignoffReportPanel`; Tests and Build `ChecksTab`; Code review
  `CodeReviewPanel`; Walkthrough `WalkthroughTab`; Screens (`ScreensTab`) the
  before/after pairs that met the person's request. The pair viewer (`ComparisonOverlay`, web + native:
  Mirror / Diff / Slide) opens at FIT — the largest scale at which every frame
  fits its pane, upscaling up to the capture's natural size × the device pixel
  ratio within a cap (`pairViewerFit.ts`: `fitScale`, `pairFitScale`) — shows
  the effective % of the natural size, steps zoom from the current scale, and
  "Fit to screen" returns to fit; it re-fits on resize until the person zooms.
  Frames are sized from each capture's natural size, never a fixed base width. Their bytes come from `useReviewEvidence`'s `EvidenceImageLoader` (`headless/hooks/evidenceImageLoader.ts`): each id is fetched once per project and written whenever it arrives — a live re-pull of the listing in between never drops it (it once did, leaving a pair's second frame blank forever); only a change of project or a reset drops a late write, and forgets the request so it is asked again. The Tests tab states a total
  once (`testLayerLines`), and a record that kept no suites says so
  (`checkTestResults`' `unrecordedNote`) instead of listing its command as a
  one-row group.

**Code review and report as fixed sections.** A reviewer files its finding
with `reviewSections` and the report agent with `reportSections` (thefactory-tools'
`CodeReviewSections` / `ReportSections`, beside the markdown the host writes from
them). `codeReviewView` (`headless/utils/signoffCodeReview.ts`) lays a review out
as Verdict (highlighted: badge, headline, detail, severity tiles that filter the
findings and the criteria tile, "Worth a look"), Findings as one card each
(severity pill, the file as a mono chip with a file icon and its line, the symbol,
a short title, then the explanation at reading width — `codeReviewFindingPlace`,
`codeReviewFindingTitle`: the reviewer's `title`, else the first clause of an
older review's text) grouped by severity with the nits folded or by file
(`codeReviewFindingGroups`), Acceptance criteria one row each (mark, criterion,
status; "How it was shown" and where, as code, open under the row), Evidence as
one card — what it shows, then what it leaves unproven as a list, a "Nothing
left unproven" chip when the reviewer said none (a filed `''`), or a dashed chip
when an older review never said (`CodeReviewView.unproven`) — every
section collapsible under one header layout (`SignoffSection`). "Left open"
(`CodeReviewLeftOpen`, web + native, from `codeReviewLeftOpen`) comes before Findings,
open, only when the run's record of the review names changed files its agent never read
(`coverage.unread`, each with what the review says of it) or tests it did not explain
(`testsUnexplained`); showcase: `code-review-left-open`. The badge reads
the run's ledger verdict first (`codeReviewVerdictOf`; `OverallSignoff.codeReview`
for the story's, the step's `entry.review` in the pipeline) — a restart strips a
filing's own verdict — then the filing's, and the headline's opening word only
when neither has one. Every text field of a review or report renders through
`Markdown` (`inline` for one-line fields); a `where` that is one backticked span
or a bare token shows as code (`codeReviewWhere`), and folded summaries drop
markdown marks (`plainMarkdownLine`).
`signoffReportView` (`signoffReport.ts`) makes the report an overview, not a
second review: four tiles (Asked / Delivered / Time / Cost, from the sign-off
itself — Delivered is how many of the asked acceptance lines the review found
met, `acceptanceDeliveredLine`) over Outcome, How it was proven, Decisions made
and Needs you (`reportSectionsOf` drops a line that only restates the run's pending merge or sign-off — tools' `processNeedsYouDecisions`). Time and Cost read `StorySignoff.work` (`signoffWorkOf` in
`signoffWork.ts`, from the totals of exactly the runs the head chips add up —
each feature's latest run, each fix pass, the story run's own steps): Time says
"1h 20m of work" over a bar split into agents thinking, agents' tools, system
and checks (a `check` step's time is all checks), with "+ 17h 43m waiting for
you" — every park those runs sat in — beside it, never in it; it opens a row per
step (same-named steps added up) on the whole sign-off's scale
(`signoffTimeView`). Cost says what was billed, the billing kind and list price,
the agent runs, and the models as read-only `RunModelChip`s (`SignoffWork.models`, per role `SignoffWorkRole.models` — each attempt on the model it was launched on, named by its spend), never raw ids; it opens the list price per agent role, or a
single agent run's model and token split (`signoffCostView`, reusing
`costDetailsView`). `ReportTiles` (web + native) draws them; a sign-off without
process totals falls back to the head's time and cost labels. How it was proven is built from the run's final state
(`signoffProofRows`: the checks, the tests' count, the code review's verdict,
Verify's outcome, the walkthrough — one line each, linked to the tab that holds
it), never from the report agent's account of the attempts. A review or
report filed before the sections existed is read from its markdown by the tools'
`parseCodeReviewSections` / `parseReportSections`; only one that cannot be read
falls back to plain markdown.

**Instant re-entry.** What the Processes tab and a sign-off last read outlives
the view: `headless/hooks/processViewCache.ts` holds bounded LRU caches
(`BoundedCache`) of process-run lists by scope, single runs by id (falling back to
the row a list holds), each story sign-off's sources, evidence listings with their
note text, and project check scans. `useProcessRuns`, `useProcessRun`,
`useStorySignoff`, `useReviewEvidence` and `useProjectChecks` start from it —
loaded — and re-read behind it; only a list read whole is cached. The sign-off
joins CLI runs from `listCliAgentRunSummaries` (`GET /cli-runs/summaries`: no
transcripts, prompts or artifact contents — 385 MB → well under 1 MB for one
story); a `process:run-update` carries the whole record, so the sign-off puts a
pushed run of its story in place (`applyStorySignoffRunUpdate`) and re-reads
only the CLI summaries on a CLI run's state change. An evidence listing is one
per query for the whole app (`LiveResourceStore` in `useReviewEvidence`): the
sign-off, a step's preview and its side panel share one read and one live
subscription (a chat of another project is passed over,
`isChatUpdateForProject`), with every note's text read in one
`POST /projects/{id}/review-evidence/texts`; images and note texts read once
are shared by every panel (`EvidenceContentCache`). While its sources are on
their way the sign-off draws its frame — the story's features and what is still
being read (`signoffLoadingLabel`) — and reads what approving offers alongside
them (`useProcessIntegrationOptions`, kept in `integrationOptionsCache`).

The sign-off reads each feature's LATEST run only — its run under the story run
being signed off, else its newest run — so a relaunched story is judged on
where it stands now (`buildStorySignoff`, `signoffEvidence` in
`headless/utils/storySignoff.ts`). Attempts are numbered within that run, a
feature's time and cost are that run's own, the head adds those to the story
run's own steps, and only the latest report and that run's filings show.
Earlier runs, their attempts and reports stay in the pipeline for whoever drills
in. The Overall section is always there for a story run, even when it filed
nothing story-wide: it holds the story-wide checks ("Not checked" when none
ran, never "All green"), how the story run's capture steps ended (a skipped
walkthrough's reason is read from its ledger entry), and only that run's own
story-wide filings. No verdict is drawn until the runs, the story and the evidence
have all loaded (`signoffLoadStatus`) — only the frame: computed without the runs there is no
scope, so every earlier run's filings would show under a verdict that then
flips. The verdict badge carries the tally (`Proven · 2/2`); the verdict's line
shows only when the outcome is not a clean all-proven one, and a reviewer's
approval of a pass the section header already shows is left out of the
sign-off (it stays on the attempt's own view).

Reports are routed by the `approach` they were filed under (`reportAuthor` in
`headless/utils/reviewEvidenceView.ts`; the approaches are the tools'
`CODE_REVIEW_APPROACH`, `FINAL_REPORT_APPROACH`, `FEATURE_REPORT_APPROACH`,
`DEVELOPER_CHECKS_APPROACH`). The
story's final report leads the Overall's Report tab, which the Overall opens on;
a feature's report leads that feature's Report tab, the verifier's newest after
it. A code review has its own Code review tab (Overall, or a feature when it was
reviewed on its own), and its verdict is the `diff` method's state — the "Code
review" chip — falling back to `CliRun.diffReview` for a run with no code
review report: the reviewer agent's record, or the user's read. The user reads
a change as on GitHub — the Changes tab's "Viewed" mark per file (`setFileViewed`
→ `POST /cli-runs/:runId/viewed-files`, `viewedFilesProgress`), each at the
run's head commit, and the change is read only once every changed file is;
opening or loading the diff records nothing. The Overall's notes say how the story run's walkthrough,
code review and report steps ended, a finished code review by its verdict. None
of these reports is ever the verifier's: `reviewerVerdict`, `latestReport` and
`verifyAttemptEvidence` read only the verifier's filings (`isVerifierFiling`),
and a run's own Report tab (`runReports`) never shows a code review or the
final report. The sections are bucketed once, headlessly (`signoffSections`,
`signoffSectionProps` in `storySignoff.ts`), for both clients.

An item the running backend cannot vouch for (`ReviewEvidenceRef.unvouchedReason`)
is shown and counted as ordinary filed evidence. Seals are per backend process,
so after any restart every earlier item carries a reason — noise to a person
reading a sign-off. The protection lives where it matters: the backend's verify
gate refuses unsealed captures for new decisions, and decisions already made are
read from the process run ledger. No surface names the reason: captures, pairs,
recordings and reports render as they would without it, pairs the gate counted
render as counted, and such filings count toward their check chip
(`checkMethodRows`) like any other. One rule stays, silently: a filing that lost
its verdict and is at least as new keeps an older verdict from being read as the
conclusion (`reviewerVerdict`, `codeReviewVerdict` read `none`).

A reviewer's non-approval carries what it is about (`ReviewEvidenceRef.verdictCause`,
kept on `VerifyReviewerVerdict.cause`): one filed `proof-impossible` — the proof asked
for cannot be produced, so the backend parks the step for the person instead of sending
it back to the developer — reads "Reviewer · Could not be proven here"
(`REVIEWER_PROOF_IMPOSSIBLE_LABEL`), never "Changes requested".

**What the project can check, before anything ran.** `checkMethodRows` takes the
project's checks scan (`projectChecks`, the tools' `ProjectChecksListing`: the
story sign-off loads it with `useProjectChecks(projectId)` → `listProjectChecks`,
`CliRunArtifactPanel` reads it off the verification plan). Known, it decides a
command method's absence: detected and not run is `unchecked` carrying
`available.commands` — the chip draws ○ ("available", `checkChipFace`), never
the unknown `?`, and its callout names the command — not detected is
`unconfigured` ("This project has no lint."), and a kind the scan hides (a type
check Kotlin's or Swift's build already does) is no chip at all unless something
ran it. The scan is the backend's stored record (`ProjectChecksListing`), so it
carries `lastRuns`; an available chip's detail ends with how that kind last ran in
the project, on any branch — "Last passed 3 minutes ago in 2m 10s."
(`projectCheckLastRunSentence`, against the `now` the caller passes; both
`CliRunArtifactPanel`s and `useStorySignoff` pass `Date.now()`). An available check that never ran still demotes a verdict to partly,
exactly as an unchecked one does. Without a scan nothing changes. A check that
names its `category` — every project check does — is filed by it before any
heuristic (`checkMethodFor`). The sign-off waits for the scan
(`signoffLoadStatus`'s `checks`) but never fails for want of one.

**The checks step reaches the chips.** Each feature and fix-pass section reads
its chosen run's `verification` with its own process run's newest finished
`check` entry read over it (`latestProcessChecks`, `withProcessChecks`): per
method, a checks step that finished after the record was stamped replaces the
record's results — it ran against the landed head — while an older one only
fills the methods the record lacks; the Overall merges those per-feature
results as it always merged the records. So a Kotlin story's chips read Build ✓
/ Tests ✓ from its checks step even when no run stamped a record.

**Advisory checks flag; they never fail.** A method whose only failing results
are advisory (`optional: true` — lint and format, as the project checks scan and
the checks step mark them) is `flagged`, not `failed` (`checkMethodRows`): its
chip draws an amber `!` in the warning tone (`--status-working-soft-*` on web,
`status.working` on native), reads "flagged (advisory)" to a screen reader
(`checkChipFace`), its line says "Lint flagged issues — advisory, does not
block", and `checkCallout` says it does not block sign-off. One blocking failure
beside it keeps the method `failed`. `signoffVerdict` reads a flagged method as
passed and names it in the detail ("… Lint flagged issues (advisory)."); the
Overall's status and story-wide verdict treat it the same way, so the checks
step passing and the sign-off agree. `ProcessCheckList` flags the advisory
command the same way — `!`, "flagged", amber (`processCheckRows`). A failure
from any method that is NOT advisory — an optional UI-test method included —
still fails the verdict.

**Implemented is not the same as required.** A method with no producer
(`UNIMPLEMENTED_CHECK_METHODS`, empty today) gets no chip — `checkMethodRows`
draws only `IMPLEMENTED_CHECK_METHOD_ORDER` — no tab (nothing files to it) and
no weight in the verdict, since it could never pass; an implemented one that
produced nothing reads `unchecked`, which a reviewer can act on.
`OPTIONAL_CHECK_METHODS` (`walkthrough`, `uitests`) are offered as chips and
evidence but never required: `VERDICT_BEARING_METHODS` leaves them out, so
their absence never demotes a run to partly (`checkMethodConstants.ts`).

**What the developer ran.** Each feature and fix-pass section says what its
developer ran before handing over, from the runs the host recorded as they ran
(`kind: 'log'` evidence filed under `DEVELOPER_CHECKS_APPROACH`):
"Developer verified: Build ✓ (cotterlyTestDebug), Lint ✗" (the tools'
`developerChecksLine`), or "Developer ran no checks" for a section a developer,
fixer or developer-verifier ran (`developerChecksNote`, rendered by
`FeatureReviewSection` web + native). The developer's own account — its
`developer-checks` report — is its own `reportAuthor`: it shows in the section's
Report tab after the verifier's newest, is never read as the verifier's, and
never counts as the Report chip's proof.

A read-only record — the story sign-off, a report-only panel — passes no action
host to `CheckChipRow` or `ChecksTab`, so its chips and check blocks offer only
the proof (`checkActionOffer`), never a button that does nothing.

#### Turn limits, retries and settling an ended run

- **`TurnLimitField`** (`web|native/compound/TurnLimitField.tsx`) is the one "limit turns" switch and slider: the chat settings use it, and so do the launch docks (`ApprovalPanel`'s "How it runs", `GroupWorkLaunchPanel` — their `turnLimit` rides on the decision metadata, starting from `processGrantTurnLimitView`: what the agent asked, else the transport's default) and the run head's `RunTurnLimitChip` (the run's limit, edited while it runs through `useProcessRun().setTurnLimit`). The words — and what the limit means on an API model vs a CLI — come from `processLaunchTurnLimitView` / `processRunTurnLimitView` (headless).
- **A park's retry** shows `RetryChoiceOptions` above the buttons when its choice carries `retry` (carry on / start fresh, the default picked, why) or `turnLimit` (the raise, prefilled with the suggested number); `ParkBlock` sends the pick as `resume(..., retry)` (`ProcessRetryPick`).
- **A step going in circles** (showcase scene `going-in-circles`). thefactory-tools flags an agent attempt that ran out of turns, or nearly, and made no progress (`park.circling`, `entry.circling`; its `docs/AGENT_MANAGER_DESIGN.md` §21). The flag informs; it blocks nothing — the stop keeps its normal choices, the retry with its raise and turn picker included, and no note is required. `processCirclingView` ([processCirclingView.ts](../src/headless/utils/processCirclingView.ts)) reads a flag into its name, a sentence of how it ran out (tools' `processCirclingReasons`), its evidence (tools' `processCirclingEvidenceLines`) and, when given, the manager's recommendation under `PROCESS_CIRCLING_RECOMMENDS` ("Going in circles — the manager recommends"). `processCirclingRecommendation` reads that recommendation live off the top-level run's `manager.escalation` for this stop (or, on a parent's mirror, the nested run's) — nothing with the manager off or before it handed the stop on; `processParkCirclingView(run, root)` puts the two together, and `processStepCirclingView` reads a step's newest attempt or the park's mirror. `ParkBlock` (web + native, given `root` — the drilled run's top-level run — by `PipelineNode`) shows `CirclingNotice` right above the stop's choices: the recommendation first when there is one, then how it ran out and the evidence; `PipelineNode` puts `CirclingChip` on the step's row. The run's card in a chat says `PROCESS_CIRCLING_CARD_LINE` (`processRunCardView`, read live), the manager's brief card leads with the notice (`managerBriefView` → `circling`), and its hand-off with `why: 'circling'` reads "Going in circles" (tools' `processManagerEscalationLabel`) with what it found and recommends. The same on every model and transport.
- **"Settle its features"** — `RunClosurePanel` under any top-level story run that ended and was not settled (`processRunClosable`; failed, stopped, rejected, or approved but not landed — and a landed one whose features the story still has not done), `useProcessRunClosure`: the candidates from `GET /process-runs/:runId/closure` (empty — no panel — once every feature it worked is done), the person's picks, `POST …/closure`, rendered with the shared `FeatureClosureList`.
- **"Finish as already landed"** — an approved run whose work did not land but whose base already holds it (runs that ended before landing knew "already landed", e.g. one refused for "holds only test seams"). `useProcessRunAlreadyLanded` reads `GET /process-runs/:runId/landing-check` only for a run that offers it (`processRunAlreadyLandedOffered`) and builds `processAlreadyLandedOffer`: the "Nothing to merge — this work was already on <base> (since <commit>)." line, the commit (`CommitChip`), each feature it worked as a `DependencyBullet` (web) / `DependencyRef` (native) with whether it becomes done, and what finishing does. `IntegrationResult` (web + native) shows it above "Try again" (which turns ghost) with the primary **Finish as already landed** → `POST …/settle-already-landed` (`decidedVia`). Its agent card (`settleRunAlreadyLanded`, kind `already-landed`) shows the same line and the features that become done.
- **What users see, judged per change** (showcase scenes `step-ui-impact`, `signoff-screens-decision`, `capture-unservable`, in `playground/scenes/uiImpact.tsx`). Whether a change alters what users see is judged for the change, never from the project having an app: the developer, fixer and verifier report it (`reportUiImpact`), the attempt keeps it (`ProcessLedgerEntry.uiImpact`, who judged it), and the code review may file its own view (`ProcessReviewVerdict.uiImpact`), which stands over it. `headless/utils/uiImpactView.ts` reads them: `attemptUiImpactNote` ("Shows on screen" / "Nothing on screen", "Judged by the developer", why), `reviewUiImpactNote` ("Code review disagrees: …" when the newest judgement before it said the other way, else "Code review: …"), `screensDecisionNote` (the sign-off's "Screens needed" / "No screens needed" over the server's `ProcessRun.changeScreensDecision` — its reason names the files users see a not-visible judgement left unshown, all of them in `disputedUiPaths`) and `screensDecisionUiImpact` (a decision a judgement or the code review made, which the sign-off's `requestChangesProofPreset` follows beside `changeUiPaths`). The step panel (web `StepSidePanel`, native `StepScreen`) shows `UiImpactNote` above an attempt's output; `StorySignoffReview` (web + native) shows `ScreensDecisionNote` above the evidence. A capture approach whose page the browser tools cannot serve reads `unservable` in the approach menu: its chip is not set up, its callout leads with `CHECK_UNSERVABLE_LEAD` and the serve reason (`CheckMethodRow.unservable`), with no install hint, and the capability draft says "cannot be served — …".
- **Ways out of a stuck stop** (showcase scene `park-closing`). At a stop of a top-level run whose base already holds its work, `ProcessPipeline` reads `useProcessRunAlreadyLanded(run, 'stop')` (asked only where `processRunParkAlreadyLandedOffered`, `processAlreadyLandedAsked`) and hands `ParkBlock` an `alreadyMerged` action: the same `AlreadyMergedOffer` (web + native, shared with `IntegrationResult`) under the stop's choices. "Close without merging" (`close-unmerged`) never acts on a click: `ParkBlock` (and its `WaitingCard`) open `CloseUnmergedConfirm` (`PROCESS_CLOSE_UNMERGED_CONFIRM_COPY`) and only its confirm resumes the run; a closed run's ending reads "Closed without merging at <step>." (`processRunPersonEnding`) with Resume. "Have an agent resolve it", "Run the checks again" (leading once retries changed nothing, "Try again" then saying why) and "Accept and run the checks" come from thefactory-tools `processRunParkChoices` as they are.
- **Already on the base at the sign-off** — `StorySignoffReview` (web + native) reads `useProcessIntegrationOptions` up front for a work branch with git; when `options.alreadyOnBase` is set, `processAlreadyOnBaseSignOff` gives the notice above the buttons, the label **Approve — already on <base>** and the decision it sends (the first way offered — nothing is merged, so `IntegrationChooser` is skipped). A group leg's sign-off is the same component, so it says the same. An agent's `decideRunGate` card carries `landing.alreadyOnBase`: `runProposalLandingForm` is then undefined (nothing to choose) and `runProposalLandingLine` reads "Nothing to merge — …". The run's integration record `already-landed` reads "Nothing to merge — this work was already on <base> (since <commit>)." in `processIntegrationView` (shadow: "Nothing to bring in — the project folder already had this work").
- **Agent cards** for `answerRunPark`, `proposeStepRerun`, `setRunTurnLimit` and `closeRunFeatures` read what the person can change from the host's detail (`runProposalEdit`) and render it with the same controls in `RunProposalEditPanel`; the picks go back as the tool's own arguments (`runProposalEditArgs`), and `runProposalEditProblem` holds the approval while they cannot be carried out. A `change-proof` answer's card lets the person toggle the kinds and saving to the feature (`proofChange`, judged by `proofChangeView`).
- **Changing what proves the work at a stop.** Any stop that offers `change-proof` (the tools' `processProofChangeOffer` on `ProcessParkChoice.proofChange` — a feature run's or a story fix's, a failed step or an agent blocked after a proving step, wherever proof the work needs is unmet or unjudged — whether or not the run can produce it; read with the run's `proofUnavailable` the server attaches) opens `ProofChangeComposer` (web + native) in place of the choice row from its "Change what proves it" button — on the park's choices and on a waiting agent's `WaitingCard` alike: every kind as a switch with how it stood (`proofChangeView` in `headless/utils/processProofChangeView.ts`), the ones the run cannot produce held off unless the work already needed them, "Save to the feature" only on a feature's run (`canSave`; the line under the heading says "For this run only" otherwise), and why; it starts from what proves it now less what stopped it (`proofChangeDraftStart`); a change that shows on screen (`keepsScreens`) keeps at least ONE kind that shows it — before/after screens or a before/after video (the tools' `processProofChangeKeptKinds`): proven by one, its row is held on with why (`kept`, switch off); proven by both, either can be switched off while the other stays — each row says so (`canGo`: "Can go if the video stays" / "Can go if the screens stay"), the last one on is held with why, and the one switched off can be switched back on, which frees both; when only some of them stopped the step the editor starts with those off, when all did it starts with all on and the person picks; the chat card's one-line switches say the same through `proofChangeKindLabel` (showcase `proof-change-keeps-screens`: `one-of-two`, `video-stays`, and the three looks for a single held kind; native `?view=proof-change-keeps-screens&offer=video` / `&offer=video-stays`); and sends through `useProcessRun().changeProof` (`resumeProcessRun` with `proofPlan` + `saveProofPlan`). The same reading holds off, with why, every kind a person cannot choose: a request for changes' switches (`requestProofChoices`, `RequestProofSwitches` in web's `ParkNoteComposer`, native inline) and its preset (`StorySignoffReview`'s `proofUnavailable` into `requestChangesProofPreset`, with the run's `changeUiPaths` — the server's reading of what the story's change shows on screen — so a feature's words never pre-tick screens of a change that shows nothing). Screens only words asked for, of a change that shows nothing on screen, are marked met "Not needed — the change shows nothing on screen" (`ProofPlanMarks`, from the tools' marks). Showcase: `playground/scenes/proofChange.tsx` (`proof-change-stop` — offered with screens greyed and with nothing greyed, `proof-screens-not-needed`, `request-changes-proof`, `launch-proof-dropped`).

**Warnings beside a launch and a sign-off, never blocks.** The launch card shows `LaunchOverlapNote` (web and native, beside `OpenWorkChooser` in `ApprovalPanel`) from `launchOverlapView(proposal.overlap)`: other live runs, and the base branch's new commits since the story's open run started, that touch the files the features name. The sign-off's decision card says `signoff.outsideScope` (`OutsideScopeNote` on web) — "Outside the feature’s scope: …", the files each run's newest code review was told lie outside the scope (`signoffOutsideScopeLine`, read off the judge entries' `outsideScope`). Steps the engine adds after approval — a review of a conflict's resolution, checks and a review of the manager's commits — are ordinary steps in the pipeline, and `processAmendmentView` says why they were added. Showcase: `workflowGuards.tsx` (`launch-overlap`, `signoff-outside-scope`, `added-reviews`).

### Project notes & secrets

`useProjectNotes(projectId)` + `useProjectNoteReveal` front the per-project encrypted store of standing context an agent reaches for (logins for an app under test, API keys, conventions). The list surface (`ProjectNotesSettings` / `ProjectNotesForm`, web + native) **never renders a stored value** — `GET …/notes` returns summaries only, and `…/notes/:id/reveal` is called solely from an explicit per-note Reveal, which masks itself again after `NOTE_REVEAL_TIMEOUT_MS`. `access: 'open'` means any agent on the project can read the value whenever it needs it; `access: 'ask'` means every read asks the user first. A note an agent saved for later runs (`author: 'agent'`) carries a "By an agent" pill in its row (`noteAuthorLabel`); a note the user creates or edits here is the user's — the backend records it so. A link to a note — `/projects/:id/notes?note=<id>` or `/groups/:id/notes?note=<id>` (`NOTE_LINK_PARAM`), which is where `resolveResourceNav` sends a note's `ReferenceChip` — opens the notes screen on it: `selectedNoteId` on `ProjectNotesSettings` / `GroupNotesSettings` / `NotesSettings` marks its row and scrolls to it (web `scrollIntoView`; native reports the row's offset through `onSelectedNoteLayout` for the host's scroll view), and `linkedNoteState` says when the note is gone (`NOTE_LINK_MISSING`). Mobile's notes screens sit in a `ScreenShell`, with Back when a link pushed them.

**Story and feature notes** are the hand-over about one piece of work, kept in the story's file (`Story.notes` / `Feature.notes`) — project notes stay for lasting, project-wide facts. `StoriesContext` adds `addStoryNote(storyId, { label, value, featureId? })`, `updateStoryNote` and `removeStoryNote` (the person is always the author). `StoryNotesSection` (web + native, `storyId`, optional `featureId`, `notes`, `compact`) lists them with who wrote each (`storyNoteAuthorLabel`), and adds, edits (an icon Save; only what changed is sent, `storyNotePatch`) and deletes behind a confirm. The form's checks and words are shared (`headless/utils/storyNotes.ts`, `storyNotesConstants.ts`: `storyNotesOf`, `storyNoteFormError` against the store's `STORY_NOTE_MAX_VALUE_CHARS`). Every client shows the story's notes in its story overview and a feature's under its edit form (`StoriesModalHost`).

A capture the project withholds — device automation is a per-project backend setting, on by default and switched off only by the project's own record; no client exposes it — reaches the sign-off as the approach status `not-allowed` (or `unavailable` carrying `withheld`, when the host also lacks its toolchain — the chip names both); `checkMethodRows` gives its chip the `allow` action — the backend's reason — instead of offering the agent a set-up it cannot do (`checkCallout` words every chip's callout on both clients).


### Search

Every project has a **Search** tab (`SHELL_TAB_DEFS` key `search`, right after Home; web/desktop `ProjectSearchView` from `web/compound/search/`, mobile the native peer in a pushed-navigation screen). One box searches the project through the person's search, `POST /projects/:projectId/files/search` (the Files-view `FileTools`, so notes are searched whole — an agent's search never sees an `'ask'` note's text). `useProjectSearch(projectId, initialQuery)` runs it once typing pauses (`PROJECT_SEARCH_DEBOUNCE_MS`, at least `PROJECT_SEARCH_MIN_QUERY_CHARS`), drops an answer that no longer matches what is typed, and keeps the last results (dimmed) while the next search is out. Pure helpers in `utils/projectSearch.ts`: `projectSearchStatus` (`idle` / `short` / `searching` / `done` / `error`), `projectSearchGroups` (a heading per kind in `PROJECT_SEARCH_GROUP_LABELS` order — Files, Stories, Features, Notes, Group notes — each with its count, in the order the search ranked them), `projectSearchRows` + `stepSearchCursor` (the keyboard's path through them), `searchRecordLink` / `searchRecordChip` (a story, feature or note shows as its `ReferenceChip`, described by the project's references, or by the title the search found it with while they cannot describe it), `fileHitLines`, `searchExcerpt`, `searchMatchSegments` (the query's words highlighted) and `projectSearchSummary`; copy in `projectSearchConstants.ts`. A file row shows its path (`PathDisplay`), where it matched and — the backend's `FileSearchHit.snippet`, only ever in the person's search — the lines that matched; it opens at the matched line. A record row opens where it lives (`onOpenResource` → `resolveResourceNav`). On web the query lives in `?q=` so Back returns to the results; arrows move through the results, Enter opens one, Escape clears the box.

**Opening a file at a line.** `fileLocationPath(projectId, path, line?)` (`utils/fileLocation.ts`) is a file's route on every client, `?line=N` naming the line; `resolveResourceNav` uses it for a `file` link. Web and desktop pass `fileLineParam(?line)` to `FilePane`'s `focusLine`, which scrolls the editor's textarea (text, markdown or HTML — `MarkdownEditor` / `HtmlEditor` take a `textareaRef`) a third of the way down to that line and selects it (`revealTextLine`, `web/utils/`, measuring wrapped text as drawn); mobile hands its editor the line's `textLineRange` as a one-off selection.

### Knowledge

Every project has a **Knowledge** tab (`SHELL_TAB_DEFS` key `knowledge`, right after Notes; web/desktop `ProjectKnowledgeViewConnected` from `web/compound/knowledge/`, mobile the native peer in the drawer's `knowledge` screen). It shows what the project's stored overview says — the one the backend's map upkeep writes into the checkout and agents read with `getProjectOverview` — from `GET /projects/:projectId/knowledge/overview` (`{ overview?, map?, hasCheckout }`). `useProjectKnowledge(projectId)` keeps it in a `LiveResourceStore` with no linger, so every opening reads it again while the last read paints at once; web reads again on window focus, mobile on screen focus (`subscribeFocus`) and when the app returns to the foreground. `knowledgeView` (`utils/knowledgeOverviewView.ts`, copy in `knowledgeOverviewConstants.ts`) turns the answer into what both platforms draw: the parts in order (Purpose, Capabilities, Main modules, Recorded work, Planned in documents), each with "Refreshed <when>" and `stale` (an Out of date badge) from the overview's per-part freshness; a model-written entry's mark (`Model · <when>`, its hover saying when the code may have changed since); an abstained claim as quiet text; "And N more …" from the overview's omitted counts; an entry's files from its citations that have a path (a chip reading the file's own name at its line, the symbol after it, the full path in its preview, opened at the line with `fileLocationPath`) — never a map id; recorded stories and features as the app's dependency chips (`DependencyBullet` / native `DependencyRef`); planned work nested under its parent, opened where it is written, a ticket reference shown as text; `knowledgeTextParts` draws backticked code as code. Without an overview it says why: no checkout here, the map queued (how many ahead), building (percent and time left), failed (the upkeep's reason), none yet, or a read that failed (with Try again). `KnowledgeLook` holds the two looks open on the Design view's board (`modelMark`: `pill` shipped, `rail`, `caption`; `capabilities`: `list` shipped, `cards`), switched by the `project-knowledge` scene's controls.

### Design

`useDesign(projectId)` (`hooks/useDesign.ts`, over the module store `hooks/designStore.ts`) fronts a project's Design: `index` (the store as kept — apps; screens and components with `variants`, `uses`, `aliases`; states; versions per state and variant, the highest number current; proposals; tidy-up plans), `isLoaded` / `loadError`, `usage` (the project's design/evidence/ui-test/mobile-test bytes plus `standing` of every project's total against the lower of 1 GiB and 1% of the disk), and the person's actions — apps, screens and states (create/update/delete); `propose` (images, project files or links; uploads base64) and `proposeDraft` (an HTML draft whose `design-cases` become one proposal per choice); `fileEntry`, `acceptProposal` (whole or the cells named), `keepProposal`, `chooseProposal` (one answer to a question, the others kept as alternatives), `sendBackProposal` (the note goes to the author's chat), `renameProposal`, `deleteProposal`; `restoreVersions`; tidy-up `decideTidyMove` / `previewTidy` / `applyTidy` / `dismissTidy` — each reloading the design (and usage) and the reference cache. Content: `fetchContent(ref, 'arraybuffer' | 'text')` with the bearer (`ref` is `{ versionId }` or `{ proposalId, entryId }`), or `contentUrl(ref, { viewToken, caseQuery })` for an `<img>`/`<iframe>` (HTML and SVG are served sandboxed — embed with `sandbox="allow-scripts"`; a draft case renders from its `caseQuery`). Kept current by `design:updated` and `storage:usage-warning`, and on socket reopen. Grids, compare rows and tidy previews come from thefactory-tools' pure `designScreenGrid` / `designCompareRows` / `designTidyPreview`; helpers in `utils/design.ts` (`findDesignScreen`, `findDesignState`, `designShownOfVersion` / `designShownOfEntry` → a `DesignShown` a viewer takes, `designViewKind`, `designContentUrl`, `storageUsageFraction`, `referenceDesignOf`). References: `useReferences` loads each project's design into its index, so `&design/<screenId>[/<stateId>]` (`&<projectId>/design/…` across projects) chips read `App › Screen › State` and the `&` dropdown offers screens and states; `resolveResourceNav` opens a `design` link at `/projects/:projectId/design?screen=<id>&state=<id>` or `?proposal=<id>`. Notification category `storage` (account-global) is for the usage warning.

The tab itself is shared: web/desktop mount `DesignView` (`web/compound/design/`) after Files (`SHELL_TAB_DEFS` key `design`), mobile its native peers. `DesignView` wires the data, the address (`?app=&tab=&screen=&state=&variant=&proposal=`), the viewer and compare, and proposing (drops, uploads, project files, links — for the selected cell, screen, or unfiled); `DesignPage` draws only what it is given (sidebar `DesignSidebar` — app, screens with waiting counts, components by group; tabs Current design · Proposals · History · Tidy up · Playground (when the web app declares one); `DesignScreenGrid` states × variants with a selected cell's approve / compare / history; `DesignCurrentOverview`; `DesignProposals` with compare rows, click-through over its links, shared-piece marks, the file form for unfiled images, a draft's cases as choices × variants, accept / keep / choose / send back; `DesignHistory`; `DesignTidy` — each move in names from `designTidyMoveView`, the preview's counts and its `summary` lines, e.g. "2 older images become history of 'Desktop · Visual' in 'Army loaded'" for a `fold-versions` move (label "Older images as history"; showcase `design-tidy` state `older-images`), the same on mobile's `DesignTidyPanel`), so the showcase renders every state (`playground/scenes/design.tsx`). Layouts use container queries, so the page fits the space it is given. View helpers in `utils/designView.ts` — `designSelection`, `designAppNav`, `designProposalGroups`, `designFirstProposal`, `designCaseMatrix`, `designHistory`, `designTidyMoveView`, `designFileTargets`, `designComponentUsers`, `designPreviewShown` / `designReferencePreview`, `designAskSummary` (an agent's `proposeDesign` / `proposeDesignDraft` / `addDesignScreen` ask, read against the design for its card — `DesignAskBox` on both platforms), `designDeleteSummary`, `designDiscussDraft` (Discuss appends `&design/…` to the project chat's draft via `updateDraftState`), `storageUsageSummary` / `storageUsageBreakdown` / `storageWarningNotification`; copy in `designViewConstants.ts`. Surfaces that only show a design (a reference chip's hover miniature, its expand viewer) use `useDesignPreview` — one shared load per project (`ensureDesign`) and one cached view token (`designViewTokenFor`, `useDesignViewToken`). `useStorageUsage` reads every project's usage for Settings. On web, images load as `blob:` URLs and PDF/video in a frame, because the desktop renderer's CSP allows images only from itself, `data:` and `blob:`. A proposal can hold over a thousand images, so `DesignFileThumb` asks for its file only once it comes near the screen (`useSeenOnce`, one shared observer), and `useObjectUrl` asks with the bearer at an address free of the view token (`designFileRequest`): the address stays the same when the token is minted again every 14 minutes, so the browser's cache of a stored file (`immutable`, see the backend's Design routes) survives it, and a reload. Long compare lists skip layout off screen (`content-visibility: auto`). `refreshDesign` runs one load per project at a time; whoever asks meanwhile shares one load after it, which sees their change. Mobile's `Image` still asks by the token address. The Design tab marks itself `data-file-drop-zone` so the chat drop controller leaves its drops to it.

**Playground.** `useDesignPlayground(projectId, { open })` reads whether the project's web app declares a design playground (without starting it) and, while the Playground tab is open, serves it once (again on `retry`) and then reads its status — every `DESIGN_PLAYGROUND_POLL_MS` while a build runs, a rebuild runs behind the shown one, or a save waits (`whileSaving`), every `DESIGN_PLAYGROUND_IDLE_POLL_MS` while ready so a build an agent's save started shows too, never after a failed first build (`designPlaygroundPollMs`); `frameUrl(address, theme)` frames it under the project's App view with the view token. What the Playground says is one pure reading, the same on web and mobile (`designPlaygroundView(status, frame, now)` in `headless/utils/designPlayground.ts`): the first build with its running time ("Building the playground… 12s"); a ready build calmly; a slim bar over the kept, usable frame while a newer build runs ("Rebuilding with your latest changes… 23s", Save saying "Saves after the rebuild"); a short note once the frame moved to the newer build ("Updated to your latest changes · 10:42", fading after `DESIGN_PLAYGROUND_UPDATED_MS`); a warning when the newest build failed while the one before it is shown ("The rebuild failed — showing the previous build", Show why — the build's words — and Try again). The frame is keyed on the status's `build` (`designPlaygroundFrameNext`), so a new build reloads it at the address it is on. `DesignPlayground` (web; mobile its native peer over a WebView, `DesignPlaygroundView` + `DesignPlaygroundBar` in thefactory-overseer-mobile) lists the scenes the framed page posts, frames the picked one — opened once per build, every later move posted (`DESIGN_PLAYGROUND_SHOW_MESSAGE`) so it never reloads within a build — at a desktop's width or a phone's, light or dark, beside the controls the scene declares (named presets, choices, switches) and its address (kept in the page's `?at=&theme=&device=`). **Save as a state** names the state (a preset's name suggested) and where it goes (`designPlaygroundSaveTargets`: the scene's own component or screen first); controls that are a saved state already (`designPlaygroundSavedAt`) save a new version of it. `savePlaygroundState` builds the checkout as it stands first, then captures it in four variants and proposes it — the dialog says which (`designPlaygroundSaveLabel`: "Saving… building first", or "Saving after the rebuild…" for one already running, then "Capturing light and dark, desktop and phone…"), and a refused save — a failed build — says why in the dialog; every later approved sign-off captures it again. Showcase: `design-playground` states `building`, `rebuilding`, `updated`, `rebuild-failed`, `saving-build-first`, `saving-capturing`, `save-refused` (`playground/scenes/design.tsx`, a fixed `clock`).

### Project renames on the device

A finished rename reaches a client two ways, and both run one migration — `ProjectsProvider`'s `applyProjectRename`: the selection, `lastActiveProjectId`, the per-project stored keys (`moveProjectRenameStorage`), the listed project, then every `subscribeProjectRenamed` listener (the chats' draft store moves its in-memory drafts there).

- **Live** — the `projects:updated` event with `action: 'renamed'`; the rename is also appended to `projectRenames`.
- **Caught up** — `listProjectRenames` (the rename map, oldest first) is fetched at sign-in and on every socket reconnect, never ahead of first paint; a failure is logged and retried on the next reconnect. Once the project list has loaded without error, each rename whose old id is not a project now (`pendingProjectRenames`) is applied once per record (`projectRenameRecordKey`); re-applying one is a no-op anyway. An old id that names a project again belongs to that project and is left alone.

Old links: `useRenamedProjectRoute(url)` reads a route (path, query, hash) against the listed projects and the map (`renamedProjectRoute` → `show` / `wait` / `redirect`). A route naming a project that is not listed waits for the map instead of flashing as missing, then is replaced — never pushed — by `rewriteRenamedProjectPath`: every id after a `projects` / `project` segment, chat keys encoded in a segment or spread over the path included, follows `resolveRenamedProjectId` (thefactory-tools); the rest of the path, the query and the hash are kept. Web and desktop gate `MainShell` with it (`<Navigate replace>`, a loading screen while waiting); mobile mounts a redirect beside its stack (`router.replace`), and the links the system opens it by pass through the same route.

### Backend startup loading screen

While the backend starts, every app holds its data providers behind "Loading…": web and desktop mount `BackendStartupGate` (`web/compound/shell/`) above them, mobile its own gate in `app/_layout.tsx` over its `LoadingScreen`. `ApiProvider` asks `GET /health/startup` every second (`createBackendStartupProbe`, `api/backendStartup.ts`) until the backend says `ready` — its search-index pass (it answers 503 until then; a 503 "starting" re-closes the gate) and its knowledge maps' startup pass, which runs alongside, have both settled — and exposes `backendReady` / `backendStartup`. `describeBackendStartup` turns the progress into one row per pass, drawn with the shared `TestsProgressBar`: "Indexing projects 12 / 20", "Knowledge maps 7 / 20 · building thefactory-tools 35% · 1 failed: x". A map that fails never holds the screen; when a startup the app watched ends with failed maps, the probe keeps it up `BACKEND_STARTUP_FAILURE_NOTICE_MS` (5 s) longer so they are seen. An app opened after startup goes straight through.

### Dev and Template view

A project is shown in one of two views (`ProjectView`, `headless/utils/projectView.ts`). `dev` is everything. `template` is what someone who made the project from a template sees: only the tabs the template's developer picked (`metadata.templateTabs`, read by thefactory-tools `templateTabsOf`: App and Settings always, App, Chat and Settings while none was picked). `projectViewOf(metadata, pick)` starts a project marked `isTemplate` in `dev` and one made from a template (`templateProvenance`) in `template`; any other project is always `dev`. The pick is per project and per person, kept on the device (`project:view:<id>` in the settings' storage, moved on a rename) and told to every reader at once: `useProjectViews()` → `viewOf(project)` / `setView(id, view)`.

- **Where it is picked.** The developer of a template: `ProjectViewSwitch` at the very top of the sidebar (web, desktop; stacked icons when collapsed) and of the drawer (`NavDrawer.topSlot`), driven by `useProjectViewSwitch(project, activeTab)`, whose `pick` answers the tab to open when the one on screen goes. Someone who made a project from a template: **Full view** in its Settings (`ProjectFullViewSetting`).
- **Which tabs.** `projectShowsShellTab(tab, metadata, view)` is what every nav list asks; `projectHasShellTab` says only whether the project has the tab at all. `shellTabForProject(tab, metadata, view)` answers the tab to open instead of a hidden one: App in `template`, Home in `dev`. The clients' shells open it for a hidden tab's own page; a page under one that someone followed a link to (a file, a run) still opens. The command menu lists only shown tabs.
- **Picking the tabs.** `ProjectTemplateField` in the project editor (web + native): the "This project is a template" switch and a tick per tab.
- **Badges.** `useProjectBadgeViews(runs)` gives each client's `useBadgeCounts` the view: in `template`, `computeBadgeCounts` counts the project's runs as `appRuns` on the App tab and none on Processes, with those that finished since the App was last opened; `badgeStateInView` leaves out of the project's row what only a hidden tab could clear.
- **Notifications.** `useChatNewsNotifier` tells a run of a project shown in `template` as `templateRunNotification`: Needs you, It stopped or Finished, about the project and never a run, with `open` naming its App tab.

Scenes: `template-view`, `project-template-field`, `project-full-view`; native views `template-view`, `template-view-dev` and the same ids for the two settings.

### Sidebar badges — the ink badge

Every nav row's trailing indicator is one `NavRowIndicator` (`headless/utils/navIndicator.ts`): `ink` (what waits and what runs), `paused`, `dot` (news to read, nothing else) or `none`, each with a `title` in words — the row's native tooltip on web (`navRowTitle(label, indicator)`) and its accessibility label on mobile. A project or group row (`scopeRowIndicator`) adds up ONE total of everything waiting on the person — merges that failed (`failed`, always red, `ProcessTally.failed`), runs that need them, chats with an ask (`chat_messages.waiting`), git changes — and moves while a run works (processes channel) or an agent replies (chat channel); unread replies, new results and what the project's app holds unread alone are a blue dot; failing tests stay on the Tests tab. A folded group sums its members and its own chats, an open one shows its own chats; both add the group runs waiting at their one sign-off (parked `sign-off` or `sign-off-failed`, `isGroupRunAtSignOff`). Tabs (`shellTabIndicator`, `groupTabIndicator`) keep their one channel with the number shown together with what runs; a failed merge turns the Processes count red, and a group's Processes tab counts those sign-offs. The App tab counts the app's background results finished since it was last opened, and shows a dot for what the app holds unread — `app-unread` records (thefactory-tools `APP_UNREAD_TYPE`), work a run of an `unreadWhenDone` process brought into the project — even while the App is open, as an unread chat does, until the app deletes each one as the person opens what it made; `useAppUnreadCounts` counts them for every project with an app (`appProjectIds`) through one store (`appUnreadStore`), counting a project again on each `data:updated` for that type (`appUnreadChangeScope`), and each app's `useBadgeCounts` passes the count as `activity.unreadCount` / `BadgeState.activity.unread`. An expired CLI sign-in is the other thing that broke (`NavRowSignals.broke`, said first in the title — "Claude sign-in expired"): each one is one more red in a row's total, and on a tab the whole count turns red. Its scope is the live agent work that signs in with it (`headless/utils/signInExpiry.ts`): a login's status is global (`CliConfigsContext.caches[].authStatus`, refreshed on `cli:auth-status-changed`), so `expiredSignInsByScope` (through `useExpiredSignIns` in each app's `useBadgeCounts`) puts it on a project whose chats have an agent replying or an ask waiting, or whose current root runs (pending, running, parked) sign in with it — the login being the one the host would pick (`cliLoginOf`: the bound one while it is that CLI's, else the CLI's active login, else its first; a host-path login is never known). Its chats turn the Chat tab red, its runs the Processes tab, a group's own chats its Chat tab and row, and the Assistant's live conversations its nav item (`assistantExpiredSignIns`). A chat waiting on an open sign-in card (a `cli-login` credential capture that signs a stored login in again — `useSignInCardsByChat`, one shared read of `GET /credential-captures` with no chat, refreshed on `credentialCapture:updated`, through `signInCardsByChat`) counts for that login even with no agent replying; each login is named once per scope, so a chat's card and the work on it make one red, not two. Only a login checked and found signed out counts. Whatever uses it, the Settings nav item shows every such stored login (`storedSignInsExpired` → `settingsNavIndicator`, red one per login, titled "Claude and Codex sign-ins expired"; a host-path login is never stored, so never counted), and opens Settings on its LLMs section — where the model chip's re-auth link goes — while one has expired.

`inkBadgeLayout(state, look)` (`headless/utils/inkBadge.ts`) lays a badge out in the person's look — `userPreferences.badgeMode` (`total` / `stacked` / `top` / `dots`, rows only), `badgeStyle` (`splatter` / `watercolour` / `ring` / `stripes` / `pie`, mixed one-total only) and `badgeMotion` (`orbit` / `splash` / `float` / `comet` / `pulse` / `spinner`); defaults total, splatter, orbit. Shares put what broke first at no less than two fifths. Colours come from `notifications.badgeColors` through `inkChannelColors` (processes green, chat blue, git orange, app activity purple; red is kept for what broke). The web `InkBadge` (`web/compound/shell/`, CSS from `inkBadgeStyle.ts`, keyframes `tf-ink-*` in `badges.css`) and the native `InkBadge` (SVG fills, Animated droplets sampled by `inkDropFrames`) draw the same layout; with reduced motion on, moving droplets fade in place. Settings › Visual › Badges is `BadgeSettings` on both (live option cards, channel colours with a link to Notifications, "Back to the default", a preview of every row state from `BADGE_PREVIEW_ROWS`).

### Notification levels and the agents' own exchange

How much of a chat reaches the person is its level (`ChatNotifyLevel`: `everything` / `needs-me` / `nothing`): the chat's own (`Chat.notifyLevel`, set from its settings menu through `useChatNotifyLevel` + `ChatNotifyLevelPicker`, stored by `POST /chats/notify-level` — a UI preference, no agent tool) or else the person's level for its kind (`notifications.chatNotifyLevels` — run chats and incoming requests `needs-me`, story/feature, project and group chats `everything`; the assistant's chats `everything`), chosen in Settings › Notifications › Notify me (`ChatNotifySettings`). "Needs me" is an ask (question, approval) or a message that needs the person — the manager's escalation, a pre-read leaving items (`isNeedsYouMessage`, `ChatSummary.needsYouTimes`); a stopped run counts through its Processes channel. One chokepoint, `chatNotifyNews(chatNotifyCountsOf(chat, seenAt, asks), level)`, feeds every count: the apps' badge tallies, `computeChatRowStatus` (row badge, unread dot, `needsYou`, `muted` — a muted row shows the bell-off and no number), the run chat's dot on the pipeline, and OS notifications (`useChatNewsNotifier`: news at the chat's level, and asks coming to wait).

The agents' own exchange — a process agent's hand-off and the turn that answers it, and the host's handled cards (`isAgentExchangeMessage`) — is never unread, and is drawn as `notifications.agentMessages` says: `collapsed` (default) folds each run of it into one block at its first message (`agentExchangeLayout` → `AgentExchangeBlock`): the manager's brief card (`managerCard.kind === 'brief'`, with the line where the run stopped) or one grey "Handled" line for any other hand-off, then the outcome and escalation cards the host wrote of it; `full` draws every message, card messages as cards; `hidden` draws none of it but the cards that need the person. A last exchange still under way, or with asks waiting, is always drawn in full.

### Who has a run's stop, and the channel a chat counts on

**The stop holder.** One pure answer, thefactory-tools `processRunStopHolder(root, now)`, says who has the stop a top-level run waits at: `manager` while its agent manager looks at it (a live turn, or its `claim` on the park before the turn starts) or holds it; `person` once the manager hands it on (`escalated`), waits on a card only the person can answer (`waiting`), filed its sign-off pre-read, is off, never engaged, or its turn or claim went stale. Every surface reads it, so none can disagree: `processRunBadge` ("Manager on it" in `PROCESS_LIVE_TONE` — the chip, the run header, the chat card through `processRunCardView`, the chat list and header pills, run references), `processRunAttentionSection` (the run sits under Running, its line `processRunManagerLine`: "Manager: looking at “…”" / "Manager: holding until … is brought in"), `processRunWaitingCount` and `processTallyByProject` (counted running, never waiting — no Processes count, no share of a project or group total), `processStatusOverlay` (the story chip reads Working), `processStepRowView` / `processStageChips` (the stopped step reads "Manager on it", drawn as work going on) and the park box on the pipeline (`ParkBlock` / `WaitingCard` say the manager's line in the live tone; a mirrored park keeps a quiet "Open the nested run →"). A nested run's page, at any depth, reads its top-level run's record (thefactory-tools `processRunStopHolderOf`). A group run's leg whose stop the manager has reads "Manager on it" (`manager-on-it` leg status, `PROCESS_GROUP_LEG_STATUS_VIEW`) and never makes the group badge "Needs you". Surfaces read it against `useProcessStopClock()` (30 s), so a stale claim or turn hands the stop back without waiting for news. What is written in a run's chats raises no OS notification (`useChatNewsNotifier` never tells a process run's chats); the run itself is told once when it comes to need the person — see "The channel a chat counts on".

**The channel a chat counts on.** `chatChannelOf(context)` (`headless/utils/chatChannel.ts`): a chat that belongs to a process run — the run's own chat (`run-<id>` topic; nested runs share it) or a step agent's chat — counts on Processes, every other on Chat. `chatBadgeInputOf` gives such a chat nothing toward the Chat tab, the chat share of a project or group total or chat thinking; `useProcessRunChatNews(seen)` → `processRunChatNewsByRun` reads each run's own chat at its notification level (run chats default to "When it needs me") as `{ unread, asks }` by run id, which feeds `processTallyByProject` (an ask makes the run wait on the person; an unread reply is `ProcessTally.unread` — a dot on the Processes tab and on project/group rows, "N runs have news"), the Processes list (`processRunAttentionSection` puts a run whose chat asks something under Needs you — "Answer: a card in its chat" — and `processRunListRow.fresh` draws a dot) and the run header's chat dot. The chat list shows run chats only under Runs, with no badge (`chatListRow`, `matchesChatListFilter`); a group's list draws its projects' run chats too, under "Runs in this group" (`chatListPool`, `chatListSections`). An expired sign-in a run chat's agent uses counts on the project's runs — the Processes tab — never the Chat tab (`SignInChat.channel`, filled by `useExpiredSignIns` from the chat's key). `chatNewsSince` / `chatAsksNewsSince` never tell a process run's chats, so `useChatNewsNotifier` raises no OS notification for what is written or asked in them.

**A run chat is quiet until its run needs the person.** However much a run's agent writes in the run's own chat, nothing is raised for it at the default level: `processRunChatNewsOf(chats, { seen, pendingAsks, levels })` (`chatChannel.ts`, behind `useProcessRunChatNews`) reads each run chat at its level, so routine messages are never `unread` — no dot on the run's row (`processRunListRow.fresh`), no `ProcessTally.unread` / `processesUnread` — and `chatListRow` places a run chat by the last message that needed the person, else when it began (`chatLastNeedsYouAt`; never `updatedAt`, which every write moves), so messages do not move it up the chat list. Only a level of `everything` the person chose (for run chats, or for that chat — `ChatListRowInput.level`) makes every message count and move it. A stop that needs the person is told once and points at the run: the run counts once on Processes though the ask of its stop also waits in its chat, and `useChatNewsNotifier` hands the host one notification per stop — `processRunStopsSince(runs, now, marks, read)` (`processRunStopNews.ts`) names what a top-level run needs the person for (`processRunStopKey`: its own stop by `parkedAt` wherever `processRunAttentionSection` puts it under Needs you or Sign off — never while its manager has it, it waits on other work, its group's sign-off or someone outside who has not come — else an ask waiting in its chat) and tells a run whose key is new; a stop and its ask are one, whichever came first; nothing at `nothing`; nothing that already waited at mount. The notification (`processRunStopNotification`: "A run needs you", tag `run-needs-you:<runId>`) carries `run: { runId, projectId, title }` — the run's home project — for the host to open. The backend raises no open-changes card in a run's chat (`ChatOpenChangesWatch` skips `isRunChat`). Scenes: `project-runs` (states `run-chat-agent-writing`, `run-chat-everything`, `run-chat-needs-you`) and `chat-list-run-chat` (`agent-writing`, `everything`, `needs-you`); native panels `project-runs-run-chat-<state>` and `chat-list-run-chat-<state>`.


### A stop caused in another project

When a run's agent manager finds a stop's cause in another project, the top-level run's record carries `manager.causeOffer` (`{ runId, parkedAt, cause: { projectId, kind, missing, evidence, path? } }`), valid only while the run waits at that same stop: `processStopCauseView` (headless `processStopCause.ts`) reads it through thefactory-tools `processManagerCauseOfferOn` with the token of the run whose park it is (the top-level run, or the nested run its stop mirrors). It has three states. **Offer** — "Caused in <Project>", the one line the run needs and the line that shows it, and two moves each with what it does: **Fix it here** (a request to that project worked at once in its chat; every change there asks the person, its sign-off merges it) and **Ask <Project>** (a request that project works its own way); shown inside the stop card (`RunNeedsYouCard`), so also on the manager's hand-over. **Waiting** — once `manager.hold` on that stop waits on a `feature-request`: "Waiting on <Project>", a row for the request with its status chip (`featureRequestStatusView`), opening its chat (`featureRequestChatContext`), and for a request worked in a chat (`handling.work.mode === 'chat'`) a row opening that chat; it takes the place of the stop card and the manager's holding bar. **Delivered** — the request is `completed`: "Delivered — carrying on" until the backend resumes the run. A request `rejected` or `failed` offers the moves again (the backend hands the stop back with an escalation). `useProcessRunStopCause(root, holder, projectTitle)` keeps the request current from the shared request store (held only while there is one) and takes a move with `takeProcessRunStopCause` (`POST /process-runs/:runId/stop-cause`, the top-level run): optimistic — the card waits at once (`pending`, chip "Sending"), rolls back with the refusal's words, and ignores repeat presses while one is on its way. Project titles come from `projects`, falling back to the id. The same two moves are run-action tools a chat agent asks with (`fixStopCauseHere`, `askProjectForStopCause`; their card is `runProposalView`'s `stop-cause` kind), and a manager card handed on for a stop the person then took a move on reads closed — "Handled — waiting on the request to <project>" (`managerEscalationStanding`). `RunStopCauseCard` (web + native); showcase `stop-cause` (`offer`, `held`, `delivered`), native `?view=stop-cause&state=…`.

### A scope's memory (the supervisor drawer's Memory tab)

Each project, group and the Overseer keeps a memory — standing decisions, known tooling faults and things to watch — that every manager brief in the scope carries (thefactory-tools `ScopeMemory`, backend `GET`/`PUT /projects/:projectId/scope-memory`, `/groups/:groupId/scope-memory`, `/scope-memory`; cap `SCOPE_MEMORY_MAX_ENTRIES` 40, text `SCOPE_MEMORY_TEXT_MAX_CHARS` 240). The person edits it on the supervisor drawer's **Memory** tab (after Asks, Queue and What it did, counting its entries), present when the host passes `memory={useScopeMemory(open ? scope : undefined)}` the way it passes the manager defaults. `useScopeMemory` (headless) reads it, applies every add, edit, removal and Undo at once and saves the whole list behind it (`scopeMemoryApi`: a 409 answers `{ kind: 'conflict', memory }`). What it shows is what the save will keep, by the save's own rule (`scopeMemoryChanged` runs thefactory-tools' `scopeMemoryReplace` on the changes the save on its way carries, then on those after it): an edit back to the stored words keeps its author and time, an add whose key a held entry has is counted on it, and an entry put back after its removal was saved is the person's from then on, its count and author gone, since the save takes no history. A save refused as stale is made again on the memory as it is now (`scopeMemoryEditOf`, up to `SCOPE_MEMORY_SAVE_TRIES`) and saved, the entries that arrived meanwhile tinted and the note saying who added (`SCOPE_MEMORY_COPY.changedMeanwhile`); any other refusal takes the change back with the reason. `scopeMemoryView` (pure) groups Decisions, Known faults and To watch in the brief's order (the person's first, then the most recently reported), folds a section to its count unless the person writes in it, reads each row's author, "Seen n×" and when, and the run of its newest stop ref (`run/<id>/stop/<parkedAt>`, the memory's own project or group) for Open stop through the drawer's `onOpenRun`. Tones: decisions the accent, known faults neutral (red stays for stops), to watch amber (`SCOPE_MEMORY_KIND_TONES`). `SupervisorMemoryList` (web + native, inside `SupervisorDrawer` / `SupervisorSheet`); fake backend `FakeScopeMemories` (the sample group's first save meets a manager's entry and answers 409); showcase `supervisor-memory` (`normal`, `folded`, `empty`, `near-cap`, `full`, `changed-meanwhile`, `editing`, `put-back`, `already-kept`, `dark`, `phone`), native `?view=supervisor-memory&state=…`.

### Reference-only group members

A group may hold projects its agents read but never change in it: the group's `referenceOnlyProjects`. `useGroupReferenceOnly(groupId)` lists the group's projects in its order, each with its switch (`groupReferenceOnlyRows`), and a switch changes at once and saves the group's whole list with every switch still saving (`withReferenceOnly`). A save that fails puts that switch back and names the project (“Reference only was not saved for …”), with Try again; a failure the person has since switched again says nothing. The words are in `GROUP_REFERENCE_ONLY_COPY`.

- **Why a switch on each row** (decided by the person on 31 December 2026). Three looks were offered on one board, web and phone, with saving that works and saving that fails: a switch on each project's row in the group's settings, the switch in each project's own sheet, and one picker of chips. The first was chosen; the other two are not built. What it settled: the group's settings have a Projects section with one line saying what reference only means; each row is the project's name and its Reference only switch (on a phone, the switch under the name); a reference-only project carries a small neutral Reference only chip on the group home (`GroupHomeConnected` reads it from the group) and in the sidebar (`NavDrawerItem.referenceOnly` on a phone). The person's own switch goes straight through: only an agent's change asks first.
- **Where it shows**: `GroupReferenceOnlySettings` (web and native, with `GroupReferenceOnlyPanel` for fixed states) is placed by each client in its Settings › Group. The scene `group-reference-only` (`works`, `fails`, `not-saved`, `group-home`, and Saving as a control) and the native panel of the same id run the real hook over the fake group, Overseer Mobile seeded reference only; the fake backend keeps a patch of the list and refuses a project the group does not have, in the backend's words.

### Where a script step resumed

A script step the overseer carried on after a restart files a segment of its own, its step log and recording labelled with the segment (thefactory-tools `scriptSegmentLabel`); `scriptStepLogView` finds them by the first attempt's label (`scriptLabelIs`). The step's own result line ends with where it resumed, in the script's own words when it gave them (“Resumed at step 2 of 3 after a restart.”), else “Resumed after a restart.”, as the engine wrote it into the attempt's summary; the step log has one `resumed` line (`SCRIPT_LOG_RESUMED_KIND`) at the top of the section it resumed in, its badge Resumed (`SCRIPT_RESUMED_BADGE`), with what the script said of it.

- **Why the result line and a Resumed line** (decided by the person on 31 December 2026, design A). Three looks were offered: the result line ending with where it resumed and a Resumed line at the top of the section, a Resumed badge by the step's name, and a Restart divider in the log. The first was chosen; the other two are not built. Scene `script-step` › `resumed` (the pipeline row above the step panel), native `?view=script-step&state=resumed`, on the fake run `fakeScriptRun('resumed')`.

### A project's goal loop (the Loop tab)

A loop works towards one approved goal, round after round, and keeps only what measures better. The Loop tab sits directly after Home on every project and in no group (`SHELL_TAB_DEFS`, icon key `loop`, `IconLoop` web and native).

- **One answer.** `GET /projects/:projectId/goal-loop` and the `goal:loop-update` event both carry the whole `GoalLoopAnswer` of `thefactory-tools`. `headless/api/goalLoopApi.ts` calls the routes through the generated SDK, whose types are the bodies the hook sends. `fakeBackend/goalLoopContract.test.ts` presses every action through that client against the fake: each has to reach an operation the SDK knows with a body its types take, and every refusal has to be shown in the backend's words.
- **Everything a client shows is pure** and comes from that answer alone: `goalLoopDashboard` (header, banner, since your last look, tiles, chart, needs you, working now, goal and limits), `goalRoundRows`, `goalRoundPanel`, `goalSignOffPanel` in `utils/goalLoopView.ts`; `goalLoopChart` and `goalLoopChartLayout` in `utils/goalLoopChart.ts` lay the chart out in pixels for one size, so each platform only draws it. The words are in `GOAL_LOOP_COPY`.
- **“Working now”** is the accepted “Steps in the card”: `goalLoopWork(loop, now)` (`utils/goalLoopWork.ts`) turns `loop.work` and `loop.waits` into rows, drawn like a run's steps with the one at work open. It holds before round 1 (`start`), in a round, while the kept rounds are measured together, at the sign-off, while an approval is brought in, at an agent's limit, with no agent to work, for a round that stands still, and once stopped; everything else has the card's one sentence (`quiet`). Its `line` is the one line the header (`header.now`), the Loop nav row (`GoalLoopNavState`) and the round's row in the Processes list (`useGoalRoundLine`) all say. It shows only what is known: a bar is time against the last measured time, and stays full past it with by how much; without an earlier time it says so, with the limit; an agent's step never has a bar; a next try is not called the moment a limit opens; a cost holding an estimate reads “about $x”. Times are counted on the client from the answer's own moments (`GOAL_LOOP_TICK_MS`). An agent's limit is `needs` in the answer and “Waiting” here (`goalLoopWaitsForAgent`): no banner, and a pause mark in the nav row; once its time is up, the loop “goes on in a moment”. The time until the sign-off never counts a wait for the machine as work done, and while the loop waits its turn it is “or more”. While no step has begun, the line says “getting ready” and names none. Where only `live` tells of the round (a backend older than `work`), its step, time, cost and process stand here without any earlier times. What an agent does is worded by the kind of its tool, whichever agent calls it (`GOAL_LIVE_TOOL_WORDS`). Its words keep three lines and its tool one, so the page below stands still; the whole text is on hover. A loop without steps has the card's one sentence (`quiet`), never both. The phone draws the same rows (`GoalLoopWorkSteps`, web and native); what a hover shows on the web, a long press on the agent's words or its tool shows there.
- **Why “Steps in the card”** (decided by the person on 29 December 2026). Three looks were offered on one board, each on the desktop and the phone, for seven moments: installing, the starting point read, a round that builds, a round measured, an agent's limit, the kept rounds together, needs you. “Steps in the card” lists every step in “Working now”, as a process run does; “Strip in the header” put a run's step strip under the loop's name and kept the old card; “Leads the page” made the card one wide row above everything, with the latest three things that happened. The first was chosen, and the other two are not built. What it settled: on a phone the card stands above the figures, right after what needs the person; a bar is only ever time against the last measured time; without one the text says so and names the limit; a build has no bar; there is no count of tests done, because it is known only when a run ends; the empty chart and the empty list of rounds say why; “Waiting” is a state of its own. Its states are the scene `goal-loop` from `installing` to `bring-in`, with `needs` and `stopped`, and the native panel of the same id; `registry.test.tsx` holds the list. `machine`, `agent-away`, `handed-on`, `no-agent`, `bring-in`, `between`, `budget` and `needs-paused` had no picture on the board and follow its rules.
- **A round that stands still is paused, never dropped or void** (decided by the person on 30 December 2026, after a round was dropped at a limit per round nobody had set). The loop's budget is the only limit in money beside the one an agent of its list may have; nothing speaks of what one round may cost, and any amount above $0 is a budget or a limit. A budget used up, an agent that cannot go on, a fault of the host or a stop leaves the round with its commit, its step and its cost (`GoalRoundView.paused`, its step `paused`), and it goes on from there. `utils/goalLoopPaused.ts` reads it off the answer: `goalPausedRound`, the step it goes on from, why it stands still (`goalPauseReason`) and when it goes on (`goalRoundGoesOn`: once you add budget, once an agent can work, once you press Go on, once you start the loop again, after your sign-off). The existing places say it and there is no new one. The banner of a spent budget names the step it stopped at. “Working now” shows its steps with that one open and marked “Paused”; beside a sign-off, a measurement of the kept rounds and a stop it stands as the last row. The list has it first, the chart marks it with two bars at the moment it stopped, “Since your last look” counts it, and it opens like any other round, with its change so far. Stop's question says that the round in progress is kept. A sign-off beside a paused round, which was built on what is decided, says what either answer means for it. Stop, start again, a larger budget, Go on, another list and an agent tried again show it paused or at work at once; a budget that is still used up afterwards does not. The agents' list counts for a paused round already, and says who goes on with it.
- **A round that repairs another.** A round that fixed more tests than it broke is dropped, and the next one may go on from its work (`GoalRoundView.repairs`, by number). Every place that shows such a round says so in the muted text it has: “Round 17 repairs round 16” in “Working now”, “Round 17 · repairs round 16 · 4 fewer failing” in the list and the sign-off (`goalRoundRepairs`), and after the time once it is opened, where “round 16” opens that one. The round it repairs says “Taken off again. Round 17 goes on from its work.”; before that “A later round may go on from its work.”, or why none does (`GoalRoundView.passedOver`) (scenes `goal-loop`, states `repairing` and `repaired`, and `goal-loop-round`, states `repairs` and `repaired-by`).
- **Several agents on one round.** A round names the agents before its last one (`GoalRoundView.earlier`). Opened, and in the sign-off, it lists each with what it used (`goalRoundAgentsUsed`); “Working now” names them in their order.
- **Actions show at once** (`GoalLoopStore`, `applyGoalLoopAction`): stop, start again, go on, a larger budget, another list of agents, one agent tried again, approve and reject are drawn over the last answer and taken back with the reason when refused, which stands in the sticky header until it is put away. Stop asks first, and a start again or a new loop's start pressed while the stop is on its way is sent once that has settled. Approve names the commit that was read, and stays off until every change of the sign-off has been read (`goalSignOffReady`); a file too large to show is named beside it (`goalSignOffTooLarge`). The question whether to stop and “New loop” belong to the loop they were asked of: the question ends when it is over, the start when it goes on, and both when another one takes its place. “New loop” is offered once a loop is over: by the banner of one that reached its target, else in the header beside Start again.
- **The agents and their order.** A loop has a list of agents, and each round goes to the first that can work. The header has it in one line (`goalAgentsLine`): the order, who works, who is away until when, and what is used of a limit; a narrow page shows the one at work and “and 3 more”. The line and the agent's own chip open the list over the page. Each row says how the agent stands, and under that what it did in this loop over all its rounds (`goalAgentWork`, from `GoalAgentView.tally`): the time and the cost as a run's own chips (`DurCostChips`), which open where they went, and “3 rounds · 11 attempts”. The cost is at list value and holds the attempt at work; what its details do not hold is said in them. An agent that did nothing says “Not used yet” and has no chips. The amount at the end of the row is for the limit alone: what is used of it, which counts the whole login, or “No limit”. There an agent is dragged by its row or moved with the arrow keys, its chip is the app's launch chooser, that amount sets its limit, and the menu has the rest: Move up, Move down, Spending limit, Turns per step, Try again while it is away, Remove. Nothing is sent before Save, which sends the whole list; Undo changes puts them away. With one agent there is nothing to move or remove. A loop that reached its target has no line: nothing runs on its agents any more.
- **One list, two places.** `useGoalAgentList` draws and changes a list, whoever holds it: `loop.agents.list` for a loop that is there (its changes are held by `GoalLoopStore`: `editAgents`, `saveAgents`, `undoAgents`, `tryAgentAgain`) and `loop.start.agents` for a start, which begins with the person's own run agent (`useWorkLaunchAgent`) until they change it. What it shows is pure (`utils/goalLoopAgents.ts`: `goalAgentRows`, `goalAgentsLine`, `goalAgentsFoot`, `goalAgentNumberOf`). An agent is known by an `id` of its own while the list is changed: what it is (CLI, login, model) for one of the saved list, never its place, so that what is open or typed at it and why it was refused stay with it in any order and in a list saved elsewhere; `new-1` for one that was added. A number that is typed counts without its Set: Save and Start take it (`settle`), and are off while it cannot be. Every name of an agent has the model as its chip names it (`useGoalAgentModelName`). The store is kept for the session (`goalLoopStoreFor`), so the changes, and what was filled in for a start, outlive leaving the tab. At a start with one agent only its chip stands there.
- **A pick changes that agent alone.** The slot of an agent (`LaunchModelChipSlot`) has a `login` and an `apiModel` of its own. With them the chooser offers every stored login of the CLI and every stored API model, and a pick there changes no setting of the person's; a slot without them works as before (a login is the CLI's picked one, an API model the one agent runs use). `launchModelChipOverrides(slot)` hands a slot to the connected chip on every client.
- **Away stays away.** A saved list leaves an agent away that is still in it: the same model on the same account, whatever its place, limit, turns or effort. Only its time ends that, or “Try again” (decided by the person on 30 December 2026). “Try again” is an act of its own: it applies at once to the saved list and leaves changes that are not saved alone. An agent taken out and put in again later is a new one. “Go on” still tries all of them.
- **What is wrong stands at the agent.** `goalAgentProblems` of `thefactory-tools` marks an agent before anything is sent: twice in the list, a limit that is not above $0, or no limit beside one that has one on the same login, with the button that takes that limit. What only the backend can say (a price, a login) comes with `agentAt` and stands there too, without the words that count the agent. A refused save gives the person's changes back; what they changed meanwhile is kept, with the reason at the agent it is about. When the loop's list was changed elsewhere the changes stay as well, the end of the list says so, and Save puts the person's in its place.
- **Why “Line in the header, opens a panel”** (decided by the person on 30 December 2026). Three looks were offered on one board, each on the desktop and the phone, for nine moments. A card on the page and a small card beside the chart, whose changes counted at once, are not built. Its states are the scene `goal-loop-agents`.
- **The last look** is noted two seconds after the page opens and again when it closes. What the page shows as new is held from the first answer, so noting the look never empties it. On a phone the page stays mounted while the app is in the background: that counts as closing it (`useAppInFront`, `inFront`), and coming back after `GOAL_LOOP_AWAY_MS` as opening it anew.
- **On the web** `LoopView` (`web/screens`) reads the hook and fills its host; `GoalLoopPage` (`web/compound/goalLoop`) draws it: the header, “Since your last look”, the four figures, the chart, needs you, working now, the rounds, the goal and its limits, or the start card. “Back” on the start of a new loop is not on the accepted board; the person asked for it on 25 December 2026. Its columns follow the width of its own container (up to 980, 760 and 520 pixels, each included), never the window's. The host passes the launch chooser and the ways out. A loop that waits on the host, on changes that no longer hold or on its budget, or that reached its target, leads with `GoalLoopBanner`. `loop.panel` opens over the page (`GoalLoopPanelFrame`: from the right edge, a sheet on a small screen): a round and the agents at 440 pixels, a sign-off at up to 1080 with the kept rounds on the left and the one being read, with its change, on the right. The sign-off reads in a fixed order: what was measured, what to look at first, each kept round, the one change an approval brings in, the maps, unstable tests, rounds not kept, tests not compared, and what the result does not prove. Every state is a showcase scene (`goal-loop`, `goal-loop-round`, `goal-loop-sign-off`, `goal-loop-agents`).
- **On a phone** the native `LoopView` and `GoalLoopPage` (`native/compound/goalLoop`) draw the same parts over the same hook, in the web page's narrow order, one column: what needs the person, what works now, since the last look, the figures, the chart, the rounds, the goal. The header stands above what scrolls. A round, a sign-off and the agents are sheets of nine tenths of the screen (`GoalLoopPanelFrame`, closed by the system's back too), and in the sign-off each round opens under itself. The header's line names the agent at work and counts the others; an agent's chooser and its menu come as sheets of their own, and it is dragged by its dots inside whatever scrolls, in the sheet as in the start (`useHandleReorder`). A tap on the chart opens the nearest round; a finger held on it says what each round was. Every state of the web scenes is a native panel (`?view=goal-loop|goal-loop-round|goal-loop-sign-off|goal-loop-agents&state=`, and `?view=goal-round-run&state=list|page|paused` for the chip and a paused round's page), and `goalLoopViews.test.tsx` holds the two to the same words, state by state.
- **A round's run** (`run.goalRound`) carries the `LoopChip` on its row in the Processes list and in its header, where it opens the Loop tab when the host passes `onOpenLoop`. Its header offers no Stop, no manager and no change of its model or turns: those are its loop's (`run-header` and `project-runs`, state `goal-round`). The run of a round that stands still is recorded as cancelled until it goes on: its page and its row say “Paused” and when it goes on instead (`useGoalRoundPause`), and the page leads to the Loop tab (`run-header`, state `goal-round-paused`). Nothing else on its page acts on the run either: no card with a stop's answers, no answers to a paused agent, no Publish now, and no Resume once it was stopped. The backend refuses each of them for a round.
- **`useGoalLoop(projectId)`** is all a screen needs; **`useGoalLoopNavState(projectId)`** feeds the sidebar row (`shellTabIndicator('loop', …, { goalLoop })`): 1 while the loop needs the person, moving while it works, a pause mark while it waits or was stopped, with the loop's own line as its title.

### In-chat run state is read live, never from the message

A message the host writes about a run is a pointer, not a record: the card draws what the run says **now**, read by id off the live run (`useProcessRun`, kept current by `process:run-update` — every write of a run, its ancestors re-pushed, a delete included). What the message stored is shown only while the run is not read, or once it is gone. Every chat kind and client draws these through the shared compounds, on every model and transport alike.

- **Manager cards** (`ManagerCardView`, web and native) take the message's `processRunId` (the top-level run, which keeps the manager's record) and read `useManagerCardStanding(card, processRunId)`, which also reads the nested run that stopped when the card is about one:
  - *Escalation* — `managerEscalationStanding`: open while that run still waits at the park the card was raised on (`processRunWaitsAt`) and no newer card replaced it on the same park; else closed, and the card becomes history: headed by `ParkClosureLine` ("Handled — you allowed it on web · 19:20", "Handled — the run’s chat agent had it tried again", "Superseded — the run moved on / finished / stopped", "Superseded — the manager raised a newer card"), what the manager found folded behind "What the manager found", and no run chip to answer it from. Who and how come from the answer the run recorded on its ledger (`override`: choice, `decidedBy`, `decidedVia`, `chatContextId`, at) — the first at or after the park and before the park the run waits at now (`processParkClosure`, thefactory-ui `headless/utils/processParkStanding.ts`).
  - *Intervention* — `managerInterventionStanding`: the intervention as `run.manager.interventions` has it now; the pill says how it came out (Handled → Settled / Did not help / You undid it) with its result.
  - *Pre-read* — `managerPreReadStanding`: each "Needs you" item settled since says how (`runNeedsYouOutcome`, the run page's words), the count and tone follow the items still open, and once the sign-off is decided the card says how ("Decided — you approved it on mobile · …").
- **One change card** (`CliRunArtifactPanel`, web and native) holds a chat's own changes. Its head (`RunChangesHead`; words from `chatChangesHeader`) says what it is — "Changes this chat’s agent made · 1 file · on its own branch" with the branch chip — so it is never taken for a process run's sign-off (a process step's run says "Stage output"). Once the chat's open changes need the person, the same card says so (`OpenChangesNotice`; `openChangesNoticeView` from `useChatOpenChanges({ projectId, chatContextId })`, read on mount and on every `cli:run-update` state change, `git:status-changed`, `files:changed` of the project and reconnect, shown only on the card of the run holding them): "Waiting for you · 12 h" past the limit, "No longer fits your checkout — N of M files changed since" (counted live) with Rebuild on current (`POST /chat-open-changes/rebuild`, conflicting files named), and Discard (confirmed inline; `POST /chat-open-changes/discard`). The host never posts a separate card: it raises `openChangesCard` on the turn itself for the badges, and a message that only carries one (posted before) is drawn as nothing (`isOpenChangesCardOnlyMessage`). A turn kept apart from the open review shows `heldChatChangesNote` on its own card. A process run's own chat never has such a card for new turns: its agent only reads and proposes changes on the run. An open review whose base already has it offers to close it (`ReviewOnBaseOffer`, web + native, under the decision; `reviewOnBaseOfferView` over `useReviewOnBase({ runId, projectId })`, which reads `GET /cli-runs/:runId/resolve-review-to-base/preview` on mount and on the run's updates, the project's git changes and reconnect): "Already on dev — close it" when the base holds it or a later commit replaced it; when the base lacks some of it, a quieter "Close as already on dev…" naming the files, which asks first (nothing on disk is discarded; the review closes and its branch is removed, recorded for restore) and sends `force`. A close the server leaves open shows its reason. Copy in `REVIEW_ON_BASE_COPY`. Showcase: `chat-change-card` (`fresh`, `waiting-12h`, `no-longer-fits`, `already-on-base`, `replaced-on-base`, `close-anyway`, `close-anyway-confirm`, `close-refused`) and `run-chat-proposal` (`playground/scenes/chatChanges.tsx`).
- **A notice that a run waits on the person** carries `processRunParkedAt` (the group run's leg notice, backend `processGroupNotices.ts`): `RunParkClosure` under it says the park was answered — by whom and when — once the run no longer waits there (`useProcessParkStanding`).
- **Run and group-run chips** (`ProcessRunChip`, `ProcessGroupRunChip`) are live as before; a run that is gone says so instead of loading forever, and the chip opens the run in its **own** project (`onOpen(id, projectId)`), so every chat — project, group, global, the assistant's — gets the chip.
- **Asks** (approvals, questions, run proposals, credential forms, remedies) already follow the broker: a decision anywhere relays `cli:run-update` `actionDecided`, the pending list re-reads and the row folds to its decided note; a proposal whose run moved on is withdrawn host-side ("Settled elsewhere …"). Held agent messages follow `chats:updated`.
- **Needs-you badges** (the chat list's "Needs you" count and filter, `chatNotifyCountsOf` → `unreadNeedsYou`, a run's chat news at "When it needs me", `chatNewsSince`) count a manager escalation or pre-read only while it still needs the person: the host closes it on the message (`needsYouClosedAt`, backend `RunChatNeedsYouWatch`) the moment the run moves past it — answered on the run page, another client or chat, or by the run chat's agent — and broadcasts `chats:updated`, so `chatNeedsYouTimesOf` (the summary's `needsYouTimes`, or `chatNeedsYouTimes` over a loaded chat's messages) stops counting it on every client without the person opening the chat. Asks count from the broker (`usePendingAsksByChat`), re-read on every `cli:run-update` action event.
- **Reconnects.** `useProcessRun`, `useProcessRuns`, `useProcessGroupRun`, `useCredentialCaptures`, `usePendingAsksByChat` and the chats list (`createChatsContext`, every summary) read again on `ws.onReconnect`, so nothing missed while the socket was down stays stale. `useProcessRun` shares one request per run among every card and chip showing it.

## Resolved decisions

- **Package name:** `thefactory-ui`. Published to the public npm registry.
- **Build tool:** `tsup` (esbuild). ESM output with `.d.ts`. `react`, `react-dom`, `react-native` are externals.
- **React peer-dependency range:** `^19.0.0`. Both current consumers and the planned RN app are on React 19.
- **Native target packaging:** single package with subpath exports (`thefactory-ui/web`, `thefactory-ui/native`).
- **Gates:** `tsc --noEmit` + `check:uikit` (boundary script) + `prettier --check` + `tsup` build.
- **CSS distribution shape:** ship `dist/styles/index.css` as a single side-effect import. It internally `@import`s `tokens.css`, the foundations / primitives / components / layout / utilities / screens layers, _and_ contains a Tailwind v4 `@source "../**/*.{js,mjs}";` directive (path is relative to the CSS file → resolves to `dist/**` at the consumer). One `@import 'thefactory-ui/web/styles'` from a consumer's Tailwind-processed CSS gives them variables, layered styles, and class-name discovery. The `@source` directive is appended at the end of `dist/styles/index.css` so it sits after the bundle's `@import`s. A `./web/styles/tokens` subpath export is also available for consumers that want only the design tokens.
- **Release flow.** Branch off `main` (`feat/...`, `fix/...`, etc.). PR opens → GitHub Actions runs `typecheck + check:uikit + format:check + build`. On merge to `main`: branch prefix decides version bump (`fix/`, `bug/`, `bugfix/`, `hotfix/` → patch; anything else → minor). The workflow runs `npm version`, commits with `[skip ci]`, tags `vX.Y.Z`, pushes the tag, and runs `npm publish --access public --provenance`. Implementation: [.github/workflows/release.yml](../.github/workflows/release.yml).

## Tech stack

| Concern        | Choice                                                                                                | Notes                                                                                                                          |
| -------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Runtime        | React 19 + TypeScript 5.9                                                                             | `verbatimModuleSyntax`, `strict`, `noUnusedLocals`, `noUnusedParameters`, `noUncheckedSideEffectImports`.                      |
| Build          | `tsup` 8 (esbuild)                                                                                    | ESM + `.d.ts` per entry. CSS is copied raw to `dist/styles/`, processed by the **consumer's** Tailwind pipeline.               |
| Web styling    | Tailwind v4 + hand-authored layered CSS                                                               | Tokens authored in TS at [src/tokens/](../src/tokens/); CSS variables generated by `npm run generate:tokens`.                  |
| Web components | Native HTML + `@radix-ui/react-slot` (Button `asChild`) + `@radix-ui/react-select` (Select composite) | Lean primitives.                                                                                                               |
| Markdown       | `react-markdown` + `remark-gfm` + `rehype-external-links`                                             | Used by `Markdown` and `TypewriterText`.                                                                                       |
| Code highlight | `prismjs`                                                                                             | Used by `Code`. Theme CSS is a consumer-side import.                                                                           |
| Class merging  | `clsx` + `tailwind-merge` via the `cn` util                                                           | Single `cn` exported from `thefactory-ui/web`.                                                                                 |
| Verification   | `tsc --noEmit` + `tsup` build + `playground/` showcase                                                | The `playground/` runs Tailwind v4 against the source, with a fixed URL per component state for before/after screenshots.      |

## CSS distribution recipe (for consumers)

```sh
npm install thefactory-ui
```

```css
/* consumer's main Tailwind-processed CSS */
@import 'tailwindcss';
@import 'thefactory-ui/web/styles';
```

That's the whole integration. The package's `@source` directive tells Tailwind to scan `node_modules/thefactory-ui/dist/**/*.{js,mjs}` for class names so utilities like `bg-brand-600` are emitted into the consumer's bundle. For tokens only (no layered styles, no class-name discovery):

```css
@import 'thefactory-ui/web/styles/tokens';
```

## Package conventions (internal)

The package is shared with three consumers, so structure propagates.

- **Boundaries are enforced.** A cross-layer import is a bug, not a convenience.
- **Public API is the `exports` map.** Anything not exported via the map is internal and can break between versions.
- **Default-export internals, named-export at the barrel.** Components may be `export default` in their own file; the `web/index.ts` barrel re-exports them as named (`export { default as Foo }`). Consumers always see named imports.
- **Comments explain _why_, not _what_.** Identifiers explain the what.
- **`dark:` follows the app's theme, not the OS.** `src/web/styles/index.css` declares `@custom-variant dark (&:where(.dark, .dark *))`, so a Tailwind `dark:` utility applies under the `.dark` class the host sets from the person's theme (`useApplyTheme`) — the same switch the tokens use — never under `prefers-color-scheme` alone.
- **Tokens flow one way.** TS source under `src/tokens/` is authoritative; `src/web/styles/tokens.css` is generated by `npm run generate:tokens`.

## Chat attachments and videos

A file goes to a chat as the raw request body, so its size is no matter up to `CHAT_ATTACHMENT_MAX_BYTES` (2 GB): `useApi().uploadChatFile(context, file, { onProgress, signal })` (`api/chatAttachmentUpload.ts`, written beside the generated client, which only knows a JSON body). `ChatAttachmentFile` is `{ name, size, blob }` on web and `{ name, size?, uri }` on native, where the host's `ApiProvider` `sendFileFromUri` sends it from the device: a video is never read into memory or base64'd. The composer's uploads, a question's answer files and a run's answer files all go this way.

`ChatAttachmentUploadStore` (`utils/chatAttachmentUploads.ts`, held by `ChatsProvider`) keeps every chat's uploads above any composer, so a long upload goes on across chat switches and its path reaches the draft of the chat it was attached to. `useChatComposer(...).uploads` is that chat's handle: `attach`, `stop`, `dismiss`, `retry`. `ChatInput` (web + native) takes it as `attachmentUploads`, draws `ChatUploadStrip` above itself with the time left, and holds Send while any of that chat's files are on their way. A failed upload stays in the chip row with its reason.

A message's attachments are plain paths, so a video's state is looked up by path: `useVideoDigest` reads `GET /chat-attachments/digest` and follows `chatAttachments:digest`, reading again when the socket comes back; `videoAttachmentView` turns it into what both platforms draw. `ChatVideoAttachment` binds a path to `VideoAttachmentCard` (composer) or `SentVideoAttachment` (message), so a chip is always the live digest; a 404 shows the plain file. Where a chat opens its files in a viewer, a video is the standard attachment tile instead (`ChatVideoTile` on web and native: the tile with its digest's poster, `posterUrl`). `ChatInput`, `MessageList` and `MessageRow` draw these only when given `videoAttachments` (`{ context, onOpenSetup? }`). The cost is `VideoCostChip`, the app's `CostChip` with its `details` prop: tokens rather than dollars, as no model is known when a video is attached. Its figures split `videoTokenNotice`.

A sent video plays in its card. `useChatVideoMedia` asks `POST /chat-attachments/media-url` when the card is shown, through a `ChatVideoMediaLease` (`api/ChatVideoMediaLease.ts`) that keeps the signed URLs until they are nearly spent, so the URL is in hand when a press has to start the sound; the same URLs carry the poster, in every kind of chat, composer included. `useVideoPlayback` is the card's state (`videoPlaybackReducer`: poster, opening, playing, unplayable). A player failing on a spent URL asks for another and carries on from where it was; any other failure says so on the card (`format` when nothing here can play it, or when only sound comes through, and no retry; `load` otherwise, with a retry). No transcoding. The card grows to the video's own shape, from the digest's `width` and `height` once it is ready and from the player before that, up to `VIDEO_PLAYER_MAX_WIDTH` by `VIDEO_PLAYER_MAX_HEIGHT`: the web sets a fixed width with `max-w-full`, never a percentage, as a user message's column is only as wide as what it holds. `takeVideoTurn` keeps one card open at a time, closing the other rather than pausing it, and `ChatVideoPlayer` clears its `src` on the way out: a `<video>` taken out of the page goes on holding a connection, and a browser allows a server six, shared with posters and, on one origin, the API. Web plays through `ChatVideoPlayer`, a plain `<video>` with the Fullscreen API; native through `MediaHost.renderInlineVideo`, which the mobile app answers with expo-video (`ChatInlineVideo`), and without it a card stays a poster. Play and full screen show on hover or keyboard focus, and after a tap where there is no hover. Details moved off the card's click to an info button in its footer, always in view.

`VideoSettings` (web + native; settings id `video`) is `useVideoSetup` over `GET /video/setup`: `videoSetupView` groups the pieces by what they give, each missing one has a button that runs on the machine running Overseer, and `videoSetup:progress` is heard whoever began the job. A running job's row offers Stop, which asks in place (`InlineStopConfirm`, shared with the upload strip) and calls `POST /video/setup/stop`; a stopped job goes back to its Install or Download, marked Stopped and not as a failure. These routes are called through `api/videoApi.ts`: stopping by the generated SDK, the older ones still by hand.

A sent video's digest is its timeline: `useVideoTimeline` reads `GET /chat-attachments/timeline` (`readChatVideoTimeline` in `api/videoApi.ts`, by hand until the client is generated from `getChatVideoTimeline`) only once it is wanted, again on `chatAttachments:digest` for its path, when the socket comes back and before its pictures' signed URLs run out, its server-relative URLs put on the API's server (`videoTimelineOnServer`). `videoTimelineView` is what both platforms draw: each still with its text and close-ups, what was said, the actions and sounds, or the one line of `videoStageLine` while it is made, its reason when it failed, and that it is empty. The card's Timeline pill opens it under the card on a big screen and as a screen of its own (`VideoTimelineScreen`) on a small one and on native; each time plays the card from there (`play({ atSec })`, or the player's `seek`), and `videoTimelineRowAt` marks the row at the playhead.

### Pointing at attached files

A note on an attached file is the same `AppNote` as one on the app, a website or Overseer: its `source` is `{ kind: 'attachment', file, media }` and its targets are the file's own places (a `moment` of a video with an optional box, an `area` of an image or of a PDF's `page`, a `lines` range of a text document, an `element` of an HTML file). There are no video marks any more: a moment is a note, it rides on the person's message as `appNotes` and a report-issue clip's moments are notes on the clip (`reportIssueSeed`). Which files take notes follows the Files preview's form (tools `filePreviewFormOf`): pictures, videos, paged documents (PDF), text documents (markdown, text, code, CSV kept as text) and HTML; anything with no preview takes none.

**One tile.** Chat attachments, sent and in the composer, use one tile with a hover callout (`AttachmentTile`, `ChatAttachmentTile`; `attachmentTileOf` says what it offers): Point at it (before Full screen), Full screen, and Remove where the host lets the file go. A host that points at nothing leaves out its one `pointing` prop and no Point at it shows anywhere: a sign-off post's files are that tile (`SignOffAttachment` in `SignOffAttachedFiles` and `SignOffAttachmentAdd`, web and native), with the uncited flagged under the name and Attach in the corner.

**The viewer.** `AttachmentViewer` (web + native) shows a file beside the chat by default, with Full screen ⇄ Beside the chat left of Close; full screen is the whole screen, and a phone is always full screen. Point at it never moves the viewer. `useAttachmentPointing(file)` holds the file's signed address (`media-url`, plus a PDF's page sizes), the place (`AttachmentPlace`: time, page or line), the mode and the drafts, and follows the agent's activity and `chats:app-note` for that file as `useAppPointing` does for pages. `attachmentPointingAdapter` turns a box drawn over the shown media into a target and back, per media; `attachmentWhere` writes the bar's where line. Each kind has its body: a picture, a video with its own control bar whose scrubber carries a flag per second with notes (`attachmentVideoFlags`: notes at the same second share one flag with a count, `attachmentVideoFlagNote` reaches each in turn), a PDF in the page viewer (find, select text, zoom, page box, outline, rotate, links, print, download; `pdfjs-dist`, on the phone as the backend's page pictures with the same tools), and text documents as lines with an Outline for markdown. A note's picture is the crop of its area, the whole frame or page without one; a note on lines has no picture, its quoted lines are its reading.

**One notes panel.** Every viewer has one notes panel behind an edge tab "Notes · N" (`useNotesPanel`, `notesPanelView`): the pointer near the edge or a click slides it over, Pin makes it take space (no pin on a phone, where a swipe from the edge opens it). Its sections are Yours (edit, remove) and Agent (the agent's colour, read only), and it says how many notes are on other files. Notes are grouped per file in the composer, sent messages and the agent's replies (`appNoteGroups`), each keeping the number it was made with, so a group may read 1, 4.

**Opening notes.** One module drives every client (`chatFileOpening.ts`): `sentNoteChatOpening` opens a sent note's file beside the chat at its place, only that message's notes drawn, this one flashing, the panel pinned on "Notes from this message" with it selected (`sentNoteOpening` underneath); a note only its picture shows (on Overseer, the app or a website, whose pages may have changed) opens that picture in the image viewer with the same panel. `composerNoteChatOpening` opens a composer note's file at its place, a project's app or website on its page, and the picture of a note with neither (Overseer, a website no project holds; `appNoteOpensPicture`). `nextChatFile` and `pointAtChatFile` say what is open after each request; `chatFilePointable` keeps Point at it off a note's picture: you point at the source, not at its picture. `agentPageNow` names the page the agent has open for its tool rows.

**HTML files.** An attached HTML file runs in a sandbox (`ATTACHED_HTML_SANDBOX`, opaque origin, no Overseer session) and may follow links. Its scripts run behind one setting, "Run scripts in attached HTML files" (`useAttachedHtmlSettings`, `AttachedHtmlSettings` on web, `AttachedHtmlSetting` on native; on by default, off when it cannot be read). The host takes only the attached-HTML bridge's messages (`attachedHtmlFrameMessage`), keeping the frame with the headless `useAttachedHtmlFrameHost` (web and native alike); `nextAttachedHtmlFrame` / `attachedHtmlOnFile` tell whether the page is still the file. A note made after it left the file is a website note on that page (`attachedHtmlNoteSource`), the header reading "Left the file · now acme.dev/signup" (or "Left the file" with no address, the bar "Pointing at another page") with Back to the file.

**Agent notes.** The agent points at the same files with the appNote tools; its row in the thread is short (`appNoteToolRow`: "Mark an area · note 1 · pricing-spec.pdf", "Open the page · acme.dev/signup", its time, View result, approvals on the row, no comment), and its notes show once under its reply, grouped by file and clickable, with their pictures.

Showcase: `playground/scenes/videoAttachments.tsx`, `playground/scenes/videoTimeline.tsx`, `playground/scenes/videoSettings.tsx`, `playground/scenes/attachmentPointing.tsx` (`attachment-open`, `attachment-point-at-it`, `attachment-notes-grouped`, `attachment-documents`, `attachment-pdf-viewer`, `attachment-sent-note`, `attachment-agent-thread`, `attachment-agent-points`, `attachment-html`, `attachment-edge-cases`, `attachment-tile`), the scenes' pictures drawn once for web and native by `playground/scenes/attachmentScenePictures.ts`; native views of the same ids, plus `attachment-show-file`, `video-timeline-card`, `video-timeline-screen`.

## Tickets on a group

A group's Tickets tab (`/groups/:id/tickets`, on all three clients) is `GroupTicketsScreen` over `GroupTicketsList` (web + native). `useGroupTickets` keeps a `GroupTicketsStore` of three lists read on their own from `GET /groups/:id/tickets`: `mine`, `sprint`, and `search` while something is typed, so one failing or running late leaves the others be. All are read again on `groupStories:updated`. `groupTicketsView` says what to draw: `no-jira` is a line and the way to Settings → Group, and `tickets` puts the next ticket on top of Yours, out of its rows. It is only ever a ticket with `canTake`, whatever `nextTicketKey` says. A search stands in for the lists while it is on.

Pressing a row opens its discussion (`POST .../discuss`). A ticket with `canTake` also offers Take ticket (`POST .../plan`); anything else is only discussed. One chat opens at a time, and the answer's `ticket` replaces that ticket in every list, so its chat shows as open on a phone, where the tab stays mounted under the chat. A proposal shows in the chat as an ordinary approval row. Everything a ticket says comes from Jira, so it stays plain text, and `ticketLink` keeps a chip's link to http and https.

`TicketChip` shows a group story's ticket on its page and on its rows. A group story keeps only the ticket's key, title and link (`externalIds`), so `groupStoryTicketChip` reads the status from the person's list (`useGroupTicketStatuses`): a ticket off that list says its key alone.

`TicketMoveField` is the launch's one write to Jira, on `GroupStoryRunDialog` and `GroupWorkLaunchPanel` alike: `ticketMoveField` reads `ticketMove` from the preview, and `ticketMoveDecisionOf` sends it only while it is ticked. A launch card reads the preview's `buildMode` too, so a run built on branches never says a project waits to be merged.

`LoomWalkthroughPanel` is what a person records for a run. It is a tab (`'loom'`) of `reviewTabs` only when `useRunWalkthrough` finds items, and a chip beside Report, Tests and Build through `ReviewTab.chip`. Files go up as the raw body, by `Blob` on web and `sendFileFromUri` on native; on native the picker is `ProcessPipeline`'s `pickAnswerFiles`.

These routes are called by hand in `api/groupTicketsApi.ts` and `api/runWalkthroughApi.ts` until the client is generated from them.

**Try it: a page to try at sign-off.** A run can file a small page built from the project's real pieces (evidence kind `'try-it'`, `mediaType: 'text/html'`, entry `index.html`); the host loads it headless and seals what it found as `tryItCheck` (`ReviewEvidenceTryItCheck`: `loaded`, `errors`, `headSha`, `dirty`, `checkedAt`). `tryItView` (`headless/utils/tryItView.ts`) lists a run's pages newest first, a superseded one dropped and one seen under several sections once, each with its check line ("Loaded without errors", "Did not load: <first error>", "Not checked"), and the tab chip: ✕ when any page did not load clean, ? when any was not checked, else ✓. `'try-it'` is a tab of `reviewTabs` (input `tryIt`), right after Walkthrough, and a method id only for the chip's glyph (`IconPointer`); it is never a check row and never demotes a verdict. A page's link comes from `POST /projects/:projectId/review-evidence/:evidenceId/try-it-url` (the generated `createReviewEvidenceTryItUrl`) through `useTryItUrl`, which shares `useEvidenceGrantUrl` with `useReviewEvidenceMediaUrl`: an absolute link under `apiBaseUrl`, renewed 30 s before it expires, tried again 30 s after a failure or at once on `retry()`. The page's HTML is never fetched as text (`isReadableNote` skips it). `TryItTab` (web: a 480 px `iframe` with `sandbox="allow-scripts"` and `referrerPolicy="no-referrer"`, a full-screen `TryItFullScreen` in the same sandbox; native: the app's `DesignHost.renderPage(url, { interactive: true })` inline and in `FullScreenOverlay`, and with no `renderPage` "This app cannot show the page here." and no link minted) is the tab on `StorySignoffReview` (`signoffTryIt` over every section), `FeatureReviewSection` (`signoffSectionProps().tryIt`) and `CliRunArtifactPanel`, and a "Try it" card after Recordings on `ProcessVariantReport` (a variant's `section.tryIt`, the rest's `view.tryIt`). The request composer offers "Require a page to try at sign-off" (`TRY_IT_PROOF_KIND`), and the proof pickers offer Try it from tools' `PROOF_KINDS`. Showcase: `try-it-tab`, `request-changes-proof` (`try-it-picked`); native at `?view=try-it-tab` (`playground/native/tryItViews.tsx`).

### Reviewing a colleague's update

Review sits beside Discuss on every ticket row (`GroupTicketsList`'s `onReview`); a ticket with `reviewOpen` shows Review open and its Review reads Next round. It opens `ColleagueReviewPasteBox` (a modal on web, a bottom sheet on native): the update as pasted and its files — picked, pasted or dropped in on web, through the host's `pickFiles` on native. `useGroupTickets` keeps the box and each ticket's draft while it is closed. Start closes the box at once; `GroupTicketsStore.review` uploads each file to the review chat (`GROUP_TOPIC` `review-<KEY>`, which takes files before the chat exists), then `POST .../tickets/:key/review`, the row's button saying `Files 2/6…` then `Starting…`. Each ticket's round starts on its own, beside a chat opening, and a second press does nothing. A failure opens the box again with the draft and why; files that went up keep their paths and are not sent again. `colleagueReviews:updated` marks the ticket's review open.

`ColleagueReviewCard` (web + native) draws a review on the review chat's `recordColleagueReviewRound` and `readColleagueReview` rows, live from `GET .../review` through `useColleagueReview` (one `LiveResourceStore` read per review however many rows show it, again on `colleagueReviews:updated` for it and on a reconnect), never from the call's arguments. `colleagueReviewCallKey` finds the review from the call's answer, its arguments, or the chat's own context id (`ChatActions.chatContextId`). `colleagueReviewCardView` is the card: the call's round of the latest, with `reviewRoundChanges` split into fixed, still open, new, no longer applies and dropped by you (to check this round while it is being reviewed), the waits, and the reply to copy. Drop and Given (each with an optional note) show at once over whatever the latest read says, until the backend answers; a failure rolls back with why. A record row uses the `stacked` layout; a read row, which repeats the review, the `summary` one. These routes are called by hand in `api/colleagueReviewApi.ts`. Showcase: `colleague-review-card`, `colleague-review-paste`, and the `review*` states of `group-tickets`.

A round lists the recordings it watched (`ReviewRound.recordings`) under what it waits on: `reviewRecordingViews` names each by its site (`recordingSiteOf` over `RECORDING_SITES`), else its host, numbered from the second on one site, with the moments it cites and the file it was watched from; a row opens the recording, and only a web link opens. A review fetches a recording through the person's own sign-in to the site, which `GroupRecordingsSettings` (web + native, Settings → Group under Slack) shows and starts: `useRecordingSites` holds one `RecordingSitesStore` per socket, read from `GET /recording-sites` and again on a reconnect, and kept to each `recordingSites:changed` event's site. Sign in (`POST /recording-sites/:siteId/sign-in`) answers the site and a sign-in session, which the store hands to the app's sign-in sessions to show (below); the row reads Signing in at once, a press while one is on its way asks for nothing, a press while the sign-in is open asks again and shows the open one, a refusal rolls back with why on the row, a sign-in that timed out or failed says so on the row, and what an event told of the site meanwhile stays over the answer. The sign-in is the person's, so neither route nor store names a group. Showcase: `recording-sites`, and the `recordings*` states of `colleague-review-card`.

### Signing in to an outside service inside the app

One capability for every sign-in the app starts. Whatever starts a sign-in gets a `SignInSessionState` from its own backend route and calls `useSignInSession().show(session)` (or holds `signInSessionsStoreFor(ws)`, as `RecordingSitesStore` does); it draws nothing itself. A starter calls `reserve()` from the press itself, before its first await, and the release it answers when the start fails: on a host whose browser opens a page only on a click (web), the host's opener readies a blank tab there, and the session shown next sends it to its page (`signInTabFate`: open, wait while the prompt has said nothing yet, or drop). `SignInSessionsStore` (one per socket) holds the session shown, follows `signInSessions:changed`, drops the shown session the moment it ends (and on a reconnect when it is no longer listed by `GET /sign-in-sessions`), tells `onEnded` listeners how each session ended (`signInEndedNotice`), closes by hand at once (`DELETE /sign-in-sessions/:id`), hands an answer over once (`POST …/answer`, also the address the browser ended on), switches to the provider's other way once (`POST …/alternative`) and registers the host's return link once per prompt (`PUT …/return-link`). A prompt's page (`signInPageOf`: a web `url`, with its `code`) opens in the device's own browser through the host's `SignInPageOpener` (`useSignInPageOpener`), once per address, the code copied first; recording sites (surface `browser`) keep the live page inside the app, since the backend fetches recordings through its own browser profile. Openers: web `browserTabSignInOpener` (new tab, readied from the press, cut from the app; no return link: the return tab closes itself), desktop `systemBrowserSignInOpener` (`window.open` goes out through `shell.openExternal`; `overseer://sign-in`), mobile `systemBrowserSignInOpener` (`Linking.openURL`; `thefactory-overseer://sign-in`). The view is hosted once per app: web and desktop mount `SignInSessionHost opener={…}` (a dialog over whatever the person was on: a small card for a prompt, nearly the window for a live page, the whole screen on a phone; closed only by Close or by itself), mobile pushes a screen holding `SignInSessionScreen` when a session is shown and leaves it when none is. Both draw `SignInSessionPanel` (title, "closes by itself", Close) around one of two surfaces: `SignInSessionPage`, a recording site's live page — `useSignInBrowser` runs the remote browser's own `RemoteBrowserStore` over `signInBrowserApi` with the stream scope `@sign-in`, drawn by `RemoteBrowserView` with `toolbar={false}`, and on native a line under it that types into the tapped field — or the browser card: "Finish signing in in your browser" (a session message that only repeats it is dropped), Open sign-in page, a code with Copy, and under "Not back in Overseer?" the fallback (`SignInFallbackView`): the provider's other way when the prompt names an `alternative`, else the field the prompt asks for (the address the browser ended on, or a code to bring back) with Paste, which sends an address at once (`pastedAddressOf`) and is the primary button once the app is back in front. A prompt with no page shows its field as its own step, or, when its `input` carries `choices` (a command-line tool's question after its code, such as which plan to use), a `ChoiceRow` each, the row an agent's question offers, whose press sends that choice's `answer`; a `problem` above it says why the last one was not taken. A provider registered to come back to the web app's own address reaches `SignInReturnPage` at `SIGN_IN_RETURN_PATHS` (web routes outside the sign-in gate): `useSignInReturn` posts its address once (`POST /sign-in-returns`, 404 = `unmatched`), and the tab closes itself once the outcome is one the app shows (`signInReturnCloses`). Nothing typed is kept. Showcase: `sign-in-session`.

**A provider signed in to as the person (AWS) is one more provider connection.** `PROVIDER_SIGN_INS` names it (`aws`: the connection's name and its Sign in button); `useProviderSignIn(provider)` reads its connection from `ProviderConnectionsContext` and signs in through the same `useProviderOAuthFlow` and sign-in session as GitHub, Jira and Slack (`POST /provider-connections/oauth/aws/start`, with `region` and, once `signInEndsAt` passed, `connectionId` to renew in place), so its page opens in the device's own browser and its code prompt is the generic one. `providerSignInView` says who is signed in (read from the `loginSession` ARN by `awsIdentityOf`), when the session ends and whether it ended; the hook re-reads that as the session runs out and signs out at once (`DELETE /provider-connections/:id`), back with why when refused. `ProviderSignInRow` (web, native) is its row in the connections list, which leaves such connections out of the ticket rows (`withoutProviderSignIns`); a failed deploy step whose attempt carries `needsSignIn` gets `DeploymentFailureView.signIn` (provider and the step's region), and `DeploymentRunPanel` offers the sign-in before Retry until the connection is live. A failed sign-in shows the provider's own words (`ProviderSignInReport.error`).

## One sign-off for a group run

A group run built on branches (`isProcessGroupOnBranch`) has one decision for all its repos, drawn in `ProcessGroupPipeline` by `GroupSignOffSection` (web + native). `useGroupSignOff` reads `GET /process-group-runs/:id/sign-off` whole on every `process:group-run-update`; `GroupSignOffStore` folds updates that come during a read into one more read, and an answer that carries the view overtakes a read begun before it. `groupSignOffScreen` is what the screens show, by `groupSignOffPhase`: `building`, `deciding`, `submitted` or `ended`. `GroupSignOff` draws it: the decision first, then each repo's evidence, which is `StorySignoffReview` with `evidenceCardOnly`. Decisions and the retry go to the sign-off's own routes, never `/resume`, so `ProcessGroupParkReview` stands aside for a `sign-off` or `sign-off-failed` park (`isGroupSignOffPark`).

The group's outputs are chips beside a run's: `StorySignoffReview` takes `extraChips`, on the group sign-off and on a leg's own page alike, and `SignOffOutputPanel` opens behind each. Their text is agent-written, so it stays text; `signOffOutputSegments` lets each `{{...}}` left unfilled stand out. A fill changes a document's `evidenceId`, so an edit is kept by section (`signOffSectionKey`) and `settleSignOffDrafts` runs on every read: an edit whose version moved on, or whose sign-off was decided, stays with a notice saying so, and is only dropped when it says what its version said. A decision waits while an edit is unsaved, as a pull request opens from what is saved.

**Deploying the latest build from the sign-off.** A group run's legs whose project has a saved deployment come with the sign-off as `deploys` (each leg, its base branch, and once asked its `deploy`). While deciding, the card has a tick by Approve, off at first (`groupSignOffDeployTick`): “Deploy the latest build”, and once ticked the repos and their branch, “once merged”; Approve's line then ends “Then deploys the latest build once merged.” (`withDeployThen`), and the approval — or Complete, when the sign-off leads with it — sends `deployLegIds`. It is not shown when no repo has a recipe, nor once the work merged. After approval the Pull requests card ends with Deployment (`groupSignOffDeployment`): Deploying with the repos whose deployment started, Once merged for those waiting, Not started with why for each that failed, and Open Deployments when the host passes `onOpenDeployments` (through `ProcessGroupRunsView`, `ProcessGroupPipeline` and `GroupSignOffSection`). The words are in `GROUP_SIGN_OFF_DEPLOY_TEXT`. After approval the Deployment section under the pull requests follows each repo's deploy, one row each (`groupSignOffDeployment`, from each leg's `progress`): Once merged, Deploying, Deployed (done), or Failed (stuck) with the reason under it, with Open Deployments; `useGroupSignOff` reads the sign-off again when a `deployment:run-update` names one of its deployments (`groupSignOffDeploymentIds`). The tick starts off (confirmed by the person).

- **Why a tick by Approve** (decided by the person on 31 December 2026). Three looks were offered on one board, web and phone, before and after approval, with two repos that have a recipe and with none: a tick by Approve naming the repos and their branch, the same tick with a chip per repo to leave one out, and a Deploy latest button on the pull requests once merged. The first was chosen; the other two are not built. Its states are the scene `group-sign-off-deploy` (`before`, `after`, `after-waiting`, `after-deployed`, `after-failed`, `after-mixed`, `after-unticked`, `no-recipe`, Recipes as a control) and the native panel of the same id.

A leg held for that decision (`isHeldForGroupSignOff`, read off `run.input.groupBuildMode`) asks nothing of its own: it sits under Waiting, counts in no badge, and its page takes Approve away through `signoffGroupHold`, leaving Request changes and Reject. The decision itself counts once, on the group: `groupSignOffCounts` by group, however many legs, through `useGroupSignOffCounts` (one shared read of the parked group runs, kept live) into each app's `getGroupBadgeState` — the third argument of `aggregateGroupBadgeState` — and the group's Processes tab. It never counts on a member project, so a folded group shows it once. A group story's `latestRun` carries `buildMode` and `park.reason`, so `processGroupLiveState` reads a finished leg beside a working one as running. `isProofFiling` keeps outputs and Loom items out of every evidence listing.

Bytes come through the client, as a plain link would be refused: web saves a `Blob`, native hands a data URI to the host's `onSaveFile`. Native's Copy is the host's `onCopy`.

These routes are called by hand in `api/groupSignOffApi.ts` until the client is generated from them. Showcase: `playground/scenes/groupSignOff.tsx`.

**The ticket move.** Once a group run is finished, its Pull requests card ends with a Ticket section (`GroupTicketMoveSection`, web and native, the `ticketMove` slot of `GroupSignOff`, placed by `GroupSignOffSection`) when a move of its tickets was tried: Moved, “SHOP-412 to Ready for QA”, or Not moved, “SHOP-412 is still In review”, with the tracker's reason under it and Retry (`groupTicketMoveRows`). `useGroupTicketMove` reads `GET /process-group-runs/:groupRunId/ticket-move` again whenever the run changes; Retry (`POST …/ticket-move/retry`) shows the move at once with the button saying Moving…, and a refusal, or a move the tracker refused again, puts it back with the red line “Retry failed. SHOP-412 is still In review.” (`groupTicketMoveFailedLine`, `GROUP_TICKET_MOVE_COPY`). On a phone Retry is a full-width button.

- **Why a Ticket section** (decided by the person on 31 December 2026). Three looks were offered: the line under the title with Retry beside it, a Ticket section under the pull requests, and the ticket chip turning to Not moved and opening the reason and Retry. The section was chosen; the other two are not built. Scene `group-ticket-move` (`moved`, `not-moved`, `moving`, `retry-failed`), native `?view=group-sign-off&state=ticket-moved|ticket-not-moved|ticket-moving|ticket-retry-failed`, on fake answers.

Showcase: `playground/scenes/ticketFlow.tsx`.

### Test with me

While a person tests and records a change at its sign-off, "Test with me" (`TestWithMeCard`, web + native) serves the app from the work's branches and follows its logs, so nothing has to be run or collected by hand. It sits under Try it on your phone in `ProcessPipeline`'s sign-off details, and once on a group run's sign-off under `GroupSignOff`, bound to the first leg with a run: the legs of a group run share one session (its `key` is the group run's id). `useTestSession` keeps it current from `GET /process-runs/:runId/test-session`, `process:test-session-update` (the session as pushed, taken for its own `key`), `process:run-update` for the run, and a reconnect. Its `TestSessionStore` shows a start or a stop the moment it is pressed (`pending`), before the backend answers, and rolls back to what it was, with why, when the backend refuses; while one ask is unanswered another press does nothing, and the backend answers a second start or stop with the session as it is. Stop asks first (`TEST_SESSION_STOP_CONFIRM_COPY`): what was served goes down, the log and proof stay, and it can start again. Beside the start sits the host's launch model chip — `renderModelChip`, the same chooser as every launch, through `useLaunchAgentPick` and `launchAgentPickMetadata`; on a group run's sign-off the group pipeline hands it on — and the start carries the pick (`runner`, `cliTool`, `cliModel`, `cliCredentialId`, `effort`; nothing picked takes the usual agent). Once the app is up the session starts its helper: a topic chat of the run's project, one per session, told what to do in its prompt with a short message shown, that reads the project's data through its connector, read-only, in the session's data environment and adds what the change wrote with `addTestSessionProof`, which never asks. The block shows the helper gathering, stopped with the session or not started (with why), and Open chat (`onOpenChat`, the shape a run's chat opens with). Stopping the session stops the helper's turn; starting again starts it again in the same chat. `testSessionDisplay` (`headless/utils/testSessionView.ts`) lays it out: the status in the status palette, Open app once it runs, the data environment the serve stack names (`dataEnvironment`), counts of errors, warnings and the change's own lines, the latest lines (older ones counted, not shown), and the proof newest first, each with its source and environment — events from a part's trail as it is written, and records an agent read through the project's connector and handed in with `addTestSessionProof`. An Overseer App's build runs on the fixtures its project declares: when the part a person opens carries `fakeData` — or, before any part is up, the view's `appBuild` names it: before the first start, while it starts and after a failed one —, the data line says it is fake and names its state, or says the App has no fixture — never calling that fake —, or why the fixture would refuse a start, and there is no helper and no agent to pick. An app served with its project's own fake backend — the part a person opens names it in `fakeData`, still so once it was stopped — says its data is fake on the same line, and keeps its helper. A run with nothing to serve (no work branch or serve stack) shows no block, as Try it on your phone shows none for an app with no phone build; one that ended keeps its session on view with no new start. `api/testSessionApi.ts` calls the routes through the generated SDK. Showcase: `playground/scenes/testWithMe.tsx` (`test-with-me`, every state with phone twins — the helper gathering, not started and stopped among them — an App build on fixtures, in a state, stopped and with no fixture, and the stop confirmation); native view `?view=test-with-me&state=…`. The app is served on the backend's machine alone, so its Open app is a link only where the backend's address is a loopback one (`testAppOpensHere`; native is never that machine). Anywhere else it opens in Overseer's own browser beside the run's chat: the card opens that chat (`useTestSession().openApp`; a leg's is its group run's) and hands it to the host through `onOpenTestApp`, whose chat shows the page with `useTestAppPage` and `TestAppPageView` — opening, the page, or that the test stopped with Start again — in Browse. A page that does not open goes back to the sign-off, which says why (`testAppRefusals`); closing it goes back too, unless notes wait to be sent. On native a row under any in-app page types on it (`PageTypeRow`, shared with the sign-in page).

## A group's home

`GroupHome` is what a group opens on: its header (type tag, title, how many projects), its member projects as plain cards that open the project, and how they depend on each other. Nothing else; what is running and what needs the person live on the group's other tabs. `GroupHomeConnected` (web and native, same props) is what a host mounts: it reads the dependency map and leaves navigation to the host through `onSelectProject`. The web root scrolls as a whole (`flex-1 h-full min-h-0 overflow-y-auto`); native is a `ScrollView`. Showcase: `group-home` (`group`, `empty`, `map-reading`, `map-not-read`), native `?view=group-home` (`&empty=1`, `&map=reading|unread`).

- **`GroupConstellation`** draws `GET /projects-groups/:id/constellation`, through `useProjectsGroupConstellation`, which reads on a visit and again when the group's membership changes (`projects:updated` naming the group, `isProjectsGroupSignal`); until it is read the home says `GROUP_CONSTELLATION_COPY.reading`, and `unread` when it cannot be. `groupConstellationMap(constellation, layout, width)` is pure and places boxes and lines for one width, so web and native draw the same map: what is built on sits at the bottom, a layer too wide for the space wraps, a dependency cycle does not stop it, and an edge bends round a box it would otherwise run through. Boxes are real elements over an SVG of lines. `layers` ships; `ring` and `list` are on the board. The route rebuilds nothing, so a member with no checkout or no map yet says so on its box.

## Fake backend (`src/fakeBackend/`)

A server the clients run beside themselves so a verifier proves a UI change on fake data, away from the real backend, a real token and the person's data. It is a command, not a layer: the `thefactory-fake-backend` bin, built from its own `tsup` entry. No export of the package reaches it and no other source imports it, so it is in no client bundle.

- **Started from a client's `package.json` script** on `127.0.0.1`: the port from `PORT` (`--port-env` names another variable), the one token it takes from `--token-env`'s variable. A token that does not start with `fake-` stops it, and with none it makes one up and prints it.
- **Signing in is the real flow:** the clients have no sign-in route, only a URL and a bearer token checked against `GET /health`. `/health` and `/health/startup` answer anyone, as on the real backend; every `/api/v1` read wants the token, and a wrong one answers 401.
- **Reads, and one write.** `fakeBackendRoutes()` builds the table one server answers from: what the clients read to reach their main screens, and one ticket connection (`fixtures/ticketConnections.ts`) whose two assigned tickets count as new, so the Import tickets badge shows. `POST /provider-connections/:id/seen` takes the tickets it names out of the count, held by that table's `FakeTicketInbox`, so each server starts with the badge showing. Anything else, other writes included, answers 404 naming the route, in the body and on the server's output. The socket at `/ws` greets and stays open, so an app does not show itself disconnected, and carries what the fake's live parts emit and what a client sends back (`FakeBackendSocket`).
- **The browser beside a chat** (`FakeRemoteBrowsers`, the `remote-browser` routes): every page is one drawn pricing page (`fakeRemoteBrowserPage.ts`), a pick hits what is drawn there and a mark keeps its area; a story chat starts with its agent's browser already shared. A client that sends `remoteBrowser:watch` gets that browser's frame, and again after it opens anew, takes input or is resized; closing one sends `remoteBrowser:ended`. The three clients' fixture servers take it from here rather than each keeping a copy.
- **Recording and local addresses** (project family only): `recording/start` and `recording/stop` keep a clip among the chat's files with its page as the pages visited (`FakeChatAttachments.keepBrowserRecording`), `chat-attachments/media-url` answers that clip's `pagesVisited`, and opening a private or `.local` address answers 400 `code: 'localAddress'` until `allowed-hosts` allows its host for that chat.
- **The goal loop** (`FakeGoalLoops`, the `goal-loop` routes) is on `thefactory-tools`, the project a client opens first; every other project has no approved goal. A server starts with a sign-off waiting (`needs`); `FAKE_GOAL_LOOP_SCENE` names another scene, and `POST /api/v1/fake/goal-loop-scene` with `{ scene }` changes it while a page is open (the `GET` lists them): `installing` and `reading` (each also as `-again`, with earlier times on record), `building`, `working` (a round measured), `repairing` (a round measured that goes on from the work of the one before), `repaired` (that round kept), `machine` (waits its turn on the machine), `agent-away` (the second agent works), `agents` (four of them, the first away, the second at work), `agents-begun` (round 1: the first gave up after a few cents, the second is at its review, the third was not used yet), `agents-away` (three, all away), `handed-on` (the second one goes on with a round of the first), `limit`, `next-try`, `no-agent`, `confirm`, `bring-in`, `between` (working, nothing at work), `needs`, `needs-pasted`, `needs-paused` (beside a round paused for want of budget), `not-brought-in` (an approval met uncommitted work), `budget` (its round paused at its review), `budget-between` (no round under way), `reached`, `stopped`, `ended`, `host-fault`, `not-started` (a fault at a round's first step), `checkout-behind` (an approved change the person's checkout did not follow), `not-confirmed`, `none`. Every action of the person moves the loop on as the real driver would, the list of agents included (`fixtures/goalLoopAgents.ts`): it refuses `auto` and `composer-preview` of Cursor for want of a list price, and a second Codex login has to be named. A loop at work goes on with the clock (`fakeGoalLoopOnClock`): turns, runs and steps take their usual times, the install leads into the reading and round 1, the kept rounds together into the sign-off, the end of a limit into the round that was paused for it, and the last of a budget into a wait for more with the round paused. The command moves it every three seconds (`goalLoopTickMs`); a table built without that moves only when it is read. Each change goes out as `goal:loop-update`. The scenes are `fakeGoalLoopScene(id, { now })` in `fixtures/goalLoops.ts`, so a showcase scene draws the same loop at `FAKE_GOAL_LOOP_NOW`. Its tests, commits and figures are made up.
- **Fixtures are typed from `src/headless/api/generated`:** each route's path and answer are held to its operation, so a contract change fails `tsc`, which `fakeBackendContract.test.ts` proves against changed copies of the contract.
- **One set of data.** `fixtures/` holds the data the playground scenes draw from too; a scene imports it, and adding to a fixture is how both move together.
- **A scene can read them in the page:** `playground/scenes/onFixtures.tsx` answers the SDK from the fixtures with an axios adapter, so a connected view draws through its real hooks and providers with nothing on the network. `routes` adds answers for one state. Writes answer 404. It holds its own small table, because the playground reaches the fake only through `fixtures/`.
- **`/tools/chat-catalog` is keyed by chat context**, as the real assembly decides it: the transport's rows, then the groups `chatToolScopesOf` reads from the context's type and the project or group it names.

## Component showcase (`playground/`)

The library has no screen of its own, so the playground is its web app: `factory.webApp` in `package.json` builds it with `playground:build` and serves it with `playground:serve`, rendering the library from `src/` (see `playground/vite.config.ts`). It is a **showcase where every component state has its own fixed URL**:

- **`/`** — the index: every scene and every state, as links.
- **`/?scene=<id>`** — one scene, all its states stacked, each under its own URL.
- **`/?scene=<id>&state=<state>`** — exactly that state, alone on the page, ready to screenshot. Animations, transitions and the caret are stilled on it.

A **scene** ([playground/showcase/types.ts](../playground/showcase/types.ts)) names a component, its group and its states; each **state** renders from fixed sample data — no network, no timers that change what is shown, no `Date.now()` or relative timestamps, no randomness — so the same URL shows the same pixels on every load of one build. A state that draws over the whole page (an open modal, a toast) is marked `overlay` and is only shown at its own URL. Scenes live in `playground/scenes/` and are listed in [playground/showcase/registry.ts](../playground/showcase/registry.ts); `playground/showcase/registry.test.tsx` checks the ids are unique kebab-case and renders every inline state twice to the same markup. Ids are part of the URL: renaming one breaks every link and every earlier capture of it.

**The rule: every visible change adds or updates its scene.** A change to what a component shows — a new component, a new state, a layout, style, icon or copy change — adds the scene or the state that shows it, in the same change. Its proof is a **before/after screenshot of that state's URL**: the before built from the base, the after from the change. A state the change adds has no before; its after alone is the proof. A component the playground cannot render without its backend gets fixed sample data passed through its props (or a grant/callback that goes nowhere), or reads the fake backend's fixtures in the page (`OnFixtures`), never a fetch.

**The design playground.** The showcase is also this repository's design playground (`factory.designPlayground: "/"`): a scene may declare `controls` (choices and switches), named `presets` and `play(values)`, and `/?scene=<id>&play=1&<control>=<value>` draws it set that way, stilled like a state; `&theme=dark` sets the dark tokens (`.dark`, `data-theme`, `color-scheme`). Shown by the Overseer's Design view it posts its scenes and controls to the page framing it (or the app's WebView) and shows the address it is sent without reloading. A state saved there is captured light and dark, desktop and phone, and again at every sign-off — so `play` follows the same fixed-data rule as `render`. The build uses relative asset URLs (`base: './'`), since the Overseer serves it under a path of its own. A scene that is a whole page sets `wide` to be shown at a desktop's width.

**Native panels.** `playground/native/` mounts the native components in a browser on `react-native-web`, over the same `OnFixtures` and fixtures: `npm run playground:native:dev` (or `:build` and `:serve`), each panel at `?view=<id>`, `&theme=dark` for the dark theme. Add a panel to `NATIVE_VIEWS` in `views.tsx`. It is its own Vite entry, not a scene: `react-native` is aliased only there, so the showcase and its tests stay web-only. `react-native-svg` runs its own web build; gestures, Reanimated, WebView, Markdown and NativeWind's `useColorScheme` are stubbed in `playground/native/stubs/`, so what draws through them is not proven here. It shows the native layout and logic on fake data, not a device.

Components the package does not export (e.g. `ApprovalPanel`, `ToolAskCard`) are imported from `src/` directly; everything else comes from `thefactory-ui/web` / `thefactory-ui/headless`, aliased to `src/` for the playground's build, type check (`playground/tsconfig.json`) and tests.

## Consumer-facing UI conventions

How screens look and what they say: [`docs/UI_RULES.md`](UI_RULES.md), one page; the rules a test can check are checked in `src/headless/utils/uiRules.test.ts`.

These rules are part of the package's public contract. Consumers follow them when composing primitives; new primitives added to the package compose with them.

### "Save" buttons are icon-only

A button that commits an edit-in-place renders as:

```tsx
<Button variant="secondary" size="icon" title="Save" aria-label="Save" loading={inFlight}>
  <IconSave className="w-4 h-4" />
</Button>
```

This matches the `<MarkdownEditor>` shell that ships in the package.

**Text-label exceptions:**

- **Create / Add flows** — `Create Story`, `Create Feature`, `Add credentials`, `Add remote`, `Add` (timeline label). When the action mints a new record, the affordance reads as a verb.
- **Dual-mode forms / modals** branch on their `mode` / `isEdit` / `isCreate` flag (or, for the small modal pattern, on a `confirmText === 'Save'` runtime check): add-mode renders `<Button>Add …</Button>`; edit-mode renders the icon-only Save.

### Modal Cancel buttons are removed entirely

The package `<Modal>` always renders an X close button (top-right) and supports overlay-click dismissal (`closeOnOverlayClick`, `closeOnEsc` — both default `true`). Modal footers carry only primary actions.

**Cancel buttons appear in three places:**

- **`ConfirmDialog` / yes-no decisions** carry an explicit Cancel via the primitive's API (`cancelLabel`). The primitive owns the pattern.
- **Multi-button decisions where each button is semantically distinct** (e.g. _Cancel_ / _Deny all_ / _Allow all_ in a tool-confirmation prompt) keep all of them — Cancel there means "don't decide right now", different from an explicit Deny.
- **Inline-toggle Cancel buttons** in non-modal panels — they swap a panel back to a default state.

### Custom theme colours use arb-value CSS-var syntax

A component or consumer references one of the package's own palette colours (`brand`, `surface-*`, `text-*`, `border-*`, `accent-*`, or any future custom palette) as `bg-(--color-brand-600)`, `border-(--border-default)`, `text-(--text-primary)` — Tailwind v4's arbitrary-value form. The CSS variable is always defined by the package's `tokens.css`.

Tailwind v4's default-palette colours (emerald, teal, purple, …) work as named utilities (`bg-emerald-500`).

### CSS pipeline: shim + JS imports

A consumer's top-level CSS shim is two lines:

```css
/* index.css (or equivalent) */
@import 'tailwindcss';
@import 'thefactory-ui/web/styles';
```

Additional local stylesheets are imported as JS modules from the entry (e.g. `import './styles/app.css'` in `main.tsx`). Each CSS file becomes its own module-graph node, and `:root` blocks merge naturally.

### Primitive naming

- **`Select`** is the **Radix composite** (`Select` root + `SelectTrigger` + `SelectContent` + `SelectItem` + `SelectValue` + `SelectGroup`). Used for popover-style selects with custom item rendering.
- **`NativeSelect`** is a thin styled `<select>` wrapper. Its API is `value` / `onChange={(e) => …}` / `size` — the standard `<select>` API. Used for plain enum pickers.

### Quality bar before sign-off

- **Layer leaks** — `tokens/` is pure TS; `headless/` doesn't touch DOM; `web/` doesn't import RN.
- **Public-API exposure** — a new component is exported from the relevant barrel.
- **Casts** — every `as X` corresponds to a real type guarantee.
- **Style regressions** — `npm run playground` exercises the bundle as a consumer would.
- **Showcase** — a visible change adds or updates its scene in `playground/`, and is proven by a before/after of that state's URL (see [Component showcase](#component-showcase-playground)).

Then: `npm run typecheck && npm run check:uikit && npm run build`.

## File structure

```
thefactory-ui/
├── README.md                           # quick start + pointers
├── docs/
│   ├── ARCHITECTURE.md                 # this file
│   └── stop-activity-coordination.md   # who owns a run's stop
├── .github/workflows/
│   ├── ci.yml                          # PR gate
│   └── release.yml                     # auto bump + tag + publish on PR merge to main
├── scripts/
│   ├── check-uikit-boundaries.sh       # layer guard (prebuild/pretest)
│   └── generate-tokens-css.ts          # emits src/web/styles/tokens.css from TS source
├── src/
│   ├── index.ts                        # root barrel: re-exports web + headless + tokens
│   ├── css.d.ts                        # ambient `declare module '*.css'`
│   │
│   ├── tokens/                         # Layer 1: pure TS tokens
│   │   ├── colors.ts · metrics.ts · semantic.ts · theme.ts
│   │   └── index.ts
│   │
│   ├── headless/                       # Layer 2: React-only logic
│   │   ├── hooks/useTypewriter.ts
│   │   └── index.ts
│   │
│   └── web/                            # Layer 3: DOM + Tailwind
│       ├── styles/                     #   CSS bundle (tokens generated; rest hand-authored)
│       │   ├── tokens.css · tailwind-palette.css
│       │   ├── foundations/ · primitives/ · components/ · layout/ · utilities/
│       │   └── screens/                #     stories, story-details, board, docs, settings
│       ├── primitives/                 #   Button, Input, Modal, Tooltip, Toast, NativeSelect, Select, …
│       ├── screens/                    #   shared screens (ProcessesView, ProjectTimelineView, …)
│       ├── compound/                   #   CommandPalette, BranchChip, JsonView, diff, files, chips, process, projectIcons
│       ├── icons/                      #   ~155 SVG icons (action + navigation + projects + decoration sets)
│       ├── utils/cn.ts                 #   clsx + tailwind-merge
│       └── index.ts
│
├── playground/                         # component showcase — the project's web app (Vite + Tailwind v4)
│   ├── index.html · main.tsx · main.css · vite.config.ts · tsconfig.json
│   ├── showcase/                       #   scene types, registry + URL routing, index / scene / state pages
│   ├── scenes/                         #   the scenes: chat surfaces, primitives
│   └── native/                         #   native panels on react-native-web, at `?view=<id>`
├── tsup.config.ts · tsconfig.json · .prettierrc.json
├── package.json
└── LICENSE
```

## Build artefact (`dist/`)

What ships to npm.

```
dist/
├── index.{js,d.ts}                     # root barrel
├── tokens/index.{js,d.ts}              # ./tokens entry
├── headless/index.{js,d.ts}            # ./headless entry
├── web/
│   ├── index.{js,d.ts}                 # ./web entry
│   └── icons/index.{js,d.ts}           # ./web/icons entry (separate for icon tree-shaking)
├── styles/
│   ├── index.css                       # ./web/styles entry (with @source directive appended at build time)
│   ├── tokens.css                      # ./web/styles/tokens entry
│   ├── tailwind-palette.css
│   ├── foundations/ · primitives/ · components/ · layout/ · utilities/ · screens/
└── chunk-*.js                          # tsup splitting output (internal)
```


### Run cleanup at sign-off

`ProcessCleanupCard` (web + native, `runId`) is the sign-off's view of a run's cleanup list — what its host-run cleanup step removes once the person approves that sign-off. Any process can carry the step (every seeded one does), so `StorySignoffReview` shows the card at every sign-off: a top-level run's (its work lands after the cleanup) and a nested run's own, drilled into from its parent's pipeline (it cleans its own items and captures right after that approval). A nested run with no sign-off of its own shows the step in its pipeline as skipped, its list carried out by the story's cleanup. `useProcessCleanup(runId)` reads `GET /process-runs/:runId/cleanup`, re-reads on every `process:run-update` for the run, and records the person's choices (`setItemSelected` → `POST …/cleanup/items`, `setOff` → `POST …/cleanup/off`). Each row (`processCleanupRows`, `headless/utils/processCleanupView.ts`) says what the item is, why it stops mattering after the merge and who registered it, with a switch to keep it; a card switch turns the cleanup off for the run. The headline (`processCleanupHeadline`) counts what will go, or says it is off, empty or has no step; once the step ran, the card is read-only (`processCleanupEditable`) and each row carries what happened to it (`PROCESS_CLEANUP_OUTCOME_LABELS`), including what was removed and is no longer listed. Hidden while there is nothing to show. The step itself appears in the pipeline like any host step (`PROCESS_KIND_BLURB.cleanup`), its summary line saying what it removed.
