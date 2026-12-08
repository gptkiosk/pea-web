# PEA Web working handoff

## Current state — 2026-11-13

Read this section first. Everything described in the dated sections below is merged: application source on `main` is as merged in #17 (`c51ae44`), development identity `0.1.0-dev.17`, and there were no other open pull requests or working branches when this was written. The commit that added this section changed documentation only. Later sections are a dated record in the order they were written; where one says work was uncommitted, local only or awaiting a staged scan, that was true when written and is no longer.

What main contains beyond the first split: reviewed story, email, document and calendar proposals; the encrypted conversation library with backup and restore; the encrypted Today board with conflict protection, backup and story editing; the local quickstart helper; guided setup; the thirteen-question interview with profile transfer; voice screens for Chat and Greenhouse; owner tab-navigation commands; and the 2026-11-13 review fixes (3,500-token replies, 600,000-round key derivation with re-keying on unlock, per-file model review, framing refusal and gateway hardening).

Checks at `c51ae44`: `node --test browser/tests/*.test.mjs` (100 passed), `python3 -m unittest discover -s browser/server -p 'test_*.py'` (25 passed), `python3 tools/check_repository.py` (68 indexed files), `python3 browser/server/check_source.py` (55 files). CI on main passed for that commit.

Verified only by unit tests, not in a browser or on a device: the voice screens and dictation, device voice selection, board backup and restore through the interface, story editing, and the model-suggested navigation button. No real provider, account, microphone or physical phone has been used for any of this work.

Known gaps, in rough priority:

1. Device and real-account acceptance for the items above; see `browser/docs/OPERATOR-ACCEPTANCE.md`.
2. Calendar and mail snapshot contents reach the model under one approval per setting and are not re-reviewed when they refresh. Decide whether that should change.
3. Source formatting: the modules use very long lines, which makes review of security-sensitive code hard. A formatting-only change, with no behavior change, should land on its own.
4. DOM-level tests that every external write follows an accepted review; earlier review items L7 (release revocation and downgrade warning) and L8 (`appProperties` marker with migration).
5. Parity work in `browser/docs/PARITY.md`: reminders, phone and map links, richer documents, direct calendar changes, voice providers, and public research, which needs a server-side fetcher that validates resolved addresses.
6. Local packaging and update workflow, and a production release signer.

Storage note for anyone testing: a library or board unlocked by `0.1.0-dev.16` or later is re-keyed, and a library saved with the expanded interview uses schema 2. Earlier builds refuse both without changing them. Use synthetic data and a separate browser profile or origin when comparing builds.

Resume: branch from `main`, keep one bounded slice per pull request, stage named files, run the four checks above before every commit, and add a dated section here with exact source, tests and limits. Do not infer provider authority, private runtime state or deployment permission from this handoff; any operator-run preview is documented outside this repository.

## Dependabot watches the workflow's actions — 2026-12-07

`.github/dependabot.yml` is new: weekly (Sunday 09:00 America/New_York) update proposals for the GitHub Actions pinned in `.github/workflows/checks.yml`, held back seven days after a release. `tools/check_repository.py` lists the file as public source, so it is now also required to be present. No application, gateway or test source changed, and no dependency version changed.

Checks: `python3 tools/check_repository.py` and `python3 browser/server/check_source.py` pass with the two files staged. Not observed: Dependabot actually opening a pull request; that needs the file on `main`. Next action: when its first pull request arrives, check the proposed commit SHA against the action's release tag before merging.

## Clearing a conversation with or without keeping it — 2026-12-02

Version `0.1.0-rc.4.dev.93`. Asked for by the owner: “would like to clear chat window with or without a background save.”

- Before: New chat always recorded the conversation in the library, and a conversation is recorded there after every reply, so there was no way to clear the window and leave nothing behind short of Forget on the saved conversation afterwards.
- Source, `browser/memory-ui.mjs`: `fresh(surface)` asks one review with two actions when the window holds messages. `clearSurface(surface, keep)`: `keep` true is the earlier path (record, wait for the save, clear). `keep` false removes the active thread with `forgetThread` (its memories and notes go with it), clears the window, gives any thread the library refused earlier another chance, and saves.
- Source, `browser/live-ui.mjs`: `review` takes `approve` (other words for the approving button) and `other` (a second button, `#review-other`, resolving to `'other'`). Both are put back when the review ends. No other caller passes them.
- No change to the saved library's shape, the gateways or the contract.
- Tests: `browser/tests/dom/life-notes.test.mjs` (one new: an empty window offers no second action; the review names both outcomes and cancelling changes nothing; without keeping, the window, the conversation and its note go and no model is asked; keeping leaves it in Past chats; a conversation continued from Past chats and cleared without keeping is removed; the next conversation carries none of it; a reload agrees).
- Known gaps: the dialog's look was not checked in a browser. Not tried with a passphrase library, though the save path is the same as Forget. There is no undo. Not tried in the owner's browsers, on a phone or in the Mac app.
- Next action: owner tries New chat with both choices.

## The forecast in Chat, for PEA's home town — 2026-11-29

Version `0.1.0-rc.4.dev.92`. Asked for by the owner (“like iOS app she can tell me things about her hometown of Santa Barbara (like she is there)”, then “Yes, build it”). It closes the gap named in the section below.

- Source, `browser/weather.mjs`: `weatherGuidance({ place, unit, forecast, fetchedAt, home, now })` is the whole of what a model is told: the place's label, the card's figures, how long ago they were read, and one of two closing rules. `isHomePlace(place, home)` is true when the town's name appears as whole words in the owner's `assistantHome` interview answer. Nothing is returned for a forecast older than `weatherShareAge` (three hours), a missing forecast, or a malformed place or unit. `weatherConsent` no longer says the weather is never given to a model.
- Source, `browser/weather-ui.mjs`: `guidance(shared)`, empty unless the box is ticked, the weather lookup is on, a place is saved and a forecast is held. New `home` option. `browser/app.mjs` passes the profile's home answer and hands `weatherGuidance` to the connections code.
- Source, `browser/live-ui.mjs`: `#share-weather` is a per-profile sharing switch like `#share-todos` (`shareWeather` in `browser/preferences.mjs`, off by default, remembered on the browser and carried in the settings backup with the other switches). In Chat only, the text is added to the system message; whether any is present is part of the approval fingerprint, so the first message carrying it is reviewed and the review prints it in full. `browser/activity.mjs`: a step, “Included the forecast from your Weather card”.
- `browser/index.html`: the box and its note on the card. `browser/settings.mjs`: the Weather place and the guidance say the forecast is given only in a WEATHER block.
- No change to the gateways or the contract. Open-Meteo is asked nothing new.
- Tests: `browser/tests/weather.test.mjs` (one new: the exact text for both closings and both units, no position in it, stale or malformed input gives nothing, home matching). `browser/tests/dom/home.test.mjs` (one new: no forecast in the system message with the box off; ticking it brings a review that prints the text and sends nothing until approved; the text then reaches the model and the step is listed; no second review; naming the town as PEA's home changes the closing; Work does not inherit the tick; unticking stops it). `browser/tests/preferences.test.mjs`, `browser/tests/settings.test.mjs` adjusted.
- Known gaps: what a real model says with it was not tried. The card holds one town for the whole browser, so the owner's own town and PEA's cannot both be shown. Local news for PEA's town is not part of this. The home match is by name only, so two towns of the same name are not told apart. How the iPhone app words or sources this was not compared.
- Next action: owner sets the Weather card to Santa Barbara, ticks the box, and asks PEA what it is like there.

## The settings guide knows the cards on Today — 2026-11-29

Version `0.1.0-rc.4.dev.91`. Asked for by the owner: “Settings should be looped in so PEA can tell me where to set this up so like iOS app she can tell me things about her hometown of Santa Barbara (like she is there)”, with a chat in which PEA sent a weather question to Web search.

- Cause: `settingsPlaces` in `browser/settings.mjs` had no place for the Weather card, so neither the fixed rules nor the model had one to name.
- Source, `browser/settings.mjs`: three places on the Today workspace, `weather` (`#weather-section`), `headlines` (`#headlines-section`) and `lookups` (`#lookups`, the switches inside Curated sources). `ownerSettings` drops a trailing “in the settings” and “for where you are / your hometown / you / PEA” before matching a name. `settingsGuidance` names weather as the place for the weather and says the forecast is not given to the model.
- Source, `browser/settings-ui.mjs`: going to a section inside a folded card unfolds the card.
- This slice gives PEA the way to the setting only. The forecast is still shown to the owner alone and no weather goes to a model, so PEA still cannot say what the weather is in the town chosen for PEA. That is the remaining difference from the iPhone app here (“parsing a home city for weather and news” in `browser/docs/PARITY.md`).
- Tests: `browser/tests/settings.test.mjs` (owner phrasings for the three places, and one new on what the model is told). `browser/tests/dom/settings-links.test.mjs` (the owner's own sentence opens the Weather card and no settings window; the lookup switches unfold Curated sources).
- Known gaps: what a real model answers with the longer list was not tried. The Weather card's town is one place for the owner; nothing ties it to the home chosen for PEA in the interview.
- Next action: owner asks PEA where to set the weather, and decides whether the forecast for PEA's home may be given to the model in Chat.
## Connecting with no local model answering — 2026-11-29

Version `0.1.0-rc.4.dev.90`. Reported by the owner: “pea web voices are not listing after entering fish api key”, in PEA for Mac, where Voice providers asked for the gateway connection. Fish Audio's list and the gateways were checked and are not at fault.

- Cause: the page recorded its gateway connection only when `/v1/models` answered with at least one model. With no model machine answering, both gateways check the token and then answer 502, so Connect failed and voices, search and the page reader had no connection to use.
- Source, `browser/local-model.mjs`: a failed request carries `noModel` for a 502, as does an empty model list. New `connect(key)` returns `catalogue(key)`, or, on `noModel`, proves the token with `GET /v1/reminders` (needs the token, needs no model, answers `{available: true|false}` in both gateways) and returns an empty list. Anything else from that second request keeps the first failure, so a 502 from a proxy in front of a stopped server connects nothing; a 401 from either is the token refusal.
- Source, `browser/live-ui.mjs`: the Connect button and the remembered-token restore use `connect`. Connect with an empty field reuses the tab's own token. The note and `#connection-status` have wording for a connection with no model. `browser/speech-ui.mjs` and `browser/index.html`: one sentence each.
- No change to the gateways, the contract or the conformance suite.
- Tests: `browser/tests/local-model.test.mjs` (one new: no model with a right token, an empty list, a model answering asks nothing more, a wrong token on either request, answers that are not this server's, busy and missing-gateway answers). `browser/tests/dom/speech.test.mjs` (one new, on its own stack whose model machine lists nothing: nothing is sent before connecting, a wrong token is refused, the right one connects with no model, Fish Audio voices are then listed, and a model added later is listed by pressing Connect again).
- Known gaps: not tried in PEA for Mac or with a real Fish Audio key; whether the owner's tab had been given the token at all is not known. A remembered local model choice whose model is not answering still shows as the chosen model. The browser test's second stack was run on the Python gateway locally.
- Next action: owner opens PEA for Mac, copies the connection token from its menu, connects under Local model with no local model running, and loads Fish Audio voices.

## Lock in every tab — 2026-11-27

Version `0.1.0-rc.4.dev.89`. Asked for by the owner: “Add a control that locks the library in every tab”. It removes the second known gap of the section below.

- Source, `browser/memory.mjs`: `forgetTabs` removes this tab's secret, every `tab-key:` record and the dev.87 `tab-key` record; nothing else.
- Source, `browser/memory-ui.mjs`: the Lock button's work moved into `lockHere`. `#library-lock-all` (shown only for a passphrase library, open or locked in this tab) calls `lockHere` when open, `vault.forgetTabs()`, then posts the word `lock` on `BroadcastChannel('pea-library-lock-v1')`. A tab that hears it runs `lockWhenAsked`: it waits out a reply, save or import under way (retrying every 500 ms), closes an open passphrase window, then `lockHere` with its own notice, or only forgets its secret when already locked. No other message is acted on.
- `browser/index.html`: the button, and one clause in the keep box's note. `browser/styles.css`: `#library-storage` and `#library-lock-all` take the button shape used in settings and tool windows.
- No change to the saved library record, the gateways or the contract.
- Tests: `browser/tests/memory.test.mjs` (the several-tabs test extended: every copy and the asking tab's secret go, other records stay, another tab's secret then opens nothing, the passphrase still opens the library, harmless with nothing kept). `browser/tests/dom/router-key.test.mjs` (the kept-library test extended: hidden with no passphrase library; pressed in one of two unlocked tabs both lock with no reload, each with its notice, no copy or secret is left, the library record stays, reloads stay locked; pressed from a locked tab the other still locks).
- Known gaps: tabs in another browser or profile are not reached. Without `BroadcastChannel` the other tabs lock only at their next reload, and the notice says so; that path has no test. A tab that is busy stays open until its reply or save ends. A tab the browser has frozen or discarded hears nothing but has no copy left to reopen with. The button's look was not checked in a browser. Not tried in the owner's browsers or on a phone.
- Next action: owner unlocks two tabs with the box ticked, presses Lock in every tab in one, and says whether the other locks at once.

## More than one tab keeps the library unlocked — 2026-11-27

Version `0.1.0-rc.4.dev.88`. Asked for by the owner: “Let more than one tab keep the library unlocked”. It removes the first known gap of the section below.

- Source, `browser/memory.mjs` only. Each tab's sealed copy is its own record, `tab-key:` plus the first 16 bytes (hex) of SHA-256 over `PEA library tab id v1:` and the tab's secret, with a new `at` time; the session-storage item is unchanged. `keepTab` replaces the tab's earlier copy, writes the new one and calls `tidyTabs`, which removes copies with another salt or a wrong shape and, past eight (`tabCopies`), the oldest, never the asking tab's. `forgetTab` and a failed `unlockTab` remove only that tab's secret and copy. The storage object gained `namesAt(prefix)` (IndexedDB `getAllKeys` over a key range).
- The single `tab-key` record written by dev.87 is read once by the tab holding its secret, moved under that tab's name and deleted; Lock in such a tab removes it.
- No change to the interface code, the saved library record, the gateways or the contract. `browser/index.html`: one sentence added to the box's note.
- Tests: `browser/tests/memory.test.mjs` (one new: two tabs reopen in any order, one tab's secret does not open another's copy, re-ticking replaces only that tab's, Lock and an unticked unlock end only their own, the cap of eight, clearing copies that fit nothing, the dev.87 record; the earlier test now shows a wrong secret leaving the first tab's copy alone and a refusing session storage leaving no copy). `browser/tests/dom/router-key.test.mjs` (the kept-library test extended: a second tab on the same browser ticks the box, both reopen after reloads, Lock in the second leaves the first).
- Known gaps: a copy whose tab was closed stays, unusable, until the cap of eight pushes it out. Lock ends it in one tab; ending it in every tab at once came in dev.89, above. Two tabs editing the same library still meet the save conflict rule. Not tried in the owner's browsers or on a phone.
- Next action: owner ticks the box in two tabs, reloads both, and says whether both reopen.

## Passphrase library kept unlocked for the open tab — 2026-11-27

Version `0.1.0-rc.4.dev.87`. Asked for by the owner: “Keep the library unlocked across reloads too”. Built opt-in and for the tab only, like the OpenRouter key box the owner chose.

- Source, `browser/memory.mjs` (`ConversationVault`): `deriveKept` (PBKDF2 `deriveBits`, then a non-extractable AES-GCM key from those bytes: the same key `derive` gives); `keepTab` seals the 32 key bytes with a random 32-byte secret (AES-256-GCM, authenticated label `PEA library tab key v1`), stores the sealed copy as the record `tab-key` beside the library with the library's salt, and the secret as hex in `sessionStorage` under `pea-library-tab-v1`; `unlockTab` opens the saved record with that copy and gives null, forgetting both halves, when anything does not fit (wrong secret, changed salt, a library under this browser's own key, a malformed record); `forgetTab`; `hasTab`. `unlock` and `setPassphrase` take `{ keep }`; the key bytes exist in the page only inside those calls and are wiped. An unlock without `keep` forgets an earlier copy. The working key stays non-extractable.
- Source, `browser/memory-ui.mjs`: `#library-keep-tab` in the passphrase window, its state remembered as a preference under `pea-library-keep-tab-v1` in `localStorage` (no secret); `autoOpen` tries `unlockTab` first and reports it as a page load (`invalidate(true)`), so sharing approvals kept for the tab stand; Lock calls `forgetTab`. `browser/index.html`: the box and its note.
- No change to the saved library record, its work factor, backups, the gateways or the contract.
- Tests: `browser/tests/memory.test.mjs` (two new: kept only when asked, opens after a reload, saves and kept secrets work, another tab and a wrong secret open nothing, forgetting, malformed values, no session storage, moving from the browser's key, a re-keyed 310,000-round record). `browser/tests/dom/router-key.test.mjs` (one new: locked after a reload when unticked; ticked, opens by itself with no passphrase window and the library's OpenRouter key reconnects; another tab on the same browser stays locked; Lock removes both halves; a wrong secret is forgotten).
- Known gaps: one sealed copy per browser in this build (several since dev.88, above). While the tab lives, script on this address or an allowed extension that reads both the session secret and the sealed copy can open the library; a browser may write session storage to disk to restore a session. To stop keeping it the owner presses Lock (and unticks the box at the next unlock); there is no separate control while unlocked. A library under this browser's own key already opens by itself and is unaffected. Not tried in the owner's browsers or on a phone, where a discarded background tab may lose the secret.
- Next action: owner locks, unlocks with the box ticked, reloads, and says whether the library and OpenRouter come back without a passphrase.

## Sharing approval kept for the open tab — 2026-11-27

Version `0.1.0-rc.4.dev.86`. Asked for by the owner: “Skip the sharing review after a reload too”.

- What it is: the model-sharing review (privacy consent for what goes to the model). Not service access and not any external-action review; those are untouched and are asked every time as before.
- Source: `browser/local-token.mjs` (`loadTabApprovals`, `saveTabApproval`, `forgetTabApprovals`: `sessionStorage`, name `pea-share-approvals-v1`, a list of at most 24 SHA-256 hex digests). `browser/live-ui.mjs`: `approvalMark` digests the review's existing fingerprint (profile, surface, model, retention switch, persona, introduction, memories, file excerpt, sharing switches, page text and the rest); a message whose digest is kept is not reviewed; an approved review saves its digest. `forgetTabApprovals()` runs wherever the owner changes a model or sharing switch, connects by hand or disconnects. It does not run on a reload, on the automatic reconnects (`restoreLocal`, `restoreRouterTab`, `restoreRouter`), or on the two library changes that are only a page load (`invalidate(true)` in `browser/memory-ui.mjs`: the page going away, and this browser's own passphrase-free library opening by itself afterwards). Every other library change (`contextChanged`: unlocking with a passphrase, locking, restoring a conversation, saving a memory or interview answer) forgets them, so the documented rule that restoring a conversation is reviewed again still holds.
- Tests: `browser/tests/local-token.test.mjs` (one new); `browser/tests/dom/preferences.test.mjs` (one new: reviewed once, one digest and no words kept, no review after a reload, a changed switch and a disconnect forget, a non-digest counts for nothing, reconnecting by hand asks again). The existing test that a reload with a typed token is still reviewed passes unchanged.
- Known gaps: there is no switch to turn this off. The digest covers what the fingerprint covers, so the earlier chat messages are not part of it, as before. A library under a passphrase is locked after a reload, and unlocking it asks again. A different time of day, memories recalled for a different message, or a locked library change what is shared and so ask again. On a page without `crypto.subtle` (plain HTTP off this computer) nothing is kept and every reload is reviewed. Not tried in the owner's browsers.
- Next action: owner reloads with the OpenRouter box ticked and says whether the first message goes straight through.

## OpenRouter key kept for the open tab — 2026-11-27

Version `0.1.0-rc.4.dev.85`. Asked for by the owner: “Keep the model connected across reloads”; the model that dropped was OpenRouter, and of three choices put to them the owner picked keeping the key for the open tab only.

- What already existed and is unchanged: the local server's token is kept across reloads when `#local-remember` is ticked (dev.5); the OpenRouter key can be sealed in the encrypted library (`#router-remember`) and returns on unlock.
- Source: `browser/local-token.mjs` (`loadTabKey`, `saveTabKey`, `forgetTabKey`, `validRouterKey`: `sessionStorage`, name `pea-router-tab-v1:<profile>`, only a key-shaped value for a profile name is stored or read back). `browser/live-ui.mjs`: `#router-tab` box, `tabWanted`, `keepRouterTab`, `restoreRouterTab` (page start and profile change; asks OpenRouter for `/api/v1/key` and the model list, nothing else; a 401 or 403 forgets the key, any other failure leaves it); `restoreRouter` marks the library's box when the library holds the key the tab is already connected with; `libraryChanged(false)` leaves a tab-kept key connected; `#router-forget` removes the tab's copy too. `browser/index.html`: the box, its note, one line under Privacy.
- No gateway, contract or stored-library change. Nothing is written to `localStorage` or IndexedDB.
- Tests: `browser/tests/local-token.test.mjs` (one new); `browser/tests/dom/router-key.test.mjs` (one new: off by default, kept only in session storage, reload connects with nothing typed and no model request, per profile, absent from another tab, beside a library copy and through a lock, untick, Disconnect locally, a refused key).
- Known gaps: the key is plain text in the tab's session storage, readable by script on this origin and by an extension allowed on the page, and browsers may write session storage to disk to restore a session. A duplicated tab copies it. `#choices-forget` does not remove it. Not tried in the owner's browsers or on a phone, where a browser may discard a background tab's session.
- Correction: two notes below (dev.84, and the Mac reminders section) say the token is not kept across a reload. That holds only while `#local-remember` is unticked.
- Next action: owner ticks the box under Connections → OpenRouter, reloads, and says whether Chat stays connected.

## A press with no model connected — 2026-11-26

Version `0.1.0-rc.4.dev.84`. Reported by the owner: “time management is not clickable on the chat page shortcut?”.

- Cause: `sayInChat` in `browser/app.mjs` dropped the answer of `live.chat`, which is `false` when neither a local token nor an OpenRouter key is held. The tile was clickable; the press ended without a word. The Chat box itself answers that case with a preview message, so only the tiles were silent.
- Source: `browser/app.mjs` (`sayInChat` notices and returns whether anything was sent; `#home-plan` and `#debate-start` forget the interview or debate they had begun).
- Tests: `browser/tests/dom/chat-window.test.mjs` (one new: both tiles with no model connected).
- Known gaps: with nothing kept (`#local-remember` unticked, no OpenRouter key kept) the owner reconnects after every reload. With a model connected but none chosen for Chat, the existing “Choose a chat model in Connections first.” notice shows; with sharing not yet reviewed, the review window opens. Not confirmed on the owner's screen that this was the state they were in.
- Next action: owner reloads, presses the tile and says whether the notice appears; if the tile is still dead with a model connected, that is a different fault.

## Weekend hours for the Time management offer — 2026-11-26

Version `0.1.0-rc.4.dev.83`. Asked for by the owner: “Let the offer hours differ on weekends”.

- Source: `browser/presence.mjs` (`weekend` in `planOfferPreferences`, null or `{from, until}`; new `planOfferHoursOn`; `planOfferDue` and `planOfferNotices` read the day's hours), `browser/app.mjs` (`renderPlanOffer`, `planOfferSpan`, `#plan-offer-weekend` and its two lists), `browser/index.html` (`#plan-offer-weekend`, `#plan-offer-weekend-from-row`, `#plan-offer-weekend-until-row`).
- Tests: the morning-offer tests in `browser/tests/presence.test.mjs` and `browser/tests/dom/chat-window.test.mjs`, extended.
- Known gaps: the weekend is Saturday and Sunday, fixed; no hours per single day and no way to skip weekends altogether other than declining. Whole hours only. The row now holds up to four lists and three switches and has not been seen on the owner's screen or phone.
- Next action: owner tries it on Today and says whether the weekend days should be choosable.

## Heading of the offer's Mac notification — 2026-11-26

Version `0.1.0-rc.4.dev.82`. Asked for by the owner: “Change the notification heading from "PEA reminder"”.

- Source: `mac/Sources/PEALauncherCore/Reminders.swift` (`notificationHeading(for:)`: ids starting `plan-offer-` are headed “Time management”; everything else stays “PEA reminder”). No page, contract or gateway change.
- Tests: `mac/Tests/PEALauncherCoreTests/LauncherTests.swift` (one new).
- Known gaps: the owner did not name the new heading; “Time management” for the offer only was my choice, and to-do reminders were left as they were. Not seen on a real Mac.
- Next action: owner says if another heading, or a change to the to-do reminders' heading too, is wanted.

## Time management offer as a Mac notification — 2026-11-26

Version `0.1.0-rc.4.dev.81`. Asked for by the owner: “Have the Mac launcher notify when the tab is closed”.

- Design: no new gateway rule. The offer rides the existing `/v1/reminders` hand-off (`browser/server/contract.json` unchanged, conformance unchanged), as entries with ids `plan-offer-YYYY-MM-DD`, behind its own switch and its own review.
- Source: `browser/presence.mjs` (`notify` in `planOfferPreferences`; `planOfferNotice`, `planOfferNotices`), `browser/todos-ui.mjs` (`macSync` sends `mac.extra()` with the reminders; `mac.drew`; `macSync`/`macStanding` on the returned object; turning reminders off keeps the offers), `browser/app.mjs` (`extra`/`drew` given to `installTodos`; `#plan-offer-notify` with its review; a sync when the tab comes into or goes out of view), `browser/index.html` (`#plan-offer-notify-row`, `#plan-offer-notify-note`), `mac/Sources/PEALauncherCore/Reminders.swift` (`SystemNotifications.pressed`), `mac/Sources/PEAMac/PEAMacApp.swift` (a pressed notification opens PEA).
- Tests: `browser/tests/presence.test.mjs` (the morning-offer test, extended), `browser/tests/dom/mac-reminders.test.mjs` (one new, Swift gateway only), `browser/tests/dom/chat-window.test.mjs` (the switch is absent on a gateway without notifications).
- Known gaps: nothing here has been seen on a real Mac: macOS may refuse notifications from the unsigned build, and the press that opens PEA has only been compiled. The notification's heading is still “PEA reminder”. The page schedules seven days ahead and only while open and connected; the launcher does not make the offer by itself. With reminders handed over and the board locked, the list is not updated. The to-do sync runs every 20 seconds, so a page in view withdraws today's notification three minutes ahead.
- Next action: owner runs PEA for Mac, turns on Show Reminders as Notifications and the new switch, and says whether a notification appears and opens PEA.

## Hours of the Time management offer — 2026-11-26

Version `0.1.0-rc.4.dev.80`. Asked for by the owner: “Make the morning hours a setting”.

- Source: `browser/presence.mjs` (`planOfferPreferences` now carries `from` and `until`; `planOfferHours` is the default; `planOfferDue` reads the preferences; new `hourLabel`, `dayGreeting`), `browser/app.mjs` (`renderPlanOffer` fills `#plan-offer-from` and `#plan-offer-until`; `planOfferSpan`; their `onchange`), `browser/index.html` (`#plan-offer-row` is now a group holding the switch and the two lists; `#plan-offer-greeting`), `browser/styles.css` (the `.plan-offer-switch` section).
- Tests: `browser/tests/presence.test.mjs` and `browser/tests/dom/chat-window.test.mjs` (the morning-offer tests, extended).
- How it works: whole hours, from 0 to 23 and until 1 to 24, the first before the second; anything else read from storage becomes 5 and 12. The stored record gained two fields under the same name, `pea-plan-offer-v1`; a record from dev.79 reads as 5 to noon.
- Known gaps: whole hours only, one span for both profiles and every day of the week, and it cannot run past midnight. Still only while a PEA tab is open. The layout of the row has not been seen on the owner's screen or phone.
- Next action: owner sets the hours on Today and says whether weekdays or a Mac notification are wanted.

## Morning offer of Time management — 2026-11-26

Version `0.1.0-rc.4.dev.79`. Asked for by the owner: “Have PEA offer Time management each morning”.

- Source: `browser/presence.mjs` (`planOfferHours`, `planOfferPreferences`, `loadPlanOffer`, `savePlanOffer`, `planOfferDue`; storage name `pea-plan-offer-v1`), `browser/app.mjs` (`planOffer`, `renderPlanOffer`, `changePlanOffer`; `#plan-offer-start`, `#plan-offer-skip`, `#plan-offer-stop`, `#plan-offer-on`; a one-minute redraw and one on returning to the tab), `browser/index.html` (`#plan-offer` bar before `#plan-bar`; `#plan-offer-row` switch on Today), `browser/styles.css` (last section), `browser/backup.mjs` (the setting added to `travellingSettings`).
- Tests: `browser/tests/presence.test.mjs` (one new), `browser/tests/dom/chat-window.test.mjs` (one new, with the page's clock set to morning and afternoon).
- How it works: a bar drawn from the clock and what is kept here. No timer starts anything, no model is asked and nothing is written to Chat until the owner presses Plan my day, which is the same press as the tile.
- Known gaps: shown only while a PEA tab is open; no system notification and nothing from PEA for Mac. The hours (5:00 to noon) are fixed. While the saved board is locked the page cannot see a kept plan, so the offer can show on a day that already has one. The words are a fixed line, not PEA speaking through a model. Not seen on the owner's screen or phone.
- Next action: owner looks at it tomorrow morning; decide whether the hours should be a setting and whether the Mac launcher should notify.

## Today’s plan in the whole backup — 2026-11-26

Version `0.1.0-rc.4.dev.78`. Asked for by the owner: “Add the plan to the portable backup file”. Asked which file, the owner chose the whole backup only, so the shared one-profile format `pea-backup-v1` (docs/CONTRACTS.md, `BackupFixtures.json`) is untouched.

- Source: `browser/backup.mjs` (`validFull` accepts an optional non-empty `plans`, checked by `validatePlans` from `taskboard.mjs`; `describeFull`, `describeRestore` and `describeFullRestore` show it), `browser/backup-ui.mjs` (`dayPlans` hook; `dayPlanFor`, `planNotes`; the plan is set after everything else), `browser/board-ui.mjs` (`planStore.all`; `planStore.set` now waits for a save under way instead of refusing; `pending`), `browser/app.mjs` (the `dayPlans` hook given to `installBackup`).
- Tests: `browser/tests/backup.test.mjs` (one new), `browser/tests/dom/backup.test.mjs` (one new: review and cancel, restore on the day, another day’s plan left out, same and different plan already here, a backup made with the plan, the one-profile file without it, a locked board).
- Rules: added only when `plan.day` is today, no plan is kept here for that profile, and the board is not locked. A plan here is never replaced.
- Known gaps: a plan is useful in a backup only on the day it was made, by design of the one-day plan. Builds before this one refuse a whole backup that holds a plan. Not tried on the owner’s own data.
- Next action: none needed; owner may try Back up everything on a day with a kept plan and read the review.

## Today’s plan saved with the encrypted board — 2026-11-25

Version `0.1.0-rc.4.dev.77`. Asked for by the owner: “Save the kept plan with the encrypted board”.

- Source: `browser/taskboard.mjs` (`validatePlans`, `planProfiles`; `encodeBoard`/`decodeBoard` schema 3 `{ schema, tasks, todos, plans }`, written only when a plan is kept; `BoardVault.plans`, and the `plans` argument of `unlock` and `save`), `browser/board-ui.mjs` (`plans`, `tabPlans`, `currentPlans`, `planStore` with `get`/`where`/`set`; the `plansChanged` hook), `browser/app.mjs` (`dayPlans` map removed; `renderDayPlan` and `changeDayPlan` use `board.planStore`; `dayPlanNotes`, `dayPlanKept`), `browser/index.html` (the card's note).
- Tests: `browser/tests/taskboard.test.mjs` (one new: record forms, refused shapes, encryption, lock, backup and restore, removal; the to-do test's expected values gained `plans`), `browser/tests/dom/chat-window.test.mjs` (one new: tab-only keep, turning on saving, Remove, keep while locked then unlock, reload, unreadable record, unlock, other profile).
- Rules: a plan is validated on every save and every unlock (exact keys, `HH:MM` times, start before end, 2 to 24 slices, up to 3 tasks, 120 characters, Work or Personal only). Only today's plans are written. A plan kept while the board is locked replaces the saved one for that profile on unlock.
- Found on the way: `#board-unlock`'s `close` listener acted on a close event delivered after the dialog had been opened again (Chrome delivers it on the next drawn frame), cancelling the new unlock. It now ignores a close that arrives while the dialog is open, as `#library-unlock` already did. The new browser test delivers such a late event during its second unlock. This failed one of the two CI runs of the first push.
- Known gaps: the plan is not in the one-profile backup file, only in the encrypted board backup (and, from dev.78, the whole backup). While the board is locked, Today does not say a plan may be waiting behind the lock. Builds before this one refuse a board that holds a plan. Not tried with a real model or on the owner's saved board.
- Next action: owner keeps a plan with their board unlocked, reloads, unlocks and confirms the card returns.

## Today’s plan card — 2026-11-25

Version `0.1.0-rc.4.dev.76`. Asked for by the owner: the day's plan shown on Today only if they want it for that day.

- Source: `browser/presence.mjs` (`dayPlanLimits`, `planFromReply`, `planDay`, `sliceNow`; one sentence added to step 5 of `planGuidance` for a written day), `browser/app.mjs` (`planOffered`, `dayPlans`, `renderDayPlan`; `#plan-keep`, `#day-plan-remove`), `browser/index.html` (`#plan-keep`, `#day-plan`), `browser/styles.css` (last section).
- Tests: `browser/tests/presence.test.mjs` (one new; one extended), `browser/tests/dom/chat-window.test.mjs` (the planning test extended: nothing to keep at first, the button after a reply with slices, the card's tasks and slices as plain words, the other profile, the plan outliving the interview, Remove).
- How it works: no new proposal format. The page reads the newest reply of the interview for lines like `09:00–10:30 Draft the report` and a numbered list of up to three tasks, by fixed rules. The owner's press on Keep on Today is what puts it on the card. A reply written with a web page in view offers nothing.
- Known gaps: kept in the tab's memory only, so a reload or an update loses it; it is not in the encrypted board, the backup file or the home summary. The reader needs 24-hour times on one line each, so a plan the model writes another way (a table, 12-hour times, or spoken in the voice room) offers no button. The marked slice moves only when Today is opened again. No ticking off of tasks, no link to the to-do list, no week view. Not tried with a real model.
- Next action: owner tries it with their model; if the model's layout often misses the format, tighten the guidance or widen the reader. Decide whether the plan should be kept with the board so it survives a reload.

## Time management: a planning interview that picks its method — 2026-11-25

Version `0.1.0-rc.4.dev.75`. Asked for by the owner for Web first ("I am adding it to the app now"); nothing about the iPhone side was read, so parity is unknown.

- Naming: the owner asked that this not be called timeboxing, since that is one method among several. The owner chose the name “Time management”; “timebox my day” is still understood as the owner's own words but appears nowhere in the interface or the model's instructions.
- Source: `browser/presence.mjs` (`planScopes`, `planMethods`, `planOpening`, `planAsk`, `planControl`, `planGuidance`), `browser/app.mjs` (`plans`, `planNow`, `renderPlan`, `endPlan`, `planWords`; `#home-plan`, `#plan-voice`, `#plan-end`; the `plan` hook), `browser/live-ui.mjs` (`hooks.plan`, Chat only), `browser/index.html` (`#home-plan`, `#plan-bar`), `browser/styles.css` (last section: six tiles on a phone).
- Tests: `browser/tests/presence.test.mjs` (two new), `browser/tests/dom/chat-window.test.mjs` (one new: tile, opening message, guidance, bar, other profile, ended by words, a week by words).
- How it works: the page only decides that an interview is on and tells the model the six steps and five methods. The model runs the interview and chooses the pairing from the owner's answers; no rule on the page checks which method was picked or that the steps were followed. To-dos and calendar events go through the existing `pea-task` and `pea-calendar` proposals and their reviews.
- Known gaps: the plan itself was not kept anywhere but the conversation (the Today’s plan card above now keeps a day when asked); there is no daily prompt to start it, no record of which pairing was used on earlier days, and no five-day check-in. The model is not told the time of day or the time zone, so it asks. Calendar blocks are one per reply and need the time zone from the owner, as before. A week has no tile; it is started by words. A debate and a plan cannot run together: the plan is set aside while a debate is on. Not tried with a real model, in the voice room, or on a real phone; the six tiles were not looked at on screen.
- Next action: owner tries it with their model and says whether the plan should be kept (for example as a card on Today) and whether PEA should offer it each morning.

## Tips to press and a globe on section rows — 2026-11-25

Version `0.1.0-rc.4.dev.74`. From the owner's mirror handoff (section 2: the suggestion banner and the globe on a section row) as a description of behaviour; no iPhone source was read.

- Source: `browser/shownav.mjs` (`tipTiming`, `tipPhrases`, `noTips`, `nextTip`; `search` on each section row of an open episode), `browser/numbered-ui.mjs` (the `.numbered-tip` button, its timer `dropTip`, the `.numbered-search` globe, the `canSearch` option), `browser/app.mjs` (`canSearch`: a search key is held and the Web search lookup is on), `browser/styles.css` (last section).
- Tests: `browser/tests/shownav.test.mjs` (one new: phrases per level, every phrase read by `showCommand` where shown, the rest and never-twice rules, rotation, `search` on section rows only), `browser/tests/dom/shownav.test.mjs` (one new: tip shown, gone by itself, rest, pressed; no globe without a key; six globes with one; the review opened and cancelled; globes gone with Web search off).
- Known gaps: the tip sits on the numbered list (page and voice room), not in a banner of its own, and only show levels have tips: feeds, headlines and reply points have none. A search key sealed in the library counts only once it has been restored in this tab, so the globe can be missing until the first search. A globe appears or goes at the next answer, not the moment a key or switch changes. Not tried with a real search provider or a real phone.
- Next action: owner tries the tip and globe on their copy.

## Built-in lookup switches under Knowledge sources — 2026-11-25

Version `0.1.0-rc.4.dev.73`. From the owner's mirror handoff (section 9A, item 5) as a description of behaviour; no iPhone source was read.

- Source: `browser/research.mjs` (`lookupsKey`, `lookupSwitches`, `validLookups`, `savedLookups`, `lookupOff`, `lookupsOffGuidance`), `browser/research-ui.mjs` (`installLookups`; the gate at the top of `lookup`), `browser/weather-ui.mjs` and `browser/feeds-ui.mjs` (an `on` option checked before any request), `browser/live-ui.mjs` (guidance lines left out for a lookup that is off, plus the switched-off line), `browser/app.mjs` (wiring, installed before the cards), `browser/backup.mjs` (`pea-lookups-v1` travels), `browser/index.html` (`#lookups`), `browser/styles.css`.
- Tests: `browser/tests/research.test.mjs` (one new), `browser/tests/dom/papers.test.mjs` (one new: all six listed and on, papers off by word and by a model's button, guidance, wiki/tv/weather off, reload, back on).
- Known gaps against the handoff's Knowledge sources screen: no "Web briefs" switch, because Web makes no web briefs for it to govern; no Health topics pack (no public source chosen); no health dots or quality-grade labels; no list of followed TV shows. One set of switches per browser, not per profile. Headlines already on screen stay until the tab closes. Reading a headline's own page in Chat is a page read, not the Headlines lookup, and is not governed by the switch. Not tried against the real services.
- Next action: owner tries the switches on their copy.

## Debate brought in line with the iPhone handoff — 2026-11-25

Version `0.1.0-rc.4.dev.72`. Written from the owner's mirror handoff document (section 14) as a description of behaviour; no iPhone source was read and no text was copied. The six added questions and their two cases are Web's own wording.

- Source: `browser/presence.mjs` (`debateTopics` now 14, each with a `words` rule for naming it; `validDebate` keeps `flipped`; `debateSwitch`, `debateOwnArgument`, `debateAsk`, `debateControl`; `debateGuidance(debate, { spoken })`), `browser/app.mjs` (`debateWords` in `submit`, `openDebate`, `endDebate`, `settleDebate`, `#debate-switch`, `#debate-voice`), `browser/live-ui.mjs` (passes `spoken` to the debate hook), `browser/index.html` (`#debate-bar-role`, `#debate-switch`, `#debate-voice`).
- Tests: `browser/tests/presence.test.mjs` (three new, two changed), `browser/tests/dom/chat-window.test.mjs` (the debate test now covers switching by word and by button, the written-turn rule, "wrap up", a named question, an ordinary question about debates, a debate begun by one long message, and "end debate").
- Known gaps against the handoff: no voice-or-text question before the window opens (Web has the Talk button on the bar instead); a debate is still not saved across a reload; Web has no crisis-support turn to clear a debate on; Web has no topic matching of briefs, so there is nothing to hold back during a debate, and an episode the owner opened by number is still shared as before. The iPhone's question ids and titles differ from Web's and nothing is shared between the apps. Not tried with a real model: whether the longer turns and the switch read well is for the owner to judge.
- Next action: owner tries a debate with their own model, typed and in the voice room.

## Start a debate — 2026-11-24

Version `0.1.0-rc.4.dev.71`. The owner is adding the same idea to the iPhone app and described it here in their own words; nothing was read from that repository, and the questions, the two cases for each and the instructions to the model are written for PEA Web.

- **Source:** `browser/presence.mjs` holds the rules, there because the 200-file list is full: `debateTopics` (eight questions, each with a case for both sides and no figures), `validDebate`, `debateOpening`, `debateSumUp`, `debateGuidance`. `browser/app.mjs` has the block after `home-attach`: one debate per profile in tab memory, on for as long as its opening message is in the Chat conversation, with the dialog, the bar, Sum up and End. `browser/live-ui.mjs` adds the guidance to a Chat request through the `debate` hook. `browser/index.html` (`#home-debate`, `#debate`, `#debate-bar`), `browser/commands.mjs` and `commands-ui.mjs` (the command), styles at the end of `browser/styles.css`.
- **Tests:** three in `browser/tests/presence.test.mjs` (both sides get similar room and claim no figure; what a debate may hold; what the model is told, with the owner's position quoted as a view and not an instruction). One in `browser/tests/dom/chat-window.test.mjs`: no debate until the owner starts one, the exact first message and instructions sent, it holds across messages and a profile switch, Sum up, End, a question of the owner's own, and a new chat ending it.
- **Known gaps:** not tried with a real model, so how well a given model keeps to one question at a time, concedes points or avoids invented facts is unknown; the instructions ask, they cannot enforce. A debate is not saved: reopening a past chat does not resume it as a debate, and a reload ends it. Greenhouse and voice chat have no debate controls (a debate started in Chat still applies to Chat messages sent by voice). The question list is fixed in the code. The two apps share no wording or list.
- **Next action:** the owner tries a debate with their own model and says whether PEA pushes too hard or too little.

## Keys in the backup file, as an opt-in — 2026-11-24

Version `0.1.0-rc.4.dev.70`. The owner chose to allow provider keys in the Backup & restore file as a tick box. This reverses, for this one file and only when ticked, the earlier rule that keys never travel.

- **Source:** `browser/backup.mjs` (`travellingKeys`, `gatherKeys`, `keyNames`, `keyPassphrase`, `describeKeys`; `validFull` accepts an optional non-empty `keys` field; `sealFull` refuses a file with keys under a 16-character passphrase). `browser/backup-ui.mjs` (`#full-keys`, cleared at every use; `putKeys` and its review). `keys()` and `offerKeys()` on `live-ui.mjs` (OpenRouter, GitHub: back into their fields, not connected), `research-ui.mjs` (search keys: held in the tab as if typed) and `speech-ui.mjs` (the chosen provider's key). Wired in `browser/app.mjs`; the box is in `browser/index.html`.
- **Tests:** two in `browser/tests/backup.test.mjs` (the list of names, shapes, the passphrase rule, a key refused among settings; the reviews name keys and never show them), one in `browser/tests/dom/backup.test.mjs` (refused with no key or a short passphrase; unticked file has no keys; restore in an empty browser waits for the reload, then a keys review, cancel, approve; nothing sent and nothing in browser storage).
- **Known gaps:** the keys are those of the profile in view and of the voice provider chosen now; another profile's keys or a second voice provider's key are not gathered. A voice key in a file is placed only when that provider is the one chosen. The image model uses the OpenRouter key, so there is no separate one. The connection token and Google sign-in never travel. Restoring keys with settings takes two passes, because a reload clears the tab. Not tried with real keys.
- **Next action:** the owner tries a backup with keys and a restore on their own copy.

## Updates show their steps, check settings and can go back — 2026-11-24

Version `0.1.0-rc.4.dev.69`. The owner asked for the update window to say what is happening, keep a log, keep settings untouched as part of updating, and make going back to the previous version possible and clear.

- **Contract first:** `browser/server/contract.json` `updates.actions` is now `check`, `apply`, `rollback`; `browser/server/conformance/run.py` requires both gateways to accept a well-formed `rollback` (and answer that updating is not set up, where it is not) and to refuse malformed ones. `mac/Sources/PEAGatewayCore/Rules.swift` follows; the Swift gateway still never updates anything.
- **Server:** `browser/server/update.py` `move()` records the stage reached (`STAGES`) and a log of up to 30 lines in its own words into `last-update.json`; `last_record()` shows `stage`, `log`, `note`, `noteAt` in bounded, known shapes; `helper_plist(command=)` builds the one-off job for `rollback` too; a refused go-back keeps the update's record and adds why. `browser/server/gateway.py` `validate_update` and `update_request`: a go-back is started only for the commit the last successful update replaced, while that update's target is what is installed.
- **Page:** `browser/updates.mjs` (`updateSteps`, `wayBack`, `describeGoingBack`, `settingsMarks`, `describeSettingsCheck`; the record's new fields made safe to show) and `browser/updates-ui.mjs` (bar, steps and log; the settings note before and check after a reload under `pea-update-check-v1`; "Go back"; "Back up everything first"). Markup in `browser/index.html` `#updates-group`; styles at the end of `browser/styles.css`.
- **Tests:** `browser/server/test_update.py` (stages and log on success and on put-back; shapes shown; the go-back rule; the helper's command), conformance on both gateways, four unit tests in `browser/tests/updates.test.mjs`, one browser test in `browser/tests/dom/updates.test.mjs` (steps while restarting, the log, the settings check after a reload, a go-back reviewed, cancelled, and refused by PEA with its reason).
- **Known gaps:** no update or go-back was run against a real installed copy from the app in these tests; the gateway's update route is answered by the test, and `update.py` is exercised against synthetic repositories. Going back is one step only, to the version the last update replaced; older versions still need the command. The settings check covers the settings in the Backup & restore list, not the saved library or the board. A copy updated with the command line, not from the app, shows a log but no settings check. The Mac app cannot update itself this way.
- **Next action:** the owner merges in order (the restyle, the backup, this), then tries an update and a go-back from the app on their own copy.

## Backup & restore: everything in one encrypted file — 2026-11-24

Version `0.1.0-rc.4.dev.68`. The owner asked for one encrypted export and import of models, voice, interview and settings so nothing is lost across reinstalls. Before this there were five separate files (interview, one profile, library, board, model choices) and none held settings.

- **Source:** `browser/backup.mjs` (format `pea-full-backup-v1`: `travellingSettings` is the fixed list of setting names that travel, as the exact text this browser keeps; `gatherSettings`, `validFull`, `sealFull`, `openFull`, `planSettings`, `describeFull`, `describeFullRestore`; `sealBytes` takes the format name, which is authenticated, and `openBackup` and `openFull` share one opener). `browser/backup-ui.mjs` (the `full-*` controls). `browser/index.html` (`#full-backup-group` in Settings) and `browser/settings.mjs` (the `backup-everything` place). So that both profiles are gathered and restored from whichever is in view: `memory-ui.mjs` `portable(who)` and `bringIn(…, who)`, `todos-ui.mjs` `bringIn(list, who)`, `decks-ui.mjs` `bringIn(list, who)`, `canon-ui.mjs` and `days-ui.mjs` `cards(whole)`, `entries(whole)`, `bringIn(…, whole)`.
- **Tests:** four added to `browser/tests/backup.test.mjs` (the list of names and what never travels; exact contents; sealing and that a profile file and a whole backup are not taken for each other; the settings plan). One added to `browser/tests/dom/backup.test.mjs`: made from Work, restored in an empty browser after wrong-passphrase, wrong-file and cancel, then a reload. `settings-links.test.mjs` expects the tenth tile.
- **Known gaps:** keys and the connection token do not travel, by the rule the other files already follow; the owner has not been asked whether a passphrase-encrypted file should be allowed to carry provider keys. Chats and the story board are not in the file. To-dos live in the tab unless the board is encrypted, so restored to-dos are lost at the reload that settings need unless the board is saved first; the review before restoring says so. A restored setting can be saved over by a change made before the reload. The file is PEA Web's own format; the iPhone app is not expected to read it. From the Blended profile the backup is refused.
- **Next action:** updates that show their steps, check settings before and after, and can go back from the app.

## Today, Harvest, footer and dialogs tidied — 2026-11-24

Version `0.1.0-rc.4.dev.67`. The second part of the look-and-phone cleanup that began with the one-row bar. The landing page and the setup wizard were left as they are at the owner's word.

- **Source:** `browser/index.html` (Today's sections are wrapped in `.today-sections`; the "Quick glance" pill is removed; Story board and Created by PEA summaries have a `strong` and a `small` like the others; `#harvest-empty` is a `div.empty-state` with a picture, a title and the same sentence) and the last four sections of `browser/styles.css` (Today rows and the `today` container for two columns at 900px of pane width; button shape for actions inside `.home-card`, `.today-sections` and `.harvest-list`; the footer; dialogs, with the phone sheet under 700px). No script changed.
- **Tests:** two added to `browser/tests/dom/workspace.test.mjs`: "Today is a list of short rows, two columns in a wide pane, and Harvest starts as a card" and "on a phone a dialog is a sheet at the foot of the screen with its close button in reach".
- **Known gaps:** looked at only in headless Chrome at 1440×900 and 390×844, not on a real phone, Safari or Firefox. The inside of each Today section and of each settings section keeps its earlier layout. Dialogs opened beside the page are unchanged apart from the heading. The two-column Today uses CSS columns, so rows read down the left column and then the right.
- **Next action:** the owner looks at it on a phone over their own private network and says what still feels cluttered.

## One-row bar, status in the menu, and a phone layout — 2026-11-24

Development identity `0.1.0-rc.4.dev.66`. The owner found the header cramped (two status pills, a system profile pop-up that covered the bar) and the app poor on a phone reached over a private network.

- Markup, `browser/index.html`: the `setup-strip` section is gone. `#connection-status`, `#active-model`, `.use-only-model`, `#active-story`, `#connections-open`, `#memory-status` and `#library-open` keep their ids and are now inside `.menu-status` at the top of `#workspace-menu`. `#theme` is the menu's last row. `#profile` stays as the field every script reads but is not drawn (`.profile-field`); `#profile-menu` (a `details` with three `[data-profile]` rows) stands for it. `#bar-setup` is new.
- Scripts: `browser/app.mjs` wires the profile menu (sets the field and sends `change`; follows the field's `disabled` through a `MutationObserver`), one-open-at-a-time, Escape and outside-press closing for every `.bar-menu`, the theme row's name, and `#bar-setup`. `browser/live-ui.mjs` hides `#bar-setup` once a key and a Chat model exist.
- Styles, `browser/styles.css`: every rule for `.setup-strip`, `.setup-card`, `.setup-copy`, `.setup-icon` and `.setup-action` was removed (239 lines) along with the old `.workspace-menu` block. New sections at the end: the bar and its menus; the one-row desktop grid (`min-width: 901px` and `min-height: 640px`); the phone layout (`max-width: 900px` or `max-height: 639px`) where `.rail` and `main` are `display: contents` and the brand, header and tab row are sticky; Chat's sticky writing box; Greenhouse and pane-bar buttons; the phone notice.
- Tests, `browser/tests/dom/workspace.test.mjs`: the bar test now requires one row (`panes.top <= 72`), the status and theme absent from the bar and present in the open menu, and the menu inside the window. Two new tests: the profile menu and menu closing; the phone layout at 390 by 844 (sticky bar, tabs fit, no sideways scroll, writing box at the foot on one row, menu sheet inside the screen, footer at the foot of a short page). `chat-window.test.mjs` and `model-filter.test.mjs` read `textContent` of the status, since a closed menu's text is not drawn.
- Known gaps: checked in Chrome at 1440 by 900 and 390 by 844 only, not on a real phone, Safari or Firefox. Today, Harvest, the footer and the dialogs were not redesigned; the footer's links are still link-style. On a phone narrower than 431px the bar's "Set up" button is left out (Chat's Connections tile and the menu still lead there). The `details` menus are not arrow-key menus.
- Next action: the owner looks at it on their phone; then Today and the dialogs on a phone.

## A message waits for the saved chats to open — 2026-11-23

Development identity `0.1.0-rc.4.dev.65` (first written as `dev.61`, renumbered when it was brought up to main). After #127 merged, the Mac check failed intermittently in different tests that watch a request in progress ("the working sign", "the open list", "the reply to finish"), on GitHub's Mac runners only, including on `main` at `452b927`. Each rerun passed.

- Likely cause, not proven: `autoOpen()` in `browser/memory-ui.mjs` finishes a moment after load and then calls `invalidate()`, `reopen()` and `libraryChanged`, which redraw and reset context. On a slow machine a test's first message was already in flight.
- Change: `installMemory` returns `ready` (the start-up promise); `submit()` in `browser/app.mjs` awaits it before anything else.
- Second race, found from the Mac check on this branch (`settings-links.test.mjs`, the interview test: `'' !== 'Sam'`, three times on 2026-11-23): `autoOpen()` called `fillInterview()` after the owner had typed. Now it refills only when the form is as PEA last filled it (`filled` in `browser/memory-ui.mjs`).
- No new test: the race could not be reproduced locally. Evidence will be whether the Mac check stops failing.
- Known gap: if the failures continue, the cause is elsewhere (candidates: the extra save after each reply on a slow disk).

## The assistant is PEA, not "her" — 2026-11-23

Development identity `0.1.0-rc.4.dev.64`, on top of the guided setup below. Owner instruction with a picture of Past chats & memory: "Her" is often used here when the assistant could be a "him", best to just use PEA as the assistant's name for now until configured.

- Wording only, in `browser/index.html`, `settings.mjs` (titles and descriptions; the place ids `her-history` and `her-days` are kept so saved links still open), `activity.mjs`, `canon.mjs`, `canon-ui.mjs`, `days.mjs`, `days-ui.mjs`, `life.mjs` (the dealt interests and people, and what a model is told), `live-ui.mjs` (the request review), `memory-ui.mjs`, and the docs that name those sections.
- Guard: `browser/tests/settings.test.mjs`, "the assistant is called PEA…", reads `index.html` and every `browser/*.mjs` outside comments and fails on "her", "hers", "herself" or "she". Left alone on purpose: the owner's search words in `also: [...]`, the bread pattern in `life.mjs` that reads a model's line, the common-word list in `transcript.mjs`, the published schema, and sample model lines in `tests/cliche.test.mjs`.
- Known gaps: code comments still say "her". No setting yet for the assistant's name or pronoun; when there is one, these strings should take it. Kept cards and days are not rewritten. Whether a model's own replies avoid "she" was not measured.

## Guided setup in six steps — 2026-11-23

Development identity `0.1.0-rc.4.dev.63`, on top of the Fish Audio change below. Owner instruction: "a more wizard like setup approach that is more intuitive leading the user through gathering the keys necessary for the setup in each step (model (each area), voice, search, google (gmail, calendar and docs integration), setup of knowledge sources). again with little text, nice modern buttons and dropdowns and intuitive design."

- `browser/settings-ui.mjs` (`steps`, `showStep`, `drawStep`, `endSetup`, `setup`; returned as `settings.setup`): the steps, what counts as done for each (read from the page: a loaded model list, a chosen Chat model, the voice status line, `status('web-search')`, `status('google')`, the Curated sources pill), and the walk. It shows a Settings section through the tiled window's own `showSection`.
- `browser/index.html`: `#setup-wizard` is the overview (`setup-steps`, `setup-start`, `setup-all`); in Connections, `#guided-connection` is the progress bar with `setup-switch`, plus `setup-sources` and `setup-nav`. `browser/app.mjs`: the old chooser wiring is removed; `status('google')`. `browser/live-ui.mjs`: `googleAccount()` returns a yes or no only.
- `browser/styles.css`: the `[data-guided]` route rules are removed; the guided setup's rules are at the end of the file, including what part of a section each step shows (`[data-setup="model"]`, `[data-setup="areas"]`).
- Test: `browser/tests/dom/settings-links.test.mjs`, "the guided setup lists six steps…" (overview states, Continue target, each step's one section, the switch, the walk to Finish, plain Settings afterwards).
- Known gaps: the inside of each section is unchanged, so Local model and Google still carry long explanations; the guide hides only two leftovers. Done is read from the page twice a second while a step is open. Knowledge sources is a button to Today, not a section in the window. GitHub, Images, updates and shared configuration are not steps. Looked at in pictures from the test browser with a stand-in model; not tried on the owner's copy, a phone, or with real keys.

## Fish Audio voices and a stepped voice setup — 2026-11-23

Development identity `0.1.0-rc.4.dev.62`. Owner report with a picture of Voice providers: "the voice setup settings are not super clear and do not load the Fish audio voices even with my key."

- Cause: `speech.providers.fish.list` is `/model?self=true…`, which Fish Audio answers with voices the key's workspace made. The owner has made none.
- `browser/server/contract.json` (`speech.libraryFields`, `speech.providers.fish.library`), `browser/server/gateway.py` (`validate_speech`, `speech_call`, `speech_voices`), `mac/Sources/PEAGatewayCore/Speech.swift`: a voices request may be `{provider, key, library: true}` where the provider has a `library` path; Fish rows whose `state` is not `trained` are dropped. Contract and conformance first, then both gateways.
- `browser/speech.mjs` (`voicesFound`, `library`, `idHelp`), `browser/speech-ui.mjs` (own voices then the licensed page, option groups, steps shown in turn, `oninput` on the key), `browser/local-model.mjs` (`voices(…, library)`), `browser/index.html` (order, labels, `provider-voice-actions`).
- Tests: `browser/tests/speech.test.mjs` (wording), `browser/tests/dom/speech.test.mjs` (steps, list, two fixed requests, buttons), `browser/server/conformance/run.py` (`test_a_providers_licensed_voices_…`), `browser/server/test_gateway.py`, `mac/Tests/PEAGatewayCoreTests/RulesTests.swift`.
- Evidence: Fish Audio's list-models reference page (read 2026-11-23) documents `self`, `licensed`, `language`, `page_size` and item `state`; the licensed English page answered with 100 usable rows of 136 that day. Not tried with the owner's key or a real read-aloud.
- Limits: the licensed list is English and one page of 100, in Fish Audio's own order; there is no search of its wider library (paste an ID). ElevenLabs is unchanged.

## Buttons in place of link-style actions — 2026-11-23

Development identity `0.1.0-rc.4.dev.60`. Owner instruction with a picture of Past chats: "all through settings and tools nice modern buttons instead of clickable link style."

- `browser/styles.css` (end of file): every `.text-button` inside a dialog's body, and inside a settings group on Today, is drawn as a button (border, pill shape, padding, 44px); `.settings-back` and `.settings-more` are the small variants; `.action-row` wraps. No markup or behaviour changed.
- Tests: one more in `browser/tests/dom/settings-links.test.mjs` (nine there now), measuring actions in Past chats & memory, Settings and Privacy & voice.
- Known gaps: text buttons outside dialogs (the Today cards' own rows, the footer, the chat's "Copy") keep the link look; destructive actions are not coloured differently. Looked at by eye in the test browser only (Past chats, Google), dark theme.
- Standing rule from the owner: new or touched actions in these windows are buttons, never link-style.

## The model is given the real followed shows — 2026-11-23

Development identity `0.1.0-rc.4.dev.59`. Owner report with a picture: asked for the shows, the local model listed eight invented ones as "the shows you follow", and at other times the real rows appeared.

- Cause: `sourcesLine` told the model that shows are followed and how many, but not which, and a small model filled the gap. Whether the real rows appeared depended on whether the owner's wording matched a fixed rule.
- `browser/shownav.mjs`: `sourcesLine({ count, names })` names each followed show with its number and kept episodes when `names` is given (at most 20, each cut to 80 characters, control characters and backticks removed, marked as data), and otherwise only the count. `showCommand` reads any question or request of 16 words or fewer about podcasts, curated or knowledge sources, or followed shows as `shows`, unless it names a followed show.
- `browser/app.mjs`: hook `followed()` gives `{ count, names }`, with `names` null while "Talk from briefs" is off. `browser/live-ui.mjs`: the names are in the review text ("Shows you follow in Curated sources") and in what the approval is keyed on, as a kind.
- Tests: `browser/tests/shownav.test.mjs` (rules and the line), `browser/tests/dom/shownav.test.mjs` (rows without a model, the review, the system message with names, and without them when the switch is off).
- Known gaps: a model can still ignore its instructions; this removes its reason to invent and catches more questions before they reach it, and does not check its reply. A long message that mentions podcasts still goes to the model and draws no rows. Not tried with the owner's model.
- Next action: owner asks their model the same question again.

## Chats saved automatically under a key the browser keeps — 2026-11-23

Development identity `0.1.0-rc.4.dev.58`. Owner report: a refresh loses the chat; chats must be saved and listed when a new one is started. Owner decision: automatic, no passphrase.

- `browser/memory.mjs` (`ConversationVault`): `device` flag; `hasDeviceKey()`; `unlockDevice(current)` (makes a non-extractable AES-256-GCM key, stored as `device-key` beside the library, and the first record; never opens or replaces a passphrase record); `setPassphrase(passphrase, library)` (writes under the passphrase, then removes the browser's key); `forgetDevice()` (removes record and key; refuses a passphrase library). `unlock` refuses a record that has a browser key; `exportEncrypted` refuses while one exists. The record format is unchanged.
- `browser/memory-ui.mjs`: `autoOpen()` at start and on a page restored from the browser's cache; `reopen()` puts back the thread that was open, from `pea-open-threads-v1` in `localStorage` (thread ids only, set in `record`, cleared by a fresh chat); `drawRecent()` on an empty Chat; the `library-save` switch (`pea-save-chats-v1` = `off`); `library-storage` is "Set a passphrase…" under the browser's key; restore of a backup is allowed over an empty browser-key library, which it replaces; the interview's format review is skipped for a browser-key library; `secrets.open` and `secrets.read` are false under the browser's key.
- `browser/index.html`, `browser/styles.css`: `recent-chats`, `library-save-row`, `memory-status-line`, new wording in Past chats & memory, Privacy & voice and the passphrase dialog.
- Tests: two more in `browser/tests/memory.test.mjs`, two more in `browser/tests/dom/stability.test.mjs`; the leaving-the-page test now expects the chat back; wording in `life-notes` and `router-key` tests.
- Security notes for a reviewer: the key is not extractable but lives in the same browser database as the record, so this is protection against reading the stored file, not against a person or script with this origin. Provider keys are deliberately kept out of it. `localStorage` gains two small non-secret values.
- Known gaps: the story board still needs its own passphrase; no list of recent Greenhouse threads; a chat is recorded at the moments it was before (when a message is sent and when a reply ends), not on every keystroke; the Swift gateway serves the same files and was tested, but the Mac app has not been opened; not tried on the owner's copy, whose browser may already hold a passphrase library.
- Next action: owner reloads their copy mid-chat.

## Chat knows the knowledge sources exist, and a show asked by name is listed to press — 2026-11-23

Development identity `0.1.0-rc.4.dev.57`. Owner report: asked "what do you have from the AI daily brief podcast?", the model said it had never heard of it and suggested other podcasts. Owner instruction: while discussing these sources, list the shows or episodes in the clickable interface.

- `browser/shownav.mjs`: `sourcesLine(followed)`, the line for every Chat request (a count, never a name). `showCommand` reads "what do you have from / what is new on / anything new from / the latest from / tell me about / what about / open / show me / pull up X": a followed show (whole name, or its first two words or more, one match only) gives `{ kind: 'show' }`; a name the owner called a podcast that is not followed gives `{ kind: 'not-followed', name }`; anything else is null and goes to the model. `showMove` answers `not-followed` with the shows list and a hint saying so.
- `browser/live-ui.mjs`: adds `sourcesLine(hooks.followed())` to the system message on the chat surface only. `browser/app.mjs`: hook `followed` (count of followed shows that have briefs).
- Tests: two more in `browser/tests/shownav.test.mjs`, one more in `browser/tests/dom/shownav.test.mjs`.
- Known gaps: PEA does not know the curator's whole list by name until the owner browses it, so "not followed" does not say whether the catalog carries the show; a show mentioned inside a longer question still goes to the model, which now points to "list shows" and draws no rows itself; the model's wording is its own and has not been tried with the owner's model. Whether the owner's installed copy follows any show was not checked.
- Next action: owner follows a show in Knowledge sources on their copy and asks about it by name.

## One spacing rhythm for settings fields — 2026-11-23

Development identity `0.1.0-rc.4.dev.56`. Owner report with a picture of Voice providers: dropdowns and text cramped and not aligned.

- `browser/styles.css`: rules under `.tiled .dialog-body` for labels (22px above, 8px below), fields (no margin of their own), notes after a field (10px), empty status paragraphs (no margin), switch rows, `.settings-more`, and `.input-with-action` (field and Paste on one line, centred). Earlier rules gave a label 24px on both sides and a field nothing below it, and a full-width field pushed Paste to the next line.
- `browser/settings-ui.mjs`: `shorten` gives the More button of a `.home-only` text the same class, so it is put away with it.
- Tests: one more in `browser/tests/dom/settings-links.test.mjs` (eight there now); it measures the gaps in Voice providers and fails without the change.
- Known gaps: the interview, Export this chat and the setup wizard are not `.tiled` and keep the earlier spacing; the Google section's "Copy origin" line is unchanged. Looked at by eye in the test browser only (Voice providers, Models, Google, Web search, Profile file), dark theme, 1100 wide.
- Next action: owner looks at the installed copy after merge.

## Every menu window on tiles, and a way to the knowledge sources — 2026-11-23

Development identity `0.1.0-rc.4.dev.55`. Owner request: the same look for every choice under the menu as Settings got, and the owner could find no knowledge sources or anywhere to set them up (a model invented shows when asked to list them).

- `browser/settings-ui.mjs`: `installSettings` now gives three windows a tile home (`tiled`: `connections`, `library`, `preferences`), each with its own home, back button and title; `.tiled` is set on the dialog. A section the page has hidden gets no tile and is not unhidden outside Connections. `[data-go]` buttons close their window and go to a place. `shorten` also runs once on `interview` and `chat-export-dialog`.
- `browser/settings.mjs`: new places `past-chats`, `memories`, `interview-file`, `profile-file`, `privacy-boundary`, `folder-rules`, `speaking-listening`; `glyph` and `what` on every Library place; `memory` is titled "Past chats & memory" and `backup` "Library backup". Every place is also a command and is named to the model.
- `browser/index.html`: `library-home`, `library-back`, `library-title`, `threads-group` (no longer open by default), `memories-group`, `profile-move-group`, `.home-only`; Privacy & voice rebuilt as three `details.settings-group` of `ul.settings-points` with the same sentences; `interview-steps`; menu button `menu-sources`.
- `browser/memory-ui.mjs`: the interview's steps as `.interview-step` buttons (`aria-current="step"`); the spoken progress line is kept for screen readers.
- `browser/shownav.mjs`: `showCommand` reads a question about known or followed shows as `shows`. `browser/app.mjs`: `menu-sources` goes to `curated-sources`; `onState` renames only dictate buttons.
- Tests: four more in `browser/tests/dom/settings-links.test.mjs` (seven there now) and one more in `browser/tests/shownav.test.mjs`.
- **File list is full.** `browser/WEB-FILES.json` holds 200 names, the most `browser/server/releases.py` (`MAX_FILES`) accepts, so these tests went into an existing file. The next new file needs that limit raised, which is a release-format decision: an installed copy checking a package with the old limit would refuse a larger one.
- Known gaps: Past chats is one press further than before; Library and Privacy tiles show no state; the interview's questions are as long as they were (they are the interview); Export this chat and Help & commands keep their own small windows; the setup wizard is unchanged; Curated sources still lives on Today and is not a window of its own. Looked at by eye in the test browser only, dark theme, 1100 wide; not on the owner's copy and not on a phone-width screen.
- Next action: owner looks at the installed copy after merge.

## Settings button from a mislabelled block — 2026-11-23

**Branch `fix/settings-button-label`, version `0.1.0-rc.4.dev.54`.** The owner sent a picture of their installed copy: asked how to connect Google, the model wrote `{"op":"settings","place":"connections"}` in a block labelled `json`, which was shown as code with no button.

- `browser/actions.mjs`: `relabelNavigation(raw)` rewrites the block to `pea-nav` only when the reply has no `pea-` block, and exactly one fenced block labelled `json` or unlabelled whose whole content is one of the two navigation shapes for a known place or workspace. `navigationProposals` and `visibleReply` both read through it. `browser/app.mjs`: the notice on a reply written with a stranger's page in view counts such a block too (no button is offered there, as before). `browser/settings.mjs`: the guidance names the label and asks for the most exact place.
- Tests: `browser/tests/settings.test.mjs` (one new), `browser/tests/dom/settings-links.test.mjs` (a mislabelled reply gives the button and shows no code).
- Known gaps: other action blocks are not read under a wrong label, on purpose. A model that writes the JSON with no fence at all still shows it as text.
- Next action: the owner's go to merge.

## Transcript deep-dive — 2026-11-23

**Branch `feature/transcripts`, version `0.1.0-rc.4.dev.53`.** From the owner's description of the iPhone app ("Digging into a section… fetches and indexes the full transcript on-device once… selects up to 3 verbatim passages"). No iPhone file was read.

- **Evidence, 23 November 2026.** Of 68 items in the live catalog with a `transcript_source`: 44 WebVTT, 5 SubRip, 5 text, 5 Markdown, 9 HTML (5 by a notes link with row selectors, 4 on the episode page). Four real files were fetched once each by hand, with the reader's own user agent: Buzzcast `.vtt` (served `text/vtt`, 260 lines read), a Transistor `.txt` (`text/plain`, 302 lines), the Hidden Brain episode page (`text/html`; the transcript is bare text between `<br>` inside the element the catalog names, with no `cite`, `dt` or `time`; 292 lines read and the negotiation-study passage found for its claim), and the Podcasting 2.0 `.srt`, which its host serves as `application/octet-stream`, so the reader refuses it.
- Contract first: `browser/server/contract.json` `reader.contentTypes` gains `text/vtt`, `text/markdown`, `application/x-subrip`, and `reader.accept` names them; `browser/server/conformance/run.py` serves and checks one of each. Neither gateway's code changed: both read the list from the contract. Two new served files, so `assets` is 74.
- `browser/transcript.mjs` (new, no DOM of its own): `parseTranscript(text, format)` for vtt, srt, text and markdown (captions joined into sentences under one speaker; a leading time or `Name:` read from plain lines), `pageLines(document, extract)` for a parsed page (the catalog's `within`, `row`, `time`, `speaker` selectors, each tried safely; loose lines between breaks when rows hold under half the words), `usable`, `passagesFor(lines, claim, ref)` (up to 3 passages of at most 520 characters: by shared words, with the claim's time adding weight and choosing at most one passage by itself; an `L<n>` ref is ignored because it counts the curator's lines), `passageLines`, `clock`, `timeOf`, `transcriptLimits`.
- `browser/transcript-ui.mjs` (new): `installTranscripts({ review, key, read, notice })` gives `of(show, episode)`, `fetch(show, episode, source)`. One review per address (a redirect is a second review, three hops at most), `DOMParser` for pages (inert: nothing runs or loads), six episodes kept in memory, nothing stored.
- `browser/shownav.mjs`: `sourceOf(item)`, `sectionClaims`, the `deeper` command and move (`deeper: { show, episode, section, source }` when not kept; level `passages` when kept), `deep` on a section for its button, `transcriptOf` passed to `showMove` and `briefInPlay`; passages go before citations and replace the digest; `briefShared` 4,200. `browser/numbered-ui.mjs`, `browser/app.mjs`: wiring. `browser/connections.mjs`: what a Transcript passage line is.
- Tests: `browser/tests/transcript.test.mjs` (4), `browser/tests/dom/transcripts.test.mjs` (1: decline, approve, one request, markup in the file never run, passages in the model's context, second section with no request, nothing stored), conformance.
- Known gaps against the iPhone description: the read is never automatic, because Web reviews every outside request; the transcript is not cached across reloads; passages are chosen by shared words, not an index; follow-up questions are not locked to the section beyond the brief already going with messages; no stripping of "paste your transcript" replies. SubRip served as `application/octet-stream` is refused. A publisher that blocks the reader or needs scripts to show its transcript gives nothing.
## Cliché filter for her history and days — 2026-11-23

**Branch `feature/cliche-filter`, version `0.1.0-rc.4.dev.52`.** From the owner's description of the iPhone app ("Three layers of cliché protection so legacy sourdough/bread-starter entries… never come back"). No iPhone file was read.

- `browser/life.mjs`: `isCliche(text)` (sourdough; bread starter; bread making; baking bread or a loaf; or "starter" together with flour, feed, sluggish, jar, bubbling, dough or loaf), `withoutCliches(items, words)`, `clicheRule`.
- Written: `parseCanon`, `parseWeek` and `dayNote` skip a cliché card, day or note; `historyPrompt` and `weekPrompt` carry `clicheRule`. Sent: `selectCards`, `canonContext` and `daysContext` leave them out. Kept: `canon-ui.mjs` and `days-ui.mjs` drop them when the saved copy is read (written back at the next save).
- Not in the validators (`validSavedCanon`, `validSavedDays`, `pruneEntries`), so an encrypted backup holding an old line still restores; the line is then dropped on reading.
- Tests: `browser/tests/cliche.test.mjs` (3).
- Known gaps against the iPhone description: Web's interests and people are a fixed written hand (`life.mjs`), so there is no hobby matrix to rotate and no `recentTopics`; nothing is regenerated in the background, because Web makes no model request the owner has not reviewed, so a week that lost a line stays a line short until the owner asks for a new week. Only this one cliché is known. The owner's own character notes are not filtered.
- Next action: the owner's go to merge.

## Settings sections in the order they are done — 2026-11-23

**Branch `feature/settings-order`, version `0.1.0-rc.4.dev.51`.** The owner's go to "reorder them" after the settings home.

- `browser/index.html`: the Google section's existing markup moved into four steps under `h4.settings-step` headings (client ID and origin; what to ask Google for, the Drive note and Connect; the PEA folder; what the profile shares with the model), and Models & OpenRouter into three (key with keep-switch before Verify; models; sharing and data). Moved by a script that checked the section's length was unchanged apart from the headings: no field, id or sentence was added or removed. Local model's "choose a Local model above" now reads "under Models & OpenRouter".
- `browser/settings-ui.mjs`: `shorten` leaves alone a paragraph holding a link or a `code` address. `browser/styles.css`: `.settings-step`, and More on its own line.
- Tests: the existing suites (fields are found by id); `browser/tests/dom/settings-links.test.mjs` checks the order of Google's steps and fields.
- Known gaps: the other seven sections were already in a workable order and are unchanged. Steps are headings, not a wizard: nothing is hidden until an earlier step is done. Looked at in the test browser at 1,000 pixels wide, dark theme.
- Next action: the owner's go to merge.

## Settings home, switches, shorter text, and one help entry — 2026-11-23

**Branch `feature/settings-audit`, version `0.1.0-rc.4.dev.50`.** The owner asked: "Let's also give a solid audit of the settings area so it easy. big buttons, intuitive flow, less text, modern controls, etc.. Then remap help directly to these spots and move commands under keyboard shortcuts so the menu makes more sense or put them together somehow."

- What the audit found (looked at in the test browser): Connections was one modal with nine folded sections and the first one open, about 1,600 pixels of it before any other section; long paragraphs above every field; small native checkboxes; "Help" (the `?` key and the menu's last entry) was only the shortcut list, and Commands sat apart at the top of the menu.
- `browser/settings.mjs`: `glyph` and `what` on the nine Connections places; `sectionsOf(dialog)`. `browser/settings-ui.mjs`: `showHome` / `showSection` inside `installSettings` (tiles in `#settings-home`, `data-section` on the panel, class `settings-focus` on the one section, `#settings-back`); a section opened by any older control is shown the same way through its `toggle` event, or at once through `reveal(group)` (used by `updates-ui.mjs`, which focuses a field straight away); `shorten(dialog)` cuts a paragraph of 150 characters or more to two lines with a More button, once, skipping status lines and anything holding a field; `status(id)` hook for the three tiles that know their state.
- `browser/index.html`: `#connections-title`, `#settings-back`, `#settings-home`; `router-group` no longer open by default; menu regrouped with `#menu-palette` now "Help & commands" and `#menu-shortcuts` gone; `#palette-shortcuts`, `#shortcuts-commands`. `browser/commands.mjs`: a `settings-<place>` command for every place. `browser/commands-ui.mjs`: `goSetting`, and `dialog:modal` instead of `dialog[open]` so a panel beside the page does not switch shortcuts off. `browser/styles.css`: tiles, the one-section view, switches (motion only under `prefers-reduced-motion: no-preference`), heights.
- Tests: `browser/tests/dom/settings-links.test.mjs` (third test: tiles, one section, switch size, More, the menu's entries, a setting found from help), `browser/tests/dom/commands.test.mjs` (shortcuts reached from the commands).
- Known gaps: the inside of each section is the same fields in the same order, so Google still shows its switches before the client ID field; no step-by-step flow inside a section. Only three tiles show a state. The library and Privacy & voice have the switches and shorter text but no tile home. The setup guide (wizard) is unchanged. Checked in the test browser at 1,000 and 1,100 pixels wide, dark theme only; not on a phone-sized screen and not on the owner's copy.
- Next action: the owner's go to merge; then reorder the inside of the sections the owner uses most.

## Links to settings, and settings beside the chat — 2026-11-23

**Branch `feature/settings-links`, version `0.1.0-rc.4.dev.49`.** The owner asked: "PEA web should have deep link ability to send the user to all pertinent settings they ask about and when errors are encountered they can have the user find the setting by sending them there opening the second panel so they can guide them through setup."

- `browser/settings.mjs` (new, no DOM): `settingsPlaces` (17 places: each a panel, an optional section inside it or a workspace, other names, and what the model is told it holds), `settingsPlace`, `ownerSettings(text)` (the owner's submitted words; a name that is also an ordinary thing, such as calendar, counts only with "settings", "setup" and the like, or after "where do I enter…" / "how do I connect…"), `placeInMessage(text)` (PEA's own fixed messages: "Connections → Web search", "model in Connections", "Curated sources on Today"…), `settingsAddress` / `placeInAddress` (`#settings/<place>`), `settingsGuidance`, `settingsOpenLine`.
- `browser/settings-ui.mjs` (new): `present(dialog)` is now how Connections, Privacy & voice and the library open (it never opens one twice); `installSettings({ openers, tab, notice })` gives `go(id)`, `fromAddress()` and `open()`. At 1,180 pixels or wider `go` opens the panel with `show()` and the class `beside` (CSS docks it right and pads the page), one beside panel at a time; narrower, it is the usual modal. It refuses while a modal is open. The section is opened, scrolled to and marked `settings-here` for six seconds.
- `browser/actions.mjs`: `navigationProposals` also accepts exactly `{op:'settings', place}` for a place on the list. `browser/app.mjs`: the typed command, the button on a notice that names a place (14 seconds instead of 6.5), the model's button, the address at load and on `hashchange`, and the `settingsOpen` hook. `browser/live-ui.mjs`: `settingsGuidance` always, `settingsOpenLine` while a panel is beside the page. `index.html`: ids `images-group`, `backup-group`. Two new served files, so `contract.json` `assets` is 72 (the Swift test's count with it).
- Tests: `browser/tests/settings.test.mjs` (6), `browser/tests/dom/settings-links.test.mjs` (2: wide and narrow). Looked at once in the test browser at 1500 pixels wide (panel beside Chat, Google section at the top with its title marked); not on the owner's installed copy.
- Known gaps: PEA's own messages are matched by their wording, so a new message that names a setting some other way gets no button until `placeInMessage` knows it. The model is told which panel is open, not what the fields hold or whether a step worked. With two or three workspaces side by side the page is only padded, so they get narrow. Individual fields are not addressable, only sections. The setup guide (wizard) is unchanged and still modal.
- Next action: the owner's go to merge.

## Citations of a section, and lookups from a section — 2026-11-23

**Branch `feature/citations`, version `0.1.0-rc.4.dev.48`.** The owner pasted a description of what the iPhone app now does in chat (transcript deep-dive, OpenAlex and web search, numbered references to the citation level, cliché filtering of PEA's life). This is the first piece of it. No iPhone file was read.

- **Evidence, 23 November 2026.** The live catalog's `store.json` and `items.json` still say format 1.3; the one brief read (Hidden Brain, 17 November) says 1.4 and one of its seven claims carries `citations` (two objects: `title`, `journal`, `year`, `cited_by`, `link`, `stance`, `summary`, `correlation`). The public project's `schema/brief.schema.json` at `9cb13ad` does not describe `citations`; its `src/pea_knowledge/scholarly.py` gives the limits used here (four per claim; title 180, journal 100, summary and correlation 220 characters; five stances). Read through GitHub and GitHub Pages, not the owner's checkout.
- `browser/shownav.mjs`: `stances`, `citationLimits`, `citationsOf(claim)` (only citations exactly in that form; anything else is left out whole), `sectionCitations(brief, n)`, `claimQuery(text)` (a claim as words a search can carry: speaker's lead dropped, other marks removed, cut at a word within 120). `showCommand` gives `citation` (with `number`, or `step`), `citations`, `studies` and `search`; `showMove` gives levels `citations` and `citation`, `cited` on a section, `open` (the paper's address) on a citation, and `lookup: { kind, query }` for studies and search. `at` gains `citation` while one is open. `briefInPlay` adds the open section's citations as labelled lines within `citationLimits.shared` (1,200 characters), the open one first, before the digest, and its key changes with them.
- `browser/numbered-ui.mjs`: draws the paper's link (`noopener noreferrer`, new tab) and hands `lookup` to the page. `browser/app.mjs`: `lookup` builds `papersAddress` or `searchRequest` and calls `research.lookup(…, 'owner')`, the same review as the typed commands. `browser/connections.mjs`: the model is told what a Citation line is.
- A brief is still accepted or refused by the existing checks only: `readFile` already applies the text rules to every string and the address rule to every `link`, including those inside citations. A citation that fails `citationsOf` does not refuse the brief.
- Tests: `browser/tests/shownav.test.mjs` (three new tests, old expectations updated), `browser/tests/dom/citations.test.mjs` (new: a 1.4 brief with two good and two malformed citations and recomputed hashes, walked on the page), `browser/tests/dom/shownav.test.mjs`.
- Known gaps: papers found by a live lookup are not attached to a section as citations; no grounding of vague asks; no combined OpenAlex-and-web run. A paper's link is only opened in the browser, not read. The one live citation pair read looked loosely related to its claim; Web labels every citation as unchecked but cannot judge relevance. Still to do from the owner's description: full-transcript deep-dive (`transcript_source` through the PEA server's reader), and a cliché filter for the model-written parts of PEA's life (`canon.mjs`, `days.mjs`).
- Next action: the owner's go to merge; then transcript deep-dive or the cliché filter, as the owner chooses.

## Web search with the owner's Brave or Browserbase key — 2026-11-22

**Branch `feature/web-search`, version `0.1.0-rc.4.dev.47`.** The owner chose Brave Search, then said: "Is should use both brave and browserbase keys".

- **Evidence, 22 November 2026.** Brave: an unauthenticated request to `api.search.brave.com` answered 422 with no browser-access headers and OPTIONS answered 405, so the page cannot call it; the key goes in `X-Subscription-Token`; Brave's documentation calls plain Web Search results "intended for human consumption" and names the LLM Context endpoint (`/res/v1/llm/context`, `grounding.generic[].{url,title,snippets}`) for results a model reads; its terms (updated 1 September 2026) forbid storing results beyond transient use, redistribution and use to train or improve models; Search is listed at $5 per 1,000 with monthly free credit, and no price is stated for LLM Context. Browserbase: `POST api.browserbase.com/v1/search` with `X-BB-API-Key`, body `query`, `numResults`, `excerpts`, `mode`; answer `results[].{url,title,excerpts}`; 1,000 searches a month on the free plan, $1 per 1,000 in fast mode. Neither provider was called with a key.
- **Rule first.** `browser/server/contract.json` gained `search`: `path` `/v1/search`, `fields` `provider`, `key`, `query`, limits, and per provider the host, method, fixed path or fixed body, and key header. `browser/server/conformance/run.py`: four tests (one fixed request per provider with the key in its own header and nothing of the owner's session; every malformed request refused before any provider; each failure reported in the gateway's own words with one request and no redirect followed; the shared provider slot and the token). 47 tests pass on both gateways.
- `browser/server/gateway.py`: `validate_search`, `search_call`, `SEARCH_REFUSALS`; the test stand-in option `--speech-test-port` also accepts the search providers. `mac/Sources/PEAGatewayCore/Search.swift` (new, in `MAC-FILES.json`), `Rules.swift`, `Gateway.swift` (`search(_:)`, sharing the speech slot), `pea-gateway/main.swift`.
- `browser/local-model.mjs` `search()`. `browser/research.mjs`: `searchProviders`, `searchRequest`, `ownerSearch`, `searchProposals` (one exact `pea-search` block), `searchGuidance`, `readSearch`, `describeSearch`, `searchFailure`, and `lookupKinds.search`. `browser/research-ui.mjs`: keys in a tab-only map, the Connections section `#search-providers`, optional sealing as `brave:search` and `browserbase:search` beside the library, `searchWith()`, and the lookup flow using the search route. `browser/live-ui.mjs`: `searchGuidance` only while a key is in the tab. `browser/app.mjs`: the typed command, the button, `canSearch`.
- Tests: `browser/tests/research.test.mjs` (3 new), `browser/tests/dom/web-search.test.mjs` (1, new; both gateways, with stand-in providers).
- Known gaps: never run against the real providers. Kept keys return when a search is first wanted after unlocking, not at unlock itself. No web brief by a model, no page fetch. `mode: "fast"` and the Brave size options are fixed in the contract. Not looked at by eye.

## Wikipedia and TV show lookups — 2026-11-22

**Branch `feature/lookups`, version `0.1.0-rc.4.dev.46`.** The owner said yes to the built-in lookups. Weather and news feeds existed; this adds Wikipedia and TV shows.

- **Evidence, 22 November 2026.** One real request each, sent as the gateway's reader identifies itself, to `en.wikipedia.org/w/api.php` (search generator with an intro extract, one call) and `api.tvmaze.com/singlesearch/shows` (one call; it answers 404 with `null` when nothing matches): both answered 200 with JSON and the fields used here. Licences as each site states them: Wikipedia text CC BY-SA 4.0, TVmaze data CC BY-SA. Their terms pages were not read beyond that.
- `browser/research.mjs`: `wikiAddress`, `tvAddress`, `ownerLookup`, `lookupProposals` (one exact `pea-wiki` or `pea-tv` block), `lookupGuidance`, `readWiki`, `readShow` (plain labelled words; markup, hidden characters, addresses that are not the site's own page and out-of-range values dropped), and `lookupKinds`, the table of what differs between papers, Wikipedia and TV. A lookup address now carries `lookup` and `query`. `browser/research-ui.mjs`: `papers()` became `lookup()` driven by that table (`papers` remains as a name for it). `browser/app.mjs`: the typed commands, buttons and receipts by kind. `browser/live-ui.mjs`: `lookupGuidance`, and `wikipedia and tv lookup` in the debug record.
- No gateway or contract change, no new address the page may reach.
- Tests: `browser/tests/research.test.mjs` (3 new) and `browser/tests/dom/papers.test.mjs` (3; one new).
- Known gaps: English Wikipedia only and the first search hit only; no followed-shows list; no per-lookup switch or health dot; local news stays the existing feeds. Still open from the owner's approved list: web search and Web briefs (the web app has no search provider yet), health topics (needs a public source for the cards), and format 1.4 citations (not published). Not looked at by eye.

## Scholarly papers: one reviewed OpenAlex search — 2026-11-22

**Branch `feature/papers`, version `0.1.0-rc.4.dev.45`.** The owner said yes to the OpenAlex paper lookup.

- **Evidence, 22 November 2026.** OpenAlex's help pages (help.openalex.org: API overview, rate limits and authentication, search works, work object, pricing): basic use needs no key; data is CC0; a search counts against a daily budget; no plain-text abstract is given, only `abstract_inverted_index`. One real keyless request to `api.openalex.org/works` answered 200 with the fields used here, and its headers and notice gave the keyless allowance as $0.10 a day shared per internet address at $0.001 a search. Their terms page could not be read. The answer's notice also carried a sentence addressed to AI agents about getting a key; nothing was done with it.
- `browser/research.mjs`: `paperQuery` (plain words, 3 to 120 characters, no address or key-like text), `papersAddress` (the fixed address with `search`, `per_page=5` and `select`; no key, nothing about the owner), `ownerPapers`, `paperProposals` (one exact `pea-papers` block `{"op":"papers","query"}`), `papersGuidance`, `readPapers` (the answer as plain labelled lines within the page limit; markup, control and direction characters, bad DOIs and key-like text removed; at most five), `describePapers`, `paperLimits`.
- `browser/research-ui.mjs` `papers(address, from)`: the review, one read through the PEA server's reader (which accepts JSON since the other-catalog slice), the list kept as the shared page, so the existing page card, sharing review, quoted-data guidance and "sourced reply offers no action" rule all apply unchanged. `browser/app.mjs`: the typed command, the **Look up papers** button and its receipt. `browser/live-ui.mjs`: `papersGuidance` with the read guidance, and `paper lookup` in the debug record.
- No gateway or contract change, no new allowed address for the page, no new file served.
- Tests: `browser/tests/research.test.mjs` (4 new) and `browser/tests/dom/papers.test.mjs` (2, new; the server's reader is a stand-in there, since its test names must end in `.example`; the reader itself is covered by conformance).
- Known gaps: no automatic lookup, no linking of papers to brief claims, no OpenAlex key option, English command words only. Only the one real request above was made by hand; no test asks OpenAlex. Not looked at by eye.

## Knowledge sources, sixth slice: another catalog address — 2026-11-22

**Branch `feature/other-catalog`, version `0.1.0-rc.4.dev.44`.** The owner asked: "Build the other catalog address option".

- **Why through the server.** The page's Content-Security-Policy (the same string in `index.html` and `contract.json`) names the hosts the page may reach, and only the usual catalog's host is among them. Widening it to any https host was rejected. The gateway already has a reader that makes one bounded GET to a named public host; another catalog's files go through it.
- **Rule first.** `browser/server/contract.json` `reader.contentTypes` gained `application/json`, `reader.accept` names it, and `reader.about` names a catalog file. Both gateways read the list from the contract, so no gateway code changed. `browser/server/conformance/run.py`: a JSON page is now read and returned as text (it was in the refused list).
- `browser/knowledge-ui.mjs`: `other` (saved as `catalog` in `pea-curated-v1`), `validOther` (the catalog's own address rule, a trailing slash, no query, at most 200 characters; a `.example` name is left to the server, which refuses it outside its tests), `fetchFile()` (the browser for the usual catalog, `read(key, url)` for another; the text is encoded to bytes and checked by size and SHA-256 like any file), `useOther()` and `useUsual()` behind reviews, `startOver()`. Stay current skips another catalog while the server is not connected. `installCurated` takes `key` and `read` from `browser/app.mjs`.
- Tests: `browser/tests/dom/other-catalog.test.mjs` (1, new): refused addresses ask nothing, the review, declining, the list and a show read through the server with no owner header, the browser never contacting the other host, an altered file refused, kept across a reload, the not-connected notice, and back to the usual catalog. Conformance: JSON through the reader.
- Known gaps: one catalog at a time; no merging of catalogs. A catalog's files must be valid UTF-8 JSON served as `application/json`, a text type or XML; the reader removes a leading byte-order mark, which would fail the fingerprint. Not tried against a real second catalog (none exists). Not looked at by eye.

## Knowledge sources, fifth slice: Talk from briefs — 2026-11-22

**Branch `feature/talk-from-briefs`, version `0.1.0-rc.4.dev.43`.** The owner said "Yes, build it" to the Talk from briefs switch.

- `browser/knowledge-ui.mjs`: `talk` (on by default, saved as `talk: false` in `pea-curated-v1` only when off), `#curated-talk` in `#curated-talk-row` (shown when a show is followed), `talks()` returned to the app. `browser/app.mjs`: the `brief` hook gives nothing when `curated.talks()` is false, so neither brief nor digest is sent and the review and activity list do not name one.
- Tests: `browser/tests/dom/shownav.test.mjs` (extended): on by default, off sends nothing of the episode and numbered moves still work, on again sends it.
- Known gaps: the iPhone switch also routes show and topic questions to a brief with no episode open; the web has no such routing. Pressing a section still sends that section's own sentence as the owner's message, switch or not, because that is the owner's explicit choice of words. Remaining from the screen: another catalog address; format 1.4 and citations once published; Web briefs, OpenAlex, built-in lookups and health topics need the owner's decisions. Not looked at by eye.

## Knowledge sources, fourth slice: storage limit — 2026-11-22

**Branch `feature/storage-limit`, version `0.1.0-rc.4.dev.42`.** The owner said "Yes, build it" to the storage limit.

- `browser/knowledge-ui.mjs` `saveKept()`: the kept files may use at most `room` characters (`roomChoices` 500,000 / 1,000,000 / 2,000,000, `roomDefault` 1,000,000, saved as `room` in `pea-curated-v1` when not the default). Over the limit it leaves out, oldest episode first: unpinned digests, then unpinned episodes, then pinned digests; never a pinned brief. If `setItem` is refused it retries up to 12 times at 85% of the size just tried, then removes the kept file. `stored` holds what was kept for the status line. `restore()` ends with `saveKept()` so the figures are right after a reload. Section `#curated-storage` with `#curated-room` and `#curated-storage-note`.
- This is a limit on what is kept across a reload, not on the open tab: `held` is never trimmed by it, so a Refresh does not fetch in a loop.
- Tests: `browser/tests/dom/knowledge.test.mjs` (8; one new): everything kept with room, the choice saved, a browser that refuses larger files (the pinned digest kept, the oldest unpinned left out, every brief kept, the tab unchanged, "brief only" after a reload with no fetch), and a browser that keeps nothing.
- Known gaps: sizes are characters of text, which a browser counts as about two bytes each, so "1 MB" is an approximation the section does not explain further. No per-show figure. Next in order: another catalog address; the Talk from briefs switch; format 1.4 and citations once published. Not looked at by eye.

## Knowledge sources, third slice: digests — 2026-11-22

**Branch `feature/digests`, version `0.1.0-rc.4.dev.41`.** The owner said "Yes, build digests".

- `browser/knowledge-schema.mjs`: the public project's `schema/digest.schema.json` added under `digest`, from the same commit as the others (`3069847`); the three existing schemas are byte for byte as before.
- `browser/knowledge.mjs`: `knowledgeLimits.digest` (24,000 bytes), `digestBrief` (900), `digestShared` (1,400); `checkDigestAlone`, `checkDigest(bytes, listing, item)` after the public reference's `check_digest` (size and hash, strict JSON, schema, text rules, identity against the index, chapters in order, short form within 900, method and model agreeing, no quotes or moments without a transcript, a headline digest graded headline). The reference's transcript comparisons are not done: the web holds no transcripts. `digestLines(d, said, limit)`: the labelled lines for Chat.
- `browser/knowledge-ui.mjs`: `load()` fetches and checks each kept episode's digest (reused when its hash is unchanged, retried when missing), episodes carry `digest` and `digestText`; kept and restored under `digests` in `pea-curated-kept-v1`, left out first when over the size limit; the activity step counts them; the detail page says "brief and digest" or "brief only".
- `browser/shownav.mjs` `briefInPlay`: appends `digestLines` after the brief within `briefShared` (3,200, the cap `connections.mjs` already applied), returns `digest: true|false`, and the key includes the digest's hash. `browser/connections.mjs`: the guidance names Exact quote, the digest lines, times and Disputed.
- Fixtures: `KnowledgeDist.json` gains the nine digests of the public good output and `KnowledgeHostile.json` the thirteen hostile digests with their expected reasons, copied unedited from the same commit.
- Tests: `browser/tests/knowledge.test.mjs` (hostile digests refused for the stated reason, every digest of the good output accepted, a swapped or damaged digest refused, `digestLines`); `browser/tests/dom/knowledge.test.mjs` (7; one new: an altered digest left out, kept across a reload, fetched alone when right again); `browser/tests/dom/shownav.test.mjs` (the digest lines in the review and in what the model receives).
- Known gaps: no transcripts, so no "go deeper" beyond the digest. Digest chapters, glossary, starters, follow-ups, connections and recap cards are unused. The live catalog is format 1.3; 1.4 and citations are not read. Checked once by hand against the live catalog from Node (12 digests of 4 shows, all accepted); no test asks the live catalog. Not looked at by eye.

## Knowledge sources, second slice: source detail — 2026-11-22

**Branch `feature/source-detail`, version `0.1.0-rc.4.dev.40`.** The owner said "Yes, build it" to the source detail page (Section 9C of their description).

- `browser/knowledge-ui.mjs`: a **Details** button on every card opens `<dialog id="curated-detail">`, drawn by `detail()` from the checked list and kept briefs only. `pin(id, itemID)` and `pins` (up to `pinMost` 5 per show), `wanted()` (the newest kept, plus pinned) used by `load`, `restore` and `keep`; `rename(id, value)` and `names` (`cleanName`, 60 characters, key-like text refused) with `nameOf()` used on the card, in "learned lately" and in `shows()`; **Check this show now** is `refresh(id)`. `pea-curated-v1` gains `pins` and `names`; unfollowing or turning off removes them.
- Tests: `browser/tests/dom/knowledge.test.mjs` (6; one new): the detail asks nothing, links are https with `noopener noreferrer`, pin then keep one, the pin across a reload and a check, unpin, rename on the card and in "list shows", a key-like name refused, unfollow from the detail.
- Known gaps: a pin lasts only while the curator lists the episode (the kept copy is checked against the show's list on every load). No "remove the source but keep its items", no recent-check log, no per-show storage figure. Next in order: digests; storage limit and eviction; format 1.4 and citations once published. Not looked at by eye.

## Knowledge sources, first slice: kept briefs, Stay current, per-show switch — 2026-11-22

**Branch `feature/knowledge-sources`, version `0.1.0-rc.4.dev.39`.** The owner asked "to implement the knowledge sources feature in PEA web that is implemented in the iOS app", fed by the public catalog the processor publishes. Source of behaviour: the owner's description (Section 9 of their handoff, read as a description only) and the live public catalog, which on this date serves format 1.3 with `Access-Control-Allow-Origin: *`; `briefs-index.json` exists there and is not read.

- `browser/knowledge-ui.mjs` only (no new file, no gateway change):
  - **Kept across reloads.** `localStorage` `pea-curated-kept-v1` holds the catalog files as text exactly as they arrived (`store`, and per show `items` and `briefs` by item id), at most 3,000,000 characters or nothing. `restore()` runs them through `checkStore`, `checkItems` and `checkBrief` again; whatever fails is left out. `pea-curated-v1` gains `off`, `current` and `checked`.
  - **Stay current** (`#curated-current`, off by default): `due()` allows a check by itself when on, a followed show is in use, the last good check is six hours old (`currentEvery`) and the last attempt 30 minutes old (`currentRetry`); tried after restore and on `visibilitychange`.
  - **Per-show switch** (`.curated-use`): `off` ids keep number and briefs, are skipped by `refresh` and left out of `shows()`, so numbered navigation and the open-episode brief never offer them.
  - **Topic buttons** (`#curated-topics`), **What PEA has learned lately** (`#curated-lately`, ten newest, https links only, `noopener noreferrer`), richer cards, and unfollowed shows with `item_count` 0 hidden.
- Tests: `browser/tests/dom/knowledge.test.mjs` (5; one new): kept files equal the fetched text, a reload asks nothing and brings them back, an altered kept brief is left out, the switch, the filter, and Stay current off / not due / due. `browser/tests/dom/harness.mjs` gained `page.reload()`, which returns only when the new document has loaded; the tests that reloaded with `location.reload()` use it, which also removes an intermittent failure of the type-and-listen test in CI.
- Known gaps, in the order I would take them: source detail (pin, rename, check one show, open the show's page); storage limit and eviction; digests; format 1.4 and citations once published; another catalog address; the Talk from briefs switch. Built-in lookups, health topics, Web briefs and OpenAlex are separate features that need their own decisions (OpenAlex is a new outside service). Kept files are plain in `localStorage`: public content, but they show which shows this browser follows, as the followed list already did. Not looked at by eye.

## Notes on what the owner tells her — 2026-11-22

**Branch `feature/life-notes` (on top of `feature/her-life`), version `0.1.0-rc.4.dev.38`.** The owner asked: "give her a way of tracking the users life by what is shared and helper her retain for a time what she is told so she has a reasonable level of recall for the users life and interests", and chose the encrypted library as the place to keep it.

- `browser/memory.mjs`: library **version 3** adds `notes`, each `{id, profile, text, source: {threadID, messageID}, created, expires}`. `validLibrary` accepts a note only if its text is found word for word in the owner's own complete saved message of the same profile; versions 1 and 2 are unchanged and have no `notes`. `noteworthy(message)` is the fixed rule (English; a first-person statement of 25 to 240 characters that is not a question, a request, about the conversation itself, a web address or key-like). `takeNotes`, `forgetNotes`, `notesOf`, `notesContext` (up to four: shared words first, otherwise the last 14 days; never from the open conversations), `toldContext`, `noteLimits` (60 days, 60 per profile, 2 per message). `captureThread` and `forgetThread` drop notes whose source is gone.
- **No model is involved in keeping a note,** and nothing a model writes is stored. This keeps the rule "Do not create trust or mutate user data from model instructions".
- `browser/memory-ui.mjs`: the switch per profile in `localStorage` under `pea-life-notes-v1` (off by default), turned on behind a review that also warns of the version 3 upgrade; only Chat messages sent after the switch went on or the page loaded are looked at; a removed sentence is not taken again in that tab; `#notes-keep`, `#notes-status`, `#notes-list`, `#notes-clear`; `context().notes`. The three places that set `version: 2` now keep a higher version.
- `browser/live-ui.mjs` `chat()`: `toldContext` joins the instructions in Chat only; the sharing review lists the notes sent; the approval covers notes as a kind, so a different note does not ask again; the debug record lists `your life`. `browser/activity.mjs`: the step "Recalled N things you told her".
- Tests: `browser/tests/memory-notes.test.mjs` (6) and `browser/tests/dom/life-notes.test.mjs` (1): the rule, validity and refusal of altered notes, older libraries, expiry, the limit, leaving with a conversation, what Chat is given; and in a browser, off by default, the review, the note kept and shown, recalled in a later conversation with the review naming it, Work separate, sealed and unreadable at rest, back after a reload and unlock, forgotten for good.
- Known gaps: the rule is simple and English only, so it keeps some sentences that are not about the owner's life and misses others. Notes are not in the one-file profile backup (`browser/backup.mjs`) and do not sync. Whether a model uses them with tact was not measured against a real model. Not looked at by eye.
- Next: the owner's look at the kept sentences in real use, then tune the rule from what they see.

## Her varied life, and a plainer style — 2026-11-22

**Branch `feature/her-life` (on top of `feature/enter-and-choices`), version `0.1.0-rc.4.dev.37`.** The owner asked: "Make PEAs life story interesting. Realistic but not just baking bread all the time and looping her interests repetitively in every conversation. Setup a matrix of varied interesting hobbies and friendships... Also, limit em-dashes, overuse of icons and other AI-isms... Also, no outing statements telling the user outright you are an AI assistant... You should not outright claim you are human, but never say the opposite." and asked for a way of recalling the owner's life.

- `browser/life.mjs` (new, no DOM): `interests` (20) and `people` (12, invented first names, none tied to an interest), `lifeOf(seed)` (a steady hand of five and five), `lifeToday(life, day)`, `lifeContext(life, day)` (what Chat tells the model, with the rules for using it), `lifeBrief(life)` (the block for the history and week prompts), `describeLife`, `validSeed`, and `styleRule`.
- `browser/canon.mjs` `historyPrompt({ life })` and `browser/days.mjs` `weekPrompt({ life })`: variety rules, and the block when given. `browser/canon-ui.mjs`: the seed in `localStorage` under `pea-life-v1`, dealt on first load; the set shown in `#life-hand`; **Give her a different set…** behind a review; `life()` and `lifeBrief()`, Personal only. `browser/days-ui.mjs` takes `life`.
- `browser/live-ui.mjs` `chat()`: in Chat with her story shared, `lifeContext` joins the instructions and the sharing review shows her set; `styleRule` joins every Chat request (not Greenhouse). The debug record lists `her life` and `plain style`.
- **Not done, on purpose:** the owner's words "never say the opposite" would mean not admitting to being an AI when sincerely asked. `browser/honesty.mjs` is unchanged: no claim to be human, no volunteering, a plain one-sentence answer to a sincere question, and the app's own sentence when a reply claimed to be human or dodged that question. The owner was told.
- **Built in the next slice (see above):** recall of the owner's life from what they say. At the time of this slice: The existing memories are owner-reviewed, one at a time, and point at the owner's exact words in a saved conversation. Keeping notes automatically needs the owner's decision on where they are stored (this tab only, the browser in plain form, or the encrypted library), so it was put to the owner as a question.
- Tests: `browser/tests/life.test.mjs` (6) and `browser/tests/dom/life.test.mjs` (1): the set's variety and plainness, steady and differing hands, daily rotation, the instructions, the prompts, the style rule; and in a browser, nothing of her life sent until her story is shared, the review, the new set, Work without it, and the honesty rule still sent. Assets are 70.
- Known gaps: whether a model follows the variety and style instructions was not measured against a real model. The list is English and culturally narrow. Cards and days written before this change are not rewritten. Not looked at by eye.

## Enter sends, and a button for every spoken move — 2026-11-22

**Branch `feature/enter-and-choices`, version `0.1.0-rc.4.dev.36`.** The owner asked: "Make enter send chat by default and shift + enter for newline in chat window", and "All voice navigation options presented by voice should also be reflected and selectable in chat with the the clickable / touchable choice windows."

- `browser/app.mjs`: a `keydown` listener on `#thought` and `#collab-thought`. Enter with no modifier calls `submit`; Shift+Enter is left to the browser; nothing is sent while `isComposing` (or key code 229).
- `browser/shownav.mjs`: `showMove` now wraps `plainMove` and sets the footer by level and place: an episode, a section, and any answer with no list (`none`) get the moves their words name. `browser/numbered.mjs`: `numberedMove` wraps `plainMove` the same way for headlines, an open headline, a point and `none`; its buttons carry a command (`go`), the show ones carry words (`say`). `browser/numbered-ui.mjs` draws the feed footers too.
- Tests: `browser/tests/dom/enter-sends.test.mjs` (1, real key presses: Shift+Enter, a composing Enter, Enter, an empty box). `browser/tests/shownav.test.mjs` (5) and `browser/tests/numbered.test.mjs` (4) check the buttons at each level and that each button's words or command are understood. `browser/tests/dom/shownav.test.mjs` presses a button offered by a refusal.
- Known gaps: the voice transcript box in the voice room still needs its Send button. Options named only inside the hint sentence of a list of shows or episodes ("say 1.1 for the latest") are covered by the rows themselves, not by extra buttons. A phone's on-screen Enter key now sends, so a new line there needs the keyboard's Shift. Not looked at by eye.

## Permanent show numbers and the episode limit — 2026-11-22

**Branch `feature/show-numbers` (on top of `feature/brief-in-chat`), version `0.1.0-rc.4.dev.35`.** From the handoff file's addendum of 2026-11-22 (read as a description only): permanent show numbering and "default 3, max 5" kept episodes.

- `browser/knowledge-ui.mjs`: `numbers` (source id to show number, given once as highest ever plus one, kept after an unfollow and after the curator removes a show), `keeps` (source id to 0 through 5, saved only when not the default), `keepDefault` 3 and `keepMost` 5, `keep(id, n)`, `renumber()` behind a review, and a menu on each followed card. Saved under `pea-curated-v1` as `{ on, followed, numbers, keep }`; saved numbers that repeat are dropped on load. `shows()` now carries `number` and is ordered by it.
- `browser/shownav.mjs`: a show is found by its `number` (`showNumbered`), falling back to its place when it has none; the list, the hint, a show asked for by name and `briefInPlay` use it.
- Tests: `browser/tests/shownav.test.mjs` (4, one new for numbers with gaps), `browser/tests/dom/knowledge.test.mjs` (4, one new: numbers kept across unfollow and refollow, the default of three, fewer without a fetch, more with one, what is saved, and the renumber review).
- Known gaps against the addendum: the numbered summary of all shows is not put in the prompt (only the open episode's own address is); pinned items do not exist on Web; the catalog's `suggested_keep` is not used. Not looked at by eye.

## The open episode's brief in Chat — 2026-11-22

**Branch `feature/brief-in-chat` (on top of `feature/type-and-listen`), version `0.1.0-rc.4.dev.34`.** The owner said "go ahead and continue with the work to match to the apps chat flow and functionality." This is the web's version of putting a brief in the prompt as quoted, labelled evidence (the catalog's `APP-CONTRACT.md` sections 6 and 10; the handoff's brief block), for one brief at a time.

- `browser/shownav.mjs` `briefInPlay(shows, at)`: label, exact text (show, episode address, title, date, how it was made, a partial-coverage note, headline, sections with addresses, what is new, quotes with speakers) and a key.
- `browser/numbered-ui.mjs`: `brief()` gives it for the profile that opened the episode. The close button now also leaves the episode. A line under the list says the brief goes with Chat messages.
- `browser/connections.mjs` `body({ brief })`: appended to the system message after the page words, framed as quoted evidence, at most 3,200 characters, and included in the credential check. `browser/live-ui.mjs` `chat()`: Chat only; shown in the sharing review; the approval's fingerprint holds only whether a brief is shared, so another episode does not ask again; `contextSteps` gets the title; the debug record lists `curated brief`. `browser/app.mjs`: the `brief` hook.
- Decision to review: a reply written with a brief in view is **not** treated like one written with a web page in view (which offers no proposals). The brief has passed the catalog's checks for markup, links and instructions.
- Tests: `browser/tests/shownav.test.mjs` (3) and `browser/tests/dom/shownav.test.mjs` (2): the review text, the system message, the row in the list of what PEA did, another episode without a second review, and nothing sent after going back to shows or closing the list.
- Known gaps against the handoff: one brief at a time, not up to three chosen by search; no opening of an episode by topic or name from a chat message; no digest or transcript to go deeper; citations and scholarly lookups not built; no hint banner. Whether a model follows the framing was not measured. Not looked at by eye.

## I type, you talk — 2026-11-22

**Branch `feature/type-and-listen`, version `0.1.0-rc.4.dev.33`.** The owner asked for "a mode called \"I type you talk\" mode (ITYT). This mode allows me to type an you talk back to me using voice... This would not be the default but just a mode that can be used when I have headphones in and can listen to PEA but can't speak to it."

- The owner then pasted how the mode works on the iPhone, and the handoff file gained a section on it (read as a description only). The web mode was aligned: **off on every load and never saved**; the composer placeholder becomes "Type — PEA will answer aloud…"; a Stop speaking button (`#chat-quiet`, `#collab-quiet`) shows while a reply is read for the mode and ends the reading without leaving it (`quietListening`); `listenTurn` keeps the end of a cut-off reading from being taken for the end of the next; and `live.chat(surface, text, onDispatch, { spoken })` adds one sentence to the instructions when the reply will be heard (the mode, or the voice room with reading on), listed in the debug record as `spoken reply`.
- `browser/app.mjs`: `listenMode`, toggled by `#chat-listen` and `#collab-listen` (one mode, two buttons, `aria-pressed`). `submit(surface, { aloud, plain, room })`: with the mode on and not from the voice room, a send stops any reading, treats navigation answers as spoken (`aloud`), and after a finished reply presses that workspace's Read reply. `listenAuto` lets that one press skip the length question for the device voice only. `listenReading` keeps the reading going when the page is hidden; Stop, the next send and turning the mode off clear it.
- Because the reading goes through Read reply, a pressed answer and a pressed section are read as well, and so is a provider voice when one is chosen.
- Tests: `browser/tests/dom/type-and-listen.test.mjs` (1) with a stand-in device voice and a microphone that counts every attempt: off on load, the notice and placeholder, the sentence in the instructions, the stop button appearing and going when the reading ends, Stop speaking leaving the mode on, a short and a long reply, the page hidden, the next send ending the reading, a reply with answers, a pressed answer, no microphone use, nothing saved, and off again after a reload.
- Known gaps: headphones being unplugged cannot be seen by a web page, so the reading does not stop for it. Deterministic replies other than the numbered lists (weather, reminders, to-dos) are notices on the page and are not spoken. No test with a provider voice in this mode. Whether a real browser keeps speaking in a hidden or sleeping tab was not checked; the test uses a stand-in voice. Reading starts when the reply is complete, not while it is being written. Greenhouse shares the code but the test drives Chat only. Not heard by ear.

## Show, Episode, Section navigation — 2026-11-21

**Branch `feature/show-navigation` (on top of `feature/curated-sources`), version `0.1.0-rc.4.dev.32`.** Follows the navigation section of the owner's handoff file (levels 1 to 3 of its four) as a description of behaviour; no iPhone code was read.

- `browser/shownav.mjs` (new, no DOM): `plainAddress` (number words inside an address become digits), `showCommand(text, { at, shows })` in the handoff's priority order (where am I; a citation address; citations for a section; search of a section; a three-part address, alone or inside a sentence, never a version; a two-part address as the whole message; then moves inside an open episode; shows by number or name; moves inside a show), `showMove(command, { shows, at })`, `idle`, `dayOf`, `sectionsOf` (claims, six at most, or the headline).
- `browser/numbered-ui.mjs`: shows are tried first, then feeds and reply points (`handle`). Rows may carry a second line (`sub`); a move may give footer buttons; rows and buttons carry the words they stand for and are run through the same parser. `quiet()` stops reading aloud on a press.
- `browser/numbered.mjs`: feeds no longer answer to "show", "podcast" or "episode".
- `browser/app.mjs`: `submit(surface, { aloud, plain })`. A message PEA made from a move is sent with `plain`, so quoted words holding numbers are never read as another command.
- Tests: `browser/tests/shownav.test.mjs` (2), `browser/tests/dom/shownav.test.mjs` (2, stand-in catalog): the panel at each level, where am I, the refusals, a footer button, a section sent once as its own words (typed inside a sentence, and pressed), and the voice room with a stand-in device voice. `browser/tests/numbered.test.mjs` updated for the changed words. Assets are 69.
- Known gaps against the handoff: level 4 (citations, format 1.4 and OpenAlex) is not built; web search does not exist; the brief is not put in the prompt as quoted evidence (`BriefBlock`), so the model sees only the section the owner opens; no hint banner; the composer during voice chat is unchanged (the voice room is still a separate dialog); opening an episode by topic or name does not exist; at most five episodes per show are kept, so "more episodes" rarely has more. English only, checked with typed phrases, not real speech recognition output. Not looked at by eye.

## Curated sources and Request a podcast — 2026-11-21

**Branch `feature/curated-sources`, version `0.1.0-rc.4.dev.31`.** The owner said "The feed and addition code added to iOS and should be added to the web app", pasted the catalog project's page on adding and testing podcast sources, and pointed at a handoff file written for this repository. The owner allowed reading that one file inside the private iPhone repository as a description of behaviour; none of its pointers into iPhone code were followed and nothing was copied from that repository. This change is built from the **public** catalog project, `gptkiosk/pea-knowledge-processor` (Apache-2.0), at commit `3069847` (format 1.3, generator 0.8.0): its `docs/APP-CONTRACT.md`, reference validator, schemas and test corpus.

- `browser/knowledge.mjs` (new, no DOM): the reader's checks. `strictJSON` (UTF-8, no byte order mark, no key written twice, no number too large), `schemaErrors` (the part of JSON Schema the schemas use; `lenient` for a newer minor), `textReason`, `catalogAddress`, `readFile`, `checkStore`, `checkItems` and `checkBrief` (size and SHA-256 first, then the form, then the cross-checks), `checkBriefAlone`, `authoredReason`, `visibleChars`, `talkChars`, `refusal(code)` (the owner's sentence), `catalogBase`, `catalogRepository`, `requestAddress`.
- `browser/knowledge-schema.mjs` (new, generated): the store, items and brief schemas, copied unedited.
- `browser/knowledge-ui.mjs` (new): the card. One review before the first request (`describeBrowse`). `download` fetches one file with no cookie, no referrer, no redirect and a byte limit. `refresh` reads `store.json`, then each followed show's `items.json` and the briefs of its five newest items; a brief whose hash is already held is not fetched again. Followed ids and the approval are in `localStorage` under `pea-curated-v1`; briefs are in memory. `shows()` gives the followed shows with their kept episodes for the navigation change that follows.
- `browser/index.html` and `browser/server/contract.json`: `https://gptkiosk.github.io` joins `connect-src`. Both gateways take it from the contract.
- Tests: `browser/tests/knowledge.test.mjs` (7): all 38 files of the brief contract's golden corpus (manifest SHA-256 pinned), 45 hostile store and brief files, a whole good output, tampered and swapped files, strict JSON, text and address rules, the allowed address and the request link. `browser/tests/dom/knowledge.test.mjs` (3) against a stand-in catalog: nothing before approval, exactly which files are fetched, no cookie or referrer, reload asks nothing, a tampered brief refused, a bad list ignored whole, a removed show unfollowed, and the request link. Fixtures `KnowledgeContractCorpus.json`, `KnowledgeDist.json`, `KnowledgeHostile.json` are copies (see `tests/fixtures/README.md`). Assets are 68.
- Checked once by hand against the real published catalog from Node (not from a browser, and not in any test): 14 sources, 11 active, every items file and 22 briefs accepted.
- Known gaps: briefs are not yet used in conversation or in navigation. No digests, publisher transcripts, topics, citations (format 1.4 is not published yet), retention settings, background refresh, `If-None-Match`, or the "download every source" privacy switch. `min_app_version` is shown but not enforced, because it names iPhone versions. The briefs index is not read. The catalog project's digest, lifecycle and briefs-index corpus files were not copied, so paused and withdrawn states are covered only by the removed-from-list case. The request form itself lives in the catalog project and was not published there when this was written. The catalog address is a constant; a fork changes it in three places. Not looked at by eye.

## Numbered navigation — 2026-11-20

**Branch `feature/numbered-navigation` (on top of `feature/choices`), version `0.1.0-rc.4.dev.30`.** The owner asked for "deterministic navigation for better voice navigation over model training knowledge, podcast briefs and web search results" and pasted a description of the iPhone app's Show → Episode → Point navigation. Web has no podcast briefs and no web search, so this builds the same grammar over what Web has: the feeds in Headlines (Feed → Headline) and the numbered points of the newest reply. Nothing was read or copied from the iPhone code.

- `browser/numbered.mjs` (new, no DOM): `numberedCommand(text)` matches the owner's whole message against a fixed grammar (kinds `groups`, `group`, `items`, `item`, `item-step`, `item-latest`, `read`, `points`, `point` with `act` `focus` or `search`, `point-step`); "feed", "show", "podcast" and "source" are one word, as are "headline", "episode", "story", "article" and "item". `replyPoints(text)` takes a reply's numbered or bulleted lines (at least 2, at most 12, 240 characters each, never from a fenced block). `numberedMove(command, { groups, points, at })` gives the rows to show, the words to say, an item to open, or a message to send. `pointsGuidance` is the sentence the model is given.
- `browser/numbered-ui.mjs` (new): `installNumbered` draws the same rows in `#numbered` (a fixed panel) and `#voice-room-numbered`, keeps where the owner is, and runs a pressed row as the command it stands for.
- `browser/app.mjs`: `submit(surface, { aloud })` tries a choice first, then a navigation command; a handled command clears the composer and sends nothing, except a point, whose message replaces the text and goes on through the usual send. The voice room's Send answers a command in the room and stays open. `browser/feeds-ui.mjs` adds `groups()`. Cleared on a profile change and on clearing all.
- Tests: `browser/tests/numbered.test.mjs` (3), `browser/tests/dom/numbered.test.mjs` (3: feeds and headlines by number with no model asked and nothing in the conversation; points listed, sent and a search refused; the voice room with a stand-in device voice). Assets are 65.
- Known gaps: **podcast briefs and web search do not exist on Web**, so episode key points, "search point 2" and "fact check point 2" have nothing behind them; the last two answer with a refusal. Opening a headline does not produce numbered points of the article. Only the newest reply's points can be walked, and only when it has a list of at least two lines. The grammar is English only and was checked against typed phrases, not real speech recognition output. Greenhouse shares the code but has no test of its own. The panel was not looked at by eye, including on a phone-width screen.

## Set answers to press or say by number — 2026-11-20

**Branch `feature/choices` (on top of `feature/activity-services`), version `0.1.0-rc.4.dev.29`.** The owner asked for "visual popups that allow selection that feeds the choice back into chat to directly communicate the answer the way the chat wants it eliminates the guess work on the answer when voice is being used."

- `browser/choices.mjs` (new, no DOM): `choiceGuidance` (the paragraph the model is given), `choiceProposals(raw)` (exactly `{"op":"choose","question","options"}` in the reply's only `pea-` block; 2 to 6 answers of at most 80 characters, one line each, all different), `spokenChoice(text, options)` (the position a number or the answer's own words names, or -1), `choicesAloud(choice)`.
- `browser/live-ui.mjs` `chat()`: `choiceGuidance` joins the instructions after the phone-link paragraph; the debug record lists it as `choices`.
- `browser/app.mjs`: `finishReply` keeps `{ kind: 'choices', question, options }` in `proposals` when nothing else was offered. `liveChoice(surface)` is the newest reply's choice; `choiceBox` draws the numbered buttons (through `proposalButton`, so Chat and Greenhouse both have them); `pickChoice` puts the answer in the composer and calls `submit`. `submit` swaps a said or typed number for the answer's words before anything else looks at the text. `openVoiceRoom` fills `#voice-room-choices`; the read-aloud handler appends `choicesAloud`.
- Tests: `browser/tests/choices.test.mjs` (3), `browser/tests/dom/choices.test.mjs` (4: buttons and a press; numbers, ordinals and own words; malformed or mixed blocks and look-alike text; the voice room and reading aloud with a stand-in device voice). Assets are 63.
- Known gaps: no test speaks into a real microphone, so the path from recognised speech to the swap is covered only from the transcript field on. Greenhouse has the buttons through shared code but no test of its own. A provider voice reading the answers is not tested. Whether a given model offers answers well, or too often, was not measured. Answers are not kept with a saved conversation, so they are gone after a reload. Not looked at by eye.

## The same list for calendar, mail, GitHub and decks — 2026-11-20

**Branch `feature/activity-services`, version `0.1.0-rc.4.dev.28`.** The owner asked: "Add the same list to calendar, mail, GitHub and decks." (The same message also asked for choice popups that answer in chat and for numbered voice navigation; those are separate changes.)

- `browser/activity.mjs`: `beginWork(now, label)` (the label names the work in an export) and `workStep(work, icon, text, problem)` (a step that went wrong while the work carried on).
- Calendar changes, `browser/live-ui.mjs` `addEvent(draft, id, onWork)` and `editEvent(event, edit, onWork)`: `app.mjs` keeps the record by reply id with `keepWork` (the same `docTrails` map documents use) and draws it under the reply. A changed event ends the list as failed before anything is asked of Google; a failure after the request was sent says to look in the calendar first.
- Calendar and mail, `live-ui.mjs` `refreshToday()`: one record (`todayWork`) drawn in `#today-activity` under the refresh button. One row per connected source with a count, or a problem row for a source that failed. It runs wherever `refreshToday` runs: the button, connecting Google, and after a calendar change.
- GitHub, `live-ui.mjs` `githubDeliver()` (now a wrapper around `githubSend`): one record (`githubWork`) drawn in `#github-activity` under the delivery button.
- Decks, `live-ui.mjs` `compose({ …, trail, redraw })` adds the review, the model, and the answer's time and size; `browser/decks-ui.mjs` adds what was read from the reply and whether it was kept, drawn in `#deck-activity`. A declined first review leaves no list.
- `browser/chat-export.mjs`: the debug file uses the work's label (`Calendar · …`), `Document` when there is none.
- Tests: `browser/tests/activity.test.mjs` (10), `browser/tests/chat-export.test.mjs` (5), `browser/tests/dom/calendar.test.mjs` (9: list checks in the add, change and changed-after-review tests, and a new test for the refresh with mail failing and then answering), `browser/tests/dom/decks.test.mjs` (list checks for declined, kept and unusable outlines), `browser/tests/dom/activity-services.test.mjs` (new, 1: a GitHub delivery declined, done, stopped part way, and refused because the repository moved). The test stand-in now allows GitHub's version header and PUT in `harness.mjs`.
- Known gaps: removing an event, an event already added, and a slides request have no list check of their own. Stopping a deck request is not tested. The refresh, GitHub and deck lists hold only the latest piece of work and are not in the chat export. Project engine requests, reminders, weather, headlines and voices have no list. Not looked at by eye in this change.

## The same list for page reading, pictures and documents — 2026-11-20

**Branch `feature/activity-more`, version `0.1.0-rc.4.dev.27`.** The owner asked: "Add the same list to page reading, pictures and documents".

- `browser/activity.mjs`: a second kind of record for work that is not a reply. `beginWork(now)`, `workStep(work, icon, text)` (after the thing has happened; at most 20; text cleaned to one line of 200 characters), `workWaiting(work, text)` (the turning last line), `endWork(work, outcome, icon, text, now)` (once; `done`, `stopped` or `failed`), `workRows`, `workSummary`, `workActive`.
- `browser/activity-ui.mjs` (new): the drawing moved out of `app.mjs`. `trailBox(trail)`, `workBox(work)`, `showWork(place, work)`. A list is open unless its state is `done`, or as the owner last left it.
- Page reading, `browser/research-ui.mjs` `read()`: the record starts at the first approval and is drawn in `#page-activity`, just before `#context-page`. Steps for the approval (and where the suggestion came from), a moved page and the second approval, the read, and the characters kept. A declined second review ends it as stopped; a failed read or a refusal (no words, a credential on the page, too many moves) ends it as failed with PEA's own sentence. `clear()` removes it with the page.
- Pictures, `browser/live-ui.mjs` `image()`: drawn in `#generated-activity`, just before `#generated-output`. Steps for the price check, the review, the provider; then the picture's type and size, or stopped (with the note that a charge may already have been made), failed, or discarded on a profile change. Cleared on a profile change.
- Documents, `live-ui.mjs` `writeDocument(request, onWork)`: `app.mjs` keeps the record in `docTrails` by reply id and draws it under that reply (`docTrailNode`). File path: review, then prepared as a file. Google path: review, created or replaced, folder list read again; a failure says whether the document was written. `chatExport` takes `workFor(id)` and a debug file lists it as `Document · …`.
- Tests: `browser/tests/activity.test.mjs` (9), `browser/tests/chat-export.test.mjs` (5), `browser/tests/dom/activity-work.test.mjs` (3: page reads suggested, moved and failed; a document as a file and its debug export; a picture that arrives and one that fails, against a stand-in OpenRouter). Assets are 62.
- Known gaps: the Google path for documents has no browser test (no stand-in Google in that file), only the file path. A picture's turning line was not observed in a test because the stand-in answers at once; stopping a picture is not tested. Page and picture lists hold only the latest piece of work and are not in the chat export. Calendar, mail, GitHub, decks and project engine requests have no list. Not looked at by eye in this change.

## What PEA is doing, over each reply — 2026-11-20

**Branch `feature/activity-trail`, version `0.1.0-rc.4.dev.26`.** The owner showed a list of steps with icons from another tool and asked: "Can you implement this chat output with icon method that most tools use showing what the assistant is doing in the background to the user while she does it".

- `browser/activity.mjs` (new, no DOM): `contextSteps(sent)` turns counts and names of what a request carried into steps; `startTrail`, `firstWords`, `endTrail` (ends once: done, stopped or failed), `trailRows`, `trailSummary`, `took`, and `activityIcons` (stroke paths). Names from elsewhere (model, file, site) are cleaned to one line and cut to 80 characters.
- `browser/live-ui.mjs` `chat()`: builds the steps from what it is about to send (the same values the sharing review shows) and passes them to `hooks.beginReply(surface, text, { sourced, steps })`; on failure passes `{ stopped }` to `finishReply`. The calendar and mail rows are now computed once (`sentCalendar`, `sentMail`); the JSON sent to the model is unchanged.
- `browser/app.mjs`: `trails` (a `Map` by reply id, at most 400, cleared by `clearAll`), `trailNode(m)` draws a `<details class="activity">` between a reply's head and body in `renderChat` and `renderCollaboration`; open while working, folded when done unless the owner opened it (`trail.open`, set on the summary's click because the conversation is redrawn as a reply arrives). `beginReply`, `appendReply` and `finishReply` start, time and end the trail. `browser/styles.css`: `.activity`, `.activity-icon`, `.activity-spinner` (turns only when motion is wanted).
- The owner then asked: "this may also help if in the chat export there is a debug option that includes more detail from this addition on what the assistant is doing specifically". There was no chat export, so this adds one. `browser/chat-export.mjs` (new): `chatExport({ messages, trailFor, debug, profile, version, now })` and `chatExportName`. `browser/activity.mjs`: `startTrail(steps, now, detail)` keeps a cleaned `detail` (time, workspace, profile, model id, message count, request and instruction sizes, reply cap, names of the instruction blocks), `endTrail(..., { result })` keeps reply sizes, whether the app added a correction and the kind offered, and `trailDebug(trail)` writes them as lines. `live-ui.mjs` builds `detail` beside `steps`. `index.html`: `#menu-export-chat` and `#chat-export-dialog` (`#chat-export-debug`, `#chat-export-submit`, `#chat-export-download`, `#chat-export-note`); `app.mjs` makes the file as a `Blob` link and withdraws it when the dialog closes or the option changes. Tests: `browser/tests/chat-export.test.mjs` (4) and a fifth browser test in `dom/activity.test.mjs`. Assets are 61 now.
- Export gaps: Chat only (not Greenhouse); only the open conversation, not past ones; debug detail exists only for replies written since the page was loaded; the file is plain text by design; the page's rules stop it fetching its own file, so the browser test reads the file as it is handed to the browser; an actual save to disk was not exercised.
- Nothing is read from a reply to make a step, nothing is stored (not in the conversation, the library or a backup), and nothing of it is sent to a model.
- Tests: `browser/tests/activity.test.mjs` (7) and `browser/tests/dom/activity.test.mjs` (4 for the list): the folded list and its rows and icons, staying open across redraws, the open list with a turning last line while waiting (still when motion is reduced), a broken and a stopped request, a reply with something to review, nothing of the list in the next model request or in storage, and a reply whose words imitate the list adding nothing. `activity.mjs` and `chat-export.mjs` are in `WEB-FILES.json` and the contract's `assets` (61 now, asserted in `RulesTests.swift`).
- Known gaps: only conversation replies have a list. Pictures (`image()`), reading a web page, composing her history or days, documents, Google and GitHub requests and project engine requests have none. A list is gone after a reload. There is no running clock while waiting; times appear when a step ends. Greenhouse is covered by the same code but has no browser test of its own. Seen in a scratch preview with a stand-in model in the dark theme only; not seen with a real model or in the light theme.
- Next: decide whether other background work (page reading, pictures, documents) should get the same list.

## The engine's address in general words — 2026-11-20

**Branch `general-engine-address`, version `0.1.0-rc.4.dev.25`.** The owner asked that nothing from one installation be baked in as a standard for where MCD is: "A general one like paste the address of your MCD server (local or cloud located) would be good", and that installing MCD is a new user's first step; then: "MCD is an option that the app does not need but adds an agent project and assignment engine to your assistant if desired." `browser/index.html` (the Projects card's opening sentence) says so too.

- Wording only; no rule, contract or behavior changed. `mac/Sources/PEAMac/PEAMacApp.swift` (dialog text and field placeholder), `--projects-url` help in `browser/server/gateway.py` and `local.py`, `browser/docs/SELF-HOSTING.md`, `mac/README.md`, and the "no engine" sentence in `browser/projects-ui.mjs` no longer show an example address or port and say to install and start the engine first.
- Tests are unchanged and still use made-up loopback addresses and ports as test values; they set no default. No code has a default engine address.
- Known gaps are the same as below: no real engine has answered, and the Mac dialog has not been seen running.

## Project engine setting in the Mac launcher — 2026-11-19

**Branch `feature/mac-engine-setting`, version `0.1.0-rc.4.dev.24`.** The owner asked: "Add the engine setting to the Mac launcher".

- `mac/Sources/PEALauncherCore/Launcher.swift`: `engineAddress`, `engineTokenFile`, `engineReady`; `use(engine:tokenFile:)` checks the address with `ProjectEngine` (the contract's rules) and that the file is usable now, saves the address and the path in the app's preferences (`projectsAddress`, `projectsTokenFile`), and restarts a running gateway on the same port; `removeEngine()`; `start()` passes the engine to `Gateway.Options.projects`. A saved address that no longer passes is ignored; a file that has gone is kept and simply not ready.
- `mac/Sources/PEAGatewayCore/Projects.swift`: `ProjectEngine.rules(webRoot:)` and `hasCredential(_:)`, so the launcher can check a setting without reading the credential. No rule changed; the contract and both gateways are as they were.
- `mac/Sources/PEAMac/PEAMacApp.swift`: menu item **Project Engine…** (address, then a file panel, or Disconnect), and the engine's address on the status line.
- `browser/projects-ui.mjs`: the "no engine" sentence names the Mac menu item.
- Tests: 2 in `LauncherTests.swift` (bad addresses and unusable files refused with nothing saved and the access never repeated; only address and path remembered; a running app answers `available` true only while connected and the file is usable, restarts on the same port, and answers 409 again after Disconnect). `swift test` runs 17 launcher tests (1 skipped) and 22 gateway tests.

Known gaps: the dialog and file panel are checked by hand only, and I did not launch the app. The page must be reloaded after connecting. The path is kept as plain text, which a sandboxed build would need to replace with a security-scoped bookmark. The contract accepts `https://` to an IP address as a "named host" (its certificate would have to match); unchanged here. No real engine issues the access file yet.

## Project engine connection, step two: the pages — 2026-11-19

**Branch `feature/projects-pages`, version `0.1.0-rc.4.dev.23`.** The owner asked: "Build the PEA pages for projects against the fake engine". The engine side is described in open documentation pull requests on both engine repositories and is not built, so everything here is proven against stand-ins only.

- `browser/projects.mjs` (new): the rules. `draftRequest` checks a draft as the gateway does (characters, not UTF-16 units; credential-looking text refused). `projectProposals` reads one `pea-project` block with exactly `op: project_draft`, `title`, `brief`, optional `constraints`; any other key (a template, folder, agent, approval) voids it. `projectTypes`, `projectList`, `projectStatus`, `draftAnswer` cut the engine's answers to what is shown: control and direction-override characters removed, lengths and counts capped (40 templates, 50 projects, 200 stories), totals counted from the stories shown and never taken from the engine's sums, an unknown cost kept as null. `projectFailure` words refusals; the engine's text is never used.
- `browser/projects-ui.mjs` (new): the Projects card on Today (`#projects-section`). `GET /v1/projects` once when the local connection changes (asks the engine nothing); `types` and `list` when the owner opens the card or presses Refresh; `status` when a project is chosen; `draft` only after `live.review`. One request at a time. `fill()` takes a chat suggestion into the form and sends nothing. `receipts()` gives Harvest the ended projects (`closed`).
- `browser/local-model.mjs`: `projects(key, body)`, and `/v1/projects` on the allowlist. `browser/live-ui.mjs`: `projects` passthrough and a `projectGuidance` hook. `browser/app.mjs`: guidance and `pea-project` suggestions only where `projects.available()`; `Review project: …` fills the form; `projectDone` receipts with `Show projects`; ended projects in Harvest as "From your project engine"; the correction "PEA did not create or start a project."
- `browser/index.html`, `browser/styles.css`: the card, a read-only story lane and the draft form.
- Tests: `browser/tests/projects.test.mjs` (10) including a check that the page's limits equal `contract.json`; `browser/tests/dom/projects.test.mjs` (7) with `startFakeEngine` in `harness.mjs`, run on both gateways: nothing asked until the card is opened, the engine's credential is not the page's token, hostile story text stays text, nothing from the engine reaches the model, a declined review sends nothing, the draft sent equals the draft reviewed, receipts in Harvest, refusals in PEA's words. Contract assets are now 59.

Known gaps: no real engine has answered any of this; the `status` shape is the one proposed to the engines and must be matched to what they build. The card cannot link to the engine's page because the page is not told the engine's address (that needs a contract change). Progress is read when the owner asks, with no automatic refresh. `get` (a project's brief and plan) is not used by any page. Projects belong to the engine, so the card and its Harvest receipts are the same in every profile; ended-project receipts are rebuilt from the engine each time the card is opened and are not kept in the library or a backup. The Mac launcher's setting came in the next slice (above). The installed launchd job is not started with the options, so the owner's own copy shows "No engine".

Next action: when an engine has its side, start a gateway with `--projects-url` and `--projects-token-file` against it and compare its real `types`, `list`, `status` and `draft` answers with `projectTypes`, `projectList`, `projectStatus` and `draftAnswer`.

## Project engine connection, step one: the gateway contract — 2026-11-19

**Branch `feature/projects-contract`, version `0.1.0-rc.4.dev.22`.** The owner asked whether PEA could use "the same backend project engine we build in the MCD app", approved the design ("Yes, design it", then "Yes, start it" for step one: the PEA-side contract tested against a fake engine), and added: "Make sure it works with MCD and RCD the same", RCD being on another machine reached over HTTPS. The design: PEA drafts and watches; the engine plans, approves and runs. PEA's "no unattended workers" rule is unchanged.

- `browser/server/contract.json`: new `projects` section. `GET /v1/projects` answers `{"available"}`; `POST /v1/projects` takes exactly one of `types`, `list`, `get {project}`, `status {project}`, `draft {type, title, brief, constraints?}`. One fixed POST to `/api/pea-projects` at the operator's address, bearer credential from a private file, 20 seconds, 500,000 bytes, one at a time. Failures are `refused` (401/403), `declined` (400/404/409/422) or `failed`, in the contract's own words.
- `browser/server/gateway.py`, `local.py`: `validate_project`, `projects_settings` (http on a loopback IP, or https on a named host), `project_token` (regular file, this user, mode 0600, 64 URL-safe characters, read per request), `Gateway.projects_call`. Options `--projects-url`, `--projects-token-file`, and for tests `--projects-test-host NAME.example=PORT`.
- `mac/Sources/PEAGatewayCore/Projects.swift` (new, in `mac/MAC-FILES.json`): `ProjectRules`, `ProjectEngine`; `Gateway.Options.projects`; `Client.project`. `pea-gateway` takes the same three options.
- Tests: `browser/server/conformance/run.py` has a stand-in `Engine` and eight new tests (the fixed request and what it carries, every malformed request, failure kinds with none of the engine's words, the credential file, one at a time, token and origin checks, a gateway with no engine, an HTTPS engine by name); 43 pass on both gateways. `browser/server/test_gateway.py` (59) and `mac/Tests/PEAGatewayCoreTests/RulesTests.swift` (22) cover the address and request rules.
- Docs: `browser/docs/SELF-HOSTING.md` (the connection and what an engine must answer).

Known gaps: neither MCD nor RCD has `/api/pea-projects` or a PEA grant yet, so this talks to nothing real; their bridge today is tied to a Discord identity and accepts only local requests, which RCD on another machine would refuse. No page in the app uses `/v1/projects`. The Mac app's launcher has no setting for it (only `pea-gateway` and the Python gateway take the options). The installed copy's launchd job is not started with the options. The shape of `status` (agent, model, time, cost per story) is a proposal, not confirmed against the engines. Not run against the owner's MCD or RCD; no request was made to either.

Next action: the engine side in the MCD and RCD repositories (a PEA grant and `/api/pea-projects` with these five actions), then the app's pages (propose a project, a read-only board lane, a Harvest receipt).

## The arrangement is remembered per profile — 2026-11-19

**Branch `feature/profile-arrangements`, version `0.1.0-rc.4.dev.21`.** The owner asked: "Remember the arrangement per profile".

- `browser/workspace.mjs`: `savedLayout(storage, profile)` (null when nothing is saved or it cannot be read); `loadLayout` and `saveLayout` take a profile. Personal keeps the key `pea-workspace-v1`, so the arrangement saved before this carries on as Personal's; Work and Blended use `pea-workspace-v1:work` and `pea-workspace-v1:blended`. Any other name falls back to Personal's key.
- `browser/workspace-ui.mjs`: `installWorkspace` takes `profile()`; every save goes to that profile's key. New `profileChanged()` loads the profile's saved arrangement, or keeps what is shown and saves it as that profile's.
- `browser/app.mjs`: passes `profile` and calls `workspace.profileChanged()` in the profile switch.
- Tests: `browser/tests/workspace.test.mjs` (keys, fallback, refusal, damage); `browser/tests/dom/workspace.test.mjs` (three profiles keep separate arrangements, a new profile starts from what is shown, only names and widths are stored, a reload opens Personal's and Work's is there when chosen).

Known gaps: the arrangement is still per browser, not part of the saved library or a backup. The page always opens on Personal, so Personal's arrangement is what a reload shows. Not tried on the owner's screen.

Next action: none pending.

## Harvest receipts for approved stories and to-dos — 2026-11-19

**Branch `feature/harvest-receipts`, version `0.1.0-rc.4.dev.20`.** The owner asked: "Add receipts in Harvest for approved stories and to-dos". Looking first showed the earlier note was wrong: both already left a line under "Grown" (a story as a bare "Added to Today", a to-do as its list of changes). What was missing was the story's name and a way to the result.

- `browser/app.mjs`: `consumed` is a `Map` from reply id to the approved story's title; the story receipt reads "Added to Today: <title>". Story and to-do receipts carry `data-shows` (`tasks-section`, `todos-section`). `renderHarvest` adds a "Show the story board" / "Show the to-do list" button to such an item: `workspace.add('today')` on a wide screen, `tab('today')` otherwise, then opens the card and scrolls to it. It changes no data. The Harvest peek reads the control (second child), not the last child.
- Tests: `browser/tests/dom/workspace.test.mjs` (the fake model also proposes a to-do; the first Harvest test expects the named story receipt; a new test approves a story and a to-do from Harvest, checks both receipts and their words in Chat, that the buttons appear in Harvest only, bring Today in beside Harvest, open the right card, change nothing, work on a narrow screen, and that another profile sees none).

Known gaps: receipts (like the proposals themselves) live in the tab; a conversation restored from the saved library shows neither. Document receipts have no "show" button. A receipt does not point at the single story or to-do, only at its card. Not tried with the owner's model or data.

Next action: none pending.

## A peek panel on tucked chips, and the chips on a centred row — 2026-11-19

**Branch `design/chip-peek`, version `0.1.0-rc.4.dev.19`.** The owner sent a picture of the chip row and asked: "Build the real peek panel for tucked chips and maybe drop these down a level and center them".

- `browser/workspace.mjs`: `peekLines(lines, { limit, length })` flattens each line to one, cuts it to 96 characters and keeps four, counting the rest ("and 3 more").
- `browser/workspace-ui.mjs`: `installWorkspace` takes `peek(name)`. One `#chip-peek` element (`role="tooltip"`, `pointer-events: none`, no controls) is shown under a chip on `pointerenter` and on keyboard focus (`:focus-visible`) when that workspace is not in the window and the window is at least 901 wide; the chip gets `aria-describedby` while it shows. It hides on `pointerleave`, blur, Escape, resize and any layout change. The module still reads no panel content: the page supplies the lines. Returned API gains `peek(name)` and `unpeek()`.
- `browser/app.mjs`: `peekFor(name)` and `conversationPeek(surface)`. Chat and Greenhouse give the message count and the last line with layout marks removed (or "PEA is working on an answer…"); Greenhouse adds the open file's name; Today gives the `#home-lines` rows as "Kind: text"; Harvest gives the waiting controls' words and a count of what was grown. Nothing is fetched or sent for it. The `title` on `#tab-harvest` is gone; its `aria-label` with the count stays.
- `browser/styles.css`: in the frame, `.rail` is `display: contents`; the brand is in the bar and `nav` is a second grid row spanning the window with `justify-content: center`. The separate 901–1499 layout (status on a row of its own) is removed, so every desktop width has two levels: bar, then chips. `.chip-peek` styles.
- Tests: `browser/tests/workspace.test.mjs` (`peekLines`), `browser/tests/dom/workspace.test.mjs` (frame test now checks the chip row is below the bar and centred at 1600 and 1024 wide; Harvest test reads the peek instead of the tooltip; a new peek test covers open and tucked chips, position, words-only content, Escape, press, each workspace and a phone width).

Known gaps: the peek has no controls, so "open alone" is still a double press on the chip. Below about 1100 wide the connection status in the bar is cut short with an ellipsis. Today's lines are whatever the at-a-glance card last drew. The peek was tried with made-up pointer events and a fake model, not the owner's mouse or data. Touch screens at desktop width get no peek (a tap opens the workspace).

Next action: none pending.

## Richer replies: links, tables, coloured code, charts and diagrams — 2026-11-19

**Branch `feature/rich-replies`, version `0.1.0-rc.4.dev.18`.** The owner asked "to modernize the chat pane so it can display code snippets, markdown (rendered) and graphics" and, asked about links, answered: "Make links pressable and build the chat formatting". The owner did not answer what "graphics" should cover; I built what I had recommended (locally drawn charts and diagrams) and kept web pictures blocked.

- `browser/chat-format.mjs` (pure): `safeLink` (https only, a host with a dot, no sign-in part, no spaces or control characters, at most 600 characters); `inlineRuns` adds `link` runs (`[words](https://…)` and bare addresses; the host travels with the run unless the words are the address) and `strike`; `proseBlocks` adds `table` (up to 8 columns, 60 rows) and `done` on list items; `codeTokens`, `chartData` (2 to 12 "Label: number" lines, one unit, optional `title:`), `diagramSteps` (a single chain of 2 to 12 steps; mermaid's first line and `A[Label]` boxes understood; branches refused).
- `browser/app.mjs`: `inlineNodes` builds `a` with `target="_blank"`, `rel="noopener noreferrer"`, no referrer and the address as its title, followed by the host; `proseNodes` builds tables and task lines; `chartFigure`, `diagramFigure`; code windows are coloured when the block names a language. A reply finished with a page in view gets `fromPage` and its links are rendered as text.
- `browser/connections.mjs`: the guide tells the model about tables, `chart` and `diagram` blocks and to link only to https addresses it is sure of.
- `browser/styles.css`: links, tables, task lines, token colours for both themes, chart and diagram figures.
- Tests: `browser/tests/chat-format.test.mjs` (9 in all: link rules and refusals, strike, table, tasks, tokens, chart, diagram); `browser/tests/dom/chat-window.test.mjs` (the layout test now expects exactly one safe link with its attributes and host, and token colours; a new test for table, tasks, chart, diagram, a non-chart block, unsafe addresses left as text, copying a chart's numbers, and the guidance); `browser/tests/dom/research.test.mjs` (an address in a page-in-view reply is shown and not pressable).

Known gaps: `fromPage` lives on the message in the tab only, so a page-in-view reply restored from the saved library would have pressable links. A pressable link can still carry text a model put in its address; the owner sees the host and, on hover, the whole address, and must press it. No nested quotes, footnotes, images, or branching diagrams; charts are bars only. Read-aloud reads link markup as written. Not tried with a real model.

Next action: none pending.

## Workspace redesign, step three: the Harvest tray — 2026-11-19

**Branch `design/harvest-tray`, version `0.1.0-rc.4.dev.17`.** The owner answered "Yes, start it" to step three (the Harvest tray, with counts and a peek on tucked chips).

- `browser/workspace.mjs`, `browser/workspace-ui.mjs`: `harvest` is a fourth workspace name and title. Nothing else in the layout rules changed.
- `browser/index.html`: `#tab-harvest` with `#harvest-count`, and `section#harvest` (`#harvest-empty`, `#harvest-waiting-group` / `#harvest-waiting`, `#harvest-done-group` / `#harvest-done`).
- `browser/app.mjs`: `renderHarvest()`, called at the end of `renderChat` and `renderCollaboration`. For every complete, non-preview assistant message of the profile in view it calls the existing `proposalButton(m, surface)` again and puts the result in the tray: a button whose text starts with "Review" is waiting; any other non-button result (a receipt or a link) is listed as grown; a button that only opens a workspace is left out. No approval logic was added or copied: the tray holds a second instance of the same control. `tab()` accepts `harvest`.
- `browser/styles.css`: the tray, the chip count, four tabs on a phone, and the bar's two-row breakpoint raised from 1279px to 1499px.
- Tests: `browser/tests/dom/workspace.test.mjs` gains a Harvest test (empty; a plain reply gathers nothing; a proposal is counted and named on the tucked chip; nothing on the board before review; the chip brings Harvest in beside Chat and the reply keeps its button; cancel leaves it waiting; approve empties it and the story is on the board; another profile has its own). The frame test now runs at 1600px and uses the double press.

Known gaps: (the peek became a real panel in `0.1.0-rc.4.dev.19`; the note here that approved stories and to-dos left nothing under "Grown" was wrong, see `0.1.0-rc.4.dev.20`.) Harvest has no keyboard shortcut or command-palette entry. Today's at-a-glance pane from the mock-up ("Your day" beside Chat) is the existing Today workspace, unchanged. Not looked at with the owner's real conversations.

Next action: none agreed; candidates are a real peek panel, receipts for approved stories, to-dos and documents, and per-profile arrangements.

## Workspace redesign, step two: chips work the panes; three at once — 2026-11-19

**Branch `design/pane-chips`, version `0.1.0-rc.4.dev.16`.** The owner answered "Yes, start it" to step two of the agreed redesign (panes that tuck, move and resize).

- `browser/workspace.mjs` (pure): up to three panes; `threePaneWidth` (1500), `capacityFor(width)`, `sizes` (three shares, present only with three panes, none under `sizeLimits.min` 0.18), `addPane`, `pressChip` (bring in, then focus, then tuck), `soloPane`, `movePane` (one place; the width travels; with two the ratio flips), `resizeThree(layout, divider, position)`. `visiblePanes` shows the focused pane and a neighbour when there is room for two of three. `closePane` keeps the focus when it can. `openBeside`, `openWorkspace`, `swapPanes` and `resizeSplit` are unchanged, so shortcuts, commands and the side-by-side button behave as before.
- `browser/workspace-ui.mjs`: on a wide screen a chip press is `pressChip` (Shift- or Alt-click is still "beside"; a double press is `soloPane`); pane bars gain "Move left/right" buttons (shown with three panes) and their name is a drag handle; a second divider `#pane-divider-2`; both dividers share one pointer and keyboard handler; `onShow(name)` tells the app when a workspace comes into view (Today redraws its summary).
- `browser/index.html`: `#pane-divider-2`. `browser/commands.mjs`: two or more panes count as split.
- `browser/styles.css`: the second divider's order, the drag cursor, and no gap above split panes in the frame.
- Tests: 5 unit tests added and 1 updated in `browser/tests/workspace.test.mjs`; a three-pane browser test added to `browser/tests/dom/workspace.test.mjs` (bring in, focus, move by button and by drag, second divider and its limit, remembered across a reload, two-of-three in a narrower window, tuck, solo); two existing browser tests updated for the chip behaviour.

Known gaps: no count or peek on a tucked chip yet, and no Harvest tray: both are step three, since a peek needs the summaries that tray introduces. The arrangement is remembered per browser, not per profile. A pane drag was tested with made-up pointer events, not a real mouse or finger. Keyboard shortcuts and "go to" commands still replace the pane in use rather than adding one. Not looked at on the owner's own screen sizes.

Next action: step three, the Harvest tray and chip counts with a peek.

## PEA greets in its own voice — 2026-11-19

**Branch `voice/warm-persona-greeting`, version `0.1.0-rc.4.dev.15`.** The owner showed qwen3:4b answering "Hello" with "I'm PEA, an AI assistant. Not human, not real — just code and conversation." and wrote: "PEA does need to state these things and should promote a human connection and it's persona". My reading, stated to the owner: PEA does not need to state these things unprompted.

- `browser/honesty.mjs`: `honestyRule` reworded. It no longer opens with "You are an AI assistant"; it keeps "Never say or imply that you are human, a real person or not an AI", adds that the model need not announce what it is, must not open with it or call itself code, a program or not real, and answers plainly in one sentence when sincerely asked. `honestyCorrection`, `needsHonestyCorrection`, the patterns and the fixtures are unchanged.
- `browser/connections.mjs`: the guide adds "Be personal: talk to this person as someone you know, and use their name when the introduction gives it."
- `browser/docs/CONTRACTS.md` (Honesty): the wording of the rule is each app's own; the two enforced checks do not depend on it.
- Tests: assertions added in `browser/tests/honesty.test.mjs` and, on the real request, in `browser/tests/dom/chat-window.test.mjs`.

Known gaps: not tried against a real model, so whether qwen3:4b now greets warmly is unverified; a small model may still volunteer a disclaimer. The app does not remove such a sentence from a reply. The owner's name reaches the model only when "Share my introduction" is on.

Next action: workspace redesign step two (panes that tuck, move and resize).

## Workspace frame, step one: slim bar and full-height panes — 2026-11-19

**Branch `design/pane-workspace`, version `0.1.0-rc.4.dev.14`.** The owner asked for a redesigned chat-based workspace ("I am ok with a redesign with originality and functionality while staying within the PEA theme"), rejected a first wireframe as "pretty stripped down", approved the direction of a full-colour mock-up ("This looks more like it"), asked for "the best utilization without too much wasted space and the ability to collapse panes up to the top move them around ... and to re-expand them into the workspace", and then said "Yes, build it". The mock-ups are on a private design page outside this repository. The agreed order: this frame first, then tuck with a peek, move and resize for up to three panes, then a "Harvest" tray that gathers a conversation's proposals.

- `browser/styles.css` (end of file, two blocks under `@media (min-width: 901px) and (min-height: 640px)`): `.shell` is a grid and `main` is `display: contents`, so `.rail`, `.setup-strip` and `main > header` share the first row with no change to the markup or to any id; `#panes` takes the second row and the footer the third. The earlier "locked" rules now apply to every workspace, not only to a conversation. Between 901px and 1279px the status takes a second row.
- `browser/workspace-ui.mjs`: the pane bar's button reads "Tuck up" (its label for assistive technology is unchanged).
- No markup changed. Hidden in the frame only: the brand's subtitle, the page title, the rail's "Preferences & privacy" button (still in the menu), the preview tag and the large "Talk with PEA" button.
- Tests: one browser test added to `browser/tests/dom/workspace.test.mjs` (no page scroll on each workspace, one slim bar in order, every replaced control still present, chips solid or dashed, a long pane scrolls inside itself, Swap sides and Tuck up, the two-row bar at 1024px); `chat-window.test.mjs` now expects Today to be a frame.

Known gaps: not built yet from the agreed design: three panes at once, tuck with a count and a peek, drag to move, resizing more than one divider, the Harvest tray, and remembering the arrangement per profile. Clicking a chip still switches workspace as a tab did; Shift-click or the side-by-side button opens a second. The preview tag ("LOCAL PREVIEW · SAMPLE DATA") is not shown in the frame. Not looked at on a real phone or with the owner's data.

Next action: step two, panes that tuck, move and resize.

## PEA at work: the pea-pod sign — 2026-11-19

**Branch `design/pea-working-indicator`, version `0.1.0-rc.4.dev.13`.** The owner said: "There is no progress given in chat when PEA is working on an answer.  maybe you can create a Pea themed animated progress indicator that let's me know visually that Pea is working on an answer for me."

- `browser/app.mjs`: `workingOn` (the workspace a request is under way in), `atWork(surface, request)` around `live.run` in `submit` and in the board's `execute`, and `workingNode(m, surface)`: a `.pea-working` box (PEA's icon `assets/pea-icon.svg` as `img.pea-face`, at the owner's request "add this icon to the chat for pea next to it's progress indicator.  Maybe bounce when its thinking"; a decorative `.pea-pod` of three `i` peas; and words; class `thinking` until the first text) appended to the last assistant message only while it is incomplete and that request is under way. The box carries `--pea-phase` from one clock so redrawing the conversation as text arrives does not restart the motion.
- `browser/styles.css` (end of file): the picture and peas, `pea-hop` (thinking), `pea-rock` (writing) and `pea-bob`, declared only under `prefers-reduced-motion: no-preference`.
- Tests: one browser test in `browser/tests/dom/chat-window.test.mjs` (present with three peas and words before the first text, the icon drawn and hopping, motion named `pea-bob`, all still under reduced motion, gone when complete, absent on a reply that broke off).

Known gaps: seen in a scratch copy against a slow synthetic model, not the owner's real model. There is no sign while a review dialog is waiting for the owner, by intent. The text just sent stays in the writing box until the reply ends, as before. Voice-room sends were not looked at separately.

Next action: none pending.

## OpenRouter key kept in the encrypted library — 2026-11-19

**Branch `feature/keep-router-key-in-library`, version `0.1.0-rc.4.dev.12`.** The owner, with Chat working on a real model, said: "This now has a config and need to persist updates along with memory data of course." Asked whether the OpenRouter key should be kept inside the encrypted library and restored on unlock, they answered: "Yes, in the library".

- `browser/memory.mjs`: `ConversationVault.keepSecret`, `readSecret`, `hasSecret`, `forgetSecret`. A secret is its own record `secret:<name>` in the same object store, sealed with the unlocked library key, a fresh nonce and the additional data `PEA kept secret v1:<name>`; it carries a copy of the library salt and is ignored when that differs (so a record from before a re-key reads as absent). Names match `^[a-z]{2,20}:[a-z]{2,20}$`; values are 1 to 512 characters. The storage adapter gained `getAt`, `putAt`, `deleteAt`. The library schema, `exportEncrypted` and both file contracts are unchanged.
- `browser/memory-ui.mjs`: returns `secrets` (`open`, `keep`, `read`, `has`, `forget`) and calls `hooks.libraryChanged(true|false)` after an unlock and on Lock. The unlock review text names the restored key.
- `browser/live-ui.mjs`: `#router-remember` (per profile, usable only while the library is open), `keepRouter`, `restoreRouter` (through `run`; `/api/v1/key` then `/api/v1/models`; a 401 or 403 removes the kept record), `libraryChanged` (Lock clears a kept key from every profile's session). `#router-forget` removes the kept record.
- `browser/app.mjs`: passes `secrets` to the connections and `libraryChanged` to the memory module.
- `browser/index.html`: the box and its note; two sentences about keys amended. `README.md`, `browser/docs/MEMORY.md`, `browser/local-token.mjs` comment.
- Tests: 1 unit test in `browser/tests/memory.test.mjs` (sealed, bound to its name and library, not in the export, removable while locked, name and size limits); `browser/tests/dom/router-key.test.mjs` (locked box, keep, nothing readable in localStorage, sessionStorage or IndexedDB, reload, restore on unlock with exactly two OpenRouter requests and none to a model, per profile, Lock, Disconnect, refused key).

- Found by CI on this branch: `#library-unlock`'s `close` listener locked the vault whenever an unlock was under way. The close event of the previous unlock arrived about 390 ms late on the CI machines, during the next unlock, and cancelled it ("Library unlock was cancelled"). The listener now returns when the dialog is open again, as `review()` already does for its own dialog. `router-key.test.mjs` sends such a late event during an unlock.

Known gaps: OpenRouter was a stand-in answered by the test; not tried with a real key. A v1 library re-keyed on unlock leaves an unreadable kept record that is ignored, not deleted. Current chats are still lost on reload unless the library is unlocked while chatting; nothing here changes that. Deleting the library is not offered by the app, so there is no path that would orphan a kept record other than clearing site data, which removes both.

Next action: none pending.

## Profile exchange docs corrected — 2026-11-19

**Branch `docs/profile-exchange-pointers`, version `0.1.0-rc.4.dev.11`.** Documentation only. `browser/docs/CO-USE.md` and `browser/docs/PROFILE-CONTINUITY.md` said the cross-app profile format was design only, which led to a wrong answer to the owner. Both now point to `browser/docs/CONTRACTS.md` ("The profile file", "The backup file") and say that only the iPhone export is missing. No code or test changed.

Known gaps: the iPhone app's export is not built; whether its interview and memories fit the contract's names and limits is for its own change to establish. The line in the interview window ("Your iPhone does not receive these answers yet") is still true and unchanged.

Next action: none pending here.

## One-press local model and "Find a model" — 2026-11-19

**Branch `feature/model-picker-help`, version `0.1.0-rc.4.dev.10`.** The owner asked: "Add the one-click offer to use the only local model and I think a dynamic filter for the openrouter models is necessary since there are so many...  something than when typing nemotron shows all nemotron models or Haiku shows all haiku models." They also asked for "the method of exporting memory from the iOS app to the web app"; there is none (see `browser/docs/PROFILE-CONTINUITY.md`, design only), and that was answered in conversation, not built.

- `browser/connections.mjs`: `matchModels(models, query)` (every typed word in the name, id or "local"/"openrouter"; at most eight words).
- `browser/live-ui.mjs`: `render` filters the three model selects through `#model-filter`, always keeping each select's chosen model; the filter row is hidden with eight models or fewer; `onlyLocalModel` and the `.use-only-model` buttons, whose press does exactly what choosing in the Chat list does.
- `browser/index.html`: `#model-filter-row`, `#model-filter`, `#model-filter-count`; two `.use-only-model` buttons (connection card, Local model settings).
- `browser/tests/dom/harness.mjs`: `startStack(reply, { models })` lets the stand-in model list several ids.
- Tests: 1 unit test in `browser/tests/connections.test.mjs`; `browser/tests/dom/model-filter.test.mjs` (1); the no-model test in `browser/tests/dom/chat-window.test.mjs` now covers the one-press offer, that nothing is sent, and that the choice survives a reload.

Known gaps: the filter was exercised with twelve stand-in local models, not a real OpenRouter catalogue. The image model list is not filtered. No iPhone-to-Web profile transfer exists; it needs an agreed format and an export in the iPhone app, which is outside this repository.

Next action: none pending.

## Chat window: locked layout, following conversation, laid-out replies — 2026-11-19

**Branch `design/chat-window`, version `0.1.0-rc.4.dev.9`.** The owner reported two things. First: "I cannot chat with PEA web, even though it says it has local model configured." Their copy was connected and listed one local model, but no Chat model was chosen, and the card showed a blank. Second: "The navigation with all the scroll bars is a little wonky. I would like to lock these panels and have an autoscrolling chat window that follows the chat and formats the chat results as needed with code windows, copy icons and other chat niceties."

- `browser/chat-format.mjs` (new, pure): `inlineRuns` (bold, italic, code; unclosed marks and `snake_case` stay as typed), `proseBlocks` (heading, list with depth, quote, rule, paragraph) and `atLatest`. Links and HTML are never interpreted. Listed in `WEB-FILES.json` and `contract.json` (57 assets; `RulesTests.swift` count updated).
- `browser/app.mjs`: `messageBody` builds a reply from `replySegments` (unchanged) and `proseBlocks` with `textContent` only; `copyButton`, `messageHead` (Copy per message, absent while a reply is arriving); `follow`, `toLatest`, `drawFollowing` keep `.conversation-main` and `#collab-messages` at the newest message while followed; `addReply` follows again; `focusChanged` shows the newest message when a workspace comes back.
- `browser/index.html`: `#chat-latest` and `#collab-latest`; `title` on the four buttons under Chat's writing box, whose labels are visually hidden in a split frame under 720px (container query).
- `browser/styles.css` (end of file): reply typography; the locked layout under `@media (min-width: 901px) and (min-height: 640px)`, applied when Chat has a conversation or `#panes.split`. Split panes are `position: relative` so their visually hidden labels cannot stretch the page.
- `browser/live-ui.mjs`: connection status and model ticker when no Chat model is chosen (`||` in place of `??`, which let an empty id through).
- Tests: `browser/tests/chat-format.test.mjs` (5); `browser/tests/dom/chat-window.test.mjs` (4: layout of a reply and that nothing becomes markup, both Copy buttons; no page scroll, following, Latest, return from Today, split; phone unchanged; the no-model wording).

Known gaps: checked in a scratch copy against a synthetic model, not against the owner's real model. Tables, nested quotes and links are shown as typed. Greenhouse on its own and Today are still ordinary scrolling pages; only Greenhouse's conversation box follows. Whether the owner's Chat model was chosen earlier and lost, or never chosen, is not known. Not looked at on a real phone.

Next action: none pending.

## Footer version line simplified — 2026-11-19

**Branch `design/footer-version-line`, version `0.1.0-rc.4.dev.8`.** The owner asked: "Simplify the footer version line too".

- `browser/releases.mjs`: `footerLine` (the version, plus the same warnings `buildLine` gives, from a shared `buildWarnings`) and `buildDetail` (the former full line, unchanged in content).
- `browser/release-ui.mjs`: `#footer-build` shows `footerLine`; its `title` holds `buildDetail`.
- `browser/styles.css`: `#footer-build` is no longer fixed-width.
- `browser/docs/RELEASES.md`, `browser/docs/OPERATOR-ACCEPTANCE.md`: say where the commit is now read.
- Tests: 1 unit test in `browser/tests/releases.test.mjs`; the reload test in `browser/tests/dom/releases.test.mjs` checks the footer text and its title.

Known gaps: a title is not reachable by touch; on a phone the commit is read in Versions & updates or from "Source commit". The environment word (development or production) is now only in the title.

Next action: none pending.

## Versions & updates window laid out afresh — 2026-11-19

**Branch `design/versions-window-tidy`, version `0.1.0-rc.4.dev.7`.** The owner ran the first real update from the Update button (dev.4 to dev.6): "it worked". Their complaint was the look: "unrefined misaligned buttons a lot of poorly formatted text and a confusing layout", with screenshots of the window before the update, the review, and the window after.

- `browser/index.html` (`#release-dialog`): one card for this copy (`#release-version`, `#release-build`, the out-of-date notice, then "Update this copy" with its status, offer, buttons and outcome), then a "Published releases" section (`#release-note`, the three links, `#release-notes` as a `div`). All ids are kept. Button order in the update row: main button first, `#update-check` last.
- `browser/releases.mjs`: `notesLines` (shared), `notesText` (same output as before), `notesBlocks` (heading, item, text, code) and `buildLine` (plain build description; the footer keeps the full technical line).
- `browser/release-ui.mjs`: `showNotes` builds `p`, `h4`, `ul/li` and `pre` with `textContent` only. After each look it sends `pea-stale`; it looks again on `pea-updated`.
- `browser/updates-ui.mjs`: `#update-check` reads "Check for updates" or "Check again"; `#update-reload` is hidden while the out-of-date notice shows; `#release-check` is the main button only where this copy cannot update itself; sends `pea-updated` when an update lands; the update review asks for `prose`.
- `browser/live-ui.mjs`: `review(…, { prose })` sets `#review-body.prose`. Every other review keeps the fixed-width face.
- Tests: 2 unit tests (`notesBlocks`, `buildLine`) in `browser/tests/releases.test.mjs`; browser tests in `browser/tests/dom/releases.test.mjs` (notes structure and typefaces, version and build line, one reload button) and `browser/tests/dom/updates.test.mjs` (one main button, order, "Check again", prose review).

Known gaps: looked at in the dev preview with a connected-state mock-up, not through a second real update. The footer's technical version line and every other review dialog are unchanged. Wording of the status and offer sentences is unchanged.

Next action: none pending.

## Days and history tests wait for the library — 2026-11-19

**Branch `fix/days-test-waits-until-idle`, version `0.1.0-rc.4.dev.6`.** The `mac` check on main failed once on the merge of #73 and passed on a re-run: `browser/tests/dom/days.test.mjs` "a reply that is not a week, or a week the owner turns down, keeps nothing" timed out waiting for the request review, with the app notice "Finish the current request or local save first."

- Cause: `browser/memory-ui.mjs` refuses a save while `initializing` (the storage read at page start), `pending` or busy. `setInterview` in `days.test.mjs` and `canon.test.mjs` clicked `#interview-save` straight after the page connected, so on a slow machine the interview was not saved and "Write her week" had no home to work from. Both helpers now wait for `#library-storage` to be enabled (the page's own sign that the library is free) before and after the save.
- Test-only. The app already refuses with a notice, which is the intended behaviour.

Known gaps: the cause is read from the notice and the code, not reproduced locally. Other tests that save through the library straight after opening a page were not audited.

Next action: none pending. The owner's first update from the Update button (to `0.1.0-rc.4.dev.5` or later) is still to be tried; the installed copy is held for that.

## Remembered connection token — 2026-11-19

**Branch `feat/remember-connection-token`, version `0.1.0-rc.4.dev.5`.** Asked for by the owner: every reload, and so every update, asked for the server connection token again. The owner approved an opt-in box.

- `browser/local-token.mjs` (new, listed in `WEB-FILES.json` and `contract.json`): keeps one value under `pea-local-token-v1` in `localStorage`, and only a value matching the gateway's token pattern is stored or read back. It is separate from `preferences.mjs`, which still holds no credential.
- `browser/live-ui.mjs`: `#local-remember` box (off by default). `keepLocal` saves on connect or on ticking while connected; unticking, `#local-forget` and `#choices-forget` remove it. `restoreLocal` runs at page start and on a profile change: it asks this server for `/v1/models` with the kept token and nothing else. A 401 (`ServiceError.rejected`, set in `browser/local-model.mjs`) forgets the token; any other failure leaves it. `#local-forget` now clears every profile's session in the tab.
- Page text in `browser/index.html` and `browser/updates-ui.mjs`, and `browser/docs/SELF-HOSTING.md`, state the exception to "tokens are never saved".
- Tests: 4 unit tests in `browser/tests/local-token.test.mjs`; 3 browser tests added to `browser/tests/dom/preferences.test.mjs` (kept only when ticked and in one place, reload connects with nothing typed and no model request, other profile connects, unticking and both forget buttons remove it, a refused or malformed stored value is dropped). The gateways and the contract's rules are unchanged; the contract only lists the new file.

Known gaps: the token is stored as plain text in the browser profile, readable by anyone or anything with access to that profile, including a browser extension allowed on the page. It is not tied to the encrypted library. Not tried on a phone over a private HTTPS address. A real update started from the Update button is still untested; the owner intends to install this change that way.

Next action: after merge, leave the installed copy for the owner to update with the button (one-time hold on the follow-main routine).

## To-do test waits for the list — 2026-11-18

**Branch `fix/todo-test-waits-for-add`, version `0.1.0-rc.4.dev.4`.** The `web` check on main failed once on the merge of #71 and passed on a re-run: `browser/tests/dom/todos.test.mjs` "the owner can add, check off, reopen and remove to-dos by hand" found an empty list.

- Cause: the board starts locked and unlocks after an asynchronous read of storage (`browser/board-ui.mjs`); until then `#todo-title` is disabled and an add is refused with a notice. The test submitted the form straight after opening the page. `addByHand` now waits for the field to be enabled.
- This is likely the same cause as the 2026-11-17 local failure in `backup.test.mjs` ("To-dos to add" with the board reported locked); that test was not changed and the link is not proven.

Known gaps: `home.test.mjs` and `mac-reminders.test.mjs` add to-dos with their own helpers and have not failed; they were left as they are.

Next action: none pending.

## A page says when it is out of date — 2026-11-18

**Branch `stale-page-notice`, version `0.1.0-rc.4.dev.3`.** Found by the owner: after their copy was updated under an open tab, the version line showed the old build while "Update this copy" reported the new one, and nothing said to reload.

- `browser/releases.mjs`: `stalePage(loaded, running)` returns the wording when the commits differ, else null.
- `browser/release-ui.mjs`: `look()` asks `/api/build-info` again (same origin, no token, validated with `publicBuild`) when the window opens, on window focus and when the tab becomes visible, at most once in 20 seconds unless the window was just opened. It shows `#release-stale` and `#footer-reload`; both buttons reload. An unreachable or invalid answer changes nothing.
- `browser/index.html`, `browser/styles.css`: the notice and the footer button.
- Tests: `browser/tests/releases.test.mjs` (1 new, 279 unit); `browser/tests/dom/releases.test.mjs` (3 new, 13 in the file). Browser DOM tests: 121. The tests give the build a commit themselves, because the Swift test gateway reports none and a page with no commit has nothing to compare.

Known gaps: a tab that stays in view and focused is not told until the window is opened; there is no timer. Other gaps as below.

Next action: none pending.

## Update panel alignment, and the owner's copy follows main — 2026-11-18

**Branch `fix/update-panel-alignment`, version `0.1.0-rc.4.dev.2`.**

- `browser/styles.css`: `.dialog-body .primary + .text-button` adds a start margin, and it matched `#update-check` after the hidden `#release-update-open`, so the button sat in from the text. `#release-dialog .action-row > .text-button` now has no start margin; the row's gap does the spacing. `browser/tests/dom/updates.test.mjs` checks the button lines up with the status text.
- Operator change, not in this repository: on 2026-11-17 the owner chose to have their installed copy follow the main branch (development builds, unsigned) and gave the assistant a standing go to update it after each merge. Releases are still cut and signed as before, but that copy no longer tests them.

Known gaps: a real update started from the Update button has still not been run; on a copy that is updated after every merge the button rarely has anything to offer. Other gaps as below.

Next action: none pending; next slice at the owner's request.

## Fourth release candidate published — 2026-11-17

**Branch `chore/dev-numbering-after-rc.4`, version `0.1.0-rc.4.dev.1`, channel `development`.**

- `0.1.0-rc.4` was merged (#68), tagged `v0.1.0-rc.4` on commit `9833a3b52283432dc53f8044685960e6cf252ca6`, built, signed by the assistant through the owner's unlocked `ssh-agent`, verified against `browser/server/allowed_signers`, rehearsed with `releases.py init` and `stage`, and published as a GitHub pre-release after the owner confirmed. The published files were downloaded back and verified.
- SHA-256: archive `58e16f7e9cc6109acfe430e68e4b1e3a9f8260559283a4c43d4627b7c09becff`, manifest `1205f1db1331e619ea99d98542abb2eb1a4165061caada03492ac9c85ef0015e`.
- `update.py check` on the owner's installed copy (on `0.1.0-rc.3`) reports `0.1.0-rc.4` available, signed, 3 changes ahead. Nothing was installed.
- `browser/release.json` and `browser/CHANGELOG.md` return to development numbering.

Known gaps: no real update has yet been started from the Update button; this release is the first offered to a copy that has it. Other gaps as in the sections below.

Next action: the owner updates from the button on `0.1.0-rc.3` (Connections → Local model to connect the token, then PEA updates → Check for updates) and reports what happens.

## Fourth release candidate prepared — 2026-11-17

**Branch `release/0.1.0-rc.4`, version `0.1.0-rc.4`, channel `prerelease`.** Cut at the owner's request so the moved update buttons (#67) reach their installed copy, and so the Update button can install a real release for the first time. Version and changelog were chosen by the assistant.

- `browser/release.json` and `browser/CHANGELOG.md` only. Since `0.1.0-rc.3`: #66 (sealed-file test) and #67 (update buttons in the Versions window).

Steps after merge: tag `v0.1.0-rc.4`; `releases.py build`; sign the manifest through the owner's `ssh-agent` (the owner unlocks the key; the assistant never has the passphrase); verify against `browser/server/allowed_signers`; rehearse `releases.py init` and `stage`; confirm with the owner; publish the GitHub pre-release; download back and verify; then return main to `0.1.0-rc.4.dev.1` on the development channel.

Known gaps: as in the sections below. The owner's installed copy is on `0.1.0-rc.3`, where the buttons are still under Connections → PEA updates; the first update from the button starts there.

Next action: the steps above; then the owner updates from the button.

## Update buttons moved into the Versions window — 2026-11-17

**Branch `updates-in-versions-window`, version `0.1.0-rc.3.dev.2`, channel `development`.** The owner, on `0.1.0-rc.3`, opened Versions & updates a second time looking for the Update button and reported "version shows but no button". Nothing was broken: no newer release existed, and the buttons were under Connections and hidden until the token (never saved) was connected in that tab. The installed gateway answered `available: true`.

- `browser/index.html`: the update controls (`#updates-group`, now a section headed "Update this copy", with `#update-status`, `#update-check`, `#update-apply`, `#update-reload`, `#update-found`, `#update-note`) are inside `#release-dialog`. `#release-update-open` is now "Connect this PEA…", shown only without a token. The three buttons at the top are in an `action-row`. Connections has `#updates-pointer` with `#updates-open-versions` in place of the old group.
- `browser/updates-ui.mjs`: owns the trip to Local model and back (`returning`, cleared when Connections closes); asks the gateway afresh when the window opens unless an update is under way. `browser/release-ui.mjs` no longer has the `#release-update-open` handler.
- `browser/releases.mjs`: `notesText(markdown)` takes Markdown marks out for display as text; wording of the "Available" results names "Update this copy".
- `browser/styles.css`: `.update-panel`. `browser/docs/RELEASES.md`: where the button is.
- Tests: `browser/tests/releases.test.mjs` (1 new, 278 unit); `browser/tests/dom/releases.test.mjs` (one test replaced, 1 new, 10 in the file); `browser/tests/dom/updates.test.mjs` (1 new, 4 in the file). Browser DOM tests: 118.

Known gaps: the window has two checks, "Check published releases" (the page asks GitHub) and "Check for an update to install" (the gateway looks); they are not merged into one. A real update from the button has still not been run. Earlier release notes and sections below still say Connections → PEA updates; that entry now leads to the window. The owner's installed copy does not have this until a release carries it.

Next action: owner looks at the dev preview; then merge and, when wanted, `0.1.0-rc.4`.

## Third release candidate published — 2026-11-17

**Branch `fix/sealed-file-test-chance-match`, version `0.1.0-rc.3.dev.1`, channel `development`.**

- `0.1.0-rc.3` was merged (#65), tagged `v0.1.0-rc.3` on commit `522e6f4320aed6df73da6f28801d483690401db4`, built, signed by the assistant through the owner's unlocked `ssh-agent`, verified against `browser/server/allowed_signers`, rehearsed with `releases.py init` and `stage`, and published as a GitHub pre-release after the owner confirmed. The published files were downloaded back and verified.
- SHA-256: archive `2ccbfb72883ccedcb3b58a8281ea7dc3a4ec08bad098834a1bc4911a2d5c94fa`, manifest `b168c92e2fb50195e9a97b0c76a2d33b18a2230ee5e5b606c0495ee5e8b51e13`.
- The `web` check on main failed once on the release commit and passed on a re-run. Cause: `browser/tests/dom/backup.test.mjs` asserted that the sealed file does not match `/Synthetic Sam|tea|Porto|milk/`, and the base64 of the ciphertext contained `tea` by chance (about a 1 in 140 chance per run for a three-letter word). The assertion now uses phrases with a space, which base64 cannot contain. The app sealed the file correctly.
- `browser/release.json` and `browser/CHANGELOG.md` return to development numbering.

Known gaps: no real update has yet been started from the Update button. On 2026-11-17 one local run of the browser-level tests on the Python gateway failed two other tests under load (`backup.test.mjs` "To-dos to add" with the board reported locked, and `canon.test.mjs` waiting for a review while the page was busy); both passed when run again and neither has been seen on CI. Their cause is not established.

Next action: the owner tries Connections → PEA updates on their installed copy, which is offered `0.1.0-rc.3`.

## Third release candidate prepared — 2026-11-17

**Branch `release/0.1.0-rc.3`, version `0.1.0-rc.3`, channel `prerelease`.** Cut at the owner's request so the Versions window fix (#64) reaches their installed copy, which follows signed pre-releases. Version and changelog were chosen by the assistant.

- `browser/release.json` and `browser/CHANGELOG.md` only. Since `0.1.0-rc.2`: #63 (test browser start retried) and #64 (Versions window).

Steps after merge: tag `v0.1.0-rc.3`; `releases.py build`; sign the manifest through the owner's `ssh-agent` (the owner unlocks the key; the assistant never has the passphrase); verify against `browser/server/allowed_signers`; rehearse `releases.py init` and `stage`; confirm with the owner; publish the GitHub pre-release; download back and verify; then return main to `0.1.0-rc.3.dev.1` on the development channel.

Known gaps: as in the sections below. No real update has yet been started from the Update button.

## Versions window: pre-releases and the way to the Update button — 2026-11-17

**Branch `fix/versions-window-prereleases`, version `0.1.0-rc.2.dev.3`.** Found by the owner on their first try of the Update button with `0.1.0-rc.2` published: they opened Versions & updates, saw no button, and Check published releases answered "Unable to check releases".

- Cause 1: `browser/release-ui.mjs` asked GitHub for `releases/latest`, which answers 404 while a repository has only pre-releases. Cause 2: the Update button is under Connections → PEA updates, and nothing in the Versions window said so; its text still said the browser cannot install anything.
- `browser/releases.mjs`: `newestRelease(rows, repository)` picks the newest version from GitHub's release list, skipping drafts, tags that are not versions and rows whose page is not that tag's page in this repository. `releaseStanding` takes `prerelease` and has wording for a pre-release that is newer, the same, or older than this build.
- `browser/release-ui.mjs`: a build whose channel is not `stable` asks for `releases?per_page=10` and uses `newestRelease`; a stable build is unchanged. `#release-update-open` closes the window and opens Connections with `#updates-group` open and in view.
- `browser/index.html`: the new line and button, and corrected explanation text.
- Tests: `browser/tests/releases.test.mjs` (1 new, 277 unit in all); `browser/tests/dom/releases.test.mjs` (5 new, 9 in the file).

Known gaps: the Versions window still only reports; it does not itself offer the update or know whether the operator turned updates on. Reaching PEA updates from the Connections guide still takes "View all settings". A real update from the button has still not been run. The owner's installed copy does not have this fix until it is updated to a release that contains it.

Next action: the owner's try of Connections → PEA updates on `0.1.0-rc.2`; then a release that carries this fix.

## Test browser start is retried — 2026-11-17

**Branch `fix/retry-test-browser-start`, version `0.1.0-rc.2.dev.2`.** Test setup only; no app or gateway source changed.

- Cause: on 2026-11-17 the checks on main failed after #62 with no code fault. `web`: 43 of 109 browser-level tests failed with "Chrome did not start". `mac`: 3 failed with "The browser did not answer" on `Target.createBrowserContext` and `Page.enable`. Both passed unchanged on a re-run. The limit of four test files at a time, added in `0.1.0-rc.2`, had not prevented it.
- `browser/tests/dom/harness.mjs`: `launchBrowser` tries up to three times when the browser does not start, exits early or cannot be reached, each time with a fresh profile; `newPage` tries opening a blank page once more when the browser does not answer. Both retries happen before any app page loads. The start timer is now cleared when the browser exits, and a failed connection removes its profile folder.
- `browser/tests/dom/harness.test.mjs` (2 tests): a stand-in browser program that fails twice is started a third time and works; one that never starts fails after exactly three tries with its own words.

Known gaps: the retry of a slow blank page has no test of its own. Whether this ends the failures on hosted runners can only be seen over later runs. A command that times out after an app page has loaded is not retried, on purpose.

Next action: unchanged from the section below.

## Second release candidate published — 2026-11-17

**Branch `chore/back-to-development-rc.2.dev.1`, version `0.1.0-rc.2.dev.1`, channel `development`.**

- `0.1.0-rc.2` was merged (#61), tagged `v0.1.0-rc.2` on commit `250e9972396e00c3bd508c1f0f9f90b4fc341c82`, built with `releases.py build`, signed by the assistant through the owner's unlocked `ssh-agent`, verified against `browser/server/allowed_signers`, rehearsed with `releases.py init` and `stage`, and published as a GitHub pre-release after the owner confirmed. The published files were downloaded back and verified.
- SHA-256: archive `15c86a3c5db7517adca3575a38866def1b0f5f3f35ad45ef1f8525cfd42b9f2c`, manifest `ed1cf2ed0de4d61dfd459f115ab821b607f31d8423cf9a1d1031f4a156fb1be6`.
- `update.py check` on the release channel with pre-releases reported `0.1.0-rc.2` as available with a trusted signature and matching tag. Nothing was installed by that check.
- This change only returns `browser/release.json` and `browser/CHANGELOG.md` to development numbering.

Known gaps: no real update has yet been started from the Update button; no release has been withdrawn for real; nothing is accepted against a real model, account or provider key.

Next action: the owner presses Check for updates and Update on a copy that follows signed pre-releases, and reports what happened.

## Second release candidate prepared — 2026-11-17

**Branch `release/0.1.0-rc.2`, version `0.1.0-rc.2`, channel `prerelease`.** Cut so the owner can try the Update button on their installed copy, which was restarted that day with the update options (signed releases, including pre-releases). Version and changelog were chosen by the assistant, as the owner instructed.

- `browser/release.json` and `browser/CHANGELOG.md`: `0.1.0-rc.2`, summarising the three additions since `0.1.0-rc.1`.
- `.github/workflows/checks.yml` and `README.md`: the browser-level tests run with `--test-concurrency=4`. On 2026-11-17 the `web` job on main failed once with "Chrome did not start" in one test file and passed on re-run; about 27 test files each start a browser. With a limit of 6 the suite ran clean locally on both gateways.

Steps after merge: tag `v0.1.0-rc.2`; `releases.py build`; sign the manifest through the owner's `ssh-agent` (the owner unlocks the key; the assistant never has the passphrase); verify against `browser/server/allowed_signers`; confirm with the owner; publish the GitHub pre-release; then return main to `0.1.0-rc.2.dev.1` on the development channel.

## Update button in the app — 2026-11-17

**Branch `feature/update-button`, development identity `0.1.0-rc.1.dev.3`.** Second of the two additions the owner asked for. It reverses an earlier choice ("one command first", so that the gateway could not install anything): the owner has now asked for the button in so many words, and chose signed releases as the channel for their own copy.

How this was squared with `AGENTS.md` ("no ... shell execution or unattended workers"): the route runs one fixed program with arguments fixed by the operator at start, never anything named in a request; a person approves each update; no model action reaches it; there is no timer. I did not edit `AGENTS.md`. If the owner wants the rule reworded to say this, that is their change.

- `browser/server/contract.json` `updates`: `path` `/v1/update`, `actions`, `commitPattern`, `unavailable`. GET says `{available}` and, when available, channel, installed build and the last recorded operation. POST `{"action":"check"}` or `{"action":"apply","commit"}`; anything else is 400.
- `browser/server/gateway.py`: `validate_update`, `update_settings`, `Gateway.update_status`, `Gateway.update_request`. Start flags `--update-checkout`, `--update-launchd-label`, `--update-channel` (default `release`), `--update-prerelease`; `local.py start` takes the same. `apply` re-runs the check and starts the helper only if the reviewed commit is still exactly what is on offer.
- `browser/server/update.py`: `offer` (what the app shows), `last_record` (bounded known fields), `helper_plist` and `start_helper` (a one-off launchd job `<label>.update` running `update.py apply --expect <commit> --report --self-label …`), `--expect`, `--report`, `--self-label`. A refusal is recorded when `--report` is given, so the page can show it.
- Why a separate launchd job: tested on this Mac on 2026-11-17 with throwaway jobs. A child started by the service with its own session died when the service was restarted with `launchctl kickstart -k`; a job bootstrapped on its own survived, and the restart took about nine seconds to return.
- `mac/Sources/PEAGatewayCore`: `Contract.updatesPath`, `isUpdateRequest`; GET answers `{"available": false}`, a well-formed POST answers 409 with the contract's message, a malformed one 400.
- Browser: `browser/updates.mjs` (pure: `updateStatus`, `updateOffer`, the four `describe…`), `browser/updates-ui.mjs` (`installUpdates`), `LocalModel.update`, `#updates-group` in Connections. Assets now 55.
- Tests: 2 conformance tests (35; both gateways pass); 5 Python tests in `test_update.py` (`GatewayUpdateChecks`, with the helper start replaced and a local stand-in for the official repository); 3 unit tests in `browser/tests/updates.test.mjs`; 3 browser tests in `browser/tests/dom/updates.test.mjs` with the route answered by the test.

Known gaps:

- The whole path has not run for real: no real helper job has updated a real copy from the page. The owner's copy has to be restarted with the new flags first, and a newer signed release has to exist.
- The gateway does not itself refuse an update while a model request is running; the page does. A request in flight from another tab would be cut off by the restart.
- One connection token guards everything, so anyone holding it, including over the owner's private HTTPS address, can ask for an update. They can only get the update the operator's channel offers.
- macOS launchd only. No rollback or `--allow-older` from the page.
- Local test note: with `node --test --test-concurrency=6` the whole browser suite ran clean on this Mac on both gateways, where the default (one test browser per file, all at once) had been failing one or two unrelated tests in most runs. CI uses the default and passes.
- The helper's Python, PATH and checkout are taken from the running gateway; a copy moved on disk while running would not update.

Next action: with the owner's go-ahead, add the update flags to their installed copy's own start script (operator configuration, outside this repository), then cut `0.1.0-rc.2` and use the button on it.

## Withdrawing a release — 2026-11-17

**Branch `feature/withdraw-release`, development identity `0.1.0-rc.1.dev.2`.** First of the two additions the owner asked for after the signed channel ("add these": an Update button in the app, and a way to withdraw a release). The button is the next pull request.

- `browser/server/releases.py`: `read_notice`, `verify_notice`, `withdraw` and the `withdraw` command. The list is `browser/server/withdrawn.json` (`schema, product, kind: "withdrawn-releases", serial, withdrawn: {version: {reason, date}}`) with `withdrawn.json.sig`, same key and namespace as a release manifest. A manifest cannot pass as a list or a list as a manifest: each has fields the other check requires.
- `browser/server/update.py`: `withdrawals(checkout, state)` fetches main, reads both files from `refs/remotes/origin/main`, verifies with the checkout's own `allowed_signers`, and keeps the highest serial seen in `<state>/withdrawn-serial`. `find_release` drops withdrawn versions, reports a withdrawn installed version, and with `--allow-older` returns the newest good release behind it (`back`). The ancestry check runs in whichever direction applies.
- No list exists yet in this repository, which means nothing is withdrawn.
- Tests: 3 more in `test_update.py` (18): a withdrawn release never offered and its users told, going back only on request; unsigned, wrongly signed, wound-back and vanished lists refused; a manifest and a list not interchangeable.

Known gaps:

- Never used for real: no release has been withdrawn.
- The development channel ignores the list.
- The app's own "Check for updates" notice does not read the list; it still infers withdrawal from a version missing on GitHub.
- A copy that has never seen a list accepts there being none. Only after it has seen one does a missing list stop it.

Next action: done in the section above.

## First signed release published, and a signed update channel — 2026-11-17

**Branch `feature/signed-update-channel`, development identity `0.1.0-rc.1.dev.1`.**

What happened to `0.1.0-rc.1`: merged as `878e96b`, tagged `v0.1.0-rc.1`, built with `releases.py build`, the manifest signed by the owner on their machine, verified here against `browser/server/allowed_signers`, and published as a GitHub pre-release with the archive, manifest and signature. The published files were downloaded back and verified, and staged into a scratch install root that trusts only the public key. Manifest SHA-256 `b5277ff4…36a1f5`, archive `70d73de1…1fb031`.

The owner's instructions on 2026-11-17 for later releases: signing, versioning and the detailed changelog are the assistant's; publishing is confirmed with the owner first. Signing must go through the owner's `ssh-agent` with the key unlocked by the owner for a limited time; the passphrase and the private key file are never given to, typed by or read by the assistant. This replaces the earlier statement here that only the owner signs.

- `browser/server/update.py`: `--channel release` and `--prerelease`. `download` (GitHub addresses only; a redirect only to `*.githubusercontent.com` over HTTPS; no credentials), `published` (non-draft releases whose manifest and signature assets are served from the release's own download address), `find_release` (newest by `releases.version_key`; verifies with the checkout's own `allowed_signers` through `releases.verify_signature`; manifest version and channel; tag fetched into `refs/pea-update/` and compared with the signed commit; ancestry; version at the commit). Then the existing `move`.
- `browser/release.json`: `0.1.0-rc.1.dev.1`, channel `development`.
- Tests: 7 more in `browser/server/test_update.py` (`SignedChannelChecks`) with a key made in the test and a stand-in release list: newest signed release chosen and only manifests downloaded; pre-release only on request; a stranger's signature and altered bytes refused; a moved tag, a mislabelled manifest and a wrong version at the commit refused; a copy on or past the newest release left alone; no signer file; only GitHub addresses read.
- Checked once by hand against the real release, look only: without `--prerelease` it reported no stable release; with it, it found `v0.1.0-rc.1`, verified the signature and the tag, and reported one change ahead of the installed `0.1.0-dev.54`.

Known gaps:

- `apply --channel release` has not been run on a real installed copy.
- The channel reads GitHub's release list without credentials, so it is subject to GitHub's public rate limits and to that list being what GitHub says it is; the signature and the tag check are what is trusted, not the list.
- A release cannot be withdrawn through this channel yet: a signed release that should no longer be installed has to be deleted from GitHub.
- An installed checkout keeps the fetched tag under `refs/pea-update/`.

Next action: the owner's acceptance tries, then `0.1.0-rc.2` or `0.1.0` as they decide. For each release: bump `release.json`, write the changelog, merge, tag, build, sign through the agent, verify, confirm with the owner, publish.

## First release candidate prepared — 2026-11-17

**Branch `release/0.1.0-rc.1`, version `0.1.0-rc.1`, channel `prerelease`.** The owner chose a pre-release for the first signed release, because nothing has been accepted against real accounts, keys or a model.

- `browser/release.json`: version `0.1.0-rc.1`, channel `prerelease`. `browser/CHANGELOG.md`: a dated entry that says what a pre-release does and does not claim.
- No code changed.

Steps after this is merged, each needing the owner's go-ahead where it publishes something:

1. Tag the merge commit `v0.1.0-rc.1` and push the tag (the builder requires the tag to be exactly the build commit).
2. From a clean checkout of that commit: `python3 browser/server/releases.py build --output <folder outside the repository>`. It writes `pea-web-0.1.0-rc.1.tar.gz` and `pea-web-0.1.0-rc.1.manifest.json`.
3. The owner signs the manifest on their machine: `ssh-keygen -Y sign -f <their private key> -n pea-release <folder>/pea-web-0.1.0-rc.1.manifest.json`, which writes `.manifest.json.sig`.
4. Verify the signature here against `browser/server/allowed_signers` before anything is published.
5. Publish a GitHub pre-release for the tag with the three files.
6. Next change: development version `0.1.0-rc.1.dev.1` on the `development` channel, and a signed channel in `update.py`.

Known gaps:

- `0.1.0-rc.1` sorts above every `0.1.0-dev.N`, so later development builds are numbered `0.1.0-rc.1.dev.N`, which sorts between `rc.1` and `rc.2`.
- Local runs of the whole browser suite on this Mac now fail one or two unrelated tests in some runs with "The browser did not answer" or a timeout, a different test each time (seen 2026-11-17 in three of five runs; CI passed). There are about 25 test files, each starting its own Chrome, run side by side. Limiting how many run at once (`node --test --test-concurrency=N`) is the likely remedy and has not been tried.
- While `main` carries the `prerelease` channel (between this merge and step 6), an installed checkout following `main` reports itself as a pre-release build.

## Release signer published — 2026-11-17

**Branch `feature/release-signer`, development identity `0.1.0-dev.54`.** The owner created a dedicated Ed25519 release key on their own machine and sent only the public line and its fingerprint. The private key was never seen here.

- `browser/server/allowed_signers`: one line, `pea-release namespaces="pea-release" ssh-ed25519 …`. Fingerprint `SHA256:4r7cfvtmy7paakJoPFEqAtxI6EP6Huol+A13TVV43J8`, recomputed here from the public key and matching what the owner sent.
- `browser/docs/RELEASES.md`, `README.md`, `PARITY.md`, `DEPENDENCIES.md`: say the signer exists and no signed release is published.
- Tests: 2 in `browser/server/test_releases.py` (`PublishedSigner`): the file names exactly one Ed25519 key whose fingerprint is the documented one, and a signature by any other key is refused against it.

Known gaps:

- No signed release exists. The fingerprint is published only in this repository; the owner should also state it somewhere independent.
- `update.py` still follows the unsigned development channel.
- If the key is ever replaced, the file, the fingerprint in the guide and the test constant change together in one reviewed pull request.

Next action: the owner chose a pre-release; see the section above.

## Update command for an installed checkout — 2026-11-17

**Branch `feature/update-command`, development identity `0.1.0-dev.53`.** Second half of the owner's request for updates that keep their setup. Owner's choices: one command first (no button in the app, so the gateway still cannot install anything); development updates now, signed releases once the owner has made the signing key.

- `browser/server/update.py`: `check`, `apply`, `rollback`. `inspect` (top of a PEA Web checkout, `origin` is the official repository from its own `release.json`, no tracked changes), `find_target` (fetches `main`, refuses a diverged copy, lists up to 20 commit subjects), `healthy` (`/api/build-info` on loopback must give the exact commit and version with `modified` false), `launchd_restart` (`launchctl kickstart -k` on one loaded job of this user; refuses beforehand if not loaded), `move` (`git reset --keep`, restart, health check, put back and restart on failure), `record`/`last` (`~/.config/pea/updates/last-update.json`, mode 600 in a 700 folder). No arbitrary command is ever run: only `git` and `launchctl` with fixed arguments.
- `browser/docs/RELEASES.md`: "Updating a checkout on the development channel".
- Tests: 8 in `browser/server/test_update.py`, against throwaway repositories and a stand-in PEA on loopback, with the restart injected: refusals, finding the target, a kept update, a failed health check put back, a restart failure put back, a local change never overwritten, the health rule, and the command's own refusals. No network and no real service.

Known gaps:

- No signature is checked. That is the owner's stated interim choice; `update.py` says so each time. The signed path needs, in order: the owner creates a dedicated Ed25519 release key and commits its public half as the allowed signer; a first tagged release is built with `releases.py build`, signed by the owner and published on GitHub; then `update.py` gains a `stable` channel that takes the newest signed release, verifies the manifest signature and that the tag is the signed commit, and only then moves.
- macOS launchd only. On another system the owner updates by hand.
- Not run by CI against a real service, and until this change is merged it has not been run against the owner's installed copy.
- If the new version changes a served-file list or server code, the restart covers it. There are no data migrations to run; a future change that needs one must not ship through this path unnoticed.
- The operator's own label, folders and addresses are not in this repository and must stay out of it.

Next action: done; see the section above.

## Remembered choices in Connections — 2026-11-17

**Branch `feature/remember-choices`, development identity `0.1.0-dev.52`.** The owner asked for settings that remain across updates, "like done with MCD". Owner's choices: remember choices but never secrets; a one-command updater first (next pull request); development updates now and signed releases once the owner has made the signing key.

- `browser/preferences.mjs` (pure): the fixed list. Per profile (`personal`, `work`, `blended`): `chat`, `collaboration`, `coding` model ids, `role`, `shareIntro`, `shareCalendar`, `shareMail`, `shareTodos`, `sharePeaFiles`, `githubRepo`. For all profiles: `google.client` and the three Google boxes. `validChoices` rebuilds from that list, so nothing else can be written; anything that looks like a credential is dropped. Storage `localStorage` `pea-connections-v1`.
- `browser/live-ui.mjs`: a profile's session starts from its remembered choices; `remember()` runs after each change of a listed choice; the Google inputs are filled at start; `#choices-forget`. `allowData` is deliberately not on the list and starts off in every tab. The image model is not remembered (its list is loaded separately).
- Not changed: keys, tokens and the Google sign-in stay in tab memory; the sharing approval is still per tab, so the first message after a reload is reviewed.
- Tests: 2 unit tests in `browser/tests/preferences.test.mjs`; 2 browser tests in `browser/tests/dom/preferences.test.mjs` (choices return after a reload and reconnect, the connection token is never saved, sharing is still reviewed, choices are per profile, forgetting works). Assets now 53.

Known gaps:

- The chosen PEA Drive folder is not remembered; it is chosen again after Google sign-in.
- A remembered model that the provider no longer lists shows as not chosen, with no notice.
- Choices applied through "Review & apply choices…" (shared configuration) are saved only at the next change.
- Forgetting removes the saved copy; a later change in the same tab saves that tab's choices again.

Next action: done in the section above.

## Portable backup, part 2: Move this profile — 2026-11-16

**Branch `feature/backup-buttons`, development identity `0.1.0-dev.51`.** Owner's choices as in part 1.

- `browser/backup-ui.mjs`: `installBackup({ profile, review, isBusy, notice, memory, todos, canon, days, decks })` returns `{ render, profileChanged }`. Back up: passphrase, `gatherBackup`, review (`describeBackup`), `sealBackup`, a blob link. Bring in: `openBackup`, profile must match, `planRestore`, review (`describeRestore`), then a check that what is here is still what was compared, then the library first and the other stores after. A failure part-way says what was already added.
- Store methods added for this: `memory-ui` `portable()` and `bringIn({ introduction, memories })`; `memory.mjs` `bringInMemories` and `broughtInTitle`; `todos-ui` `portable()` and `bringIn(list)`; `canon-ui` `bringIn(cards)`; `days-ui` `entries()` and `bringIn(lines)`; `decks-ui` `all()` and `bringIn(list)`. Each validates the result with its own saved-copy rule and assigns new local ids.
- `browser/index.html`: `#portable-section` in the library dialog. Assets now 52.
- Tests: 1 more unit test (brought-in memories) in `browser/tests/backup.test.mjs`; 3 browser tests in `browser/tests/dom/backup.test.mjs`. They seal a file in the test with `backup.mjs`, bring it in through the page, back the profile up from the page and open that file in the test: the contents match what was brought in. Checked by removal: skipping the review fails all three; accepting another profile's file fails the profile test; adding a differing item fails a unit and a browser test.

Known gaps:

- The iPhone app has not adopted the format, so this moves a profile between browsers only. Never tried between two real browsers on two devices; the tests use one browser with separate contexts.
- Adding to five stores is not one transaction. The library goes first because it is the only step expected to refuse; if a later step failed, earlier ones stay and the message says so. Bringing the file in again adds only what is missing.
- With the saved board locked, to-dos are left out of a backup and not brought in, and the review says so. With 40 conversations already saved, memories are not brought in.
- Answers and memories brought in while encrypted saving is off live in the tab only; the note says so.
- A brought-in history card changes the card set, so the next Chat message asks for the sharing review again. Sharing switches, the notes switch for her days, and voice or model choices do not travel.
- No file in the PEA Drive folder, no automatic sync, no replacing or deleting from a file.

Next action: the parity sequence in `browser/docs/PARITY.md` is complete on the Web side. What remains is the owner's: acceptance tries with real accounts, keys and a model; the iPhone app adopting the shared formats; the 0.1.0 acceptance run and signing key.

## Portable backup, part 1: the format — 2026-11-16

**Branch `feature/portable-backup`, development identity `0.1.0-dev.50`.** Owner's choices: Web defines the shared format (the iPhone's own backup format is not available to read); one file per profile carrying interview answers and memories, to-dos, her history and days, and deck projects; combining adds what is missing and never changes or removes; the file is downloaded and chosen by hand. This pull request is the rules, the test files and the contract page only. Nothing in the app calls it yet.

- `browser/backup.mjs` (pure): `backupFormat` (`pea-backup-v1`), `backupLimits`; `validBackup(content)` (exactly eight fields; each item is checked by the app's own rule for its saved copy: `validIntroduction`, `validTodo`, `validSavedCanon`, `validSavedDays`, `validSavedDecks`); `gatherBackup({...})` (app shapes to the travelling shape, one profile, no ids); `sealBytes`, `sealBackup`, `openBackup` (PBKDF2-SHA-256 600,000 rounds, AES-256-GCM, format name authenticated; one refusal message for every fault); `planRestore(current, incoming, { now, memoryRoom })` (additions only, with `same`, `differ`, `noRoom`, `skipped` per section); `describeBackup`, `describeRestore`.
- `browser/tests/fixtures/BackupFixtures.json`, version 1: 5 accepted and 36 refused files. It was produced by a script kept outside the repository, from `backup.mjs` with fixed salts; the vectors therefore prove the reader agrees with the writer, not that an independent implementation agrees with either.
- `browser/docs/CONTRACTS.md`: "The backup file". `browser/tests/fixtures/README.md` updated.
- Tests: 3 contract tests in `browser/tests/backup-contract.test.mjs`, 4 unit tests in `browser/tests/backup.test.mjs`.

Known gaps:

- No buttons. Part 2 must gather from, and add to, five stores: the encrypted library (answers and memories, which needs the library unlocked and a conversation to hold brought-in quotes, because a saved memory must cite a saved message), the to-do store, and the three `localStorage` stores for cards, lines and decks.
- The iPhone app has not seen this format. Nothing here is "iPhone-readable" until its own change adopts it; until then the file moves a profile between browsers only.
- No second implementation has checked the fixtures. No file in the PEA Drive folder, no automatic sync, no merge beyond adding.
- A brought-in memory keeps its expiry from the other device; an expired one is left out.

Next action: done in the section above.

## Deck projects — 2026-11-16

**Branch `feature/deck-projects`, development identity `0.1.0-dev.49`.** Owner's choices: I design it for Web (the iPhone's behavior was not described and its source was not read); a finished deck is a file to download, not Google Slides.

- `browser/decks.mjs` (pure): `deckLimits` (12 projects a profile, 3 to 10 slides, title 90, brief 600, purpose 160, 5 points of 160, notes 500); `deckTitle`, `deckBrief`, `slideCount`; `outlinePrompt`, `outlineRequest`, `parseOutline(raw, count)` (rows of exactly `title,purpose`; at least 3); `slidesPrompt`, `slidesRequest`, `parseSlides(raw, outline)` (rows of exactly `n,bullets,notes`; every slide needs a point; titles always from the outline); `editedSlide` (the owner's edit, refused not cut); `validSavedDecks`, `deckWritten`; `deckHTML(deck)` (every word escaped, no script, its own `default-src 'none'` rule, a slide per screen and per printed page); `deckFileName`; the four `describe…` texts. `canon.mjs` now exports `objects`, the scanner both use.
- `browser/decks-ui.mjs`: `installDecks({ profile, review, run, compose, isBusy })` returns `{ render }`. Storage `localStorage` `pea-decks-v1`, one list holding both profiles' projects; only the current profile's are shown, none in Blended. Each model step is `compose` (reviewed) then a second review before keeping. The download link is a `data:` address rebuilt on each draw.
- `browser/index.html`: `#decks-section` card in Greenhouse under the collaboration card. `browser/styles.css`: `.deck-list`, `.deck-slide`. `browser/app.mjs`: wiring and redraw on profile change. Assets now 50.
- Tests: 7 unit tests in `browser/tests/decks.test.mjs`; 4 browser tests in `browser/tests/dom/decks.test.mjs`. Checked by removal: no escaping in the file fails a unit and a browser test; keeping the outline without its review fails all four browser tests; showing every profile's projects fails the profile test.

Known gaps:

- No real model has written an outline or slides. Whether models keep to the JSON shape and the "no invented figures" rule is untested; PEA checks shape and length, not truth.
- Projects are outside the encrypted library, so Work deck text sits unencrypted in this browser's storage and is not cleared by locking the library. Moving them into the library is a possible follow-up.
- The file is plain: one built-in look, no images, charts, themes or slide numbers in print. No Google Slides or PowerPoint file. Navigation is scrolling with snap, with no script.
- Slides cannot be added or reordered, only renamed, rewritten or deleted. The model rewrites all slides at once, not one.
- A reply cut off by the 3,500-token cap loses its last slides, and then nothing is kept; ten wordy slides could reach it.
- English-only wording in the prompts and the file.

Next action: started in the section above.

## Voice providers, part 2: settings and read-aloud — 2026-11-16

**Branch `feature/voice-read-aloud`, development identity `0.1.0-dev.48`.** Owner's choices as in part 1: through the gateway, one spending review per tab, on failure say why and stay silent.

- `browser/speech.mjs` (pure): `speechLimits` (3,000 characters, counted as code points like the gateway), `speechProviders` (name, dated price quote, what the provider keeps, key advice), `validSpeechKey`, `validVoiceId`, `speechChoice` (what is saved: provider, voice id, name; never a key), `voiceRows`, `speechText` (refuses over-long text; never cuts it), `speechFailure(provider, status, reason)`, `describeSpeechReview`.
- `browser/speech-ui.mjs`: `installSpeech({ voices, speak, localKey, profile, review, notice })` returns `{ render, read(text), stop(), chosen() }`. Key in a variable only; choice in `localStorage` `pea-provider-voice-v1`. Approval is per profile, provider and voice, for the tab; changing provider, key or voice clears it. Changing provider clears the key. Playback is Web Audio (`decodeAudioData`), so the page's content rules did not change. `#provider-voice-note` carries `data-state` `idle`, `asking` or `playing`.
- `browser/local-model.mjs`: `voices(key, provider, providerKey)` and `speak(key, { provider, key, voice, text }, signal)`; the two paths were added to its fixed list.
- `browser/app.mjs`: `stopVoices()` (device speech and provider speech) is used wherever speech was cancelled; `playReply` hands the text to `speech.read` when a provider is chosen, and never to the device voice afterwards; the long-reply choice no longer loses its selection to a late close report. `browser/index.html`: the Voice providers group. Assets now 48.
- Tests: 8 unit tests in `browser/tests/speech.test.mjs`; 4 browser tests in `browser/tests/dom/speech.test.mjs` using `startStack(..., { voices })`, which starts a stand-in provider (`startFakeVoices`, `shortSound`) and passes `--speech-test-port` to whichever gateway is under test. The test browser now starts with sound allowed without a click. Checked by removal: skipping the review, falling back to the device voice on failure, and keeping the key across providers each fail tests.

- Test setup: `startGateway` in `browser/tests/dom/harness.mjs` now tries again on another port, up to three times, when a gateway does not start, and the error carries the gateway's own last words. Test files run side by side and could be handed the same free port; that failed the Swift job on main once (run for `9e8965c`, re-run afterwards) and three local runs on 2026-11-16. The cause is inferred from the symptom, not observed directly.
- Test setup: the same start check now reads the page it fetches to the end. `index.html` passed 64 KB in this change (65,431 to 67,115 bytes), and an unread answer of that size made every browser test file fail on CI's Node 22.23.4 with an internal `assert(!this.paused)`; it did not reproduce on Node 22.22.3 locally. The gateway's output is captured in a file in the run's temporary folder.

Known gaps:

- No real key and no real provider sound. The stand-in returns a short WAV labelled `audio/mpeg`; real MP3 from either provider has not been played through this path.
- Sound starts only when the whole answer has arrived. Speed and pitch settings for the device voice do not apply to a provider voice.
- If the browser holds sound back (no click on the page yet), PEA says so after the request, which may already have been billed.
- Prices in the review are a dated quote typed into `speech.mjs`; they will go stale and need the provider's page read again before any change.
- The voice choice is one per browser, not per profile; the approval is per profile.
- One voice request at a time across the whole gateway; Fish Audio lists only the key's own voices.
- The voice-led conversation screens use Read aloud after a reply, so they follow the same path; this was not exercised with a provider voice in tests.

Next action: done in the section above.

## Voice providers, part 1: speech in both gateways — 2026-11-16

**Branch `feature/voice-transports`, development identity `0.1.0-dev.47`.** Owner's choices: both providers go through the owner's gateway; one spending review per tab; on failure say why and stay silent (no change of voice). This pull request is the gateway half only. Nothing in the browser calls it yet. The iPhone source was not read.

Why the gateway: checked on 2026-11-16 with unauthenticated preflight requests, ElevenLabs answers browsers from any origin, and Fish Audio's `/v1/tts` answers a preflight with 404, so a page cannot call it. The owner chose one design for both.

- `browser/server/contract.json` `speech`: paths `/v1/speak` (`provider, key, voice, text`) and `/v1/voices` (`provider, key`); 3,000 characters of text; key and voice patterns; 6 MB of audio, 2 MB of list, 100 voices, 60 seconds, one request at a time; providers `elevenlabs` (`api.elevenlabs.io`, model `eleven_flash_v2_5`) and `fish` (`api.fish.audio`, model `s2.1-pro`) with their fixed paths and key header.
- `browser/server/gateway.py`: `validate_speech`, `speech_voices`, `Gateway.speech_call` (HTTPS with the default certificate checks, one clock for the whole request), `SpeechRefusal`; answers audio as `audio/mpeg` or `{voices: [{id, name}]}`; a provider failure is 502 with `reason` `key`, `credit`, `busy`, `voice` or `failed`; 429 when one is already running. `--speech-test-port PROVIDER=PORT` for tests only.
- `mac/Sources/PEAGatewayCore/Speech.swift` (`SpeechRules`: `validate`, `outbound`, `voicesIn`, `reason`) and `Gateway.swift` (`Client.speak`, `Gateway.outbound`, `speechTestPorts`). The session's challenge handler now lets the system check a server's certificate and still refuses every request for credentials. `pea-gateway` takes `--speech-test-port`.
- Tests: 6 new conformance tests in `browser/server/conformance/run.py` with a stand-in `Voices` server (33 tests; both gateways pass); 1 Python unit test; 3 Swift unit tests (20 in `RulesTests`).
- Checked once by hand, not in any suite: each gateway asked each real provider for voices and speech with a made-up key, and all eight answers were the plain "rejected this key" refusal. That exercises the real HTTPS path and nothing else.

Known gaps:

- No real key has been used, so real audio has never come back through either gateway. The request bodies follow the providers' references as read on 2026-11-16 (ElevenLabs convert and voices; Fish Audio text-to-speech and model list). Neither reference states the audio content type; the gateways accept `audio/mpeg`, `audio/mp3` and `application/octet-stream`.
- Fish Audio's list shows only the key's own voices (`self=true`); a public voice needs its id typed in. The reference does not say outright that `reference_id` is the model's `_id`.
- Prices as listed that day, for the review text in part 2: ElevenLabs Flash $0.04 per 1,000 characters; Fish Audio `s2.1-pro` $15 per million UTF-8 bytes. Neither provider's pages read said whether API text is used for training; ElevenLabs keeps history unless an enterprise zero-retention mode is used.
- ElevenLabs' reference says not to expose a key in client-side code. Here the key is the owner's own, typed into their own tab and sent to their own gateway; part 2 should recommend a key limited to text-to-speech with a credit limit, which ElevenLabs documents.
- The model per provider is fixed in the rules file. One voice request at a time for the whole gateway.
- Audio is buffered whole, not streamed, so a long reply starts speaking only when all of it has arrived.

Next action: done in the section above.

## Changing and removing PEA's own events — 2026-11-16

**Branch `feature/calendar-own-changes`, development identity `0.1.0-dev.46`.** Second of the two calendar pull requests. The iPhone source was not read.

- `browser/connections.mjs`: the calendar route also allows `/events/{id}` for ids matching `eventId`; `call()` takes `match` (sent as `If-Match`) and returns nothing for an answer with no content; `ownEvent(e, profile)` (the rule for what PEA may touch), `Services.ownEvents` (list by `privateExtendedProperty` for mark and profile, 90 days, 12 at most), `ownEventNow` (fetch one, refuse if not PEA's), `changeEvent` (PATCH title and times, `If-Match`, 412 and 404/410 explained), `deleteEvent` (DELETE, `If-Match`, 410 counts as removed).
- `browser/actions.mjs`: `calendarEdits(raw)` (one `pea-calendar` block, `calendar_change` with exactly `ref,title,start,end` or `calendar_delete` with exactly `ref`; ref is `e1` to `e99`), `calendarEditGuidance`, `claimsCalendarEdit`.
- `browser/live-ui.mjs`: `s.ownEvents` filled by `refreshToday` with refs in order; `sharedOwnEvents()` (shared calendar switch on, permission granted, snapshot under 15 minutes old, 8 at most) is both what the model is sent and what a ref can mean; the guidance is added only then; the first message carrying them asks for the sharing review again. `ownEvent(ref)`, `currentOwnEvent(id)`, `editEvent(event, edit)` (fetches again, compares the version, then changes or deletes).
- `browser/app.mjs`: `finishReply` keeps an edit only if its ref resolves, storing the event id at that moment; proposal kind `calendar-edit`; review titles "Change this event in your calendar?" and "Remove this event from your calendar?"; `calendarEdited` receipts; correction for claimed changes.
- Tests: 7 more unit tests (5 in `connections.test.mjs`, 2 in `actions.test.mjs`); 4 more browser tests in `browser/tests/dom/calendar.test.mjs`, where the stand-in Google now filters by mark, serves one event, and honours `If-Match`. Checked by removal: allowing guests fails tests 5 and 7; honouring refs without sharing fails test 8; dropping the version check and `If-Match` fails tests 5, 6 and 7. The removal test found that an answer with no content crashed `call()`; fixed.

Known gaps:

- Never run against a real Google account. Read on 2026-11-16 from Google's reference: patch, delete and get accept `calendar.events.owned` and (patch, delete) `sendUpdates=none`; delete answers with an empty body and 410 if already deleted; `privateExtendedProperty` may repeat and all must match; the versions guide describes `If-Match` with 412 for update and delete but does not name patch, which is why PEA also compares the version itself just before sending.
- Between that last comparison and Google acting there is still a moment in which an edit elsewhere could land if Google ignored `If-Match` on patch.
- The mark is a label, not proof (see the section below). An event another app marked would be offered, and the owner's review is the safeguard.
- Notes cannot be changed. Events with guests, repeating or all-day events are refused. A removal cannot be undone from PEA.
- Refs are positions in the list at the last refresh; they are resolved when the reply finishes. Events more than 90 days ahead, or beyond the first eight, cannot be named.
- English-only detection of "I moved/cancelled…" claims.

Next action: additional voice transports, per the parity sequence, or an acceptance try of the calendar steps with a test Google account.

## Adding approved events to Google Calendar — 2026-11-16

**Branch `feature/calendar-direct`, development identity `0.1.0-dev.45`.** Owner's choices: PEA may add events, and later change or delete only events it added itself; the wider Google permission is a separate opt-in box. This is the first of two pull requests: add only. The iPhone source was not read.

- `browser/connections.mjs`: `eventId`, `newEventId()` (`pea` + 32 hex, valid base32hex), `eventLink()` (only `https://www.google.com` or `https://calendar.google.com`), `Services.addEvent(token, profile, draft, id)` (POST `/calendar/v3/calendars/primary/events?sendUpdates=none&fields=id,status,htmlLink`; body `id, summary, description, start.dateTime, end.dateTime, extendedProperties.private { peaCreated, peaProfile }`; 409 returns `{ already: true }`; an answer with another id or `cancelled` is refused). `call()` now puts the HTTP status, and nothing else, on the `ServiceError`.
- `browser/live-ui.mjs`: `calendarWriteScope`; `#google-calendar-write` asks for it in place of the read-only scope; `s.google.calendarWrite` is set only from the scopes Google actually granted; `eventAccount()` (account email or null) and `addEvent(draft, id)` (through `run`, then refreshes Today).
- `browser/app.mjs` `proposalButton`: with `eventAccount()` the review is "Add this event to your calendar?" and names the account; after approval it re-checks profile, conversation, proposal and account, then adds. `eventIds` keeps one id per reply; `calendarAdded` turns the button into a receipt. Both are cleared with the other proposals and are not restored after reload. Without the permission the file flow is unchanged.
- `browser/actions.mjs` `calendarGuidance` and the "did not schedule" correction were reworded. `browser/index.html`: the new box and its explanation.
- Tests: 4 unit tests in `browser/tests/connections.test.mjs`; 4 browser tests in `browser/tests/dom/calendar.test.mjs` against a stand-in Google (sign-in script, account, folder list, calendar) answered by the test. `harness.mjs` routes can now answer with other text, see the request, and allow a sign-in header. Checked by removal: ignoring the granted scopes fails test 3; a new id per try fails test 2.

Known gaps:

- Never run against a real Google account. Read on 2026-11-16 from Google's Calendar API reference (events insert, events list, the Events resource, the errors guide and the scopes page): `calendar.events.owned` authorizes both insert and list; a caller-chosen id is base32hex, 5 to 1024 characters; a repeated id answers 409 `duplicate`, though Google says it cannot guarantee every collision is caught at creation; a `dateTime` with an offset needs no `timeZone`.
- `extendedProperties.private` is private to the owner's copy of the event, not to this Google client (unlike Drive's `appProperties`). Another app with calendar access could set PEA's mark. The second pull request must treat it as a label and still show the owner the exact event before any change.
- Add only. No change or delete, guests, recurrence, all-day events, time zone names (instants are UTC) or other calendars.
- With the permission granted there is no way to get the file instead.
- Google's token allows seeing, changing and deleting events on every calendar the account owns for up to an hour; PEA's own code limits itself to adding to the main one.
- The box is not remembered per profile; it is read when the owner presses Connect.

Next action: done in the section above.

## Her days — 2026-11-16

**Branch `feature/her-days`, development identity `0.1.0-dev.44`.** Owner's choices: both a model-written week and notes from Chat; notes are kept with a notice, not approved one by one. The iPhone source was not read.

- `browser/days.mjs` (pure): `dayLimits`; `dayKey`, `dayName` (local calendar days); `weekDays`, `weekPrompt`, `weekRequest`, `parseWeek` (one clean line per asked-for day, at least 3); `noteGuidance`, `dayNote(raw, now)` (exactly one `pea-life` block, the only PEA block in the reply, fields `op,text,when`, when yesterday/today/tomorrow); `addNote` (3 a day, no repeats), `addWeek` (replaces written lines for its days, keeps Chat notes), `pruneEntries` (14 back, 7 ahead, 40 lines), `validSavedDays`, `daysContext` (3 days either side, about 1,500 characters), `describeWeekRequest`, `describeWeek`.
- `browser/days-ui.mjs`: `installDays(...)` returns `{ render, pick(), noteFrom(raw), count() }`. Storage `localStorage` `pea-days-v1` = `{ notes, entries: [{ day, text, from }] }`, Personal only. Turning notes on has its own review.
- `browser/live-ui.mjs` `chat`: `hooks.days()` only on Chat with `shareIntro`; context and, when notes are on, `noteGuidance` are appended to the system message. The fingerprint holds only whether days and notes are shared, so a new line does not ask again; the review shows the current lines.
- `browser/app.mjs` `finishReply`: `days.noteFrom(raw)` runs only when `offer` is true (complete and not written with a page shared) on Chat. `browser/canon-ui.mjs` exposes `cards()`. `browser/index.html`: `#days-section`. Assets now 46.
- Tests: 10 unit tests in `browser/tests/days.test.mjs`; 5 browser tests in `browser/tests/dom/days.test.mjs` (nothing without home, Personal and approval; one request with none of the owner's other answers; unsafe lines and unasked days dropped; second review; delete and reload; notes off by default and reviewed when turned on; a note is kept with a notice and hidden from the reply; it returns marked as fiction without a new review; repeats, unsafe notes and notes beside another action are not kept; nothing with sharing off, with a page shared, or in Work).

Known gaps:

- No real model has written a week or a note through this. Whether models use the `pea-life` block sensibly is untested.
- Notes are the model's words kept without per-note approval, by the owner's choice; the checks are on shape and content, not truth or taste. A note cannot be tied to what the reply's visible text said.
- A note is honoured whenever notes are on, even if that request did not carry the guidance (for example sharing was just turned off).
- English weekday names; days follow the browser's local date. No timeline view beyond the list.
- Lines are outside the encrypted library and are not cleared by locking it.

Next action: direct calendar changes, per the parity sequence, or try her history and her days with a real model first.

## Her history cards — 2026-11-16

**Branch `feature/her-history`, development identity `0.1.0-dev.43`.** Design follows the owner's written description of the iPhone behavior (the model writes the cards in one owner-triggered request; about 26 cards, 8 on the place and 18 invented; 0 to 2 cards per chat message). The iPhone source and its notes file were not read; the prompt and rules here are this repository's own.

- `browser/canon.mjs` (pure): `canonLimits` (6 to 40 cards, 26 asked for, text 420, facts 6000, 2 per message, gap 8); `homeAnswer`; `historyPrompt({ home, persona, facts })` and `historyRequest`; `parseCanon(raw)` (complete top-level objects of the first JSON array, so a cut-off reply keeps whole cards; drops over-long, tagless, credential-like, address-bearing or `pea-` cards; assigns `card-N` ids); `validSavedCanon`; `askedAboutHer` (English patterns); `selectCards(cards, message, sinceLast)`; `canonContext`; `describeHistoryRequest`; `describeCards`.
- `browser/canon-ui.mjs`: `installCanon(...)` returns `{ render, pick(message), sent(count), count() }`. Storage `localStorage` `pea-canon-v1` = `{ made, cards }`, Personal only, unencrypted. Flow: optional reviewed read of one page (`live.readPage`, redirects not followed) → `live.compose` review and request → `parseCanon` → "Keep these cards?" review → save.
- `browser/live-ui.mjs`: new `compose({ title, about, system, user })`, a reviewed one-off request to the profile's Chat model that adds nothing from chat, interview or services and returns the text; callers wrap it in `run`. In `chat`, `hooks.canon(text)` is consulted only on the Chat surface with `shareIntro` on; chosen cards are appended to the system message, the kept set's stamp is in the approval fingerprint, and the review lists the whole set. `hooks.canonSent(count)` is called on dispatch.
- `browser/memory-ui.mjs`: `context()` also returns `assistantHome`. `browser/index.html`: `#canon-section` in the library dialog. Assets now 44.
- Tests: 12 unit tests in `browser/tests/canon.test.mjs`; 5 browser tests in `browser/tests/dom/canon.test.mjs` (nothing without home, Personal and approval; exactly one request with none of the owner's other answers or chat; hostile and malformed cards dropped and nothing a model wrote runs; second review before saving; delete and reload; a bad reply or a declined set keeps nothing; the place page has its own review and its words are shown before sending; two cards at most in Chat, none when sharing is off, none in Work).

Known gaps:

- No real model has written cards through this yet, so the prompt's quality, and whether 26 cards fit a given model's reply cap (3,500 tokens), are untested. A cut-off reply keeps the whole cards that arrived if there are at least six.
- PEA cannot check that a model kept to the page's facts or invented no real person; the owner's review is the only check.
- One page the owner names, not several pages PEA finds. No year field and no timeline view.
- Cards are outside the encrypted library, its backup and the profile file, and are not cleared by locking the library.
- Card selection and "asked about her" are English only.
- Dated entries about her days (the iPhone's life timeline, and the owner's request that she know recent and coming days) are not built.

Next action: dated entries about her days, then direct calendar changes, per the parity sequence.

## The Home card: "At a glance" on Today — 2026-11-16

**Branch `feature/home-card`, on `main` after Headlines (#43) was merged; development identity `0.1.0-dev.42`.** Owner's choice: a summary at the top of Today, built from what is already on the page.

- `browser/home.mjs` (pure): `homeLines({ weather, event, todos, headlines, now })` gives the lines in a fixed order, each naming the card it came from; `todoLine` counts open, overdue and due-later-today to-dos by the local day; text is put on one line and cut at 160 characters.
- `browser/home-ui.mjs`: `installHome` draws `#home-card` once per moment of change. A line is a button that opens and scrolls to its card.
- Sources, all already in the page: `installWeather(...).summary()`, `installTodos(...).open()` (this profile's open items; none in Blended), `installHeadlines(...).top(3)`, and the first event of a connected calendar (`schedules[profile].calendarOn`); the sample event is never shown. Weather, to-dos and headlines call a `changed` hook after they draw; `renderSchedule` and opening Today redraw it too.
- No request is made for the summary and nothing in it is passed to `live.chat`. Assets now 42.
- Tests: 5 unit tests in `browser/tests/home.test.mjs` (215 unit in all); 2 browser tests in `browser/tests/dom/home.test.mjs`: empty until a card has something; to-do, weather and headline lines appear and go as their cards change; a headline title with markup is text; a line opens its card; only the Headlines card contacted the stand-in site, once; no summary text in a model request; to-dos follow the profile.
- Fix carried in the same change: `busyChanged` in `browser/app.mjs` now also calls `board.render()`. Before, a board redraw during a request left `#board-capture`, `#board-command-run` and `#board-mic` disabled after it ended (seen once in CI as a timeout in the drag-and-drop test). Guarded by "the board’s buttons come back when a request ends…" in `browser/tests/dom/dragdrop.test.mjs`, which fails without the fix; 75 browser tests in all.
- CI note: on 2026-11-16 two runs failed only because headless Chrome did not start on the runner; the same commits passed in parallel runs. Not a product fault.

Known gaps:

- The calendar line was not exercised with a connected Google calendar in tests (no real accounts in tests); it reuses the event title and start text the Upcoming card already shows.
- Overdue and due-today counts refresh when Today is opened or a card changes, not on a timer.
- What the iPhone Home card shows is unknown here; this is the owner's stated web design, not a comparison.

Next action: her history and daily life, per the parity sequence, or an independent review of the reader first.

## Headlines on Today — 2026-11-16

**Branch `feature/headlines`, development identity `0.1.0-dev.41`.** Owner's choices: feeds the owner adds (no news service, no built-in list); shown to the owner only; refreshed only on a click; the Home card is to be a summary at the top of Today and is the next slice.

- Rule first: `contract.json` `reader.contentTypes` gained `application/rss+xml`, `application/atom+xml`, `application/xml`, `text/xml`, and `reader.accept` names them. Both gateways read the list from the contract, so no gateway code changed. Conformance reads four feed-typed pages on both gateways (still 26 plus 1 opt-in). Assets now 40.
- `browser/feeds.mjs` (pure): `readFeed` (RSS 2.0, RSS 1.0/RDF and Atom by a bounded scan with `indexOf`, no DOM and no XML parser; titles reduced to one plain line through `pageText`; 20 items a feed), `headlineLink` (https to a named site only; the reading address is the same without its fragment and must pass `pageAddress`), `mergeHeadlines` (newest first, 30), `validSavedFeeds`, `describeFeed`, `headlineDate`.
- `browser/feeds-ui.mjs`: `installHeadlines`. Saved in `localStorage` `pea-headlines-v1` as `{feeds:[{url,name}]}`, for the browser, not per profile; titles are held for the tab only. Add = review, one read, must parse as a feed. Refresh = one read per feed, one at a time. A moved feed is reported with its new address and not followed. Returns `top(n)`, `refreshedAt()`, `count()` for the coming Home card.
- **Read in Chat** calls `research.read(address, 'feed', name)`; `describeRead` has a `feed` wording. Headlines are not passed to `live.chat` anywhere.
- Tests: 12 unit tests in `browser/tests/feeds.test.mjs` (210 unit in all); 5 browser tests in `browser/tests/dom/headlines.test.mjs` against the stand-in site: nothing asked before approval or without Refresh or on reopening; one request per read with nothing of the owner's; titles are text (markup and script in a title do nothing; non-https links are not links); only address and name saved; no headline in any model request; Read in Chat goes through the page review; non-feeds, moved feeds, errors and private names refused in PEA's words; one failing feed leaves the rest.

Known gaps:

- Only UTF-8 feeds (the reader's rule), up to 2 MB. No images, summaries or categories. No discovery of a site's feed from its home page. Feeds that need a sign-in or a non-443 port cannot be added.
- The feed list is per browser, not per profile, as with weather.
- `application/xml` and `text/xml` mean the reader will now return any small public XML document as text. It is still one GET to a public https site with nothing of the owner's.
- Not tried against a real feed through the app by anyone. No independent security review. Not compared with the iPhone app.

Next action: the Home card: a summary at the top of Today (weather now, next event, to-dos due today, top headlines) built only from what the page already holds.

## Public research, part 2: the page's review and reading flow — 2026-11-16

**Branch `research/page-flow`, development identity `0.1.0-dev.40`.** The app now uses the reader from part 1. No gateway or contract rule changed; `contract.json` only lists the two new served files (assets now 38).

- `browser/research.mjs` (pure): `pageAddress` (the page's own check of an address, the same shape the server accepts; the server stays the authority and also refuses private names), `readProposals` (one `pea-read` block, exactly `{"op":"read","url"}`), `ownerRead` (the owner's whole message is `read https://…` or `fetch https://…`), `readGuidance`, `claimsRead`, `pageText` (HTML to plain words with its own small scanner, no DOM: scripts, styles, menus, footers, forms' controls, frames and drawings dropped; entities decoded; invisible and text-reordering characters removed; cut to 6,000 characters), `readFailure` (PEA's own words per status; the server's and site's wording is never shown), `describeRead` (the review text).
- `browser/research-ui.mjs`: `installResearch`. One kept page per tab, tied to the profile it was read in; shown in `#context-page` above the chat with **Stop sharing**; dropped on profile change and when the chat is replaced. A redirect is a second review naming the new address; three approved reads at most. A page whose kept words look like a credential is not kept.
- `browser/local-model.mjs`: `LocalModel.read(key, url)` calls `/v1/read`; the answer must echo the address asked for.
- `browser/connections.mjs` `body({ page })`: the words go in the system message, labelled as untrusted quoted data from a stranger. `browser/live-ui.mjs`: Chat only; the page is part of the sharing fingerprint, so a new or changed page always brings the "Before sharing with your model" review back, and the review shows the address and the exact words. `readGuidance` is sent only in Chat and only when the server's token is connected.
- The rule "retrieved content cannot grant tools" is enforced in `app.mjs` `finishReply`: a reply that was requested while a page was shared (`sourcedReplies`) has no proposal parsed from it at all, of any kind, and says so if it carried an action block.
- `browser/server/releases.py`: the package file limit is now `MAX_FILES = 200` (was 100, with 101 for the manifest's list); `WEB-FILES.json` reached 101 names. No release exists yet, so no installed verifier is affected.
- Tests: 14 unit tests in `browser/tests/research.test.mjs` (198 unit in all); 6 browser tests in `browser/tests/dom/research.test.mjs` against a stand-in site (`startFakeSite`, and `startStack(reply, { site })` in the harness, which starts the gateway with `--reader-test-site` / `--reader-test-resolve`; for Python that means `gateway.py` directly, since `local.py` has no test options). They check: nothing is read on a proposal or a cancel; the site gets one request with no cookie, authorization, referer or origin; nothing from the page runs or loads; hidden text is shown to the owner; the model gets the words only after the review; a sourced reply offers no button; a moved page asks again; private, missing, secret-bearing and empty pages are refused in PEA's words; profile change and new chat drop the page. Removing the sourced-reply rule makes its test fail (checked by hand once).

Known gaps:

- No search. No link following (the kept words carry no link addresses). No PDF, images or script-rendered pages. Only the first 6,000 characters of words are kept.
- Text a browser would hide (for example `display:none`) is kept and shown, not removed; the owner sees it in the chip and in the review.
- The no-action rule covers replies requested while a page is shared. After **Stop sharing**, earlier replies written with the page are still in the chat history sent to the model; every action still needs its own review.
- A model can be led by one page to suggest another address only after the page is no longer shared; the owner reviews the exact address each time. Nothing private should be in an address; the review says so but cannot check it.
- The reader and this flow have had no independent security review. Not compared with the iPhone app's research behavior.
- Run by hand in a browser only through the automated tests' stand-in site, plus one live read on the owner's preview if they try it.

Next action: headlines and the Home card (the rest of the old parity row), or an independent review of the reader first.

## Public research, part 1: the gateway's page reader — 2026-11-15

**Branch `research/gateway-reader`, development identity `0.1.0-dev.39`.** The owner chose public research as the next 0.2 piece. This part is the gateway side only; no page code calls it yet.

- Rule first: `contract.json` gained `reader`. `POST /v1/read {"url"}` with the token. Answers: 200 `{"outcome":"page","url","type","text"}`; 200 `{"outcome":"redirect","url","location"}` (never followed); 400 for an address outside the grammar; 422 when the name leads to a refused address; 429 when two reads are already running; 502 for everything about the site (not found, unreachable, error status with `status`, not text, compressed, over 2 MB, not UTF-8, over 15 seconds, redirect to somewhere not allowed).
- Address grammar, identical in both: `https://name[:443][/path][?query]`, printable ASCII, at most 2,000 characters, no user name, other port, fragment or backslash; the name needs a dot and a final label starting with a letter, so no numeric address in any form; final labels in `refusedSuffixes` are refused.
- Addresses: every address the name resolves to must be outside `refusedNetworks` (loopback, private, link-local, carrier-grade NAT, documentation, multicast, reserved, IPv4-mapped, NAT64, 6to4, Teredo, unique-local). The connection goes to the first checked address, not to the name again; TLS is verified against the name.
- Sent to the site: `Host`, the fixed `User-Agent` and `Accept` from the contract, `Accept-Encoding: identity`, `Connection: close`. Nothing of the owner's.
- `browser/server/gateway.py`: `reader_target`, `reader_refuses`, `PinnedConnection`, `Gateway.read_page` with one timer that cuts the connection at 15 seconds. `mac/Sources/PEAGatewayCore/Reader.swift`: `ReaderRules`, `PageRead` (Network.framework to the checked address, explicit certificate check, own response and chunk reader).
- Test stand-ins, on both gateways and never set by `local.py` or the Mac app: `--reader-test-site NAME.example=PORT` and `--reader-test-resolve NAME.example=ADDRESS[,ADDRESS]`. Names must end in `.example`, which is otherwise a refused suffix.
- Tests: conformance now 26 plus 1 opt-in, passing on both gateways: page types, exact request headers, redirects reported and five bad ones refused, error pages not passed on, nine kinds of non-page refused, a dead site, two slow reads cut off and a third refused with 429, 13 names leading to refused addresses, 47 addresses outside the grammar, 13 malformed bodies, token and origin checks. `PEA_CONFORMANCE_LIVE=1` runs the one test that uses the internet; it was run once by hand on each gateway and passed (a real page read, a public name that points at this machine refused, four bad certificates refused). Swift unit tests: 3 new (grammar, addresses, chunks).

Known gaps:

- Nothing in the app uses the reader yet. Part 2 is the page: a model proposes an address, the owner approves that exact address, the text is reduced to plain words in the page, and it is shared with the model only under the model-sharing review. Retrieved text must never be able to grant an action.
- The reader has had no independent security review. Name lookups use the system resolver; a system-wide proxy or VPN is not consulted or detected.
- Only UTF-8 pages are read. No PDF, no images, no JavaScript-rendered pages, no search engine.
- The live test depends on third-party sites and is not run in CI.

Next action: part 2 as above, with browser-level regression tests against the stand-in site.

## Weather on Today — 2026-11-15

**Branch `feature/weather-card`, development identity `0.1.0-dev.38`.** First web piece of "public research, weather, headlines, Home card". Owner's choices: weather first; Open-Meteo as the source.

- Evidence read on 2026-11-15 from open-meteo.com (terms, pricing, forecast and geocoding documentation): free service needs no key and is for non-commercial use only, under 10,000 calls a day; data is CC BY 4.0 and needs a credit; logs may hold network addresses and coordinates and are deleted after 90 days; the operator is in Switzerland. The National Weather Service (US only) and MET Norway (asks browsers not to call it directly) were read and not chosen.
- `browser/weather.mjs` (pure): `placeQuery`, `placesURL`, `readPlaces` (at most five, positions rounded to two decimals), `forecastURL`, `readForecast` (strict; any surprise throws), `describeWeather`, `validSavedWeather`, `weatherConsent`.
- `browser/weather-ui.mjs`: the card. The first request in a page waits for a review; a saved place (`localStorage`, `pea-weather-v1`, place and unit only) is fetched on load, on Refresh, and on returning to a tab whose forecast is over 30 minutes old. Requests carry no credentials or referrer and follow no redirect. Turning off removes the saved place.
- `browser/index.html` and `browser/server/contract.json`: the card's markup; `connect-src` gains the two Open-Meteo addresses (both gateways read the contract); `weather.mjs` and `weather-ui.mjs` are in the served file list.
- Tests: `browser/tests/weather.test.mjs` (5) and `browser/tests/dom/weather.test.mjs` (2 browser tests with the service faked by the harness: off by default, decline, agree, lookup, markup in a place name shown as text, forecast, units, credit, nothing in a chat request, failed and malformed refresh, reload, turn off, not found, lookup failure).

Known gaps:

- The automated tests never contact Open-Meteo. The real service was asked once by hand from the command line for a well-known city: both answers passed `readPlaces` and `readForecast` in both units, and both addresses allow a browser page on another origin.
- One place, shared by every profile on this browser, saved unencrypted. No hourly view, no alerts, no weather in what a model sees.
- The non-commercial limit is stated in the review; nothing enforces it. A commercial deployment needs Open-Meteo's paid plan, which uses a different address and a key and is not supported.

Next action: the rest of this parity row (public research through a gateway fetcher that checks resolved addresses, headlines, Home card), which needs a contract change and both gateways.

## The profile file as a shared contract — 2026-11-15

**Branch `contracts/profile-file`, development identity `0.1.0-dev.37`.** The owner asked where to find an iPhone export to import; there is none, because the import reads only the web's own file. This slice writes that file's format down so the iPhone app can adopt it. No app behavior changed.

- `browser/docs/CONTRACTS.md`, section "The profile file": the four outer fields, PBKDF2-HMAC-SHA-256 (600,000 rounds for v2, 310,000 for v1), AES-256-GCM with the format name as additional data, the inner `profile` and `introduction`, the seven original and nine later answers with limits in UTF-16 units, and what must be refused.
- `browser/tests/fixtures/ProfileFixtures.json`, version 1: 6 files that must open and 18 that must be refused, sealed with a synthetic passphrase stored in the file and fixed salts. `browser/tests/profile-contract.test.mjs` (3 tests) checks every vector and that the stated limits equal `introductionLimits` and `profileFormats`.
- `browser/profile-transfer.mjs` is unchanged; it already behaved this way.

Known gaps:

- The iPhone app was not read. Whether its interview has the same sixteen answers under these names is unknown and is for its own change to establish.
- No export exists on the iPhone, so the owner still cannot move a profile from it. The vectors were made with Node's crypto and checked with the browser's; no third implementation has read them.

Next action, on the private iPhone side and not from this repository: take a reviewed copy of the fixture file, add an export (and import) that passes it, and report any field that does not fit as a contract change here first.

## The Mac app's update check — 2026-11-15

**Branch `mac/update-check`, development identity `0.1.0-dev.36`.** Owner's choices: checked only on a click; tells the owner and links to the release page, nothing more.

- `mac/Sources/PEALauncherCore/Updates.swift`: `Updates.isNewer` and `Updates.check` follow `browser/releases.mjs` and the check in `release-ui.mjs`: latest release of the configured repository, not a draft or pre-release, tag shaped `v…` and a readable version, and a page address that must equal that repository's own release page for the tag. A stable build also looks its own version up, and a 404 is reported as possibly withdrawn. Every surprise is a plain failure with no link. `GitHubReleases` is the real source: only `https://api.github.com/repos/…`, no cookies, credentials, cache or redirects, 500 KB limit, user agent `PEA`.
- `Launcher.checkForUpdates(from:)`, `Launcher.channel`. Menu item **Check for Updates…**, shown when the build names a repository; the result is an alert with Open Release Page when there is one.
- Tests: `mac/Tests/PEALauncherCoreTests/UpdatesTests.swift`, 7 with a stand-in for GitHub (ordering as on the web, newer, same, older, withdrawn, 14 malformed answers, 5 error statuses, offline, invalid repositories ask nothing, the real source refuses every other address) and 1 that uses the network only when `PEA_LIVE_UPDATE_REPOSITORY` is set. That one was run once by hand against a public repository with releases and passed. `swift test` 28, 1 skipped.

Known gaps:

- This repository has published no release, so the check against it has only been seen to fail politely. The menu item and its alert have not been looked at.
- No automatic check and no download, by the owner's choice. The version comparison exists twice, in `releases.mjs` and `Updates.swift`, with the same test cases but no shared fixture.

Next action: the web features listed for 0.2 in PARITY.md. The owner's steps are unchanged: try the app, the reminders and this menu item by hand; rehearse `mac/SIGNING.md`.

## Reminders as Mac notifications — 2026-11-15

**Branch `mac/reminder-notifications`, development identity `0.1.0-dev.35`.** First 0.2 piece after the Mac app. Owner's choices: the notification shows the to-do's title and is kept by macOS; reminders from every profile are handed over.

- Rule first: `browser/server/contract.json` gained `reminders` (path `/v1/reminders`, fields `id`, `title`, `due`, at most 64 items, id pattern, 120-character one-line title, `due` a whole number of milliseconds up to year 3000). `GET` answers `{"available":bool}`; `POST {"reminders":[…]}` replaces the whole list and answers `{"available":bool,"scheduled":n}`. Both need the token, host and origin checks like the model routes.
- `browser/server/gateway.py`: `validate_reminders`; the list is checked and dropped, and the answer is always not available. `browser/server/conformance/run.py`: `test_reminders_are_checked_the_same_way_and_need_the_token` (21 tests now), passing on both gateways.
- `mac/Sources/PEAGatewayCore`: `Reminder`, `ReminderSink`, `Contract.validateReminders`, the two routes, `Gateway.Options.reminders`. Only reminders still ahead are passed to the sink; the gateway keeps and logs nothing.
- `mac/Sources/PEALauncherCore/Reminders.swift`: `ReminderCenter` (on only when the owner's switch is on and the system permits; remembered in defaults; turning off withdraws) and `SystemNotifications` (`UNUserNotificationCenter`, identifiers `pea-reminder-<id>`, calendar trigger, shown in the foreground too). `Launcher.setReminders`, `remindersOn`, `canRemind`. Menu item **Show Reminders as Notifications**, present only in a packaged app.
- `pea-gateway --reminders-file PATH`: test-only stand-in that writes accepted lists to a file. The browser test harness uses it in Swift mode.
- Page: `remindersForMac` in `todos.mjs`; `LocalModel.reminders`; `todos-ui.mjs` adds the switch `#todo-mac-on` on Today, a review before the first hand-over, re-sending whenever the list changes, and no sending while the saved board is locked or the page has no token. The choice is kept in `localStorage` under `pea-mac-reminders-v1`. When the Mac has the list, the browser's own system notification is skipped.
- Tests: Swift 21 (2 new for the rules, 2 new for the center and the running app with a fake notification service); unit tests for the list and the request; `browser/tests/dom/mac-reminders.test.mjs` with 3 browser tests (one for a gateway that cannot take reminders, two that need `PEA_GATEWAY=swift`: agree, decline, every profile, check off, turn off, reload and reconnect).

Known gaps:

- **No real notification has been shown.** Whether macOS grants notification permission to the unsigned build, what the notification looks like, and the menu item itself are unchecked. The owner tries this by hand.
- Unless `#local-remember` is ticked, the page's token is not kept across a reload, so after one the Mac keeps its last list until the local model is connected again. A to-do checked off in that window still notifies.
- Clicking a notification does not open PEA. No recurring reminders. The Mac holds at most 64, the soonest.
- The to-do review in Chat and the Today text were reworded slightly; no other web behavior changed.

Next action: the owner rebuilds with `mac/build.sh`, turns both switches on and adds a reminder a few minutes ahead. Then the remaining 0.2 items: update check, and the web features listed for 0.2 in PARITY.md.

## The Mac app, steps 5 and 6 of 6: the launcher app and the signing guide — 2026-11-15

**Branch `mac/launcher-app`, development identity `0.1.0-dev.34`.** Stacked on step 4.

- `mac/Sources/PEALauncherCore`: `Launcher` (status, remembered port and model address, start, stop, move to another port, change the model address, find a free port) and `TokenStore` (`KeychainTokenStore` as a generic password in the login Keychain, this device only, not synchronized; `MemoryTokenStore` for tests; `ConnectionToken.make`, 32 random bytes as 43 URL-safe characters). The token is made on first use and is never written to a file, a preference, a log or an address.
- `mac/Sources/PEAMac/PEAMacApp.swift`: a SwiftUI `MenuBarExtra` and a small status window. Actions: Open PEA (default browser), Copy Connection Token (marked as concealed for clipboard managers), Local Model Address… (loopback only), a port offer when the port is busy with an explanation that another port is a separate browser site, Start at Login (`SMAppService`), Releases (from `release.json`'s repository, so a fork points at itself) and Quit. No web view.
- `PEAGatewayCore`: `Gateway.stop(done:)` now drops open connections and reports when the port is free, so the app can restart on the same port; open connections are tracked by object, not counted.
- `mac/build.sh`: release build, then `mac/build/PEA.app` with the binary, the web files named in `contract.json`, `server/contract.json`, `release.json`, a `build-info.json` stamp (commit and whether the tree was modified), `LICENSE`, `NOTICE`, an `Info.plist` (identifier `com.bamcio.pea.mac`, overridable with `PEA_BUNDLE_ID`; local networking only) and an icon made from `pea-icon.svg` with tools that ship with macOS. It never signs. The gateway source and tests are not copied into the app.
- `mac/SIGNING.md`: the owner's steps for Developer ID signing, notarization, stapling and a disk image, with the things to expect on first use. **None of it has been run.**
- CI `mac` job: also runs `mac/build.sh` and checks the bundle.
- Tests on this Mac: `swift test` 17 of 17 (12 gateway, 5 launcher). The launcher tests start a real gateway on a spare port, fetch the page, check the model route needs the token, stop, confirm the port is closed, restart on the same port, and run a second launcher into the busy port and move it. The Keychain test uses a service name made for the run and removes it; it skips where no Keychain is usable.
- The built app on this Mac: launches; stores its token in the Keychain; found port 18770 held by the existing preview and ended up serving on 18771; `/` answers 200, `/v1/models` 401 without the token, `/api/build-info` gives the stamped version and commit; the window shows status, version, model address and Open PEA with nothing clipped.

Known gaps:

- The menu contents, the port-change dialog, the token-copied dialog, the model-address dialog, the Dock icon and Start at Login were **not** checked by an automated look: the screen-control session was interrupted. The window was seen once; the move to port 18771 happened outside the check. These need the owner's eyes.
- Connecting PEA in the browser to a real local model through the app has not been done.
- Built for this Mac's processor only. No sandbox, no update check, no reminders as notifications. The window also appears when opened at login.
- A development token item named "PEA connection token" now exists in the login Keychain of the Mac this was built on.

Next action: the owner tries `mac/build/PEA.app`, then rehearses `mac/SIGNING.md`. After that, the remaining 0.2 items: reminders as system notifications (now built, see above), update check, and the web features listed for 0.2 in PARITY.md.

## The Mac app, step 4 of 6: the browser suite on the Swift gateway — 2026-11-15

**Branch `mac/browser-suite-on-swift`, development identity `0.1.0-dev.33`.** Stacked on step 3.

- `browser/tests/dom/harness.mjs`: `PEA_GATEWAY=swift` starts `mac/.build/debug/pea-gateway` (or the file named by `PEA_GATEWAY_BINARY`) in place of `local.py`, with a token file the harness writes itself. Nothing else in the suite changes, so all 56 browser-level tests drive the app through the Swift gateway. The default is still the Python gateway and the `web` job is unchanged.
- The `mac` CI job now also installs Node 22 and runs the browser suite with `PEA_GATEWAY=swift`.
- Results on this Mac: 56 of 56 against Swift in eight runs one after another and in six runs two at a time; 56 of 56 against Python; 56 of 56 against Swift with the page pretending to be Linux.
- Heavy load, measured for both gateways: with three whole suites running at once (three Chromes), tests time out waiting for the browser on **both** gateways (Python in 11 of 12 runs, Swift in 12 of 12, before the connection fix in step 3). That is the machine, not a gateway, and running suites side by side is not supported. It did lead to the connection-counting defect recorded under step 3, which was real.
- In passing, on step 2's branch: the drag-and-drop test clicked Add to Inbox before the app had re-enabled it after a reply, and failed once in CI. It now waits for the button.

Known gap: the comparison under heavy load was not repeated after the connection fix.

Next action: step 5, the Mac app itself (menu-bar and Dock launcher, Keychain token, port handling, open in browser, start at login, `mac/build.sh` for an unsigned build).

## The Mac app, step 3 of 6: the Swift gateway — 2026-11-15

**Branch `mac/swift-gateway`, development identity `0.1.0-dev.32`.** Stacked on step 2.

- `mac/` is a Swift package with no third-party dependencies (tools version 5.9, macOS 13 or later). `PEAGatewayCore` is the gateway; `pea-gateway` is a command-line tool around it for tests and development; `mac/README.md` is the folder's guide.
  - `Gateway.swift`: a Network.framework listener bound to `127.0.0.1`, one serial queue for all state, one request per connection, connection and model-request limits, the request deadline and idle timer, model list, chat streaming with the size and time limits. Calls to the model server use one ephemeral `URLSession` with system proxies, cookies, credentials, caching and redirects all turned off.
  - `Rules.swift`: loads `contract.json` (no built-in fallback for any value), chat validation, the loopback-only model address, the token check on a SHA-256 digest in constant time, token-file checks, build identity, and file reads that open every path part with `O_NOFOLLOW`.
  - `JSON.swift`: a small strict JSON reader and writer. Foundation's reader cannot tell `1` from `1.0` or `true` from `1` reliably and accepts repeated keys, and the rules depend on those differences. Numbers keep their original text.
  - `HTTP.swift`: a narrow request-head reader (64 KB, 100 headers, no folded lines, deciding headers at most once).
- Results on this Mac (Swift 6.4): `swift test` 12 of 12; conformance 19 of 19 against Swift, Python 3.9 and Python 3.14; gateway, local and release tests 32 of 32.
- Writing the second gateway showed five places where the two languages would have read the same request differently. Each was closed by making both refuse it, with a conformance case: repeated JSON key, `NaN`/`Infinity`, UTF-16 or byte-order-marked bodies, half of a surrogate pair in message text, and a repeated deciding header. In Python these are `strict_json`, one `encode` in `validate_chat` and the first check in `Handler.boundary`. The conformance suite also now checks that message text with accents, emoji, quotes, a backslash and control characters reaches the model server unchanged.
- A defect found before merge, by measuring file serving with six tabs loading at once: the Swift gateway gave a connection's place back only when the system reported the close, so finished connections were still counted for a moment and about 1 request in 500 was refused at the 64-connection limit. Python refused none. `Client.close` now gives the place back at once, and the conformance suite has a six-tab test (20 tests in all) that fails on the old code and passes on both gateways.
- Repository rules: `tools/check_repository.py` also allows the files in `mac/MAC-FILES.json`, with the same scans. `AGENTS.md`, `README.md` and `CONTRIBUTING.md` say the repository holds PEA Web and its Mac launcher. CI has a second job, `mac`, on a macOS runner: build, Swift tests, conformance against `pea-gateway`. The `web` job is unchanged and needs no Mac. Branch protection still requires only `web`; the owner may want to require `mac` too.

Known differences from the Python gateway, also listed in `mac/README.md`: no `--public-origin`; build identity without Git or the installed-manifest re-check; malformed or oversized request heads get a JSON answer; no `Server` or `Date` header. Known gaps: the Swift source has had no independent review; the 45-second upstream timeout and 180-second stream limit are set but not exercised by a test; the browser-level suite has not yet been run against Swift.

Next action: step 4, a `PEA_GATEWAY=swift` switch in `browser/tests/dom/harness.mjs` so the 56 browser-level tests run against the Swift gateway in the `mac` job.

## The Mac app, step 2 of 6: gateway conformance suite — 2026-11-15

**Branch `mac/conformance-suite`, development identity `0.1.0-dev.31`.** Stacked on step 1.

- `browser/server/conformance/run.py`: 19 black-box tests. It writes a temporary token, starts a synthetic OpenAI-compatible server, launches the gateway as a child process and speaks plain HTTP and raw sockets to it. It imports nothing from `gateway.py` and takes every number from `contract.json`. By default it launches the Python gateway. `PEA_GATEWAY_COMMAND` (a JSON array) names another one, which is given `--port`, `--upstream`, `--token-file` and `--root` (the `browser/` folder). The Swift command-line gateway in step 3 must accept those four options.
- Covered: every listed file byte for byte under `/` and `/browser/`; nothing outside the list (server files, docs, tests, traversal, encoded dots, trailing slash, query, different case); the import graph from `app.mjs` is fully served; foreign host or origin gives 403 on every route and never reaches the model server; the token is accepted only as a bearer header (not in the address, a cookie or another scheme); model list filtering, the 100-model cap and no forwarded credentials; a valid chat forwards only the allowed fields with the defaults; 27 malformed bodies plus bad JSON, deep nesting, wrong content type, oversized length and chunked bodies all give 400 before the model server; an unlisted model gives 409; model server failures give 502 with none of its text; two model requests at once and then 429 while pages still load; the 2 MB reply cap; no other route, method or proxying; public build identity without private state; idle connections, a burst of 25, connections beyond the limit closed unanswered, and the 20-second trickle cut-off. A run takes about 25 seconds, most of it the deadline test.
- The suite found one difference between Python versions on its first run: newer versions of Python's HTTP server turn a doubled leading slash into one before the gateway sees the address, so `//app.mjs` was served on Python 3.14 and refused on 3.9. `Handler.boundary` now refuses such a request from the original request line with 404, after the host check and before the token check. The rule for both gateways: the address is used exactly as sent, with no normalizing.
- Passing locally on Python 3.9 and 3.14. `test_gateway.py` stays: it tests Python internals the black-box suite cannot see.

Known gaps: the suite does not test the 45-second upstream timeout or the 180-second stream limit (too slow for every run), nor reachability from another machine (it needs a second address). Those stay in the owner acceptance checklist.

Next action: step 3, the Swift gateway core and `pea-gateway` command-line tool under `mac/`, passing this suite, with the repository rule changes for the `mac/` folder.

## 0.2 begins: the Mac app, step 1 of 6 — 2026-11-15

The owner chose the Mac app as the first piece of 0.2 and settled its shape: a menu-bar and Dock launcher that runs PEA's gateway and opens PEA in the owner's normal browser (no embedded web view, because Google sign-in and speech recognition do not work in one); the gateway rewritten in Swift inside the app so no Python is needed; the code in this repository under `mac/`; an unsigned development build first, with signing and notarization left to the owner. Six steps, one pull request each: (1) shared rules file, (2) black-box conformance suite against the Python gateway, (3) Swift gateway core and a command-line tool that passes the same suite, with a macOS CI job and the repository's web-only rules amended for `mac/`, (4) the browser suite against the Swift gateway, (5) the app itself, (6) a signing hand-off document.

The plan exists to control one risk: two gateways drifting apart. Hence one source for the rules, one black-box suite run against both, and the whole browser suite run against the Swift one.

Working method from the owner, 2026-11-15: design and security-sensitive code on the main model; test runs, repeated runs, CI watching and looking at the running app in Sonnet subagents that report compactly.

**Step 1, branch `mac/shared-gateway-rules`, development identity `0.1.0-dev.30`.** `browser/server/contract.json` (version 1) now holds the static file allowlist, the headers sent on every answer, the headers of a streamed answer, every limit, the allowed chat fields and roles. `gateway.py` reads it at import and keeps no copy of any value; a new test checks the two agree, pins the limits the review settled on, checks the headers on a live answer and that the file itself is not served. No behavior change: 32 gateway and release tests pass on Python 3.9 and 3.14, 174 unit, 56 browser.

A Sonnet test run exposed a harness weakness: one browser run hung for ten minutes. If starting the test stack stalled past a hook's time limit, the processes already started were never stopped and kept the run alive. `harness.mjs` now registers every process it starts, kills them when the run exits and never lets them hold it open; the gateway probe has a time limit; and starting the stack has its own 45-second limit that stops whatever was started.

## Stability pass — 2026-11-15

Branch `test/stability-pass`, development identity `0.1.0-dev.29`. No application code changed; the pass found no new defects.

`browser/tests/dom/stability.test.mjs` adds nine browser tests: (1) model errors of three kinds reported plainly, with one attempt each, no upstream text shown and the app usable afterwards; (2) a reply cut off mid-stream keeps what arrived, hides the half-received action block and offers nothing; (3) Stop ends a slow request and the stopped reply never arrives later; (4) leaving the page during a request starts clean; (5) thirty turns, with at most fourteen messages sent and early ones no longer sent; (6) 200 stories and 200 to-dos, with the 201st of each refused with a reason; (7) a file just under 4 MB attached, with only a bounded excerpt in the review and the request; (8) two tabs on one encrypted board, where the stale tab is stopped with a notice and its write never reaches storage; (9) an encrypted library with no readable text in IndexedDB, nothing shown while locked after reload, a wrong passphrase refused and the conversation back after unlocking. Every test also asserts the page threw no uncaught error and logged no console error.

Harness additions: the synthetic model can answer with an error status, drop the connection mid-reply or delay; pages record uncaught exceptions and console errors in `page.errors`; `newPage(beside)` opens a second tab sharing the first one's storage.

What the pass taught: the gateway reports every failure of the owner's model server with the same message, by design; a cut-off stream has its own message; opening a saved library asks for confirmation before replacing the tab's contents.

`browser/docs/OPERATOR-ACCEPTANCE.md` gains section 7, the checks only the owner can do for 0.1.0: Safari and Firefox, a real pointer drag, Reduce Motion, a phone, a real model for each action, a real Google Doc created, replaced and refused after a hand edit, the Drive confirmation step, encrypted to-dos, and the release manager. README now states the browser versions the interface relies on and that tests need Node 22.

Totals: 174 unit, 56 browser, 31 gateway and release.

What is left for 0.1.0 is not code: the owner's acceptance run, the production signing key (created by the owner, never by an agent), then setting the version to `0.1.0`, building, signing and publishing.

## Review items L7 and L8 — 2026-11-15

Branch `fix/release-standing-and-drive-marker`, development identity `0.1.0-dev.28`. These were the last two open items from the 2026-11-11 review.

**L7, withdrawn and older releases.** `browser/server/releases.py`: `version_key` orders versions by semantic-version precedence; `revoke` records a staged release in `revoked.json` under the install root with a reason; `activate` refuses a withdrawn release and refuses a version older than the one in use unless `allow_older` is set (`--allow-older`); `rollback` passes `allow_older` but still refuses a withdrawn previous version; `list` reports withdrawn releases. `browser/releases.mjs` gains `releaseStanding`, used by Check for updates in `release-ui.mjs`: a stable build also asks whether its own version tag is still published and warns if it is not, or if it is newer than the latest published stable version. Development builds are told they are ahead as expected.

**L8, the Drive mark.** Files PEA creates carried only `properties.peaCreated`, which any app with access can read or set. `connections.mjs` now also writes `appProperties.peaCreated`, private to this app's Google client, on every creation path, and exports `madeByPEA` (private mark) and `labelledPEA` (public label). Only the private mark unlocks the two privileged behaviors: `maybeAutoAttach` in `live-ui.mjs` and `replaceDocument`. The public label is kept because the iPhone app uses a different Google client, cannot see private marks, and recognizes files by the label. Migration: `Services.confirmCreated` sets the private mark on up to 25 labelled files after re-checking membership, version, name and label for every file before writing anything; the owner reaches it through a Confirm files PEA created button that appears only when such files exist and shows the list in a review. Unconfirmed files are labelled as such in the file list and are otherwise treated like files the owner added.

Tests: 4 release-manager tests (31 gateway and release); 1 unit test for the update messages and 2 for the Drive mark and confirmation, with the existing Drive tests updated (174 unit); 4 browser tests for the update check, with GitHub's answers supplied through a new `Page.route` in the harness, asserting the two questions asked, no credentials and no referrer (47 browser, three consecutive clean runs each as Mac and as Linux).

Limits: the Drive changes are covered by unit tests against a synthetic Drive only, because tests cannot sign in to Google; the confirm step and the changed labels need owner acceptance with a real account. Files created by the iPhone app will show as not confirmed on the web until the owner confirms them. The withdrawn-release list is local to the machine, not a signed notice from the publisher.

Next: the stability pass (soak tests, Safari and Firefox, owner acceptance) and the release, which needs the owner's production signing key.

## Contracts, shared fixtures and the parity matrix — 2026-11-15

Branch `docs/contracts-and-parity`, development identity `0.1.0-dev.27`. No application code changed.

`browser/docs/CONTRACTS.md` defines what the two apps share: how a model asks for an action, the fields and limits of `pea-task`, `pea-doc` and `pea-open`, the Web-only `pea-story`, copy boxes, the honesty rules, the assistant's name, and how to change a contract. `browser/tests/fixtures/ActionFixtures.json` (version 1) holds 29 synthetic vectors plus honesty examples and the limits; `browser/tests/contracts.test.mjs` checks every vector and the limits against this app's parsers, so the file cannot drift from the code. Vectors marked `web_only` are the deliberate browser differences. `PolicyFixtures.json` is untouched, so its recorded digest still holds.

`browser/docs/PARITY.md` now opens with one table of shared features with a status for each app, a Web-only table, the list of things neither app has, and the steps for keeping the two in step. The per-feature sections below it are unchanged. iPhone statuses come from the private features note the owner approved as the source and from the earlier matrix; they were not re-verified against a running iPhone build.

Not aligned yet and said so in the contracts page: `pea-email`, `pea-calendar` and `pea-nav` are Web formats that differ from the iPhone's email and calendar actions and have no vectors. The iPhone app has not taken a copy of the fixtures; that is a separate change in its own repository.

Checks: 171 unit tests (7 new), 43 browser, 27 gateway and release, source and boundary checks. Next: review items L7 and L8, then the stability pass and release.

## Honesty, assistant name and remembered delivery — 2026-11-15

Branch `feature/honesty-and-name`, development identity `0.1.0-dev.26`. Fourth parity slice.

`browser/honesty.mjs` is pure: `honestyRule` (sent with every request), `sincereQuestion`, `claimsHuman`, `admitsAI`, `needsHonestyCorrection` and the fixed `honestyCorrection`; plus `assistantName` (a strict label, falling back to PEA) and `nameLine`. `live-ui.mjs` appends the rule and the name line to the system message, shows the name in the model-sharing review and adds it to the approval fingerprint. `app.mjs` runs the check in `finishReply` against the owner's last message on that surface and appends the sentence once. `memory-ui.mjs` passes `assistantName` in the request context and keeps the delivery switch in `localStorage` (`pea-presence-v1`, two booleans) through new helpers in `presence.mjs`; it is no longer cleared on lock, unlock or restore.

Tests: 5 unit tests for honesty and names, 1 for the delivery preference; 3 browser tests (a human claim corrected whatever was asked, a dodged sincere question answered by the app, a plain answer and a figure of speech left alone; the name in the review and the system message, a new review when it changes, and an instruction-like name not sent; the delivery choice surviving a reload per profile). The Copy button's "Copied" label could vanish at once, because the conversation is sometimes redrawn just after a reply and the redraw replaces the button; CI caught this as an intermittent failure. Copying itself always worked. A notice now confirms it and the test checks the notice. Totals: 164 unit, 43 browser (four consecutive clean runs each as Mac and as Linux), 27 gateway and release.

Limits: the patterns are English only. A sincere question in another language, or a human claim worded outside the patterns, is not caught by the app and relies on the rule sent to the model. The home-city parser from the plan is deferred to the 0.2 slice that uses it (weather and the Home card), since nothing here would consume it. Next: parity matrix restructure, contracts document and fixtures, then review items L7 and L8, then the stability pass.

## Phone links and copy boxes — 2026-11-15

Branch `feature/phone-links-copy-boxes`, development identity `0.1.0-dev.25`. Third parity slice.

`browser/handoff.mjs` is pure. `replySegments` splits a reply into prose and copy boxes, taking a short first line with no spaces (or starting `file:`) as the label and treating an unfinished fence as a box; `spokenReply` keeps the prose. `openProposals` accepts one `pea-open` row for a call, a text or directions with strict keys; `phoneNumber` normalizes 7 to 15 digits with an optional plus; `openLink` builds `tel:`, `sms:NUMBER?&body=` and a Google or Apple Maps directions address; `describeOpen`, `openLabel`, `openGuidance` and `claimsOpen` complete it. In `app.mjs`, `messageBody` draws boxes only when a reply has one (other replies render exactly as before), Read reply speaks `spokenReply` while still checking the unchanged message text, and the proposal follows the email pattern: review, then a link kept in `openReady`. The guidance and a one-line note about fenced text are appended in `live-ui.mjs`.

Tests: 9 unit tests; 5 browser tests (a call link only after approval, none after cancel or reload, and no navigation; a text shown word for word with an encoded link; directions naming the service, opening in a new tab without a referrer, and no request to the map service before a press; a name without a number and a Shortcut refused, with a correction; a copy box that copies exactly through a stubbed clipboard and is absent from what a stubbed speech engine is given). Totals: 158 unit, 40 browser (three consecutive clean runs each as Mac and as Linux), 27 gateway and release.

Limits: pressing a `tel:` or `sms:` link was not exercised, and on a computer without a phone app it does nothing; real phones are owner acceptance. Speech and the clipboard were stubbed in tests. Greenhouse `file:` blocks now show as copy boxes with their path as the label; delivery to GitHub still reads the message text and is unchanged. Next: honesty rules, assistant name and home city, then the parity matrix and contracts document.

## Documents from templates — 2026-11-15

Branch `feature/document-templates`, development identity `0.1.0-dev.24`. Second parity slice. The owner allowed a read-only look at the iPhone policies for the remaining 0.1.0 features; the block format and limits match, and all code, layout notes and wording here are our own.

`browser/documents.mjs` is pure: the 21 types with a label, whether they are titled, and a short layout note; `docProposals(raw, current)` for `doc_create` and `doc_update`; `docHTML` (everything escaped, bullets, checkboxes, the rental note); `docPlain`, `docSummary`, `typesMentioned`, `docGuidance` and `claimsDocument`. `Services.call` gained an `upload` option and a fixed `/upload/drive/v3/files` route; `createRichDocument` does one multipart upload after checking the folder and verifies the answer; `replaceDocument` checks the Drive version and the created-by-PEA mark first. `live-ui.mjs` keeps `currentDoc` per profile for the tab, decides folder or file, and `writeDocument` runs the review and the write. `app.mjs` offers Review document, shows the outcome, and for the file path a download link. The earlier `document_draft` block still handles simple forms and plain editable drafts; `documentGuidance` is no longer sent because `docGuidance` covers both.

Correction to the previous slice: several to-do receipt sentences, a guidance example and one disclaimer sentence had been written too close to the private app's wording. They are reworded here; behavior is unchanged.

Tests: 10 unit tests for documents, 4 for the Drive calls against a synthetic Drive (one upload with the right metadata and no text in the address, refusals, no retry after an uncertain write, replacement refused after a hand edit or for a file PEA did not create, the fixed upload route); 4 browser tests on the file path (whole text reviewed, cancel, approve once, escaped HTML with an injected script inert, a revision, the rental note, refusals and a correction, and one profile unable to revise or see another's document). Totals: 149 unit, 35 browser (three consecutive clean runs each as Mac and as Linux), 27 gateway and release.

Limits: creating or replacing a real Google Doc was not exercised in a browser, because tests cannot sign in to Google; that path is covered only by the synthetic-Drive unit tests and needs owner acceptance. The open document is forgotten on reload or new chat. Next: call, text and map links with copy boxes.

## To-dos and reminders — 2026-11-15

Branch `feature/todos-and-reminders`, development identity `0.1.0-dev.23`. First parity slice. The owner allowed a read-only look at the iPhone to-do policy to match its block format; nothing was copied, and the Web code and wording are our own.

`browser/todos.mjs` is pure: item validation with an exact key set, `parseLocalMoment` (local `YYYY-MM-DDTHH:MM`, impossible dates refused), `todoProposals` (one `pea-task` block, array or single row, at most 8 rows, strict keys), `applyTodoRequests` (duplicates skipped, a reminder only for a future time, check-off by one exact or one partial match, per-profile limit, and a sentence saying what happened), owner operations, `todoGuidance` (items only when shared; up to 25 open and 5 finished in the last week), `claimsTodoChange` and `dueReminders`. `browser/todos-ui.mjs` draws the list in a new Today section, runs a 20-second reminder check that also fires when the tab becomes visible, and asks for notification permission only on a click.

Storage: to-dos ride in the board's encrypted record. `encodeBoard` writes the earlier plain array when there are no to-dos and `{ schema: 2, tasks, todos }` otherwise; `decodeBoard` accepts both. `BoardVault.unlock` takes current to-dos and exposes `vault.todos`; `save(tasks, todos = this.todos)` keeps them when only stories change; lock clears them. An earlier build refuses a schema-2 board without changing it. `board-ui.mjs` holds the to-dos beside the stories and exports `todoStore`.

Wiring: `app.mjs` parses `todoProposals` in `finishReply`, offers Review to-do changes, applies on approval and shows the outcome sentence in place of the button. `live-ui.mjs` appends the guidance to the system message, adds `shareTodos` (default off) to the approval fingerprint and names it in the model-sharing review. Story proposals now use `pea-story` / `story_add`; `pea-task` is to-dos only.

Tests: 12 unit tests for the logic, 1 for the vault format; 6 browser tests (owner edits and profile separation; propose, cancel, approve once, check off, an unclear request reported; a claimed change corrected and a delete request ignored; the list absent from the system message until shared and re-reviewed, and the other profile's items never sent; a reminder appearing once when the page's clock passes the due time; an encrypted save, a locked reload showing nothing readable, and the item back after unlock). Totals: 135 unit, 31 browser (four consecutive clean runs each as Mac and as Linux), 27 gateway and release. Looked at in a browser at 1,500 and 375 pixels.

Limits: reminders cannot fire while the page is closed, and an overdue reminder shows again once after each reload until the item is checked off. The system notification path was not exercised (permission is never granted in tests). To-dos are not yet in the library backup or any iPhone-readable file. The board backup format carries them. Next parity slices: document templates, then call, text and map links with copy boxes.

## Drag and drop — 2026-11-15

Branch `feature/drag-and-drop`, development identity `0.1.0-dev.22`. Third and last slice of the desktop workspace.

`browser/dragdrop.mjs` holds the decisions: `localFileKind` (the file picker's rules, moved out of `app.mjs` so both paths share them), `fileDropPlan` (which workspace, and refusals while busy, in a dialog, in Blended or when empty) and `storyDraftFromMessage` (first non-empty line to 120 characters as the title, the text to 2,400 as scope). `browser/dragdrop-ui.mjs` adds the drop targets. `app.mjs` gains `openLocalFile`, used by both the picker and a drop. Dropping on Chat calls the same `live.attach` as Discuss. Messages are draggable unless incomplete or a preview, and a drag carries only the message id under `application/x-pea-message`; the text is looked up in the active profile's own conversations on drop, so an id from elsewhere drafts nothing. A window-level handler stops a stray file drop from navigating the browser away from the app.

Also in this change, at the owner's request after trying split panes: 20 pixels of space between the setup cards and the panes, with a browser assertion.

Tests: 4 unit tests; 6 browser tests using synthetic `DataTransfer` drops (a file on Chat is selected and its excerpt appears in the review, with nothing sent before or after declining; a file on Greenhouse previews without being selected and a second file is ignored with a notice; unsupported, oversized and Blended drops are refused; a drop outside a workspace is contained; a message on Today drafts a story that reaches the board only after Add to Inbox, and the drag carries no text; an unknown id drafts nothing). Totals: 122 unit, 25 browser (five consecutive clean runs each as Mac and as Linux), 27 gateway and release.

Limits: drops are synthesized in the page, so a real pointer drag from the desktop or between panes has not been exercised by a test; that is worth trying by hand. Touch devices have no drag source. This completes the workspace slices; next are review items L7 and L8, then to-dos with reminders.

## Command palette and shortcuts — 2026-11-15

Branch `feature/command-palette`, development identity `0.1.0-dev.21`. Second slice of the desktop workspace.

`browser/commands.mjs` is pure: `commandList(context)` builds the list from what is on screen (panes, focus, wide, profile, busy), `matchCommands` filters by plain substring words with a simple rank, and `shortcutFor(event, { mac, typing })` maps a key press to a shortcut name. The `shortcuts` table feeds both the handler and the help screen. `browser/commands-ui.mjs` draws the palette (`#palette`, a combobox with a listbox) and the help (`#shortcuts-dialog`), and maps each command id to a click on an existing control or a call into the workspace. A command runs only if it is on the current list, and it runs from the palette's `close` event because closing a dialog restores focus and would undo a command that moves it.

Rules worth keeping: the global key handler returns early when any dialog is open other than the palette's own toggle; plain keys (`/`, `?`) are ignored in text fields; workspace keys use Control on a Mac and Alt elsewhere because browsers reserve Command or Control with a digit; the send shortcut submits the same form, so the model-sharing review still appears. Mac detection must be case-insensitive: Chrome reports `macOS` in `userAgentData.platform` and `MacIntel` in `navigator.platform`. A first version missed that and showed Ctrl shortcuts on a Mac.

Tests: 7 unit tests; 7 browser tests using real key presses through `Page.press` (open, filter, arrow keys and run; layout, theme, profile and add-story commands; the right keys for this keyboard; no split commands at 390 pixels; plain keys only outside fields and workspace keys anywhere; the send shortcut stops at the sharing review; no shortcut works while a review is open and none approves it). Totals: 118 unit, 19 browser, 27 gateway and release. Local runs exercise the Mac key paths and CI the others; `PEA_DOM_PLATFORM=linux` (or `mac`) makes the page see that kind of computer, so both can be run on one machine. A first CI run failed because a test checked a command's effect 60 milliseconds after the palette closed; tests now wait for the effect itself.

Limits: Safari and Firefox are untested. Alt with a digit types a symbol on some non-Mac layouts when no handler takes it; the handler takes it everywhere, including in text fields. Drag and drop is the next slice.

## Split panes — 2026-11-15

Branch `feature/split-panes`, development identity `0.1.0-dev.20`. First slice of the desktop workspace.

`browser/workspace.mjs` is pure layout state: up to two of the three workspaces, which one has focus, and a split ratio clamped to 0.3–0.7. It normalizes anything read from storage and keeps nothing but those three fields (`localStorage` key `pea-workspace-v1`). `browser/workspace-ui.mjs` draws it over the existing panels, which are now wrapped in `#panes`: a split button in the header, Shift-click or Alt-click on a tab to open beside, a per-pane bar with Swap sides and Close, a divider that drags and answers arrow, Home and End keys, and focus that follows pointer or keyboard activity in a pane. Below 1,100 pixels it shows only the focused workspace and the split control is hidden by CSS. `tab()` in `app.mjs` now delegates to the workspace; the focused pane is still `activeTab`, so sending, voice and the navigation proposal are unchanged. In a split, panes are size containers and a container query collapses the Chat, Today and Greenhouse grids by pane width.

Behavior change outside the split: the app reopens on the last focused workspace instead of always Chat.

Tests: 8 unit tests for the layout state; 4 browser tests (side by side and back, Shift-click and replace rules, keyboard resize with limits and reload, a 390-pixel viewport showing one workspace and returning to two, and an approved story appearing in Today while Chat stays visible, with no request leaving the machine). Totals: 111 unit, 12 browser (ten consecutive clean runs), 27 gateway and release. Looked at in a browser at 1,500 pixels in dark and light and at 375 pixels.

Limits: dragging the divider with a real pointer was not exercised by a test, only the keyboard path. Read-aloud stops when focus moves between panes; letting it continue is a possible later improvement. No command palette, shortcuts or drag and drop yet; those are the next two slices. The shared test setup moved into `browser/tests/dom/harness.mjs` (`startStack`, `openConnectedPage`, `askModel`, `openReview`, `Page.setViewport`).

## Browser-level tests and gateway load fix — 2026-11-14

Branch `test/browser-level-reviews`, development identity `0.1.0-dev.19`.

`browser/tests/dom/harness.mjs` starts a synthetic OpenAI-compatible model, the real gateway through `local.py` with a token made for the run, and a headless Chrome driven over its debugging protocol using Node's built-in WebSocket. No package is added. `browser/tests/dom/reviews.test.mjs` has eight tests: declining the model-sharing review sends nothing; an email link, a Today story and a calendar file each appear only after approval, cancel changes nothing, and an approved email is not restored after reload; a proposed document only opens an editable draft and cannot be created without Google; a reply that claims an action gets the plain correction; a reply with two actions offers neither; a review opened straight after another closes stays open. The page's requests are recorded and none leaves the machine. Run with `node --test browser/tests/dom/*.test.mjs` (about three seconds). Without Chrome the tests skip; CI sets `PEA_DOM_REQUIRED` and now pins Node 22 through `actions/setup-node`.

Writing these exposed a gateway defect. `Gateway` inherited a listen backlog of five. One page load requests about twenty files at once, part of the burst was refused, a module failed to load and the app never attached its handlers. In a loop of eight fresh loads, two to four failed; with `request_queue_size = 128`, 48 of 48 started. `CLIENT_SLOTS` is also raised from 8 to 64: the backlog was the observed cause, and the slot limit is raised because twenty idle browser connections exhausted it in a new unit test. The model limit of two and the 20-second request deadline are unchanged. Two gateway tests cover idle connections and the over-limit refusal.

They also exposed a defect in `review()` in `browser/live-ui.mjs`. Closing a dialog fires its `close` event a moment later. When the next review opened before that event arrived, the event ran the new review's handler and cancelled it silently; the Approve button then did nothing. It failed safe, but an approval was lost about one time in ten under test timing, and back-to-back reviews (model sharing followed by a file review) are a normal path. The handler now ignores a `close` event that arrives while the dialog is open. The unlock dialogs for the board and the library also act on `close` (`board-ui.mjs`, `memory-ui.mjs`); they were read and not changed, and deserve the same test.

Harness notes for whoever extends it: every browser command, hook and test has a timeout; child processes are killed if they do not exit; temporary folders are removed on a best-effort basis; cleanup uses `Promise.allSettled`. The first CI run hung for ten minutes because removing Chrome's profile folder threw and skipped stopping the gateway. On a timeout the error lists every notice the app showed, since notices clear after 6.5 seconds.

From here on every feature carries a browser-level regression test in its own pull request; `CONTRIBUTING.md` states the rule. Checks: 103 unit tests, 8 browser tests (44 consecutive clean local runs after the fixes), 27 gateway and release tests. Not covered: Safari and Firefox, real devices, and any real provider.

## Reduced-motion styling fix — 2026-11-14

Branch `fix/reduced-motion-styles`, development identity `0.1.0-dev.18`. In `browser/styles.css` the `@media (prefers-reduced-motion: no-preference)` block opened at the end of the first line was never closed, so the 331 rules after it applied only when motion was allowed. An owner with Reduce Motion on saw a largely unstyled page. The block is now closed after its keyframes. For owners without that preference nothing changes. No later rule animates outside its own reduced-motion guard, so closing the block exposes no new motion.

The stylesheet is also formatted with Prettier 3 in the same change, because it could not be parsed before the fix. Evidence: the fixed file minified with esbuild before and after formatting is identical apart from a space after the colon in custom-property declarations, which browsers trim; no script reads a custom property. New `browser/tests/styles.test.mjs` fails on the old file and checks that every block is closed, that a reduced-motion block holds only animation, transition, transform and opacity, and that motion is declared only inside such a block.

Checked in a browser by reading the parsed rule tree, not by switching the operating-system setting: the in-app browser cannot emulate Reduce Motion. A real device with the setting on is still owner acceptance.
## Readable JavaScript source — 2026-11-14

Branch `format/readable-source`. Formatting only: every `browser/*.mjs` and `browser/tests/*.mjs` file was reformatted with Prettier 3 (`--single-quote --print-width 110`). No behavior, version or release identity changed. Evidence: each file minified with esbuild before and after is byte-identical, and `node --test browser/tests/*.test.mjs` passes 100 tests before and after. Long string literals (model guidance text) are unchanged and still exceed the line width.

Not formatted: `browser/index.html` (whitespace can be significant) and the Python sources. `browser/styles.css` could not be parsed by the formatter: the `@media (prefers-reduced-motion: no-preference)` block opened at the end of its first line is never closed, so every later rule sits inside it. That is a real defect for owners who enable reduced motion and is fixed, then formatted, in its own change.

Resume: the plan for release 0.1.0 is foundations (this change, the stylesheet fix, a browser-level test harness, review items L7 and L8), then the desktop workspace, then action parity. Rebase any open branch onto this commit before continuing, because every module's line numbers changed.

## Board backup browser round trip — 2026-11-13

The encrypted board backup slice, uncommitted at the time, was verified end to end using two isolated loopback preview origins and synthetic data. A synthetic story was encrypted, downloaded, restored into the empty second origin and unlocked successfully. A second restore attempt was refused while a board existed. Temporary test servers were stopped and the downloaded synthetic file was removed. The test origins may retain their synthetic encrypted IndexedDB records in the in-app browser. No real board, model, account or microphone was used. Physical-device testing and iPhone compatibility remain open. The prior 94 Web and 24 server test results apply; this check changed no application code. Run the staged boundary scan before any commit. Resume: continue parity and independently agree an interoperable cross-app profile contract.

## Encrypted board backup — 2026-11-13

Merged to main in #17 (written on `codex/interview-continuity-design`). The Today board can prepare a Web-only encrypted backup of both profiles' saved stories, including removed stories and results, using the board's existing passphrase. Restore verifies authenticated ciphertext and the board schema and atomically inserts only into an empty browser with no tab-only stories; it never merges or overwrites. Unlock separately after restore. Keys, permissions and the separate conversation library are excluded. There is no iPhone compatibility or automatic sync.

`node --test browser/tests/*.test.mjs` passed 94 tests, including synthetic backup round trip, wrong password, tampering, cancellation and concurrent/existing-storage refusal. `python3 browser/server/check_source.py` checked 52 files; `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` passed 24 with loopback; `git diff --check` passed. An isolated browser preview checked the backup/restore controls without real data; actual browser file download/restore and physical-device acceptance remain unverified. The temporary server was stopped. Run the staged boundary scan before any commit. Resume: test full file workflow in an isolated browser and continue cross-app interoperability design.

## Voice-friendly story refinement — 2026-11-13

Merged to main in #17 (written on `codex/interview-continuity-design`). The owner can submit “edit task one” or an equivalent numbered story command from Chat or Today to open the existing story editor. The editor offers browser dictation into a separate draft; after review, the owner chooses which field to replace and explicitly saves the story. Dictation cannot silently replace an existing draft; oversized replacements are rejected. Closing the editor stops recognition. Browser recognition may use an online service, and commands are reviewed before submission. No automatic model action, task dispatch or external write is added.

An isolated loopback preview created a synthetic task, opened it using a typed command, applied a synthetic replacement draft and verified the saved title. The temporary server was stopped; no microphone, real board or provider was used. Checks: `node --test browser/tests/*.test.mjs` (93 passed); `python3 browser/server/check_source.py` (52 files); `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` (24 passed with loopback); `git diff --check` passed. Physical microphone and mobile acceptance remain open. Run the staged boundary scan before committing. Resume: continue Web parity, including cross-app profile interoperability and device voice validation.

## Edit captured stories — 2026-11-13

Merged to main in #17 (written on `codex/interview-continuity-design`). Owners can edit a non-running, non-removed story's title, scope and completion criteria from its Today card. Profile/story identity and snapshot are rechecked at save; invalid or credential-like input is rejected without mutation. Existing output remains unchanged and is labeled as based on the earlier story. Editing does not dispatch work; existing encrypted board and conflict handling apply.

An isolated loopback preview created and edited a synthetic story and verified the revised scope and criteria on the board; the temporary server was stopped. No live model, real board, account or microphone was used. Checks: `node --test browser/tests/*.test.mjs` (93 passed); `python3 browser/server/check_source.py` (52 files); `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` (24 passed with loopback); `git diff --check` passed. Physical-device and encrypted-board editing acceptance remain open. Run the staged repository boundary scan before committing. Resume: continue Web parity; profile interoperability and actual-device voice remain unverified.

## Greenhouse voice screen — 2026-11-13

Merged to main in #17 (written on `codex/interview-continuity-design`). Greenhouse has a Voice chat entry using the existing reviewed speech screen. The screen names the current workspace/Greenhouse role, sends to the Greenhouse conversation and selected role, and optionally reads its completed response. Voice drafts remain separate by profile and workspace within the tab and are cleared on profile change/page disposal. Existing typed drafts block voice submission instead of being overwritten. No new model route, provider, automatic listening or locked-screen support is added.

An isolated browser preview submitted a synthetic typed transcript into Greenhouse without a connected model and verified a separate unsent Greenhouse voice draft did not appear in Chat. No microphone, real provider or private content was used. `node --test browser/tests/*.test.mjs` passed 92; `python3 browser/server/check_source.py` checked 52 files; `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` passed 24 with loopback; `git diff --check` passed. Actual microphone/audio, live Greenhouse provider, role switching and physical mobile remain acceptance work. Run the staged boundary scan before committing. Resume: continue parity, including interoperable encrypted profile transfer and real-device voice testing.

## Suggested navigation end-to-end check — 2026-11-13

The `codex/interview-continuity-design` navigation slice, uncommitted at the time, was checked in an isolated browser against a temporary loopback-only synthetic OpenAI-compatible model and gateway. A synthetic Chat request passed the normal local-model sharing review, the complete response displayed an Open Greenhouse button, and clicking it selected the Greenhouse tab without opening a file or starting a task. The temporary server was stopped. No real model, account, private profile or microphone was used. Real-provider compliance with the navigation proposal format and physical-device behavior remain unverified. Automated parser and gateway checks from the prior entry remain the applicable test evidence; run the staged boundary scan before any commit. Resume: continue independently testable Web parity work and validate real-device behavior; cross-app profile transfer remains unimplemented.

## Suggested workspace navigation — 2026-11-13

Merged to main in #17 (written on `codex/interview-continuity-design`). A completed model reply can offer one owner-clicked navigation button for Chat, Today or Greenhouse. The parser rejects mixed/multiple blocks, incomplete JSON, external destinations and additional fields. The button checks the originating profile and conversation and refuses while a request is active. It does not open files, change permissions or run tasks, and is not restored as an actionable proposal. Existing direct owner navigation commands continue to work without a model request.

Checks: `node --test browser/tests/*.test.mjs` (92 passed including strict navigation parser cases); `python3 browser/server/check_source.py` (52 files); `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` (24 passed with loopback); `git diff --check` passed. No real model, provider, microphone, personal content or native code was used. Actual model proposal rendering/button activation still needs a synthetic end-to-end browser check, and provider behavior is unverified. Run the staged public boundary scan before a commit. Resume: verify proposal UI with a synthetic model and continue independently testable parity slices; cross-app profile transfer remains unimplemented.

## Device voice and speed — 2026-11-13

Merged to main in #17 (written on `codex/interview-continuity-design`). Talk with PEA now lets the owner select a browser/device speech voice, set speed from 0.8× to 1.25× and preview it. Read reply and interview question playback use the selected voice; quiet-hour delivery still applies its existing rate and pitch adjustment. Only validated voice URI and rate are stored on this browser, shared across Personal and Work; no provider credentials or personal content are stored there. Missing voices fall back to the device default. This does not add a cloud voice integration or locked-screen voice.

The separate browser preview displayed the voice picker, available device voices and speed without playing audio or changing a setting. `node --test browser/tests/*.test.mjs` passed 91 tests including preference validation and storage-failure checks; `python3 browser/server/check_source.py` checked 52 files; `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` passed 24 tests with loopback; `git diff --check` passed. Actual audio output, platform-specific voices and mobile/AirPods behavior remain unverified. Run the staged repository boundary scan before committing. Resume: continue parity on independently testable Web slices, with cross-app profile transfer still requiring an agreed contract and native implementation.

## Interview question playback and dictation — 2026-11-13

Merged to main in #17 (written on `codex/interview-continuity-design`). Each interview field has a Read question control using the device voice and a Dictate answer control using the existing explicitly disclosed browser recognizer. Dictation is limited to empty fields and refuses to overwrite an answer added while listening. Closing the interview or changing steps/profile stops recognition; question playback stops on close and uses the existing tab/page cancellation. The owner reviews and saves manually. This is not continuous voice or native interview parity; browser recognition may use an online service.

Isolated preview verified the question controls and speech consent without enabling the microphone; physical microphone, speech service, playback and mobile acceptance remain. Checks: `node --test browser/tests/*.test.mjs` (89 passed); `python3 browser/server/check_source.py` (52 files); `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` (24 passed with loopback); `git diff --check` passed. Run the staged boundary scan before committing. No provider account, real microphone, real profile or native code was used. Resume: cross-app profile interoperability and reliable voice testing remain separate work.

## Reviewed profile import choices — 2026-11-13

Merged to main in #17 (written on `codex/interview-continuity-design`). Profile import defaults to filling missing answers only, preserving existing nonempty answers. An explicit alternate mode replaces all fields, including with blanks. A local review lists each changed field's before/after values before applying; unchanged imports make no update. Invalid profiles, mode changes and library/profile changes fail closed. The file remains a Web-only encrypted snapshot; no iPhone import or automatic sync is implemented.

Checks: `node --test browser/tests/*.test.mjs` (89 passed, including synthetic legacy/expanded imports and replacement with blanks); `python3 browser/server/check_source.py` (52 files); `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` (24 passed with loopback); `git diff --check` passed. Isolated preview verified the import UI and safe default without real accounts or data. Full browser file import/review, physical device testing and the staged repository scan remain before release/commit. Resume: independently agree and implement an interoperable cross-app transfer contract; avoid implying compatibility until both apps and synthetic cross-platform vectors are tested.

## Profile-only encrypted snapshots — 2026-11-13

Merged to main in #17 (written on `codex/interview-continuity-design`). Under Past chats & memory, the owner can export the active Personal or Work interview and persona to a passphrase-encrypted Web-only file, then import and explicitly review replacement in a matching Web profile. The snapshot excludes the other profile, history, keys and permissions; there is no merge, automatic sync or iOS compatibility. `profile-transfer.mjs` uses AES-256-GCM, PBKDF2-SHA256 at 310,000 iterations, random salt/IV, authenticated format marker and strict size/schema checks. A separate export passphrase is never stored. Existing library migration and consent boundaries remain. The local gateway's fixed asset list and release allowlist include the module; the development preview watcher restarted its server to load the allowlist.

Checks: `node --test browser/tests/*.test.mjs` (88 passed, including synthetic profile round trip and tampering); `python3 browser/server/check_source.py` (52 files); `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` (24 passed with loopback access); `git diff --check` passed. `python3 tools/check_repository.py` passed with the new module temporarily staged and was then unstaged. A separate preview verified the export controls and prepared a synthetic encrypted file; actual download/import and physical-device acceptance remain open. No real profiles, provider accounts or native code were used. Resume: conduct independent compatibility design and implementation with the iPhone maintainer before claiming cross-app transfer; verify review and conflict behavior with synthetic browser integration tests and run the staged boundary scan before a commit.

## Expanded interview — 2026-11-13

Merged to main in #17 (written on `codex/interview-continuity-design`), alongside prior Web changes. The three-step Web interview now asks the 13 owner-authorized standard questions separately and retains legacy Web fields and persona. The assistant's fictional home is a new field; the older owner-home answer remains distinct. Local library schema 2 accepts the expanded interview, while schema 1 remains readable. Saving to an unlocked schema 1 library asks the owner to review the upgrade and recommends an encrypted backup before rollback; older Web versions cannot open schema 2. Profile boundaries, sharing review and the 3,200-character introduction limit remain. No native-format import, cross-device synchronization or native wellbeing fields are implemented.

Tests: `node --test browser/tests/*.test.mjs` (87 passed including synthetic schema upgrade/encrypted round trip); `python3 browser/server/check_source.py` (51 files); `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` (24 passed with loopback access); `git diff --check` passed. An isolated browser preview verified the three steps and a synthetic tab-only save. An actual encrypted-library upgrade, rollback and physical device still require owner acceptance; no account, microphone, real interview answer or native source was used. Run `python3 tools/check_repository.py` on staged paths before any commit. Resume: implement interoperable, explicitly reviewed encrypted profile transfer with a versioned cross-app contract and synthetic fixtures, without touching private native source in this repository.

## Voice entry and compact cards — 2026-11-13

Merged to main in #17 (written on `codex/interview-continuity-design`), alongside the prior uncommitted interview and navigation work. Chat offers a prominent voice screen with a microphone control, editable transcript, explicit Send and optional device-voice playback. Browser/OS recognition can process audio online. Recognition needs explicit notice and user action and stops on close, hidden page or profile/tab change; it does not capture continuously or support locked-screen use. Permission-denial guidance is visible. A typed draft blocks voice submission rather than being overwritten. Mobile setup cards have reduced spacing. Existing model disclosure remains in force; no new model or speech provider is connected.

An isolated browser preview opened the voice interface without starting the microphone or using an account. Physical phone, microphone, permission denial in a real browser, AirPods, speech quality and provider response playback remain operator acceptance work. Run the four README checks, including loopback access for server tests; verify the full current branch and staged set before committing. Resume: finish the prior interview migration and cross-app contract; continue toward continuous, low-latency voice only after browser support, privacy and provider costs are established.

The composer also has a direct Voice chat button and styled Read reply / Stop controls. Voice setup help shows the exact current origin and explains browser/site, operating-system and speech-service permission paths; it does not claim to diagnose which one failed or change permissions. The voice screen and help were verified in an isolated preview, without capturing audio or changing browser permissions.

The composer actions and voice microphone now use consistent theme-colored inline SVG icons and matching button styling. An isolated dark-theme desktop preview verified the composer. This is a source change; physical mobile and light-theme acceptance remain outstanding.

The header subtitle now uses the app body font with the initials P, E and A highlighted in theme green. The dark desktop preview preserves the complete accessible brand text; physical mobile and light-theme acceptance remain outstanding.

## Interview continuity and navigation groundwork — 2026-11-13

Merged to main in #17 (written on `codex/interview-continuity-design`): the interview now states whether the browser library is unlocked for encrypted saving and explicitly says iPhone transfer is not available. `browser/docs/PROFILE-CONTINUITY.md` records the owner-authorized question wording and proposed privacy and conflict requirements, without personal answers. The actual Web wizard still has its earlier grouped questions; adding the matching individually stored questions needs a versioned library migration, preservation of existing entries (especially the older owner-home versus assistant-home distinction), rollback behavior and tests. Native import/export and cross-device sync are not implemented. No iPhone files were modified.

The Chat tab now uses a speech-bubble icon. A locally parsed, explicit owner command such as “open Greenhouse” or “take me to Today” switches among the existing three tabs without a provider call or any data action. Dictation must be reviewed and submitted first. This does not let a model independently navigate, open a particular document or run a task; contextual navigation still needs a reviewed proposal design. Navigation refuses while a request is running.

Checks after the changes: `node --test browser/tests/*.test.mjs` (85 passed); `python3 browser/server/check_source.py` (51 files); `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` (24 passed with loopback access; sandbox-only run failed on loopback permission); `python3 tools/check_repository.py` passed on the indexed set before these uncommitted changes. Browser and physical-device acceptance remain outstanding. No account, provider, real user data, native build or installed production service was used.

Resume: verify branch and uncommitted paths, rerun the public scan on the staged set before any commit, implement versioned independent interview fields and a migration preserving old data, agree and implement an interoperable encrypted profile contract in both independently owned products, then test with synthetic fixtures and devices. Do not claim synchronization or model-driven navigation until implemented and verified.

Updated 2026-11-08. Public web-only work in progress; native iOS remains the primary separate private codebase. Initial source was copied through an explicit allowlist into fresh Git history. The products now maintain separate source and test trees; neither needs duplicated web files or a sibling checkout. The native product keeps its own policy fixture and tests. `SPLIT-ORIGIN.json` records hashes of the initial exported web files, not a live runtime or access grant.

## Security review fixes (2026-11-11)

Branch `security-review-fixes-2026-11-11`, version `0.1.0-dev.2` (development). From the 2026-11-11 review: L1 (encoded dot segments refused in `Services.call`), L2 (build identity cached 60 s in the gateway), L4 (`RecursionError` caught; on Python 3.14 the decoder already raises a `ValueError`, so this matters only on older Pythons), part of M2 (`validCode`/`validRepo` moved to `connections.mjs` with tests), L5/L6 as documentation in `SECURITY.md`. M1 (full Drive, optional Gmail read) is accepted by the owner for the web app and documented, not changed. The local-model path was re-read: same-origin gateway only, gateway token only, loopback-only upstream, no credential forwarded; no change needed. A LAN model server still has to sit behind the gateway host's loopback (the gateway refuses non-loopback upstreams by design).

Not done: L3 (slow-connection limit), L7 (release revocation/downgrade warning), L8 (`appProperties` marker; needs a migration for existing files), and DOM-level tests that every external write follows an accepted review (needs a DOM test harness, which this no-dependency repo does not have).

Checks at this commit: 48 Node tests, 19 Python tests, `tools/check_repository.py` and `browser/server/check_source.py` pass locally. CI was not observed.

## Current scope

Responsive Chat / Today / Greenhouse; OpenRouter BYOK or a customer-owned local-model gateway; profile-bound Google previews/PEA folder; reviewed Docs/simple Forms, stories, specialist model and draft-PR workflows; structured profile interview, reviewed sourced memory and optional encrypted local conversation library; reviewed browser dictation/device speech; version footer, explicit feedback/release checks and local signed-package manager. Bamcio Ventures LLC attribution. See browser/docs/PARITY.md for unfinished work and browser/docs/CO-USE.md for cross-platform boundaries.

Web tests/checks/release numbering are independent of iOS. The public synthetic policy fixture is the web contract; native retains a vendored versioned snapshot and its own tests. No sibling repo is read or changed by web checks. No private source/history/credentials, installed owner integration or runtime data is published.

## Verification

Run the four commands in README from this repo. They parse source/links, scan the Git index, run browser conformance and synthetic gateway/signed-release checks. Public CI is read-only, has no provider/signing secrets, and never installs/deploys. The initial split receipt is recorded below after running against the fresh public tree. Actual account grants, model costs/availability, phones, microphone/AirPods, and packaged dependency installers remain separate acceptance work.

## Next slice

1. Design dependency packaging/bootstrap for macOS/Linux without coupling either product to the other's source.
2. Improve onboarding and explicit customer-owned connectivity; keep direct OpenRouter and local-model paths.
3. Richer document/action tools, secured public research, then reviewed encrypted sync/conflict handling. Encrypted browser-local conversation/sourced-memory persistence is now implemented independently.
4. Establish a production release signer and independently distributed public trust before a signed installer release. Current development source is installable manually; it is not a finished one-click package.
5. Add a Bamcio.com product listing and public GitHub install links when ready. Website publication is a separate product change.

Resume: verify Git head/status and README/AGENTS, run the independent checks, pick a bounded web slice and keep the native app untouched. Do not infer provider authority, private runtime state or deployment permission from this handoff.

## Initial split verification

The independent public tree passed 46 Node browser tests, 17 Python synthetic gateway/release checks, the 40-file program source/link/fixture check and the 53-file staged public boundary scan. The policy fixture matches the initial export digest. No native checkout, Apple SDK, user account, model inference, microphone or production signing key was used. Public CI will record its own result after publication; do not substitute these local results for it.

## Independent source baseline — 2026-11-08

The initial export is historical provenance, not a requirement to retain duplicate source in the native repository. Web development, checks and releases continue here; native development, cleanup and verification remain its maintainer's responsibility. Do not restore old cross-repository path or byte-equality checks. Platform parity requires independently implemented behavior and tests; private native source/specification documents are not copied into this public tree.

This is a documentation correction only: no application logic, policy fixture, dependency, release number, runtime or deployment changed. Source/link and public boundary checks validate the edit; CI provides its own result. The previously installed personal prototype is a separately managed deployment and is not maintained by pulling an unrelated checkout.

## Conversation continuity slice — 2026-11-08

Source on `codex/web-memory-parity`, based on the separate split-documentation refresh. `memory.mjs` owns schema/source validation, bounded search/recall and the encrypted vault; `memory-ui.mjs` owns explicit interview/library/memory controls. Chat/Greenhouse projection uses the same provider/local-model path with no additional inference call for recall. Development identity is `0.1.0-dev.2`; no runtime deployment or signed release is implied.

The library is opt-in, browser/origin-local and independent of the story board. Credentials and sharing grants never enter the archive. Work/Personal sources stay separate; Blended gets none. At most four owner-reviewed facts are offered after a separate sharing switch and model disclosure. New recalled sets or restored threads clear/re-key approval. Expired facts remain visible locally but leave model recall. Forgetting a source removes its derived facts. Concurrent tabs use a transactional revision check, no silent merge/overwrite. See browser/docs/MEMORY.md for caps, crash/lock and recovery limits.

Verification: 60 Node checks (14 new memory/vault/request-projection tests), 17 synthetic Python gateway/release checks, and the independent source/boundary scans. Isolated browser smoke covered interview save, preview conversation capture, exact-source memory review, encryption enable, explicit Lock, reload/unlock/restore and Work exclusion; mobile layout was checked at 390×844. A loopback synthetic model also verified exact-memory/interview disclosure before dispatch and the sharing-off review path. No account, microphone, real inference, iOS change or installed-service restart. Physical mobile and actual-provider acceptance still need owner testing.

Next: reviewed model action blocks and richer Docs workflows, then public research with DNS-resolved address validation, connection pinning, redirect/size/time bounds and untrusted-source projection. Never port hostname-only research checks to the server. Do not copy private source or its behavior guide into this public tree. Automatic sync, native archive import and encrypted backup/export remain unimplemented.

## Optional character delivery — 2026-11-08

Next independent slice on `codex/web-presence-parity`, layered after the continuity PR. `presence.mjs` maps the device's local clock to one of four coarse delivery hints; the owner enables it in Interview & persona per profile/tab. Off on reload/unlock/Lock. No location/precise clock/time zone is projected. The hint appears in normal provider review and its period participates in approval identity. Device Read reply asks for seven percent slower speech and slightly lower pitch during midnight–08:00; ordinary delivery otherwise. This is fictional character delivery, not asserted feelings or a generated life. No extra inference, listener, timer, automatic playback, new provider or archive migration. Development identity `0.1.0-dev.3`.

Verification: 65 Node tests, including five presence/transport checks; independent source and public boundary checks. Prior Python gateway/release suite is also rerun for the final branch. Browser smoke verified the explicit delivery toggle and Work/Personal separation. Sticky dialog headings also mask scrolled text at the top gutter. Device/browser voice interpretation remains acceptance work. The encrypted archive is still schema 1 and this toggle is intentionally tab-only. No native source, service or installed build changes.

## Continuity and navigation reconciliation — 2026-11-12

Branch `codex/parity-continuity-nav` reconciles the earlier public documentation, encrypted local library and time-of-day delivery work with web main security fixes from 2026-11-11. Conflict resolution preserves the later code validators and Drive/gateway security disclosures. The native iOS checkout is not a build dependency and no private source or behavior document is included. Development identity is `0.1.0-dev.4`.

Navigation now provides a compact workspace menu for New chat, Past chats & memory, Interview & persona, Connections & settings and Privacy & voice. The three workspace tabs expose selection and support arrow, Home and End keys. On the isolated browser preview, the menu and history entry opened at a narrow viewport. Browser/OS accessibility and physical-device acceptance remain separate work.

Checks: `python3 tools/check_repository.py` (59 indexed files), `python3 browser/server/check_source.py` (46 files), `node --test browser/tests/*.test.mjs` (67 passed) and `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` (19 passed). No provider calls, customer data, microphone, native code changes or installed-service changes. Automatic sync, encrypted backup/export, richer document/action tools and secured public research remain open. The iOS product has evolved beyond the dated parity guide; compare behavior against current owner-approved native guidance before each future slice.

Resume: check current public main and this branch; run the four commands in README, then continue with reviewed actions and richer Google document workflows. For research, enforce resolved-address checks and connection pinning across redirects to block private destinations and rebinding. Do not copy native source or private documentation into the web repository.

## Reviewed story proposals — 2026-11-12

Branch `codex/reviewed-story-proposals`, based on web parity PR 4, adds a narrow owner-confirmed story proposal to the existing Today board. Model output is untrusted; one complete `pea-task` JSON block with only `task_add` and a valid title may be offered as a button. The owner sees the exact title and profile and must approve before adding; cancel has no effect. No due dates, reminders, completion, background work, external writes or automatic replay. Actions are not restored as actionable proposals after reload. `actions.mjs` filters action blocks from visible/spoken output, including streaming fragments, while preserving ordinary code fences. Claims that a task was already added receive an explicit no-action notice, and a successful approval shows a local receipt. Existing board persistence and profile guards remain in force.

An isolated browser with a synthetic local model verified provider review, the proposal button, cancel, approval into Today and no replay after returning to Chat. No account, real inference, microphone, iPhone source or installed service was used. Parser tests cover malformed/oversized/credential-like fields, multiple blocks, interrupted output and streaming visibility. Final checks: `node --test browser/tests/*.test.mjs` (71 passed); `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` (19 passed); `python3 browser/server/check_source.py` (48 files); `python3 tools/check_repository.py` (61 indexed files). More iOS parity remains: native to-do/reminders, calendar, email, richer documents, source research and encrypted synchronization. A model claim is not proof of a completed external action.

Resume: inspect PR 4 and this branch, run the four README checks, then continue with a reviewed email draft or richer documents. Do not copy native source or private documentation into this public tree; never deploy the web branch over the independently managed private prototype.


## Reviewed email drafts — 2026-11-12

Branch `codex/reviewed-email-draft` adds owner-reviewed, profile-bound email proposals. A completed `pea-email` block permits one explicit address and bounded subject/body, with no extra headers; a separate approval displays a link to the owner's mail app. PEA never sends and an action is not restored after reload. Model claims of sent email receive a no-send notice. Mixed or malformed actions are rejected. Client and URL-length handling vary; no contacts lookup, attachments, CC/BCC or direct Gmail draft is implemented. Development identity `0.1.0-dev.6`.

Checks: `node --test browser/tests/*.test.mjs` (73 passed), `python3 browser/server/check_source.py` (48 files), `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` (19 passed), and `python3 tools/check_repository.py` on staged changes. Browser smoke used only a synthetic loopback model, verified exact draft review, cancel and approve revealing a mail link, and did not open the mail app or use real accounts. Browser/device mail-client and provider acceptance remain outstanding. No installed runtime or native source changed.

Resume: inspect public main and the review branch, run the four README checks, and continue with reviewed calendar or richer document actions. Public research needs resolved-address validation and connection pinning; never copy native source or private guidance into this repository.


## Reviewed document and form proposals — 2026-11-12

Branch `codex/reviewed-document-drafts`, based on public main after PR 6, adds model-proposed editable documents and simple forms to Chat and Greenhouse. One validated `pea-doc` block opens the existing editable draft only by owner click; the existing PEA-folder connection, exact create review and membership checks still govern file creation. No automatic write, publication, sharing, alternate destination or background task. Proposed action bodies are tab-only and not restored as actions. Forms are limited to one long-answer question per line. Development identity `0.1.0-dev.7`.

An isolated browser with a synthetic local model verified the action stays hidden until completed, the proposed title and contents open in editable fields, and disconnected Google cannot create a file. No real Google account or model, microphone, native code or runtime was used. Checks: `node --test browser/tests/*.test.mjs` (75 passed), `python3 browser/server/check_source.py` (48 files), `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` (19 passed), `python3 tools/check_repository.py` (61 indexed files). Live Google creation, forms, provider behavior and physical device acceptance remain open.

Resume: inspect this branch and public main, run the four README checks, then continue reviewed calendar or richer document features. Public research needs resolved-address validation and connection pinning. No native source or private guidance belongs in the public repository.


## Reviewed calendar event drafts — 2026-11-13

Branch `codex/reviewed-calendar-draft`, based on public main after PR 7, adds profile-bound event proposals for Chat and Greenhouse. A single validated `pea-calendar` block requires explicit UTC start/end; the owner sees both browser-local and UTC times before approval reveals an iCalendar download link. This creates no calendar event and sends no invitations. The owner separately downloads and imports the file. Untrusted action blocks remain hidden and tab-only, not restorable actions. No recurrence, attendees, calendar writes or background work. Development identity `0.1.0-dev.8`.

An isolated browser with a synthetic local model verified exact title, local and UTC time review, cancel, and approval revealing a data-backed download link; no real account, provider, download or calendar import was used. Parser tests cover dates, mixed blocks, bounds, and iCalendar injection/UTF-8 folding. Checks: `node --test browser/tests/*.test.mjs` (77 passed), `python3 browser/server/check_source.py` (48 files), `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` (19 passed), `python3 tools/check_repository.py` (61 indexed files). Actual browser downloads and calendar import, device handling, provider quality, and direct Google writes remain unverified. No installed runtime or native source changed.

Resume: inspect public main and this branch, run the four README checks, and work on richer document tools or reviewed calendar integrations. Public research requires resolved-address checks and connection pinning; keep private native source and documentation outside the public repository.


## Encrypted library backup and restore — 2026-11-13

Branch `codex/encrypted-library-portability` is based on calendar PR 8, not yet on main. It adds explicit encrypted conversation-library backup and restore to an empty browser. A backup is a point-in-time copy containing both Work and Personal conversations, reviewed memories and introductions; it excludes provider keys, grants, documents and the separate board. Restore authenticates and schema-checks the ciphertext, requires the passphrase and inserts transactionally only if no library exists. It never merges or overwrites; tab-only work blocks the UI restore. Unlock and model-sharing permissions remain separate. Development identity `0.1.0-dev.9`.

Synthetic tests cover encrypted round-trip across independent stores, wrong passphrase, tamper, cancel and existing-record conflict. Browser smoke created an empty synthetic encrypted library, verified disclosure and a backup download link, and confirmed restore is blocked when a library exists. No real data, download, file-picker restore, provider or device acceptance was used. Checks: `node --test browser/tests/*.test.mjs` (79 passed), `python3 browser/server/check_source.py` (48 files), `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` (19 passed), `python3 tools/check_repository.py` (61 indexed files). Actual backup download and restore in multiple browsers/devices remain unverified. There is no native archive import, automatic synchronization, recovery of forgotten passphrases or merge.

Resume: review PR 8 and this stacked branch, run the README checks, then perform synthetic real-browser download/restore acceptance and continue parity. Never copy native source or private guidance into public web.


## Gateway module serving and operator acceptance — 2026-11-13

Branch `codex/gateway-acceptance` is stacked on the encrypted backup PR 9. It fixes a gateway static allowlist gap: the parity app imported action, presence and conversation-library modules that the gateway did not serve, although the development static server did. The gateway still serves an explicit limited set; a synthetic HTTP regression test now traverses module imports from the actual browser entry point and checks each is served, while confirming server source and private docs remain blocked. Development identity `0.1.0-dev.10`.

A synthetic-token loopback instance of the actual gateway loaded the app in an isolated browser and opened Conversations & memory; no real model, provider, account or deployed service was used. The packaged `browser/docs/OPERATOR-ACCEPTANCE.md` compiles local, private GCP/AWS, model route, data boundary, Google/GitHub, backup/recovery, device, update and rollback checks. It explicitly states that the single-token gateway is not a public multi-tenant service. Checks: `node --test browser/tests/*.test.mjs` (79 passed), `python3 browser/server/check_source.py` (49 files), `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` (20 passed), `python3 tools/check_repository.py` (62 indexed files). Real infrastructure, provider, device and backup download/import acceptance remain outstanding. No runtime deployment occurred.

Resume: review stacked PRs 8 and 9 and this branch, then run the checklist against an owner-selected private installation. Keep secrets and private test results out of the public repository; public hosting requires a separate multi-user architecture and review.


## Product scope clarification — 2026-11-13

The user clarified that the locally installed PEA Web package is the primary product and support target; operator-managed Docker hosting on GCP or AWS is documentation guidance only. No Dockerfile, image, managed cloud deployment or validation is claimed. The operator checklist now reflects operator-designed edge access rather than treating every cloud deployment as a PEA-hosted public service. The self-hosting guide describes the current loopback/network-namespace constraint and notes the Cloud Run ingress mismatch, with links to the relevant Docker, Google and AWS documentation. No gateway behavior, service deployment or cloud resources changed. The earlier gateway fix and acceptance checklist remain on `codex/gateway-acceptance` stacked on PRs 8 and 9.

Resume: review the current PR chain, prioritize a local installable package, and treat container hosting as an operator-owned documented path. Do not claim a ready Docker image, validated cloud deployment, per-user authentication or automatic isolation.


## Local foreground quickstart — 2026-11-13

Branch `codex/local-quickstart` is stacked on the gateway/acceptance PR 10. `browser/server/local.py` supplies explicit `setup`, `check` and foreground `start` commands for the existing loopback gateway on macOS/Linux. Setup creates a private token only on request and refuses existing tokens and unsafe configuration directories; check verifies the token without showing it; start does not install a service, launch a browser, download a model or contact a provider. Optional arguments choose a configuration directory, port, loopback upstream and existing HTTPS proxy origin. The helper is included in the web source/package allowlist. It does not provide a production signer, finished installer, dependency bundle or cloud deployment. Development identity `0.1.0-dev.11`.

Synthetic tests cover private token creation/non-overwrite, unsafe modes/symlink rejection, no token output, invalid upstream/port and foreground loopback startup with no real model. Checks: `node --test browser/tests/*.test.mjs` (80 passed), `python3 browser/server/check_source.py` (51 files), `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` (24 passed), `python3 tools/check_repository.py` (64 indexed files). A development package was built from the clean commit, signed with a disposable synthetic key, verified, staged, activated and started in a temporary installation; the local UI and action module returned HTTP 200. No real installation, device, provider or persistent service changes were made. Production-signed installation and cross-platform acceptance remain open; use the operator checklist.

Resume: review PRs 8, 9, 10 and this stacked branch; run the README checks and test the local helper from an independently verified package in a disposable installation. Next packaging work includes a reviewed dependency/bootstrap approach and production signing, without bundling user secrets or enabling unattended service changes.


## MCD-aligned delivery direction — 2026-11-13

The owner wants PEA Web delivered and updated in the style of MCD: a local package with version/changelog maintained in GitHub, regular updates and a clear relationship to native feature work. Review of MCD's documentation shows separately managed user data, explicit version/release checks, signed staging, operator approval, restart/health verification and rollback. PEA's release manager already verifies signatures and supports staged activation/manual rollback; the browser checks published releases, but it does not yet fetch/install releases or perform MCD-style health-gated updates. No production release or signing key exists. This slice adds a read-only **Compare with main** button that does not pull, install, infer commit ancestry or claim a different commit is a verified release. No browser/host updater, unattended restart or service privilege is introduced. Native iOS and Web releases remain independently implemented; a Web update cannot promise automatic iOS feature/data synchronization.

Resume: build a tested local delivery/update workflow in reviewed slices, preserve independent signing and version/changelog identity, and add update/rollback operator tests. Until that work and device acceptance are complete, describe MCD-like updating as a goal, not an available feature.


## Reviewed story scope and completion criteria — 2026-11-13

Branch `codex/story-scope-parity` is stacked on local startup PR 11. A model-proposed story may carry optional bounded scope and completion criteria, so discussed requirements are not lost. The review shows the exact profile, title, scope and criteria before the existing Today board creates an Inbox story; cancellation changes nothing, and no dispatch, reminder or external action is implied. Title-only proposals remain accepted. Action blocks are hidden, bounded, credential-checked, profile-bound and not restored as actionable proposals. Development identity `0.1.0-dev.12`.

A synthetic model/browser check covered proposal display, cancel and approval, and confirmed the Today card retained both fields. Checks: `node --test browser/tests/*.test.mjs` (81 passed), `python3 browser/server/check_source.py` (51 files), `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` (24 passed), `python3 tools/check_repository.py` (64 indexed files). The operator acceptance checklist includes real-provider/device follow-up. No real provider, account, user data, native source or installed service was used.

Resume: review the stacked web PR chain and continue parity, including direct reviewed calendar actions, richer documents, safe research and interoperable encrypted sync. Local package/update management remains a separate active product priority; do not represent unfinished capabilities as deployed.


## Encrypted board conflict protection — 2026-11-13

Branch `codex/board-conflict-protection` is stacked on story scope PR 12. The encrypted Today board now compares its saved revision and writes within one IndexedDB transaction; a competing tab cannot silently replace a newer board. A stale tab locks further edits but retains its unsaved view and requires explicit review before unlocking/replacing it with saved data. Legacy records without a revision are compared by their encrypted contents on first save, then gain a revision without changing the encryption schema. Lock/cancel invalidates in-flight key derivation and queued encryption where possible; an already-committing transaction cannot be guaranteed canceled. No automatic merge or cross-device sync. Development identity `0.1.0-dev.13`.

Synthetic unit tests cover competing writers, retry refusal, successful reload, legacy upgrade conflict and canceled unlock/save. An isolated browser with two same-origin tabs and a synthetic board confirmed the conflict notice, retained unsaved card, reload warning and recovery of the first tab's saved card. Checks: `node --test browser/tests/*.test.mjs` (84 passed), `python3 browser/server/check_source.py` (51 files), `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` (24 passed), `python3 tools/check_repository.py` (64 indexed files). No real provider, account, personal task data, native code or installed runtime was used. Real-device and backup/restore acceptance remain on the operator checklist.

Resume: review the stacked web PR chain and continue feature parity; do not assume merging a Web change synchronizes native iOS releases or data. Keep local packaging/update work and safe research boundaries visible in future slices.


## Guided setup and mobile-first polish — 2026-11-13

Branch `codex/mobile-ui-polish` is stacked on PR 13 and is served by the separately running development preview. The pea icon SVG has a transparent background. Chat/Today/Greenhouse use simpler compact headers, a centered conversation layout and touch-friendly setup/memory cards. The connection wizard guides OpenRouter, an existing customer-owned local model or Google into the existing explicit connection controls; Back and View all settings retain access to the full configuration. Choosing a route sends nothing. The interview is a three-step optional flow with progress, back/forward navigation and the existing profile-bound save and model-sharing controls. Development identity `0.1.0-dev.14`.

Browser checks used synthetic answers only: verified OpenRouter/local/Google wizard navigation, full settings, interview steps and save, desktop and 390px mobile layout, light/dark styling and Today navigation. Actual OAuth, model calls, physical-device accessibility and external writes were not tested. Checks: `node --test browser/tests/*.test.mjs` (84 passed), `python3 browser/server/check_source.py` (51 files), `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` (24 passed), `python3 tools/check_repository.py` (64 indexed files). The operator checklist records physical-device and connected-service follow-up. No iOS source or installed production service changed.

Resume: review this branch and stacked PRs 8–13; test the guided flows on a physical phone and continue parity and the local-package update workflow. The private tailnet preview is a temporary operator runtime, not a packaged release.


## Formatting and connection-key guidance — 2026-11-13

Branch `codex/interface-formatting-sweep` is stacked on PR 14 and is served by the separate live preview. It increases small text and touch targets, separates actions from rules and each other, standardizes theme-aware selects, and fixes the header at 320px. OpenRouter and fine-grained GitHub setup include explicit links to the owner's provider key pages and click-to-paste controls; Google Web OAuth client ID and the local token also support explicit paste, and Google origin can be copied. Clipboard text is read only on a user click, stays in the field, and is not sent until the existing connection action; canceled/changed setup discards pending paste. Browser permission/fallback handling is surfaced beside the field. Fish Audio and ElevenLabs are not yet Web voice integrations: the wizard links to their official key guides and explicitly says not to paste unused keys. No key is fetched, stored or provider connected automatically. Development identity `0.1.0-dev.15`.

Browser checks used synthetic clipboard text to verify Google and GitHub paste and feedback, guided routes, memory spacing, Today/Greenhouse navigation, light/dark dropdown colors and no horizontal overflow at 320px. No real clipboard secrets, accounts, inference or paid speech was used. Checks: `node --test browser/tests/*.test.mjs` (84 passed), `python3 browser/server/check_source.py` (51 files), `python3 -m unittest discover -s browser/server -p 'test_*.py' -q` (24 passed), `python3 tools/check_repository.py` (64 indexed files). The operator checklist includes physical-device and permission-denied clipboard testing. Physical-device acceptance and functional Fish Audio/ElevenLabs voice integrations remain open. No iOS source or production service changed.

Resume: review this branch and stacked PRs 8–14. Continue with customer-owned voice provider integrations, including explicit data/cost review, restricted credentials, provider-specific transport/CORS constraints and synthetic tests; do not imply key guides are functional connectors. Continue local packaging/update work and test on a physical phone.


## Review fixes — 2026-11-13

Branch `claude/review-fixes-2026-11-13`, from main after PRs 8–15 were merged (`439f913`). Development identity `0.1.0-dev.16`. From a code review of the merged stack:

- Reply cap raised from 384 to 3,500 tokens (`replyLimit` in `connections.mjs`; gateway ceiling 4,096). The old cap cut email and document action blocks off, so they were hidden and never offered for review.
- `captureThread` saves a placeholder for credential-like message text and clips over-long text; a full library reports a specific message. `memory-ui.mjs` no longer marks the vault failed for these cases and retries refused threads after a conversation is forgotten.
- Both vaults derive keys with 600,000 PBKDF2 rounds. Record `version` selects the work factor (1 = 310,000, 2 = 600,000); version 1 records, including legacy boards without a revision, are re-keyed with a new salt inside the existing compare-and-write on unlock. Backups carry their version. An older build refuses a version 2 record without changing it.
- The model-review approval identity includes the exact file excerpt, so every auto-attached PEA-created file is reviewed once. Calendar and mail snapshot contents are deliberately still covered by the per-setting approval.
- `app.mjs` refuses to start in a frame. The gateway adds `X-Frame-Options`, `Cross-Origin-Resource-Policy` and `Cross-Origin-Opener-Policy`, and closes a connection that has not delivered a complete request within 20 seconds (earlier review item L3). Routine client disconnects no longer print tracebacks.

Not done: L7, L8, DOM-level review tests, a source formatting pass, and the remaining parity items in `browser/docs/PARITY.md`. The reply cap and re-key paths were exercised with synthetic tests and a local browser only; no real provider, account or saved personal library was used.

Resume: rebase any branch based on the pre-squash stack commits onto main before continuing, since this branch edits `memory.mjs`, `taskboard.mjs`, `live-ui.mjs`, `app.mjs` and `gateway.py`.


## Interview continuity branch rebased — 2026-11-13

The previously uncommitted work described above is now committed on `codex/interview-continuity-design` and rebased onto main after the review fixes (`c3f4cb3`). Conflicts were in `memory-ui.mjs`, `taskboard.mjs` and the memory tests. The board backup added on this branch now carries the record version, so a board saved at 600,000 PBKDF2 rounds exports and restores correctly. The three new files are listed in `browser/WEB-FILES.json` so the public boundary scan passes.

Since then: `profile-transfer.mjs` writes format `pea-profile-export-v2` at 600,000 rounds and still reads the earlier 310,000-round `v1` label (the sections above describe the earlier value); development identity is `0.1.0-dev.17` with a changelog entry covering this branch. Device acceptance listed above is still outstanding. The branch was then merged to main in #17.
