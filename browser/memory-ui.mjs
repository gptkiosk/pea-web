import { loadPresencePreferences, savePresencePreferences } from './presence.mjs';
import { present } from './settings-ui.mjs';
import { ServiceError } from './connections.mjs';
import {
  ConversationVault,
  emptyLibrary,
  bringInMemories,
  captureThread,
  remember,
  reviseMemory,
  forgetThread,
  searchThreads,
  memoryContext,
  takeNotes,
  forgetNotes,
  notesOf,
  notesContext,
  noteLimits,
  emptyIntroduction,
  introductionLimits,
  validIntroduction,
  introductionContext,
} from './memory.mjs';
import { encryptProfile, decryptProfile, planProfileImport } from './profile-transfer.mjs';
const $ = (id) => document.getElementById(id);
const profiles = ['personal', 'work'],
  surfaces = ['chat', 'greenhouse'];

export function installMemory(hooks) {
  let library = emptyLibrary(),
    vault = null,
    pending = 0,
    failed = false,
    initializing = true,
    hasSaved = false,
    porting = false,
    backupURL = null,
    profileURL = null;
  // Threads the library could not take (full or over limits). Saving resumes as soon as one fits again.
  const active = new Map(),
    // Local-time delivery is a per-profile preference kept on this browser; it does not live in the library.
    presence = new Map(Object.entries(loadPresencePreferences())),
    unsaved = new Set();
  let source = null,
    editingMemory = null;
  const profile = hooks.profile;
  // Notes on the owner's life: a switch per profile, kept on this browser and off until chosen.
  // Only messages sent after it was turned on, or after this page loaded, are looked at.
  const notesKey = 'pea-life-notes-v1';
  const noting = (() => {
    try {
      const saved = JSON.parse(localStorage.getItem(notesKey) ?? '{}');
      return new Map(profiles.map((p) => [p, saved?.[p] === true]));
    } catch {
      return new Map();
    }
  })();
  const notingSince = new Map(profiles.map((p) => [p, Date.now()])),
    removedNotes = new Set();
  const keepsNotes = (who = profile()) => noting.get(who) === true;
  function saveNoting() {
    try {
      localStorage.setItem(notesKey, JSON.stringify(Object.fromEntries(noting)));
    } catch {
      // Without storage the choice lasts for this tab.
    }
  }
  const fields = Object.keys(introductionLimits);
  const eligible = () => profiles.includes(profile());
  // A save under way does not make the library busy: saves are queued one after another by the
  // vault, and with chats saved as they go one is often in flight for a moment after a reply.
  function idle() {
    if (initializing || porting || hooks.busy())
      throw new ServiceError('Finish the current request or local save first.');
  }
  // Chats are saved as they go, so a save is often under way for a moment. Something the owner
  // presses waits that moment out; it is not refused for it.
  async function settle() {
    for (let waited = 0; pending && waited < 3000; waited += 20)
      await new Promise((resolve) => setTimeout(resolve, 20));
  }
  function ensure() {
    idle();
    if (!eligible())
      throw new ServiceError('Choose Work or Personal. Saved context is never shared into Blended.');
  }
  function say(error) {
    hooks.notice(
      error instanceof ServiceError
        ? error.message
        : 'Local library operation failed. The saved record was preserved.',
    );
  }
  // `reloading` marks the two changes that are only a page load: the page going away, and this
  // browser's own library opening by itself afterwards. Sharing approvals kept for the tab stand
  // through those, and through no other change.
  function invalidate(reloading = false) {
    hooks.contextChanged(reloading);
  }
  function readInterview() {
    return Object.fromEntries(fields.map((k) => [k, $('bio-' + k).value.trim()]));
  }
  function fillInterview() {
    const value = eligible() ? library.introductions[profile()] : emptyIntroduction();
    for (const key of fields) {
      $('bio-' + key).value = value[key] ?? '';
      $('bio-' + key).disabled = !eligible();
    }
    $('interview-save').disabled = !eligible();
    $('bio-presence').disabled = !eligible();
    $('bio-presence').checked = presence.get(profile()) ?? false;
    $('note-count').textContent = String(Object.values(value).filter(Boolean).length);
    filled = JSON.stringify(readInterview());
  }
  // What the form held when PEA last filled it, so answers typed since are not written over.
  let filled = '';
  function render() {
    const saved = !!vault?.key;
    $('interview-storage-status').textContent = initializing
      ? 'Checking this browser’s storage…'
      : failed
        ? 'Your last encrypted save failed. Resolve the library warning before relying on it.'
        : saved
          ? 'Saving is on for this browser. Save your answers to keep them here.'
          : hasSaved
            ? 'Your saved library is locked. Unlock it in Past chats & memory before changing saved answers.'
            : 'Answers last only in this tab while saving is off in Past chats & memory.';
    $('memory-status').textContent = initializing
      ? 'Checking local storage…'
      : failed
        ? 'Save failed · local changes unsaved'
        : unsaved.size
          ? 'Library full or over limits · current chat is tab-only'
          : pending
            ? 'Encrypting changes…'
            : saved
              ? vault.device
                ? 'Saved on this browser'
                : 'Encrypted saving · unlocked'
              : hasSaved
                ? 'Saved library locked · current chats tab-only'
                : 'Tab-only · saving is off';
    $('memory-status-line').textContent = $('memory-status').textContent;
    $('library-storage').textContent = saved
      ? vault.device
        ? 'Set a passphrase…'
        : 'Lock & clear unlocked context'
      : hasSaved
        ? 'Unlock with your passphrase…'
        : 'Set a passphrase…';
    // Only a passphrase library can be locked, here or in the other tabs.
    $('library-lock-all').hidden = !hasSaved || !!vault?.device;
    $('library-lock-all').disabled = initializing || !!pending || porting || hooks.busy();
    // The switch is for saving with this browser's own key. Under a passphrase it has no part.
    $('library-save-row').hidden = hasSaved && !vault?.device;
    $('library-save').checked = !!vault?.device;
    $('library-save').disabled = initializing || !!pending || porting || hooks.busy();
    drawRecent();
    $('library-storage').disabled = initializing || !!pending || porting || hooks.busy();
    $('library-backup').disabled =
      initializing || !!pending || porting || failed || hooks.busy() || !hasSaved;
    $('library-import-open').disabled = initializing || !!pending || porting || hooks.busy();
    $('library-scope').textContent = eligible()
      ? `${profile()} · this browser only`
      : 'Choose Work or Personal';
    $('memory-share').disabled = !eligible();
    $('notes-keep').disabled = !eligible();
    $('notes-keep').checked = eligible() && keepsNotes();
    const told = eligible() ? notesOf(library, profile()) : [];
    $('notes-status').textContent = !eligible()
      ? 'Choose Work or Personal.'
      : !keepsNotes() && !told.length
        ? 'Off. Nothing is kept.'
        : `${told.length} of up to ${noteLimits.kept} kept for this profile` +
          (saved ? ', saved on this browser.' : ', in this tab only while saving is off.');
    $('notes-clear').hidden = !told.length;
    const notes = $('notes-list');
    notes.replaceChildren();
    for (const n of told) {
      const card = document.createElement('article');
      card.className = 'memory-card';
      const said = document.createElement('p'),
        date = document.createElement('small');
      said.textContent = n.text;
      date.textContent = `You said this on ${new Date(n.created).toLocaleDateString()} · forgotten after ${new Date(n.expires).toLocaleDateString()}`;
      card.append(
        said,
        date,
        button('Forget this', () => removeNote(n)),
      );
      notes.append(card);
    }
    const list = $('library-threads');
    list.replaceChildren();
    for (const t of searchThreads(library, profile(), $('library-search').value)) {
      const card = document.createElement('article');
      card.className = 'memory-card';
      const heading = document.createElement('strong');
      heading.textContent = t.title;
      const detail = document.createElement('small');
      detail.textContent = `${t.surface} · ${new Date(t.updated).toLocaleDateString()} · ${t.messages.length} messages`;
      const peek = document.createElement('details'),
        summary = document.createElement('summary'),
        content = document.createElement('pre');
      summary.textContent = 'Read saved conversation';
      content.textContent = t.messages
        .map(
          (m) =>
            `${m.role === 'user' ? 'YOU' : 'PEA'}${m.incomplete ? ' (interrupted)' : m.preview ? ' (preview)' : ''}\n${m.text}`,
        )
        .join('\n\n');
      peek.append(summary, content);
      card.append(
        heading,
        detail,
        peek,
        button(`Continue in ${t.surface}`, () => restore(t)),
        button('Forget conversation…', () => removeThread(t)),
      );
      list.append(card);
    }
    if (!list.childNodes.length)
      list.textContent = eligible()
        ? 'No saved conversations match. Finish a conversation to add it to this local library.'
        : 'Blended has no saved library.';
    const facts = $('memory-list');
    facts.replaceChildren();
    for (const m of library.memories.filter((m) => m.profile === profile())) {
      const card = document.createElement('article');
      card.className = 'memory-card';
      const fact = document.createElement('p');
      fact.textContent = m.text;
      const source = document.createElement('details'),
        summary = document.createElement('summary'),
        quote = document.createElement('p'),
        date = document.createElement('small');
      summary.textContent = 'Source · your message';
      quote.textContent = m.source.quote;
      source.append(summary, quote);
      date.textContent =
        new Date(m.created).toLocaleDateString() +
        ' · ' +
        (m.expires === null
          ? 'Keep until forgotten'
          : m.expires <= Date.now()
            ? 'Expired · excluded from recall'
            : 'Expires ' + new Date(m.expires).toLocaleDateString());
      card.append(
        fact,
        date,
        source,
        button('Edit memory…', () => openMemoryEdit(m)),
        button('Forget memory…', () => removeMemory(m)),
      );
      facts.append(card);
    }
    if (!facts.childNodes.length)
      facts.textContent = 'No reviewed memories. Use “Remember from my message” after a conversation.';
  }
  // Which saved thread was open on each surface, so a reload shows it again. Ids only.
  const openKey = 'pea-open-threads-v1',
    savingKey = 'pea-save-chats-v1';
  const opened = () => {
    try {
      const value = JSON.parse(localStorage.getItem(openKey) ?? '{}');
      return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    } catch {
      return {};
    }
  };
  function mark(key, threadID) {
    try {
      const value = opened();
      if (threadID) value[key] = threadID;
      else delete value[key];
      localStorage.setItem(openKey, JSON.stringify(value));
    } catch {
      // Without storage a reload starts on an empty chat; the thread is still in Past chats.
    }
  }
  // Puts the thread that was open back on each surface of this profile that is still empty.
  function reopen() {
    if (!eligible() || !vault?.key) return;
    const value = opened();
    for (const surface of surfaces) {
      const key = profile() + ':' + surface,
        thread = library.threads.find(
          (t) => t.id === value[key] && t.profile === profile() && t.surface === surface,
        );
      if (!thread || hooks.history(surface, profile()).length) continue;
      active.set(key, thread.id);
      hooks.replace(surface, structuredClone(thread.messages));
    }
  }
  // The newest saved chats, on an empty Chat: one press continues one.
  function drawRecent() {
    const threads =
      eligible() && vault?.key
        ? library.threads
            .filter((t) => t.profile === profile() && t.surface === 'chat')
            .sort((a, b) => b.updated - a.updated)
            .slice(0, 5)
        : [];
    $('recent-chats').hidden = !threads.length;
    $('recent-chats-list').replaceChildren(
      ...threads.map((t) => {
        const row = document.createElement('button'),
          title = document.createElement('strong'),
          when = document.createElement('small');
        row.type = 'button';
        row.className = 'recent-chat';
        row.setAttribute('role', 'listitem');
        title.textContent = t.title;
        when.textContent = `${new Date(t.updated).toLocaleDateString()} · ${t.messages.length} messages`;
        row.append(title, when);
        row.onclick = () => restore(t, false).catch(say);
        return row;
      }),
    );
  }
  $('recent-chats-all').onclick = () => hooks.goPlace?.('past-chats');
  // Opens what this browser saved under its own key, or starts saving that way. A library under
  // a passphrase is left locked for its owner to unlock.
  async function autoOpen() {
    if (!vault || vault.key) return;
    // A passphrase library the owner chose to keep unlocked in this tab opens with the tab's copy
    // of its key. A copy that no longer opens it is forgotten, and the passphrase is asked for.
    if (hasSaved && vault.hasTab()) {
      const next = await vault.unlockTab();
      if (next) {
        library = next;
        failed = false;
        if (JSON.stringify(readInterview()) === filled) fillInterview();
        invalidate(true);
        reopen();
        hooks.libraryChanged?.(true);
        return;
      }
    }
    const device = await vault.hasDeviceKey();
    if (hasSaved ? !device : localStorage.getItem(savingKey) === 'off') return;
    library = await vault.unlockDevice(library);
    hasSaved = true;
    failed = false;
    // Saved chats open a moment after the page loads. Answers the owner has already started
    // typing in the interview are theirs and stay.
    if (JSON.stringify(readInterview()) === filled) fillInterview();
    invalidate(true);
    reopen();
    hooks.libraryChanged?.(true);
  }
  $('library-save').onchange = async () => {
    const on = $('library-save').checked;
    try {
      await settle();
      idle();
      if (on) {
        localStorage.removeItem(savingKey);
        await autoOpen();
        hooks.notice('Saving is on. Chats are kept on this browser from now on.');
      } else {
        if (
          !(await hooks.review(
            'Stop saving on this browser',
            'This deletes the chats, interview answers and memories saved on this browser and stops saving new ones. What is open now stays in this tab until you reload. It cannot be undone. Continue?',
          ))
        )
          return;
        idle();
        await vault.forgetDevice();
        localStorage.setItem(savingKey, 'off');
        localStorage.removeItem(openKey);
        hasSaved = false;
        hooks.libraryChanged?.(false);
        hooks.notice(
          'Saving is off. Nothing is kept on this browser; this tab keeps what is open until you reload.',
        );
      }
    } catch (error) {
      say(error);
    } finally {
      render();
    }
  };
  function button(label, action) {
    const b = document.createElement('button');
    b.className = 'text-button';
    b.textContent = label;
    b.onclick = () => Promise.resolve().then(action).catch(say);
    return b;
  }
  async function persist() {
    if (backupURL) URL.revokeObjectURL(backupURL);
    backupURL = null;
    $('library-backup-download').hidden = true;
    render();
    if (!vault?.key || failed) return;
    pending++;
    render();
    try {
      await vault.save(library);
      hasSaved = true;
    } catch (error) {
      failed = true;
      say(error);
    } finally {
      pending--;
      render();
    }
  }
  function record(surface, who = profile()) {
    if (!profiles.includes(who) || !surfaces.includes(surface)) return false;
    const key = who + ':' + surface;
    try {
      const said = hooks.history(surface, who);
      const next = captureThread(library, who, surface, said, active.get(key));
      library = next.library;
      active.set(key, next.threadID);
      mark(key, next.threadID);
      unsaved.delete(key);
      if (surface === 'chat' && keepsNotes(who)) {
        try {
          const since = notingSince.get(who);
          library = takeNotes(
            library,
            who,
            next.threadID,
            new Set(said.filter((m) => m.at >= since).map((m) => m.id)),
            Date.now(),
            removedNotes,
          );
        } catch {
          // A library with no room keeps the conversation and takes no note.
        }
      }
      void persist();
      return true;
    } catch (error) {
      unsaved.add(key);
      say(error);
      render();
      return false;
    }
  }
  // keep false: the conversation goes nowhere. What the library already holds of it, with the
  // memories and notes taken from it, is removed, as Forget does for a saved conversation.
  async function clearSurface(surface, keep = true) {
    ensure();
    if (!keep) {
      const who = profile(),
        key = who + ':' + surface,
        id = active.get(key);
      if (id) library = forgetThread(library, who, id);
      unsaved.delete(key);
      active.delete(key);
      mark(key, null);
      hooks.replace(surface, []);
      for (const waiting of [...unsaved]) {
        const [owner, other] = waiting.split(':');
        record(other, owner);
      }
      invalidate();
      await persist();
      return;
    }
    if (!record(surface))
      throw new ServiceError(
        'The current thread could not be archived. Keep it open and resolve the library warning first.',
      );
    if (pending) await vault.chain.catch(() => {});
    if (failed)
      throw new ServiceError(
        'The current thread was not saved. Resolve the library warning before replacing it.',
      );
    active.delete(profile() + ':' + surface);
    mark(profile() + ':' + surface, null);
    hooks.replace(surface, []);
    invalidate();
    render();
  }
  async function fresh(surface) {
    await settle();
    ensure();
    const who = profile();
    const place = surface === 'chat' ? 'Chat' : 'Greenhouse',
      said = hooks.history(surface, who).length > 0,
      saving = vault?.key ? 'Saving is on.' : 'Saving is off, so the library lasts only in this tab.';
    const answer = await hooks.review(
      'Start a fresh conversation',
      said
        ? `This clears the ${place} window. A new conversation sends no earlier messages.\n\nKeep it and clear: this conversation stays in Past chats & memory. ${saving}\n\nClear without keeping: this conversation, and what was remembered or noted from it, is removed from Past chats & memory. If you continued it from Past chats, that saved conversation is removed too. Nothing a provider has already received is undone.`
        : `The ${place} window is already empty. A new conversation sends no earlier messages. Continue?`,
      said ? { prose: true, approve: 'Keep it and clear', other: 'Clear without keeping' } : {},
    );
    if (!answer) return;
    if (who !== profile()) throw new ServiceError('Profile changed. Review again.');
    await clearSurface(surface, answer !== 'other');
  }
  async function restore(thread, ask = true) {
    await settle();
    ensure();
    const who = profile();
    if (
      ask &&
      !(await hooks.review(
        'Continue a saved conversation',
        `Restore “${thread.title}” in ${thread.surface}? It stays in ${who}. Future model requests may include up to 12 completed recent messages, shown in a new provider review. This does not send anything now.`,
      ))
    )
      return;
    ensure();
    if (who !== profile() || !library.threads.includes(thread))
      throw new ServiceError('Library changed. Review again.');
    if (!record(thread.surface))
      throw new ServiceError(
        'The current thread could not be archived. Keep it open and resolve the library warning first.',
      );
    if (pending) await vault.chain.catch(() => {});
    if (failed)
      throw new ServiceError(
        'The current thread was not saved. Resolve the library warning before replacing it.',
      );
    active.set(who + ':' + thread.surface, thread.id);
    mark(who + ':' + thread.surface, thread.id);
    hooks.replace(thread.surface, structuredClone(thread.messages));
    invalidate();
    hooks.tab(thread.surface);
    $('library').close();
    render();
  }
  async function removeThread(thread) {
    ensure();
    const who = profile();
    if (
      !(await hooks.review(
        'Forget this conversation',
        `Remove “${thread.title}” and memories sourced from it from this browser library? This cannot undo provider retention or copies elsewhere. No remote files are changed.`,
      ))
    )
      return;
    ensure();
    if (who !== profile() || thread.profile !== who) throw new ServiceError('Profile changed.');
    library = forgetThread(library, who, thread.id);
    if (active.get(who + ':' + thread.surface) === thread.id) {
      active.delete(who + ':' + thread.surface);
      hooks.replace(thread.surface, []);
    }
    // Space was freed: give any thread the library refused earlier another chance.
    for (const key of [...unsaved]) {
      const [owner, surface] = key.split(':');
      record(surface, owner);
    }
    invalidate();
    await persist();
  }
  async function removeNote(note) {
    ensure();
    if (note.profile !== profile()) throw new ServiceError('Profile changed.');
    removedNotes.add(note.text.toLocaleLowerCase());
    library = forgetNotes(library, note.profile, note.id);
    invalidate();
    await persist();
  }
  $('notes-keep').onchange = () =>
    Promise.resolve()
      .then(async () => {
        const box = $('notes-keep'),
          who = profile(),
          on = box.checked;
        box.checked = keepsNotes();
        ensure();
        if (
          on &&
          !(await hooks.review(
            'Keep notes on what you tell PEA',
            `PEA will keep a few of your own sentences from Chat in the ${who} profile: statements about your life, such as “My sister visits on Friday.” PEA picks them by a fixed rule (English only); no model chooses or writes them, and nothing a model says is kept.\n\nEach note is kept for ${noteLimits.days} days, up to ${noteLimits.kept} at a time. You see every one under “What you have told PEA” and can forget any of them.\n\nUp to ${noteLimits.sent} that fit what you are talking about go to your chosen model with a Chat message, in your own words. The review before sharing lists them.\n\nThey are stored with your saved conversations: encrypted when encrypted saving is on, otherwise in this tab only. They are in an encrypted library backup and in no other file.${
              vault?.key && library.version < 3
                ? '\n\nThe first note upgrades this browser library to version 3. Older versions of PEA Web cannot open the upgraded library. Prepare an encrypted backup first if you may roll back.'
                : ''
            }`,
          ))
        )
          return;
        if (who !== profile()) throw new ServiceError('Profile changed.');
        noting.set(who, on);
        if (on) notingSince.set(who, Date.now());
        saveNoting();
        invalidate();
        render();
      })
      .catch(say);
  $('notes-clear').onclick = () =>
    Promise.resolve()
      .then(async () => {
        ensure();
        const who = profile();
        if (
          !(await hooks.review(
            'Forget every note',
            `Remove all ${notesOf(library, who).length} notes kept for the ${who} profile? Your saved conversations stay. This cannot undo provider retention or copies elsewhere.`,
          ))
        )
          return;
        ensure();
        if (who !== profile()) throw new ServiceError('Profile changed.');
        for (const n of notesOf(library, who)) removedNotes.add(n.text.toLocaleLowerCase());
        library = forgetNotes(library, who);
        invalidate();
        await persist();
      })
      .catch(say);
  async function removeMemory(memory) {
    ensure();
    const who = profile();
    if (
      !(await hooks.review(
        'Forget this memory',
        memory.text +
          '\n\nRemove this fact from future recall? Its source conversation remains until you forget it separately.',
      ))
    )
      return;
    ensure();
    if (who !== profile() || memory.profile !== who) throw new ServiceError('Profile changed.');
    library = { ...library, memories: library.memories.filter((m) => m.id !== memory.id) };
    invalidate();
    await persist();
  }
  function openMemoryEdit(memory) {
    ensure();
    if (memory.profile !== profile() || !library.memories.includes(memory))
      throw new ServiceError('Memory or profile changed. Open it again.');
    editingMemory = { memory, library, profile: profile() };
    $('memory-edit-quote').textContent = memory.source.quote;
    $('memory-edit-fact').value = memory.text;
    $('memory-edit-note').textContent = '';
    $('memory-edit').showModal();
  }
  $('memory-edit').addEventListener('close', () => {
    editingMemory = null;
    $('memory-edit-quote').textContent = '';
    $('memory-edit-fact').value = '';
    $('memory-edit-note').textContent = '';
  });
  $('memory-edit-save').onclick = async () => {
    try {
      ensure();
      const edit = editingMemory,
        fact = $('memory-edit-fact').value.trim();
      if (
        !edit ||
        edit.profile !== profile() ||
        edit.library !== library ||
        !library.memories.includes(edit.memory)
      )
        throw new ServiceError('Memory or profile changed. Open it again.');
      const next = reviseMemory(library, edit.profile, edit.memory.id, fact);
      if (
        !(await hooks.review(
          'Review corrected memory',
          `Original fact:\n${edit.memory.text}\n\nCorrected fact:\n${fact}\n\nYour original words:\n${edit.memory.source.quote}\n\nThe source, date and expiry remain unchanged. The next model request separately reviews any shared memories.`,
        ))
      )
        return;
      ensure();
      if (
        editingMemory !== edit ||
        edit.profile !== profile() ||
        edit.library !== library ||
        !$('memory-edit').open ||
        $('memory-edit-fact').value.trim() !== fact
      )
        throw new ServiceError('Memory or profile changed. Nothing was saved.');
      library = next;
      invalidate();
      $('memory-edit').close();
      await persist();
      hooks.notice('Memory updated locally. Its original source and expiry are unchanged.');
    } catch (error) {
      $('memory-edit-note').textContent =
        error instanceof ServiceError ? error.message : 'Memory could not be updated.';
    }
  };
  function chooseSource() {
    ensure();
    const surface = $('memory-surface').value;
    if (!record(surface)) throw new ServiceError('Resolve the library warning before adding a memory.');
    const t = library.threads.find((t) => t.id === active.get(profile() + ':' + surface));
    const messages = t?.messages.filter((m) => m.role === 'user' && !m.incomplete && !m.preview) ?? [];
    $('memory-message').replaceChildren(...messages.map((m) => new Option(m.text.slice(0, 100), m.id)));
    source = t ?? null;
    fillSource();
  }
  function fillSource() {
    const m = source?.messages.find((m) => m.id === $('memory-message').value);
    $('memory-quote').value = m?.text.slice(0, 600) ?? '';
    $('memory-fact').value = '';
    $('memory-source-text').textContent = m?.text ?? 'No eligible owner message in this active thread.';
  }
  $('library-open').onclick = () => {
    render();
    present($('library'));
  };
  $('library-search').oninput = render;
  $('memory-share').onchange = () => {
    invalidate();
    hooks.notice(
      'Memory sharing changed for this profile. Exact recalled facts appear in the next model review.',
    );
  };
  const share = new Map();
  $('memory-share').addEventListener('change', () => share.set(profile(), $('memory-share').checked));
  let interviewStep = 0;
  function showInterviewStep(step, focus = false) {
    interviewStep = Math.max(0, Math.min(2, step));
    for (const part of document.querySelectorAll('[data-interview-step]'))
      part.hidden = Number(part.dataset.interviewStep) !== interviewStep;
    $('interview-progress').textContent =
      `Step ${interviewStep + 1} of 3 · ${['About you', 'Your world', 'Your companion'][interviewStep]}`;
    $('interview-progress-bar').style.width = `${((interviewStep + 1) * 100) / 3}%`;
    // The three steps as buttons, so any of them is one press away.
    $('interview-steps').replaceChildren(
      ...['About you', 'Your world', 'Your companion'].map((name, n) => {
        const step = document.createElement('button'),
          number = document.createElement('span');
        step.type = 'button';
        step.className = 'interview-step';
        step.setAttribute('role', 'listitem');
        if (n === interviewStep) step.setAttribute('aria-current', 'step');
        number.textContent = String(n + 1);
        step.append(number, name);
        step.onclick = () => showInterviewStep(n, true);
        return step;
      }),
    );
    $('interview-back').hidden = interviewStep === 0;
    $('interview-next').hidden = interviewStep === 2;
    $('interview-save').hidden = interviewStep !== 2;
    if (focus) document.querySelector(`[data-interview-step="${interviewStep}"] h3`).focus();
  }
  $('interview-back').onclick = () => showInterviewStep(interviewStep - 1, true);
  $('interview-next').onclick = () => showInterviewStep(interviewStep + 1, true);
  $('interview-open').onclick =
    $('home-persona').onclick =
    $('library-interview').onclick =
      () => {
        fillInterview();
        showInterviewStep(0);
        $('interview').showModal();
      };
  $('bio-presence').onchange = () => {
    if (!eligible()) return;
    presence.set(profile(), $('bio-presence').checked);
    savePresencePreferences(Object.fromEntries(presence));
    invalidate();
    hooks.notice(
      'Local-time delivery changed for this profile on this browser. Review its style with the next model request.',
    );
  };
  $('interview-save').onclick = async () => {
    try {
      await settle();
      ensure();
      const who = profile(),
        before = library,
        value = readInterview();
      if (!validIntroduction(value))
        throw new ServiceError('Keep interview answers within the field limits and remove credentials.');
      if (
        vault?.key &&
        // A library under this browser's own key is new: no earlier PEA Web could open it anyway.
        !vault.device &&
        library.version === 1 &&
        !(await hooks.review(
          'Update the saved interview format',
          'Saving these additional fields upgrades this browser library to version 2. Older versions of PEA Web cannot open the upgraded library. Prepare an encrypted backup first if you may roll back. Existing answers and conversations are preserved. Continue?',
        ))
      )
        return;
      ensure();
      if (who !== profile() || before !== library)
        throw new ServiceError('Profile or library changed. Review and save again.');
      library = {
        ...library,
        version: Math.max(2, library.version),
        introductions: { ...library.introductions, [profile()]: value },
      };
      fillInterview();
      invalidate();
      void persist();
      $('interview-note').textContent = vault?.key
        ? 'Saved locally when encryption finishes. Sharing still needs your connection setting and provider review.'
        : 'Kept in this tab. Turn on saving in Past chats & memory to retain it after reload.';
    } catch (error) {
      say(error);
    }
  };
  $('memory-source-open').onclick = () => {
    try {
      chooseSource();
      $('remember').showModal();
    } catch (error) {
      say(error);
    }
  };
  $('memory-surface').onchange = () => {
    try {
      chooseSource();
    } catch (error) {
      say(error);
    }
  };
  $('memory-message').onchange = fillSource;
  $('memory-save').onclick = async () => {
    try {
      ensure();
      const who = profile(),
        thread = source,
        messageID = $('memory-message').value,
        quote = $('memory-quote').value,
        fact = $('memory-fact').value,
        durable = $('memory-durable').checked;
      if (!thread || thread.profile !== who)
        throw new ServiceError('Choose a source message in this profile.');
      const before = library,
        next = remember(library, { profile: who, threadID: thread.id, messageID, quote, fact, durable });
      if (
        !(await hooks.review(
          'Keep a sourced memory',
          `Fact:\n${fact}\n\nYour original words:\n${quote}\n\n${durable ? 'Retain until you forget it.' : 'Exclude from recall after 90 days; recent facts rank higher.'}\nStored locally. Sharing with a model requires the separate memory switch and review.`,
        ))
      )
        return;
      ensure();
      if (who !== profile() || source !== thread || library !== before)
        throw new ServiceError('Context changed. Review again.');
      library = next;
      invalidate();
      $('remember').close();
      source = null;
      await persist();
    } catch (error) {
      say(error);
    }
  };
  $('library-new-chat').onclick = () => fresh('chat').catch(say);
  $('library-new-greenhouse').onclick = () => fresh('greenhouse').catch(say);
  $('library-storage').onclick = async () => {
    try {
      await settle();
      idle();
      if (vault?.key && vault.device) $('library-unlock').showModal();
      else if (vault?.key) {
        await lockHere();
        hooks.notice(
          'Library locked. Unlocked transcripts, interview answers and memories were cleared from the page.',
        );
      } else {
        $('library-unlock').showModal();
      }
    } catch (error) {
      say(error);
    }
  };
  // Locks an unlocked passphrase library in this tab and clears what it had put on the page.
  async function lockHere() {
    await vault.chain.catch(() => {});
    vault.lock();
    // Lock means locked: the copy of the key kept for this tab goes too.
    await vault.forgetTab();
    library = emptyLibrary();
    active.clear();
    unsaved.clear();
    share.clear();
    $('memory-share').checked = false;
    hooks.clearAll();
    source = null;
    hooks.libraryChanged?.(false);
    for (const id of ['memory-quote', 'memory-fact', 'library-search']) $(id).value = '';
    $('memory-source-text').textContent = '';
    fillInterview();
    invalidate();
    render();
  }
  // Lock in every tab: this tab locks, every tab's kept copy of the key is removed, and the other
  // open tabs are told to lock. The message carries nothing but the word; a tab that hears it only
  // ever locks.
  const lockWord = 'lock',
    lockChannel = (() => {
      try {
        return new BroadcastChannel('pea-library-lock-v1');
      } catch {
        return null;
      }
    })();
  let lockAsked = false;
  const lockWhenAsked = async () => {
    if (!lockAsked) return;
    // A reply or a save under way finishes first; the kept copies are already gone.
    if (initializing || porting || pending || hooks.busy()) return void setTimeout(lockWhenAsked, 500);
    lockAsked = false;
    try {
      if ($('library-unlock').open) $('library-unlock').close();
      if (vault?.key && !vault.device) {
        await lockHere();
        hooks.notice(
          'Library locked from another tab. Unlocked transcripts, interview answers and memories were cleared from the page.',
        );
      } else await vault?.forgetTab();
    } catch (error) {
      say(error);
    }
  };
  if (lockChannel)
    lockChannel.onmessage = (event) => {
      if (event.data !== lockWord) return;
      lockAsked = true;
      lockWhenAsked();
    };
  $('library-lock-all').onclick = async () => {
    try {
      await settle();
      idle();
      if (!vault) vault = await ConversationVault.open();
      if (vault.device) return;
      const open = !!vault.key;
      if (open) await lockHere();
      await vault.forgetTabs();
      lockChannel?.postMessage(lockWord);
      hooks.notice(
        (open ? 'Library locked here, and in' : 'Library locked in') +
          ' every other tab of this browser' +
          (lockChannel ? '' : ' at its next reload') +
          '. No tab is kept unlocked any more: each asks for the passphrase.',
      );
    } catch (error) {
      say(error);
    }
  };
  function emptyCurrent() {
    return (
      !library.threads.length &&
      !library.memories.length &&
      profiles.every((p) => Object.values(library.introductions[p]).every((v) => !v)) &&
      profiles.every((p) => surfaces.every((s) => !hooks.history(s, p).length)) &&
      fields.every((k) => !$('bio-' + k).value.trim()) &&
      !$('thought').value.trim() &&
      !$('collab-thought').value.trim()
    );
  }
  function clearProfileDownload() {
    if (profileURL) URL.revokeObjectURL(profileURL);
    profileURL = null;
    $('profile-export-download').hidden = true;
  }
  $('profile-export-open').onclick = () => {
    try {
      ensure();
      clearProfileDownload();
      $('profile-export-dialog').showModal();
    } catch (error) {
      say(error);
    }
  };
  $('profile-import-open').onclick = () => {
    try {
      ensure();
      if (failed) throw new ServiceError('Resolve the local library warning first.');
      $('profile-import-dialog').showModal();
    } catch (error) {
      say(error);
    }
  };
  $('profile-export-dialog').addEventListener('close', () => {
    $('profile-export-pass').value = '';
    clearProfileDownload();
  });
  $('profile-import-dialog').addEventListener('close', () => {
    $('profile-import-pass').value = '';
    $('profile-import-file').value = '';
    $('profile-import-mode').value = 'missing';
  });
  $('profile-export-submit').onclick = async () => {
    const input = $('profile-export-pass'),
      pass = input.value;
    input.value = '';
    try {
      ensure();
      const who = profile(),
        before = library,
        answers = structuredClone(library.introductions[who]);
      porting = true;
      render();
      $('profile-export-submit').disabled = true;
      const serialized = await encryptProfile(who, answers, pass);
      if (who !== profile() || before !== library || !$('profile-export-dialog').open)
        throw new ServiceError('Profile changed. Nothing was exported.');
      clearProfileDownload();
      profileURL = URL.createObjectURL(new Blob([serialized], { type: 'application/json' }));
      const link = $('profile-export-download');
      link.href = profileURL;
      link.hidden = false;
      hooks.notice('Encrypted profile ready to download.');
    } catch (error) {
      say(error);
    } finally {
      porting = false;
      $('profile-export-submit').disabled = false;
      render();
    }
  };
  $('profile-import-submit').onclick = async () => {
    const input = $('profile-import-pass'),
      pass = input.value,
      file = $('profile-import-file').files?.[0];
    input.value = '';
    try {
      ensure();
      if (failed) throw new ServiceError('Resolve the local library warning first.');
      if (!file || file.size > 40000) throw new ServiceError('Choose a PEA Web profile file under 40 KB.');
      const who = profile(),
        before = library,
        mode = $('profile-import-mode').value;
      porting = true;
      render();
      $('profile-import-submit').disabled = true;
      const value = await decryptProfile(await file.text(), pass);
      porting = false;
      ensure();
      if (
        who !== profile() ||
        before !== library ||
        !$('profile-import-dialog').open ||
        value.profile !== who
      )
        throw new ServiceError('Profile changed or file belongs to another profile. Nothing was imported.');
      const plan = planProfileImport(library.introductions[who], value.introduction, mode);
      if (!plan.changes.length) throw new ServiceError('No answers would change with this import choice.');
      const details = plan.changes
        .map(
          ({ field, before, after }) =>
            `${field}\nCurrent: ${before || '(empty)'}\nAfter: ${after || '(empty)'}`,
        )
        .join('\n\n');
      if (
        !(await hooks.review(
          'Review interview changes',
          `Profile: ${who}\nMode: ${mode === 'missing' ? 'Fill missing answers only' : 'Replace all answers, including blanks'}\n\n${details}\n\nOnly the listed fields change. Other profile, conversations, keys and permissions remain unchanged. Saving upgrades an encrypted library to schema 2; older Web versions cannot read it. Make a backup first if you may roll back. No model request is sent.`,
        ))
      )
        return;
      ensure();
      if (
        who !== profile() ||
        before !== library ||
        !$('profile-import-dialog').open ||
        $('profile-import-mode').value !== mode
      )
        throw new ServiceError('Profile or import choice changed. Nothing was imported.');
      library = {
        ...library,
        version: Math.max(2, library.version),
        introductions: { ...library.introductions, [who]: plan.next },
      };
      fillInterview();
      invalidate();
      $('profile-import-dialog').close();
      await persist();
      hooks.notice(
        vault?.key
          ? 'Profile imported. Check the local save status.'
          : 'Profile imported in this tab; enable encrypted saving to retain it.',
      );
    } catch (error) {
      say(error);
    } finally {
      porting = false;
      $('profile-import-submit').disabled = false;
      render();
    }
  };
  $('library-backup').onclick = async () => {
    try {
      idle();
      if (failed || !hasSaved)
        throw new ServiceError('Finish saving an encrypted library before backing it up.');
      if (
        !(await hooks.review(
          'Prepare encrypted backup',
          'This file contains your encrypted Personal and Work conversations, reviewed memories and interview answers. Keep the file and passphrase safe. Keys, grants, files and the task board are excluded. Continue?',
        ))
      )
        return;
      idle();
      porting = true;
      render();
      const serialized = await vault.exportEncrypted();
      if (backupURL) URL.revokeObjectURL(backupURL);
      backupURL = URL.createObjectURL(new Blob([serialized], { type: 'application/json' }));
      const link = $('library-backup-download');
      link.href = backupURL;
      link.hidden = false;
      hooks.notice('Encrypted backup ready. Choose Download and keep it with your passphrase.');
    } catch (error) {
      say(error);
    } finally {
      porting = false;
      render();
    }
  };
  $('library-import-open').onclick = () => {
    try {
      idle();
      if (((hasSaved || vault?.key) && !vault?.device) || !emptyCurrent())
        throw new ServiceError(
          'Restore requires an empty browser library and no tab-only conversations or interview answers. Nothing was changed.',
        );
      $('library-import').showModal();
    } catch (error) {
      say(error);
    }
  };
  $('library-import').addEventListener('close', () => {
    $('library-import-passphrase').value = '';
    $('library-import-file').value = '';
  });
  $('library-import-submit').onclick = async () => {
    const file = $('library-import-file').files?.[0],
      input = $('library-import-passphrase'),
      password = input.value;
    input.value = '';
    try {
      idle();
      if (((hasSaved || vault?.key) && !vault?.device) || !emptyCurrent())
        throw new ServiceError('Restore requires an empty browser library. Nothing was changed.');
      if (!file || file.size > 2700000) throw new ServiceError('Choose a PEA encrypted backup under 2.7 MB.');
      if (
        !(await hooks.review(
          'Restore encrypted library',
          'Verify and restore both profiles into this empty browser? Existing saved libraries are never overwritten. Nothing is sent to a model or service. You will unlock separately.',
        ))
      )
        return;
      idle();
      if (!emptyCurrent() || !$('library-import').open)
        throw new ServiceError('The library changed. Nothing was imported.');
      porting = true;
      render();
      $('library-import-submit').disabled = true;
      const serialized = await file.text();
      // An empty library under this browser's own key gives way to the backup and its passphrase.
      if (vault.device) {
        await vault.forgetDevice();
        hasSaved = false;
        localStorage.removeItem(openKey);
      }
      await vault.importEncrypted(
        serialized,
        password,
        () => !vault.key && emptyCurrent() && $('library-import').open,
      );
      hasSaved = true;
      $('library-import').close();
      hooks.notice(
        'Encrypted library restored to this browser. Unlock it to review; nothing was sent to a model.',
      );
    } catch (error) {
      say(error);
    } finally {
      porting = false;
      $('library-import-submit').disabled = false;
      render();
    }
  };
  // Whether the box was ticked last time is a preference, not a secret; the key's copy itself
  // lives only as described in memory.mjs.
  const keepTabKey = 'pea-library-keep-tab-v1';
  const keepTab = () => {
    try {
      return localStorage.getItem(keepTabKey) === 'on';
    } catch {
      return false;
    }
  };
  $('library-keep-tab').checked = keepTab();
  $('library-keep-tab').onchange = () => {
    try {
      if ($('library-keep-tab').checked) localStorage.setItem(keepTabKey, 'on');
      else localStorage.removeItem(keepTabKey);
    } catch {
      // The box still counts for this unlock.
    }
  };
  let unlocking = false;
  $('library-unlock').addEventListener('close', () => {
    // Closing a dialog reports it a moment later. If the dialog has been opened again by then,
    // that late report belongs to the earlier close and must not cancel this unlock.
    if ($('library-unlock').open) return;
    if (unlocking) vault?.lock();
    $('library-passphrase').value = '';
  });
  $('library-unlock-submit').onclick = async () => {
    if (unlocking) return;
    const input = $('library-passphrase'),
      password = input.value;
    input.value = '';
    try {
      idle();
      if (!vault) vault = await ConversationVault.open();
      if (vault.key && vault.device) {
        unlocking = true;
        $('library-unlock-submit').disabled = true;
        await vault.setPassphrase(password, library, { keep: $('library-keep-tab').checked });
        unlocking = false;
        $('library-unlock').close();
        hooks.notice(
          vault.hasTab()
            ? 'Passphrase set. This tab stays unlocked across reloads until you close it or press Lock; a new tab asks for the passphrase. There is no recovery if it is lost.'
            : 'Passphrase set. PEA will ask for it after each reload; there is no recovery if it is lost.',
        );
        hooks.libraryChanged?.(true);
        return;
      }
      if (
        hasSaved &&
        !(await hooks.review(
          'Open the saved library',
          'Unlocking replaces the current tab-only library and interview answers with the encrypted saved copy. Save or finish any unsaved work first. An OpenRouter key you chose to keep in this library is restored and checked with OpenRouter; no other key or grant is. Continue?',
        ))
      )
        return;
      idle();
      unlocking = true;
      $('library-unlock-submit').disabled = true;
      // Keep only schema-bound transcripts/interview; never inspect connection or DOM credential fields.
      const next = await vault.unlock(password, library, { keep: $('library-keep-tab').checked });
      if (!$('library-unlock').open) {
        vault.lock();
        await vault.forgetTab();
        return;
      }
      library = next;
      hasSaved = true;
      failed = false;
      active.clear();
      unsaved.clear();
      share.clear();
      $('memory-share').checked = false;
      hooks.clearAll();
      fillInterview();
      invalidate();
      unlocking = false;
      $('library-unlock').close();
      render();
      hooks.notice(
        'Library unlocked. Search and continue a conversation; nothing has been sent to a model.' +
          (vault.hasTab() ? ' It stays unlocked in this tab across reloads until you close it or press Lock.' : ''),
      );
      hooks.libraryChanged?.(true);
    } catch (error) {
      say(error);
    } finally {
      unlocking = false;
      $('library-unlock-submit').disabled = false;
      render();
    }
  };
  function profileChanged() {
    source = null;
    for (const id of [
      'library',
      'remember',
      'memory-edit',
      'interview',
      'library-unlock',
      'library-import',
      'profile-export-dialog',
      'profile-import-dialog',
    ])
      $(id).close();
    $('library-search').value = '';
    $('memory-fact').value = '';
    $('memory-quote').value = '';
    $('memory-source-text').textContent = '';
    $('memory-share').checked = share.get(profile()) ?? false;
    $('interview-note').textContent = '';
    fillInterview();
    reopen();
    render();
  }
  // A page brought back from the browser's own cache was locked when it was put away.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted)
      autoOpen()
        .catch(() => {})
        .finally(render);
  });
  // No automatic hide timeout: hiding is common on mobile. Explicit Lock or page disposal clears context.
  window.addEventListener('pagehide', () => {
    if (backupURL) URL.revokeObjectURL(backupURL);
    backupURL = null;
    clearProfileDownload();
    vault?.lock();
    library = emptyLibrary();
    active.clear();
    unsaved.clear();
    share.clear();
    source = null;
    editingMemory = null;
    hooks.clearAll();
    for (const id of [
      'memory-quote',
      'memory-fact',
      'memory-edit-fact',
      'library-search',
      'profile-export-pass',
      'profile-import-pass',
    ])
      $(id).value = '';
    $('memory-source-text').textContent = '';
    $('memory-edit-quote').textContent = '';
    $('memory-share').checked = false;
    fillInterview();
    // The page is going away, as in a reload: what the tab keeps for the next load stays.
    invalidate(true);
    render();
  });
  // Resolves once the saved chats have been opened (or found to need a passphrase, or to be off).
  const ready = (async () => {
    try {
      vault = await ConversationVault.open();
      hasSaved = !!(await vault.storage.get());
      await autoOpen();
    } catch {
      hooks.notice('Local library storage is unavailable. Conversations remain in this tab.');
    } finally {
      initializing = false;
      render();
    }
  })();
  fillInterview();
  render();
  return {
    // A provider key the owner chose to keep, sealed with the unlocked library's key and stored
    // beside the library. Never part of the library, a backup or a profile file.
    secrets: {
      // A provider key is kept only under a passphrase, never under this browser's own key.
      open: () => Boolean(vault?.key) && !vault.device && !failed,
      keep: (name, value) => vault.keepSecret(name, value),
      read: (name) => (vault?.key && !vault.device ? vault.readSecret(name) : Promise.resolve('')),
      has: (name) => (vault ? vault.hasSecret(name) : Promise.resolve(false)),
      forget: (name) => (vault ? vault.forgetSecret(name) : Promise.resolve()),
    },
    record,
    // A message waits for this, so opening the saved chats never lands in the middle of a request.
    ready,
    profileChanged,
    render,
    // For a backup: this profile's answers and every memory, and how many more memories fit.
    portable(who = profile()) {
      return eligible() && !failed
        ? {
            introduction: library.introductions[who],
            memories: library.memories,
            memoryRoom: 150 - library.memories.length,
            threadRoom: library.threads.length < 40,
          }
        : null;
    },
    // From a reviewed backup: answers to fill in (or null) and memories to add. Resolves true if
    // the result was also saved to the encrypted library, false if it lives in this tab only.
    async bringIn({ introduction, memories }, who = profile()) {
      ensure();
      if (failed) throw new ServiceError('Resolve the local library warning first.');
      let next = library;
      if (introduction)
        next = {
          ...next,
          version: Math.max(2, next.version),
          introductions: { ...next.introductions, [who]: introduction },
        };
      next = bringInMemories(next, who, memories);
      library = next;
      fillInterview();
      invalidate();
      await persist();
      return Boolean(vault?.key) && !failed;
    },
    presence: () => presence.get(profile()) ?? false,
    async clearSurface(surface) {
      await clearSurface(surface);
    },
    context(query) {
      const value = eligible() ? library.introductions[profile()] : emptyIntroduction();
      return {
        introduction: introductionContext(value),
        persona: value.persona,
        assistantName: value.assistantName,
        assistantHome: value.assistantHome ?? '',
        presence: presence.get(profile()) ?? false,
        memories: memoryContext(library, profile(), query, share.get(profile()) ?? false),
        notes: notesContext(
          library,
          profile(),
          query,
          eligible() && keepsNotes(),
          Date.now(),
          surfaces.map((s) => active.get(profile() + ':' + s)).filter(Boolean),
        ),
      };
    },
  };
}
