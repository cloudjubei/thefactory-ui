# UI rules

For every agent that drafts or builds a screen here. A rule you cannot follow goes in your report, with the reason.

| Rule | Do this instead | From our screens |
| --- | --- | --- |
| **Short labels.** A label never explains itself. | One to three words. | "Working", "Needs you", "Sign off" |
| **No hint that repeats a control.** Text under a button must not say what the button says. | Leave it out, or say what the person cannot see. | "Stop the loop?" says what they cannot see: "Everything kept stays, and you can start again." |
| **A badge only where something needs the person or changed.** Never one for decoration or a normal state. | Show nothing. | The numbers on Processes and Chats count only what needs the person. |
| **Words about the person's task**, not about how the system works. | Name what happened and what they can do. | "This chat is closed … start a new chat to carry on from here." |
| **No selling words**: supercharge, unleash, seamless, elevate, empower, effortless. Never "land" for merging. | Say the plain fact. | "Merged into main" |
| **No emoji on controls, labels or rows.** | An icon from `src/web/icons` and `src/native/icons`; add a missing one to both. | The lock on a closed chat |
| **No decoration without meaning**: gradients, glows, cards inside cards, an icon beside every line. | Space, a heading or a thin line. | Only work in progress pulses, and it stays still with reduced motion. |
| **One display for one kind of thing.** | Reuse the shared component. Look in `src/web/compound` first. | A story or feature is always a `DependencyBullet`. |
| **A list row opens what it lists.** No decisions and no expanding on the row. | Decide on the opened page; put the rest in its menu. | The Processes list |
| **React at once.** | Show the new state on the click, and undo it with an error if it fails. | An approved request changes straight away. |
| **Ask before ending work**, and leave a way back. | A short question naming what is lost and what is kept. | "Stop the review?" |
| **An error says what failed and what to do next.** | One line and one action. | "Try again" beside the reason |
| **Web and phone say and do the same.** | Build both in one change, with the words in `src/headless`. | Every process page |

`src/headless/utils/uiRules.test.ts` fails on an emoji or a selling word; `copyVocabulary.test.ts` fails on "land".
