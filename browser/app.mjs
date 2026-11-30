import {
  ownerNavigation,
  navigationProposals,
  relabelNavigation,
  visibleReply,
  storyProposals,
  emailProposals,
  emailDraftLink,
  documentProposals,
  calendarProposals,
  calendarEdits,
  claimsCalendarEdit,
  calendarFile,
  warnsOfUnconfirmedCalendar,
  warnsOfUnconfirmedStory,
  warnsOfUnconfirmedEmail,
  warnsOfUnconfirmedDocument,
} from './actions.mjs';
import {
  debateAsk,
  debateControl,
  debateGuidance,
  debateOpening,
  debateOwnArgument,
  debateSumUp,
  debateSwitch,
  debateTopics,
  planAsk,
  planDay,
  planOfferDue,
  planOfferNotices,
  planOfferNotice,
  planOfferPreferences,
  hourLabel,
  dayGreeting,
  loadPlanOffer,
  savePlanOffer,
  planFromReply,
  sliceNow,
  planControl,
  planGuidance,
  planOpening,
  presenceAt,
  validDebate,
} from './presence.mjs';
import { installMemory } from './memory-ui.mjs';
import { installReleaseUI } from './release-ui.mjs';
import { gate, projectCalendar, recentFiles } from './policy.mjs';
import { installConnections } from './live-ui.mjs';
import {
  Dictation,
  voicePreferences,
  loadVoicePreferences,
  saveVoicePreferences,
  speechReadPlan,
} from './voice.mjs';
import { installBoard } from './board-ui.mjs';
import { installWorkspace } from './workspace-ui.mjs';
import { installCommands } from './commands-ui.mjs';
import { installDragDrop, makeMessageDraggable } from './dragdrop-ui.mjs';
import { localFileKind } from './dragdrop.mjs';
import { installTodos } from './todos-ui.mjs';
import { installWeather } from './weather-ui.mjs';
import { homeAnswer } from './canon.mjs';
import { installLookups, installResearch } from './research-ui.mjs';
import { installSettings, present } from './settings-ui.mjs';
import { installTranscripts } from './transcript-ui.mjs';
import { ownerSettings, placeInAddress, placeInMessage, settingsPlace } from './settings.mjs';
import { installHeadlines } from './feeds-ui.mjs';
import { installHome } from './home-ui.mjs';
import { installCanon } from './canon-ui.mjs';
import { installDays } from './days-ui.mjs';
import { installSpeech } from './speech-ui.mjs';
import { installDecks } from './decks-ui.mjs';
import { installBackup } from './backup-ui.mjs';
import { installUpdates } from './updates-ui.mjs';
import { installProjects } from './projects-ui.mjs';
import { claimsProject, projectGuidance, projectProposals } from './projects.mjs';
import { endTrail, firstWords, startTrail } from './activity.mjs';
import { trailBox, workBox } from './activity-ui.mjs';
import { choiceProposals, choicesAloud, spokenChoice } from './choices.mjs';
import { installNumbered } from './numbered-ui.mjs';
import { installCurated } from './knowledge-ui.mjs';
import { chatExport, chatExportName } from './chat-export.mjs';
import {
  claimsRead,
  lookupKinds,
  lookupProposals,
  ownerLookup,
  ownerPapers,
  ownerSearch,
  searchProposals,
  ownerRead,
  paperProposals,
  papersAddress,
  readProposals,
  searchRequest,
  sourcedNotice,
} from './research.mjs';
import { labelledPEA, madeByPEA, newEventId } from './connections.mjs';
import { claimsTodoChange, todoProposals } from './todos.mjs';
import { claimsDocument, docProposals } from './documents.mjs';
import {
  claimsOpen,
  describeOpen,
  openLabel,
  openLink,
  openProposals,
  replySegments,
  spokenReply,
} from './handoff.mjs';
import { honestyCorrection, needsHonestyCorrection } from './honesty.mjs';
import { atLatest, chartData, codeTokens, diagramSteps, proseBlocks } from './chat-format.mjs';
// A page served without the gateway's frame-ancestors header must still refuse to run inside another site's frame.
if (globalThis.top !== globalThis.self) {
  document.body.replaceChildren(
    document.createTextNode('PEA does not run inside another page. Open it directly in a browser tab.'),
  );
  throw new Error('PEA refuses to run in a frame.');
}
const $ = (id) => document.getElementById(id);
let profile = 'personal',
  activeTab = 'chat',
  lastConversationSurface = 'chat',
  selected = null,
  imageURL = null;
let live,
  board,
  voice,
  memory,
  todos,
  research,
  weather,
  lookups,
  headlines,
  home,
  canon,
  days,
  speech,
  decks,
  projects,
  portable,
  updates,
  numbered,
  settings,
  curated;
// Ends reading aloud, whichever voice is doing it.
function stopVoices() {
  globalThis.speechSynthesis?.cancel();
  speech?.stop();
}
// Replies written while a web page was shared, and proposals to read a page that were carried out.
const sourcedReplies = new Set(),
  readDone = new Set(),
  // Replies whose lookup was made, with the words that say so.
  lookupDone = new Map();
let voiceTarget = null;
const chats = {},
  schedules = {},
  proposals = new Map(),
  // Stories the owner approved, by reply, with the title each was added under.
  consumed = new Map(),
  emailReady = new Set(),
  calendarReady = new Map(),
  // Events added to the owner's Google calendar from a reply, and the id each proposal uses so a
  // second try cannot add it twice.
  calendarAdded = new Map(),
  eventIds = new Map(),
  // Replies whose reviewed change or removal of an event was carried out: 'changed' or 'deleted'.
  calendarEdited = new Map(),
  // What happened to each approved to-do proposal, shown in place of its button.
  todoDone = new Map(),
  // What each sent project draft said, by the reply that suggested it.
  projectDone = new Map(),
  // The outcome of each approved document proposal: a sentence, and a download link when it became a file.
  docDone = new Map(),
  // Phone-link proposals the owner has approved; the link appears only for these.
  openReady = new Set();
const applePlatform = /mac|iphone|ipad/i.test(navigator.userAgentData?.platform || navigator.platform || '');
// Draws a message: prose as text, and each fenced block as a box with a Copy button.
// A small button that copies text, with a notice as the lasting confirmation: the conversation
// may be redrawn at any moment, replacing the button.
function copyButton(text, name, className = 'text-button') {
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.className = className;
  copy.textContent = 'Copy';
  copy.setAttribute('aria-label', name);
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(text);
      copy.textContent = 'Copied';
      notice('Copied to the clipboard.');
      setTimeout(() => (copy.textContent = 'Copy'), 1800);
    } catch {
      notice('Copying is blocked in this browser. Select the text and copy it by hand.');
    }
  };
  return copy;
}
// One line's runs as elements. Everything is set with textContent. A link is the one pressable
// thing a reply can make: an https address already checked by safeLink, opened in a new tab with
// no way back to this page, with its host shown beside words that are not the address itself.
// With `links` off (a reply written with a stranger's web page in view) it stays plain text.
function inlineNodes(runs, links = true) {
  return runs.flatMap((run) => {
    if (!run.style) return [document.createTextNode(run.text)];
    if (run.style === 'link') {
      if (!links) return [document.createTextNode(run.host ? `${run.text} (${run.href})` : run.text)];
      const a = document.createElement('a');
      a.href = run.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.referrerPolicy = 'no-referrer';
      a.title = run.href;
      a.textContent = run.text;
      if (!run.host) return [a];
      const host = document.createElement('small');
      host.className = 'link-host';
      host.textContent = ` (${run.host})`;
      return [a, host];
    }
    const node = document.createElement(
      { bold: 'strong', italic: 'em', code: 'code', strike: 's' }[run.style],
    );
    node.textContent = run.text;
    return [node];
  });
}
// The prose of a reply laid out as paragraphs, headings, lists, tables and quotes.
function proseNodes(text, links = true) {
  return proseBlocks(text).map((block) => {
    if (block.kind === 'rule') return document.createElement('hr');
    if (block.kind === 'table') {
      const wrap = document.createElement('div');
      wrap.className = 'reply-table';
      wrap.tabIndex = 0;
      const table = document.createElement('table');
      const row = (cells, tag) => {
        const tr = document.createElement('tr');
        for (const runs of cells) {
          const cell = document.createElement(tag);
          cell.append(...inlineNodes(runs, links));
          tr.append(cell);
        }
        return tr;
      };
      const head = document.createElement('thead'),
        body = document.createElement('tbody');
      head.append(row(block.head, 'th'));
      body.append(...block.rows.map((cells) => row(cells, 'td')));
      table.append(head, body);
      wrap.append(table);
      return wrap;
    }
    if (block.kind === 'list') {
      const list = document.createElement(block.ordered ? 'ol' : 'ul');
      for (const item of block.items) {
        const li = document.createElement('li');
        if (item.depth) li.dataset.depth = String(item.depth);
        if (block.ordered && item.number !== null && !item.depth) li.value = item.number;
        if (item.done !== null && item.done !== undefined) {
          // A line to tick, shown as written. It is a picture of a box, not a control.
          li.className = item.done ? 'task done' : 'task';
          const box = document.createElement('span');
          box.className = 'task-box';
          box.setAttribute('role', 'img');
          box.setAttribute('aria-label', item.done ? 'Done' : 'Not done');
          box.textContent = item.done ? '✓' : '';
          li.append(box);
        }
        li.append(...inlineNodes(item.runs, links));
        list.append(li);
      }
      return list;
    }
    const node = document.createElement(
      block.kind === 'heading' ? 'h' + (block.level + 2) : block.kind === 'quote' ? 'blockquote' : 'p',
    );
    node.append(...inlineNodes(block.runs, links));
    return node;
  });
}
// A small bar chart drawn from a chart block: lengths only, no script and nothing fetched.
function chartFigure(chart) {
  const figure = document.createElement('figure');
  figure.className = 'reply-chart';
  if (chart.title) {
    const caption = document.createElement('figcaption');
    caption.textContent = chart.title;
    figure.append(caption);
  }
  for (const bar of chart.bars) {
    const row = document.createElement('div');
    row.className = 'chart-row';
    const label = document.createElement('span');
    label.className = 'chart-label';
    label.textContent = bar.label;
    const track = document.createElement('span');
    track.className = 'chart-track';
    const fill = document.createElement('span');
    fill.className = 'chart-bar';
    fill.style.setProperty('--share', String(bar.share));
    track.append(fill);
    const value = document.createElement('span');
    value.className = 'chart-value';
    value.textContent = bar.value + chart.unit;
    row.append(label, track, value);
    figure.append(row);
  }
  return figure;
}
// Steps in order, drawn as boxes joined by arrows.
function diagramFigure(steps) {
  const figure = document.createElement('figure');
  figure.className = 'reply-diagram diagram';
  steps.forEach((step, index) => {
    if (index) {
      const arrow = document.createElement('span');
      arrow.className = 'diagram-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '→';
      figure.append(arrow);
    }
    const node = document.createElement('span');
    node.className = 'diagram-node';
    node.textContent = step;
    figure.append(node);
  });
  return figure;
}
function messageBody(m) {
  const body = document.createElement('span');
  if (m.role === 'user') {
    body.textContent = m.text;
    return body;
  }
  body.className = 'reply';
  for (const segment of replySegments(m.text)) {
    if (segment.kind === 'prose') {
      const prose = document.createElement('div');
      prose.className = 'reply-prose';
      prose.append(...proseNodes(segment.text, !m.fromPage));
      body.append(prose);
      continue;
    }
    // A chart or a diagram block is drawn; its text stays one press away to copy.
    const kind = segment.label.toLowerCase();
    const chart = kind === 'chart' ? chartData(segment.text) : null;
    const steps = ['diagram', 'flow', 'mermaid'].includes(kind) ? diagramSteps(segment.text) : null;
    if (chart || steps) {
      const drawn = chart ? chartFigure(chart) : diagramFigure(steps);
      const copy = copyButton(segment.text, chart ? 'Copy the chart’s numbers' : 'Copy the diagram’s text');
      copy.classList.add('figure-copy');
      drawn.append(copy);
      body.append(drawn);
      continue;
    }
    const box = document.createElement('div');
    box.className = 'copy-box';
    const bar = document.createElement('div');
    bar.className = 'copy-box-bar';
    const label = document.createElement('small');
    label.textContent = segment.label || 'Text to copy';
    bar.append(label, copyButton(segment.text, 'Copy this block'));
    const pre = document.createElement('pre');
    // Coloured for reading when the block names a language; otherwise plain.
    if (segment.label && !segment.label.includes(':') && segment.text.length <= 20000)
      pre.append(
        ...codeTokens(segment.text, segment.label).map((token) => {
          if (!token.kind) return document.createTextNode(token.text);
          const part = document.createElement('span');
          part.className = 'tok-' + token.kind;
          part.textContent = token.text;
          return part;
        }),
      );
    else pre.textContent = segment.text;
    box.append(bar, pre);
    body.append(box);
  }
  return body;
}
// The name over a message, with a Copy button for the whole message once it is complete.
function messageHead(m, name) {
  const head = document.createElement('div');
  head.className = 'utterance-head';
  const label = document.createElement('small');
  label.textContent = name;
  head.append(label);
  if (m.text && !m.incomplete)
    head.append(
      copyButton(m.text, m.role === 'user' ? 'Copy your message' : 'Copy this reply', 'text-button copy-all'),
    );
  return head;
}
// A conversation follows its newest message while the reader is at the end of it, and stays put
// once they scroll up to read. "Latest" brings them back.
const following = new Map();
function follow(scroller, jump) {
  following.set(scroller, true);
  const show = () =>
    (jump.hidden = following.get(scroller) || scroller.scrollHeight <= scroller.clientHeight + 1);
  scroller.addEventListener(
    'scroll',
    () => {
      following.set(scroller, atLatest(scroller));
      show();
    },
    { passive: true },
  );
  jump.onclick = () => toLatest(scroller);
  return show;
}
function toLatest(scroller) {
  following.set(scroller, true);
  scroller.scrollTop = scroller.scrollHeight;
}
// Redraws a conversation and keeps the newest message in view when the reader was following.
// `box` is where that conversation is written.
function drawFollowing(scroller, box, show, draw) {
  // Where the conversation is not a scrolling box of its own (a phone), the page itself follows
  // while the writing box is in view.
  const own = () => scroller.scrollHeight > scroller.clientHeight + 1;
  const pageFollows = !own() && box.getBoundingClientRect().bottom <= innerHeight + 72;
  draw();
  // Before anything is said there is nothing to follow: the opening screen is read from its top.
  if (!scroller.querySelector('.utterance')) scroller.scrollTop = 0;
  else if (following.get(scroller)) scroller.scrollTop = scroller.scrollHeight;
  if (pageFollows && !own() && scroller.querySelector('.utterance')) box.scrollIntoView({ block: 'nearest' });
  show();
}
const chatScroller = document.querySelector('.conversation-main'),
  showChatJump = follow(chatScroller, $('chat-latest')),
  showCollabJump = follow($('collab-messages'), $('collab-latest'));
let reviewingStory = false;
const history = (surface, who = profile) => chats[`${who}:${surface}`] ?? (chats[`${who}:${surface}`] = []);
const message = (role, text, extra = {}) => ({
  id: crypto.randomUUID(),
  at: Date.now(),
  role,
  text,
  ...extra,
});
const now = Date.now(),
  daysAgo = (n) => new Date(now - n * 86400000).toISOString();
const files = [
  {
    id: 'sample_notes_0001',
    profile: 'personal',
    name: 'A few good rabbit holes.md',
    mimeType: 'text/markdown',
    createdTime: daysAgo(1),
    properties: { peaCreated: '1' },
    content:
      '# A few good rabbit holes\n\nWhat changes when an assistant remembers the right things?\n\n• A memory should have a source.\n• A good question can be more useful than a quick answer.\n• Personality has room to wander. Permissions do not.\n\nThis is synthetic preview content.',
    kind: 'document',
  },
  {
    id: 'sample_diagram_01',
    profile: 'personal',
    name: 'From spark to something.mmd',
    mimeType: 'text/plain',
    createdTime: daysAgo(3),
    properties: { peaCreated: '1' },
    content: 'A thought -> A conversation -> A reviewed draft -> Your PEA folder',
    kind: 'diagram',
  },
  {
    id: 'sample_code_0001',
    profile: 'personal',
    name: 'a-little-structure.py',
    mimeType: 'text/plain',
    createdTime: daysAgo(9),
    properties: { peaCreated: '1' },
    content:
      'def next_good_question(idea):\n    return f"What would make {idea} worth trying?"\n\n# Preview only. This code is never executed.',
    kind: 'code',
  },
  {
    id: 'sample_import_01',
    profile: 'personal',
    name: 'Something I brought along.txt',
    mimeType: 'text/plain',
    createdTime: daysAgo(2),
    properties: {},
    content:
      'A manually added file belongs in Greenhouse.\n\nWith a real PEA folder connection, files you move into that folder can be read after a membership check. They are not automatically shared with your AI model.',
    kind: 'document',
  },
  {
    id: 'sample_work_0001',
    profile: 'work',
    name: 'Project launch checklist.md',
    mimeType: 'text/markdown',
    createdTime: daysAgo(1),
    properties: { peaCreated: '1' },
    content:
      'WORK SAMPLE\n\n1. Review the proposal.\n2. Check the data boundary.\n3. Approve the next concrete step.\n\nThis Work sample does not appear in Personal or unshared Blended views.',
    kind: 'document',
  },
];
const visible = () =>
  files.filter(
    (f) => gate({ profile: f.profile, dataClass: 'attachment' }, profile, [], now / 1000) === 'allow',
  );
// A short message at the foot of the page. One of PEA's own messages that names a place in its
// settings also carries a button that goes there.
function notice(message) {
  const place = settings ? placeInMessage(message) : null;
  $('notice').textContent = message;
  if (place) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'text-button notice-go';
    b.textContent = 'Open ' + settingsPlace(place).title;
    b.onclick = () => {
      $('notice').textContent = '';
      settings.go(place);
    };
    $('notice').append(' ', b);
  }
  clearTimeout(notice.timer);
  notice.timer = setTimeout(() => ($('notice').textContent = ''), place ? 14000 : 6500);
}
function stopSpeaking() {
  if ($('speech-length')?.open) $('speech-length').close();
  voice?.stop();
  stopVoices();
}
// Going to a workspace. On a wide screen it may already be on screen beside another one.
function tab(next) {
  if (!['chat', 'today', 'greenhouse', 'harvest'].includes(next)) return;
  // Overdue and due-today counts move with the clock, so the summary is redrawn on the way in.
  if (next === 'today') home?.render();
  if (next === 'today') renderDayPlan();
  stopSpeaking();
  workspace.go(next);
}
// Called whenever the layout is drawn. The focused workspace is the one voice and sending act on.
function focusChanged(next, changed) {
  if (changed) stopSpeaking();
  activeTab = next;
  if (next === 'chat' || next === 'greenhouse') lastConversationSurface = next;
  // A conversation that grew while it was out of sight is shown at its newest message.
  requestAnimationFrame(() => {
    for (const scroller of [chatScroller, $('collab-messages')])
      if (following.get(scroller) && scroller.querySelector('.utterance'))
        scroller.scrollTop = scroller.scrollHeight;
  });
  live?.render();
}
function fileRow(f) {
  const b = document.createElement('button');
  b.className = 'file-row';
  const icon = document.createElement('span');
  icon.className = 'file-icon';
  icon.textContent = f.kind === 'diagram' ? '◇' : f.kind === 'code' ? '⌘' : '▧';
  const label = document.createElement('span');
  const name = document.createElement('strong');
  name.textContent = f.name;
  const detail = document.createElement('small');
  detail.textContent = f.local
    ? 'Opened locally'
    : f.live
      ? madeByPEA(f)
        ? 'Created by PEA'
        : labelledPEA(f)
          ? 'Labelled as created by PEA · not confirmed'
          : 'Added by you'
      : f.properties.peaCreated
        ? 'Sample · created by PEA'
        : 'Sample · added by you';
  label.append(name, detail);
  b.append(icon, label);
  b.onclick = () => {
    void selectFile(f);
    tab('greenhouse');
  };
  if (f.live && f.mimeType !== 'application/vnd.google-apps.folder') {
    const wrap = document.createElement('div');
    wrap.className = 'file-row-wrap';
    wrap.append(b, live.selectCheckbox(f));
    return wrap;
  }
  return b;
}
function renderLists() {
  const list = visible();
  $('file-list').replaceChildren(
    ...list.filter((f) => f.name.toLowerCase().includes($('file-query').value.toLowerCase())).map(fileRow),
  );
  const recent = recentFiles(list, { days: Number($('days').value), query: $('recent-query').value, now });
  $('recent-files').replaceChildren(...recent.map(fileRow));
  if (!recent.length) {
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = 'No PEA-created sample files match this view.';
    $('recent-files').append(p);
  }
  const ev = {
    profile: 'personal',
    title: 'A little time to think',
    start: '10:30',
    end: '11:00',
    attendees: ['Sample only'],
  };
  const result = gate({ profile: ev.profile, dataClass: 'calendar' }, profile, [], now / 1000);
  const event = projectCalendar(ev, result);
  renderSchedule(event);
  $('context-title').textContent = `${profile[0].toUpperCase() + profile.slice(1)} space`;
}
function renderSchedule(sample) {
  home?.render();
  const live = schedules[profile];
  const events = live?.events ?? (sample ? [sample] : []),
    mail = live?.mail ?? [];
  const row = (title, detail) => {
    const d = document.createElement('div');
    d.className = 'peek-item';
    const strong = document.createElement('strong'),
      small = document.createElement('small');
    strong.textContent = title;
    small.textContent = detail;
    d.append(strong, small);
    return d;
  };
  $('calendar').replaceChildren(...events.slice(0, 3).map((e) => row(e.title, e.start)));
  $('mail-preview').replaceChildren(
    ...mail.slice(0, 3).map((m) => row(m.from + (m.unread ? ' · unread' : ''), m.subject)),
  );
  $('calendar-peek').textContent = events[0]
    ? events[0].title + ' · ' + events[0].start
    : live?.calendarOn
      ? 'Nothing coming up'
      : 'Connect Calendar for this profile';
  $('mail-peek').textContent = mail[0]
    ? mail[0].from + ' · ' + mail[0].subject
    : live?.mailOn
      ? 'No recent mail'
      : 'Connect Gmail for this profile';
  $('calendar-status').textContent = live
    ? live.calendarOn
      ? events.length + ' events'
      : 'Not connected'
    : 'Sample';
  $('mail-status').textContent = live?.mailOn ? mail.length + ' messages' : 'Not connected';
}
// The set answers the newest reply of a workspace offers, or null. An older reply's answers can
// no longer be picked: the conversation has moved on.
function liveChoice(surface) {
  const last = history(surface).at(-1),
    choice = last && !last.incomplete ? proposals.get(last.id) : null;
  return choice?.kind === 'choices' && choice.profile === profile ? choice : null;
}
// Sends one of the offered answers as the owner's own next message, through the usual send.
function pickChoice(surface, option) {
  const field = surface === 'chat' ? $('thought') : $('collab-thought');
  if (live.isBusy()) return notice('Finish the current request first.');
  if (liveChoice(surface)?.options.includes(option) !== true)
    return notice('The conversation moved on. That answer is no longer offered.');
  if (field.value.trim() && field.value.trim() !== option)
    return notice('Your typed draft is still open. Send or clear it first.');
  field.value = option;
  void submit(surface);
}
// The numbered buttons for a choice. `press` is given the answer's words.
function choiceBox(choice, press) {
  const box = document.createElement('div'),
    question = document.createElement('p'),
    list = document.createElement('ol'),
    hint = document.createElement('small');
  box.className = 'choices';
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', choice.question);
  question.textContent = choice.question;
  choice.options.forEach((option, i) => {
    const row = document.createElement('li'),
      b = document.createElement('button'),
      number = document.createElement('span'),
      words = document.createElement('span');
    b.type = 'button';
    b.className = 'choice';
    number.className = 'choice-number';
    number.textContent = String(i + 1);
    words.textContent = option;
    b.append(number, words);
    b.setAttribute('aria-label', `Answer ${i + 1}: ${option}`);
    b.onclick = () => press(option);
    row.append(b);
    list.append(row);
  });
  hint.textContent =
    'Press one, or say or type its number. It is sent as your next message. You can also answer in your own words.';
  box.append(question, list, hint);
  return box;
}
function proposalButton(m, surface) {
  const picking = proposals.get(m.id);
  if (picking?.kind === 'choices')
    return liveChoice(surface) === picking
      ? choiceBox(picking, (option) => pickChoice(surface, option))
      : null;
  const nav = proposals.get(m.id);
  if (nav?.kind === 'navigation' && !m.incomplete && nav.profile === profile) {
    const b = document.createElement('button');
    b.className = 'text-button';
    b.textContent = nav.place
      ? 'Open ' + settingsPlace(nav.place).title + ' settings'
      : 'Open ' + { chat: 'Chat', today: 'Today', greenhouse: 'Greenhouse' }[nav.tab];
    b.onclick = () => {
      if (live.isBusy()) {
        notice('Finish the current request first.');
        return;
      }
      if (
        nav.profile !== profile ||
        !history(surface, profile).some((x) => x.id === m.id) ||
        proposals.get(m.id) !== nav
      )
        return;
      if (nav.place) settings.go(nav.place);
      else tab(nav.tab);
    };
    return b;
  }
  if (calendarEdited.has(m.id)) {
    const receipt = document.createElement('small');
    receipt.className = 'event-receipt';
    receipt.textContent =
      calendarEdited.get(m.id) === 'deleted'
        ? 'Event removed from your Google calendar'
        : 'Event changed in your Google calendar';
    return receipt;
  }
  const editing = proposals.get(m.id);
  if (editing?.kind === 'calendar-edit' && !m.incomplete && editing.profile === profile) {
    const b = document.createElement('button'),
      removing = editing.edit.op === 'delete';
    b.className = 'text-button';
    b.textContent = (removing ? 'Review event removal: ' : 'Review event change: ') + editing.target.title;
    b.onclick = async () => {
      if (reviewingStory || live.isBusy()) {
        notice('Finish the current request first.');
        return;
      }
      reviewingStory = true;
      const who = profile,
        account = live.eventAccount(),
        when = (e) =>
          `Start: ${new Date(e.start).toString()}\nEnd: ${new Date(e.end).toString()}\nUTC start: ${e.start}\nUTC end: ${e.end}`;
      try {
        if (!account)
          throw new Error(
            'Calendar changes are not connected for this profile. Connect them in Connections → Google, or use your calendar app.',
          );
        // What the owner reviews is the event as it is now, not what the model was told earlier.
        const now = await live.currentOwnEvent(editing.target.id);
        if (!now) return;
        const approved = await live.review(
          removing ? 'Remove this event from your calendar?' : 'Change this event in your calendar?',
          `Profile: ${who}\nGoogle calendar of ${account}\n\n${removing ? 'Event to remove' : 'Now'}:\n${now.title}\n${when(now)}${removing ? '' : `\n\nAfter approval:\n${editing.edit.title}\n${when(editing.edit)}`}\n\n${removing ? 'Approval deletes this event from your main calendar. PEA cannot bring it back.' : 'Approval changes the title and times of this event. Its notes stay as they are.'} This is an event PEA added, with no guests; Google is asked to send no notices. Nothing happens if the event has changed since this review opened.`,
        );
        if (!approved) return;
        if (
          who !== profile ||
          !history(surface, who).some((x) => x.id === m.id) ||
          proposals.get(m.id) !== editing
        )
          throw new Error('The conversation or profile changed. Review the event again.');
        if (live.eventAccount() !== account)
          throw new Error('Your Google connection changed. Review the event again.');
        const done = await live.editEvent(now, editing.edit, (work) => keepWork(m.id, work));
        if (!done) return;
        calendarEdited.set(m.id, removing ? 'deleted' : 'changed');
        notice(
          removing
            ? done.already
              ? 'That event was already gone from your calendar.'
              : 'Event removed from your Google calendar.'
            : 'Event changed in your Google calendar. Nobody was notified.',
        );
        renderChat();
        renderCollaboration();
      } catch (error) {
        notice(error.message || 'Could not change the event.');
      } finally {
        reviewingStory = false;
      }
    };
    return b;
  }
  const event = proposals.get(m.id);
  if (event?.kind === 'calendar-proposal' && !m.incomplete && event.profile === profile) {
    if (calendarAdded.has(m.id)) {
      const receipt = document.createElement('small'),
        link = calendarAdded.get(m.id).link;
      receipt.className = 'event-receipt';
      receipt.append('Added to your Google calendar');
      if (link) {
        const open = document.createElement('a');
        open.href = link;
        open.target = '_blank';
        open.rel = 'noopener noreferrer';
        open.textContent = 'Open in Google Calendar';
        receipt.append(' · ', open);
      }
      return receipt;
    }
    if (calendarReady.has(m.id)) {
      const link = document.createElement('a');
      link.className = 'text-button';
      link.textContent = 'Download reviewed calendar event';
      link.download = 'pea-event.ics';
      link.href = calendarReady.get(m.id);
      return link;
    }
    const b = document.createElement('button');
    b.className = 'text-button';
    b.textContent = 'Review calendar event: ' + event.draft.title;
    b.onclick = async () => {
      if (reviewingStory || live.isBusy()) {
        notice('Finish the current request first.');
        return;
      }
      reviewingStory = true;
      const who = profile,
        d = event.draft,
        // With calendar changes connected the event goes straight in; otherwise it is a file.
        account = live.eventAccount();
      try {
        const approved = await live.review(
          account ? 'Add this event to your calendar?' : 'Review calendar event',
          `Profile: ${who}\n\n${d.title}\nStart: ${new Date(d.start).toString()}\nEnd: ${new Date(d.end).toString()}\n\nUTC start: ${d.start}\nUTC end: ${d.end}\n\n${d.details || 'No notes'}\n\n${account ? `Approval adds this event to the main Google calendar of ${account}. Nobody is invited and Google is asked to send no notices. Your calendar’s own default reminder may apply. To move or remove it afterwards, use your calendar app.` : 'Approval reveals a download link. You choose whether to import it into your calendar. PEA does not create an event or invite anyone.'}`,
        );
        if (!approved) return;
        if (
          who !== profile ||
          !history(surface, who).some((x) => x.id === m.id) ||
          proposals.get(m.id) !== event
        )
          throw new Error('The conversation or profile changed. Review the event again.');
        if (account) {
          if (live.eventAccount() !== account)
            throw new Error('Your Google connection changed. Review the event again.');
          if (!eventIds.has(m.id)) eventIds.set(m.id, newEventId());
          const added = await live.addEvent(d, eventIds.get(m.id), (work) => keepWork(m.id, work));
          // A failure has already been explained; trying again is safe because the id is the same.
          if (!added) return;
          calendarAdded.set(m.id, added);
          notice(
            added.already
              ? 'This event was already in your calendar from an earlier try. Nothing was added twice.'
              : 'Event added to your Google calendar. Nobody was invited.',
          );
          renderChat();
          renderCollaboration();
          return;
        }
        const stamp = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
        calendarReady.set(
          m.id,
          'data:text/calendar;charset=utf-8,' +
            encodeURIComponent(calendarFile(d, crypto.randomUUID(), stamp)),
        );
        renderChat();
        renderCollaboration();
      } catch (error) {
        notice(error.message || 'Could not prepare the event.');
      } finally {
        reviewingStory = false;
      }
    };
    return b;
  }
  if (readDone.has(m.id)) {
    const receipt = document.createElement('small');
    receipt.textContent = lookupDone.get(m.id) ?? 'Page read';
    return receipt;
  }
  const reading = proposals.get(m.id);
  if (reading?.kind === 'read' && !m.incomplete && reading.profile === profile) {
    const b = document.createElement('button');
    b.className = 'text-button';
    b.textContent = reading.address.lookup
      ? `${lookupKinds[reading.address.lookup].button}: ${reading.address.query}`
      : 'Review page: ' + reading.address.host;
    b.onclick = async () => {
      if (reviewingStory) return;
      reviewingStory = true;
      const who = profile;
      try {
        if (
          (await (reading.address.lookup
            ? research.lookup(reading.address, 'model')
            : research.read(reading.address, 'model'))) &&
          who === profile &&
          proposals.get(m.id) === reading
        ) {
          proposals.delete(m.id);
          readDone.add(m.id);
          if (reading.address.lookup) lookupDone.set(m.id, lookupKinds[reading.address.lookup].done);
          restoreQuestion(surface, m.id);
          renderChat();
        }
      } finally {
        reviewingStory = false;
      }
    };
    return b;
  }
  const opening = proposals.get(m.id);
  if (opening?.kind === 'open' && !m.incomplete && opening.profile === profile) {
    if (openReady.has(m.id)) {
      const link = document.createElement('a');
      link.className = 'text-button';
      link.textContent = openLabel(opening.action);
      link.href = openLink(opening.action, { apple: applePlatform });
      if (opening.action.kind === 'directions') {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
      return link;
    }
    const b = document.createElement('button');
    b.className = 'text-button';
    b.textContent =
      opening.action.kind === 'call'
        ? 'Review call'
        : opening.action.kind === 'text'
          ? 'Review text message'
          : 'Review directions';
    b.onclick = async () => {
      if (reviewingStory || live.isBusy()) {
        notice('Finish the current request first.');
        return;
      }
      reviewingStory = true;
      const who = profile;
      try {
        const approved = await live.review(
          opening.action.kind === 'directions' ? 'Open directions?' : 'Open your phone?',
          `Profile: ${who}\n\n${describeOpen(opening.action, { apple: applePlatform })}`,
        );
        if (!approved) return;
        if (
          who !== profile ||
          !history(surface, who).some((x) => x.id === m.id) ||
          proposals.get(m.id) !== opening
        )
          throw new Error('The conversation or profile changed. Review it again.');
        openReady.add(m.id);
        renderChat();
        renderCollaboration();
      } catch (error) {
        notice(error.message || 'Could not review that.');
      } finally {
        reviewingStory = false;
      }
    };
    return b;
  }
  if (docDone.has(m.id)) {
    const done = docDone.get(m.id);
    const receipt = document.createElement('small');
    receipt.textContent = done.say;
    if (done.href) {
      const link = document.createElement('a');
      link.className = 'text-button';
      link.textContent = 'Download the document';
      link.download = done.name;
      link.href = done.href;
      receipt.append(' ', link);
    }
    return receipt;
  }
  const written = proposals.get(m.id);
  if (written?.kind === 'doc' && !m.incomplete && written.profile === profile) {
    const b = document.createElement('button');
    b.className = 'text-button';
    b.textContent =
      (written.request.update ? 'Review new version: ' : 'Review document: ') + written.request.draft.title;
    b.onclick = async () => {
      if (reviewingStory || live.isBusy()) {
        notice('Finish the current request first.');
        return;
      }
      reviewingStory = true;
      const who = profile;
      try {
        if (!history(surface, who).some((x) => x.id === m.id) || proposals.get(m.id) !== written) return;
        const result = await live.writeDocument(written.request, (work) => keepWork(m.id, work));
        if (!result) return;
        const title = result.title;
        docDone.set(
          m.id,
          result.status === 'file'
            ? {
                say: `“${title}” is ready as a file. Nothing was created in Google.`,
                href: 'data:text/html;charset=utf-8,' + encodeURIComponent(result.html),
                name:
                  title
                    .replace(/[^A-Za-z0-9 _.-]+/g, ' ')
                    .trim()
                    .slice(0, 80) + '.html',
              }
            : {
                say:
                  result.status === 'replaced'
                    ? `Replaced the text of “${title}” in your PEA folder.`
                    : `Created “${title}” in your PEA folder.`,
              },
        );
        proposals.delete(m.id);
        renderChat();
        renderCollaboration();
      } catch (error) {
        notice(error.message || 'Could not write the document.');
      } finally {
        reviewingStory = false;
      }
    };
    return b;
  }
  const doc = proposals.get(m.id);
  if (doc?.kind === 'document-proposal' && !m.incomplete && doc.profile === profile) {
    const b = document.createElement('button');
    b.className = 'text-button';
    b.textContent =
      'Edit ' + (doc.draft.kind === 'form' ? 'form' : 'document') + ' draft: ' + doc.draft.title;
    b.onclick = () => {
      if (reviewingStory || live.isBusy()) {
        notice('Finish the current request first.');
        return;
      }
      if (!history(surface, profile).some((x) => x.id === m.id) || proposals.get(m.id) !== doc) return;
      try {
        live.prepareDocument(doc.draft);
      } catch (error) {
        notice(error.message || 'Could not open the draft.');
      }
    };
    return b;
  }
  const email = proposals.get(m.id);
  if (email?.kind === 'email' && !m.incomplete && email.profile === profile) {
    if (emailReady.has(m.id)) {
      const link = document.createElement('a');
      link.className = 'text-button';
      link.textContent = 'Open reviewed draft in your mail app';
      link.href = emailDraftLink(email);
      return link;
    }
    const b = document.createElement('button');
    b.className = 'text-button';
    b.textContent = 'Review email draft';
    b.onclick = async () => {
      if (reviewingStory || live.isBusy()) {
        notice('Finish the current request first.');
        return;
      }
      reviewingStory = true;
      const who = profile;
      try {
        const approved = await live.review(
          'Review email draft',
          `Profile: ${who}\nTo: ${email.to}\nSubject: ${email.subject}\n\n${email.body}\n\nAfter approval, choose the link to open your mail app. PEA does not send this message; you decide whether to send it there.`,
        );
        if (!approved) return;
        if (
          who !== profile ||
          !history(surface, who).some((x) => x.id === m.id) ||
          proposals.get(m.id) !== email
        )
          throw new Error('The conversation or profile changed. Review the draft again.');
        emailReady.add(m.id);
        renderChat();
        renderCollaboration();
      } catch (error) {
        notice(error.message || 'Could not review the draft.');
      } finally {
        reviewingStory = false;
      }
    };
    return b;
  }
  if (projectDone.has(m.id)) {
    const receipt = document.createElement('small');
    receipt.textContent = projectDone.get(m.id);
    receipt.dataset.shows = 'projects-section';
    return receipt;
  }
  const drafting = proposals.get(m.id);
  if (drafting?.kind === 'project' && !m.incomplete && drafting.profile === profile) {
    const b = document.createElement('button');
    b.className = 'text-button';
    b.textContent = 'Review project: ' + drafting.title;
    // Fills the form on Today and sends nothing. The owner chooses a template and reviews it there.
    b.onclick = () => {
      if (reviewingStory || live.isBusy()) return notice('Finish the current request first.');
      if (!projects.available())
        return notice('This PEA is not connected to a project engine. Nothing was filled in.');
      projects.fill(drafting.draft, { id: m.id, surface, profile });
      showOnToday('projects-section');
    };
    return b;
  }
  const change = proposals.get(m.id);
  if (todoDone.has(m.id)) {
    const receipt = document.createElement('small');
    receipt.textContent = todoDone.get(m.id);
    // Harvest offers the way to the list this receipt speaks of.
    receipt.dataset.shows = 'todos-section';
    return receipt;
  }
  if (change?.kind === 'todo' && !m.incomplete && change.profile === profile) {
    const b = document.createElement('button');
    b.className = 'text-button';
    b.textContent = 'Review to-do changes';
    b.onclick = async () => {
      if (reviewingStory || live.isBusy()) {
        notice('Finish the current request first.');
        return;
      }
      reviewingStory = true;
      const who = profile;
      try {
        const approved = await live.review(
          'Change your to-do list?',
          `Profile: ${who}\n\n${todos.describe(change.requests)}\n\nNothing changes unless you approve. Reminders appear only while PEA is open in this browser, unless you handed them to PEA for Mac. To-dos are kept with your story board, and its storage setting applies.`,
        );
        if (!approved) return;
        if (
          who !== profile ||
          !history(surface, who).some((x) => x.id === m.id) ||
          proposals.get(m.id) !== change ||
          todoDone.has(m.id)
        )
          throw new Error('The conversation or profile changed. Review the changes again.');
        const said = todos.apply(change.requests);
        todoDone.set(m.id, said);
        proposals.delete(m.id);
        renderChat();
        renderCollaboration();
      } catch (error) {
        notice(error.message || 'Could not change the to-do list.');
      } finally {
        reviewingStory = false;
      }
    };
    return b;
  }
  if (consumed.has(m.id)) {
    const receipt = document.createElement('small');
    receipt.textContent = 'Added to Today: ' + consumed.get(m.id);
    receipt.dataset.shows = 'tasks-section';
    return receipt;
  }
  const entry = proposals.get(m.id);
  if (!entry || m.incomplete || entry.profile !== profile) return null;
  const b = document.createElement('button');
  b.className = 'text-button';
  b.textContent = 'Review story: ' + entry.title;
  b.onclick = async () => {
    if (reviewingStory || live.isBusy()) {
      notice('Finish the current request first.');
      return;
    }
    reviewingStory = true;
    const who = profile;
    try {
      const approved = await live.review(
        'Add a story to Today?',
        `Profile: ${who}\n\n${entry.title}\n\nScope:\n${entry.details || 'None provided'}\n\nDone when:\n${entry.acceptance || 'Owner review'}\n\nAdd this story to Inbox? It will not run, send anything, or set a reminder. The task board’s local-storage setting applies.`,
      );
      if (!approved) return;
      if (
        who !== profile ||
        !history(surface, who).some((x) => x.id === m.id) ||
        proposals.get(m.id) !== entry ||
        consumed.has(m.id)
      )
        throw new Error('The conversation or profile changed. Review the story again.');
      board.capture(entry.title, entry.details, entry.acceptance);
      consumed.set(m.id, entry.title);
      proposals.delete(m.id);
      tab('today');
      $('tasks-section').open = true;
      renderChat();
      renderCollaboration();
    } catch (error) {
      notice(error.message || 'Could not add the story.');
    } finally {
      reviewingStory = false;
    }
  };
  return b;
}
// After a page is read, the question that led to it goes back in the box for the owner to send.
function restoreQuestion(surface, replyID) {
  const thread = history(surface),
    asked = thread[thread.findIndex((x) => x.id === replyID) - 1];
  if (surface === 'chat' && asked?.role === 'user' && !$('thought').value) $('thought').value = asked.text;
}
// The workspace a reply is being written in right now, or null.
let workingOn = null;
async function atWork(surface, request) {
  workingOn = surface;
  try {
    return await request();
  } finally {
    workingOn = null;
  }
}
// PEA's picture and three bobbing peas under the reply PEA is writing. Shown only while that request is
// under way; a reply that was stopped or failed has none. The picture is decoration: the words
// beside it say the same thing, and they are all there is when motion is switched off.
function workingNode(m, surface) {
  if (workingOn !== surface || !m.incomplete || m.role !== 'assistant' || m !== history(surface).at(-1))
    return null;
  const box = document.createElement('div');
  box.className = m.text ? 'pea-working' : 'pea-working thinking';
  // The conversation is redrawn as the reply arrives. Starting each new drawing at the same point
  // of the same clock keeps the motion smooth instead of restarting every time.
  box.style.setProperty('--pea-phase', `-${Math.round(performance.now() % 2800)}ms`);
  // PEA's own picture, which bounces while it thinks.
  const face = document.createElement('img');
  face.className = 'pea-face';
  face.src = 'assets/pea-icon.svg';
  face.alt = '';
  face.width = face.height = 46;
  const pod = document.createElement('span');
  pod.className = 'pea-pod';
  pod.setAttribute('aria-hidden', 'true');
  pod.append(document.createElement('i'), document.createElement('i'), document.createElement('i'));
  const words = document.createElement('span');
  words.className = 'pea-working-words';
  words.textContent = m.text ? 'Still writing…' : 'PEA is thinking…';
  box.append(face, pod, words);
  return box;
}
// What PEA did for a reply, by reply id: the steps this page itself took, shown over the reply
// while it happens. Open while PEA works, folded to one line afterwards unless the owner opens
// it. Kept for this tab only: never saved, backed up or sent to a model.
const trails = new Map();
function trailNode(m) {
  const trail = m.role === 'assistant' ? trails.get(m.id) : null;
  return trail ? trailBox(trail) : null;
}
// What PEA did to carry out something a reply proposed and the owner approved (a document, a
// calendar event), by reply id. Shown under that reply.
const docTrails = new Map();
function keepWork(id, work) {
  docTrails.set(id, work);
  if (docTrails.size > 400) docTrails.delete(docTrails.keys().next().value);
  renderChat();
  renderCollaboration();
}
function docTrailNode(m) {
  const work = docTrails.get(m.id);
  return work ? workBox(work) : null;
}
// Harvest: everything the conversations of this profile proposed, in one place. Each item carries
// the very control its reply shows, built the same way, so reviewing from here is the same review
// and nothing here can approve, add, write or send anything by itself.
let harvestPeek = ['Nothing gathered yet.'];
// What a tucked chip's peek says about its workspace: a few words already on this page, for the
// person looking at it. Nothing is fetched, sent or given to a model for it.
function conversationPeek(surface) {
  const said = history(surface).filter((m) => !m.preview);
  if (!said.length) return ['No conversation yet.'];
  const last = said.at(-1),
    count = `${said.length} message${said.length === 1 ? '' : 's'} in this conversation`;
  if (workingOn === surface && last.incomplete) return [count, 'PEA is working on an answer…'];
  // A reply's layout marks are left out of the one line shown.
  const words = String(last.text ?? '').replace(/[#*_`>|]+/g, ' ');
  return [count, `${last.role === 'user' ? 'You' : 'PEA'}: ${words}`];
}
function peekFor(name) {
  if (name === 'chat') return conversationPeek('chat');
  if (name === 'harvest') return harvestPeek;
  if (name === 'greenhouse')
    return [...(selected?.name ? [`Open: ${selected.name}`] : []), ...conversationPeek('greenhouse')];
  const lines = [...$('home-lines').querySelectorAll('.home-line')].map((line) =>
    [...line.children].map((part) => part.textContent).join(': '),
  );
  return lines.length ? lines : ['Nothing to show yet.'];
}
// Brings one of Today's cards into view. It changes nothing.
const todayCards = {
  'tasks-section': 'Show the story board',
  'todos-section': 'Show the to-do list',
  'projects-section': 'Show projects',
};
function showOnToday(card) {
  if (workspace.wide()) workspace.add('today');
  else tab('today');
  $(card).open = true;
  $(card).scrollIntoView({ block: 'start', behavior: 'auto' });
}
function renderHarvest() {
  const waiting = [],
    done = [];
  for (const [surface, from] of [
    ['chat', 'Chat'],
    ['greenhouse', 'Greenhouse'],
  ])
    for (const m of history(surface)) {
      if (m.role !== 'assistant' || m.preview || m.incomplete) continue;
      const control = proposalButton(m, surface);
      if (!control) continue;
      const isReview = control.tagName === 'BUTTON' && /^Review\b/.test(control.textContent);
      // A button that only opens another workspace is not something made.
      if (control.tagName === 'BUTTON' && !isReview) continue;
      const item = document.createElement('li');
      const source = document.createElement('small');
      source.textContent = 'From ' + from;
      item.append(source, control);
      // A receipt for a story or a to-do change leads to where it now lives. It only shows that
      // card on Today; it changes nothing.
      const card = control.dataset.shows;
      if (card) {
        const show = document.createElement('button');
        show.type = 'button';
        show.className = 'text-button';
        show.textContent = todayCards[card];
        show.onclick = () => showOnToday(card);
        item.append(show);
      }
      (isReview ? waiting : done).push(item);
    }
  // Projects the engine says have ended, as this page was last shown them. They belong to the
  // engine, not to one conversation, so they are listed in every profile.
  for (const ended of projects?.receipts() ?? []) {
    const item = document.createElement('li');
    const source = document.createElement('small');
    source.textContent = 'From your project engine';
    const receipt = document.createElement('small');
    receipt.textContent = ended.text;
    const show = document.createElement('button');
    show.type = 'button';
    show.className = 'text-button';
    show.textContent = 'Show the project';
    show.onclick = () => {
      showOnToday('projects-section');
      projects.show(ended.id);
    };
    item.append(source, receipt, show);
    done.unshift(item);
  }
  $('harvest-waiting').replaceChildren(...waiting);
  $('harvest-done').replaceChildren(...done.reverse());
  $('harvest-waiting-group').hidden = !waiting.length;
  $('harvest-done-group').hidden = !done.length;
  $('harvest-empty').hidden = waiting.length + done.length > 0;
  // The chip shows how much is waiting; its peek says what.
  const count = $('harvest-count');
  count.hidden = !waiting.length;
  count.textContent = waiting.length ? String(waiting.length) : '';
  harvestPeek = [
    ...waiting.map((item) => item.children[1].textContent),
    ...(done.length ? [`${done.length} grown from these conversations`] : []),
  ];
  if (!harvestPeek.length) harvestPeek = ['Nothing gathered yet.'];
  else if (waiting.length) harvestPeek.unshift(`${waiting.length} waiting for your review:`);
  $('tab-harvest').setAttribute(
    'aria-label',
    waiting.length ? `Harvest, ${waiting.length} waiting for your review` : 'Harvest',
  );
}
function renderChat() {
  document.querySelector('.welcome').hidden = history('chat').length > 0;
  const nodes = history('chat').map((m) => {
    const d = document.createElement('div');
    d.className = `utterance ${m.role}`;
    d.append(messageHead(m, m.role === 'user' ? 'YOU' : m.preview ? 'PEA PREVIEW' : 'PEA'), messageBody(m));
    const trail = trailNode(m);
    if (trail) d.querySelector('.utterance-head').after(trail);
    const working = workingNode(m, 'chat');
    if (working) d.append(working);
    const documentWork = docTrailNode(m);
    if (documentWork) d.append(documentWork);
    const action = proposalButton(m, 'chat');
    if (action) d.append(action);
    if (!m.preview && !m.incomplete) makeMessageDraggable(d, m.id);
    return d;
  });
  drawFollowing(chatScroller, $('composer'), showChatJump, () => $('messages').replaceChildren(...nodes));
  renderHarvest();
}
async function selectFile(f) {
  if (!visible().includes(f)) return;
  if (f.mimeType === 'application/vnd.google-apps.folder') {
    notice('Folder contents are included in this workspace list.');
    return;
  }
  if (f.live) {
    const opened = await live.run(() => live.open(f));
    if (!opened) return;
    f = opened;
  }
  selected = f;
  live.maybeAutoAttach(f);
  $('file-kind').textContent = f.local ? 'LOCAL FILE' : f.kind.toUpperCase();
  $('file-name').textContent = f.name;
  $('file-origin').textContent = f.local
    ? 'Local preview · stays in this tab'
    : f.live
      ? 'Your PEA Drive file · excerpt may be truncated'
      : 'Synthetic sample · not a live Google file';
  $('view-mode').value = f.kind === 'code' || f.kind === 'diagram' ? f.kind : 'document';
  $('discuss').disabled = false;
  renderPreview();
}
function renderPreview() {
  const pane = $('file-preview');
  pane.replaceChildren();
  if (!selected) return;
  if (selected.mimeType.startsWith('image/')) {
    const img = document.createElement('img');
    img.src = selected.url;
    img.alt = selected.name;
    pane.append(img);
    return;
  }
  const mode = $('view-mode').value;
  if (mode === 'diagram') {
    const labels = selected.content
      .split(/(?:-->|->)/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (labels.length > 1 && labels.length <= 12 && labels.every((s) => s.length <= 100)) {
      const diagram = document.createElement('div');
      diagram.className = 'diagram';
      labels.forEach((label, i) => {
        if (i) {
          const a = document.createElement('span');
          a.className = 'diagram-arrow';
          a.textContent = '→';
          diagram.append(a);
        }
        const node = document.createElement('span');
        node.className = 'diagram-node';
        node.textContent = label;
        diagram.append(node);
      });
      pane.append(diagram);
      return;
    }
  }
  const text = document.createElement(mode === 'code' ? 'pre' : 'div');
  text.textContent = selected.content;
  pane.append(text);
}
function preferences() {
  present($('preferences'));
}
for (const b of document.querySelectorAll('[data-tab]')) {
  b.onclick = () => tab(b.dataset.tab);
  b.onkeydown = (e) => {
    const tabs = [...document.querySelectorAll('[data-tab]')],
      i = tabs.indexOf(b);
    let next;
    if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (i + tabs.length - 1) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    else return;
    e.preventDefault();
    tabs[next].focus();
    tab(tabs[next].dataset.tab);
  };
}
for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => tab(b.dataset.go);
for (const b of document.querySelectorAll('[data-prompt]'))
  b.onclick = () => {
    $('thought').value = b.dataset.prompt;
    $('thought').focus();
  };
$('profile').onchange = () => {
  if ($('speech-length').open) $('speech-length').close();
  voice?.stop();
  stopVoices();
  profile = $('profile').value;
  notice('');
  for (const id of [
    'thought',
    'collab-thought',
    'rename-file',
    'draft-title',
    'draft-text',
    'file-query',
    'recent-query',
  ])
    $(id).value = '';
  selected = null;
  $('file-preview').replaceChildren();
  $('file-name').textContent = 'Choose something to explore.';
  $('file-kind').textContent = 'DOCUMENT';
  $('file-origin').textContent = 'No file selected';
  $('local-open').disabled = profile === 'blended';
  $('discuss').disabled = true;
  renderLists();
  renderChat();
  renderCollaboration();
  live.profileChanged();
  board.profileChanged();
  canon?.render();
  days?.render();
  decks?.render();
  portable?.profileChanged();
  workspace.profileChanged();
  portable?.render();
  todos.profileChanged();
  research.profileChanged();
  numbered?.clear();
  memory.profileChanged();
  renderDebate();
  renderPlan();
  renderDayPlan();
};
// The theme row in the menu names the theme it switches to.
const nameTheme = () =>
  ($('theme').textContent =
    document.documentElement.dataset.theme === 'dark' ? 'Light theme' : 'Dark theme');
$('theme').onclick = () => {
  document.documentElement.dataset.theme =
    document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  nameTheme();
};
nameTheme();
// The profile menu drops down under the bar and sets the profile field the rest of PEA reads.
{
  const menu = $('profile-menu'),
    field = $('profile'),
    summary = menu.querySelector('summary');
  const show = () => {
    const name = field.selectedOptions[0]?.textContent ?? '';
    $('profile-name').textContent = name;
    summary.setAttribute('aria-label', 'Profile: ' + name);
    for (const b of menu.querySelectorAll('[data-profile]'))
      b.setAttribute('aria-checked', String(b.dataset.profile === field.value));
    // While a reply is being written the profile cannot change, as with the field itself.
    summary.setAttribute('aria-disabled', String(field.disabled));
    if (field.disabled) menu.open = false;
  };
  for (const b of menu.querySelectorAll('[data-profile]'))
    b.onclick = () => {
      menu.open = false;
      summary.focus();
      if (field.disabled || field.value === b.dataset.profile) return;
      field.value = b.dataset.profile;
      field.dispatchEvent(new Event('change', { bubbles: true }));
    };
  summary.addEventListener('click', (e) => {
    if (field.disabled) e.preventDefault();
  });
  field.addEventListener('change', show);
  new MutationObserver(show).observe(field, { attributes: true, attributeFilter: ['disabled'] });
  show();
}
// The bar's menus: one open at a time, closed by Escape or a press anywhere else.
for (const menu of document.querySelectorAll('.bar-menu')) {
  menu.addEventListener('toggle', () => {
    if (!menu.open) return;
    for (const other of document.querySelectorAll('.bar-menu[open]')) if (other !== menu) other.open = false;
  });
  menu.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !menu.open) return;
    e.preventDefault();
    menu.open = false;
    menu.querySelector('summary').focus();
  });
}
document.addEventListener('pointerdown', (e) => {
  for (const menu of document.querySelectorAll('.bar-menu[open]'))
    if (!menu.contains(e.target)) menu.open = false;
});
$('bar-setup').onclick = () => $('connections-open').click();
for (const id of ['settings-open', 'context-open', 'folder-setup']) $(id).onclick = preferences;
$('preferences-done').onclick = () => $('preferences').close();
$('home-attach').onclick = () => tab('greenhouse');
// Start a debate: a question, where the owner stands, and PEA argues the other side in Chat until
// the owner ends it or starts a new chat. Held in this tab only, one per profile.
const debates = new Map();
// The debate under way in this profile's Chat, or null. It lasts while its opening message is
// in the conversation; `sending` covers the moment before that message is recorded.
function debateNow(sending = '') {
  const debate = debates.get(profile);
  if (!debate) return null;
  // Its opening message: the one the window writes, or the owner's own when they began by arguing.
  const opening = debate.opening ?? debateOpening(debate);
  if (sending === opening || history('chat').some((m) => m.role === 'user' && m.text === opening)) return debate;
  if (!debate.starting) debates.delete(profile);
  return debate.starting ? debate : null;
}
const debateText = (sending, options) => {
  const debate = debateNow(sending);
  return debate ? debateGuidance(debate, options) : '';
};
function renderDebate() {
  const debate = debateNow();
  $('debate-bar').hidden = !debate;
  $('debate-bar-role').textContent = debate?.flipped ? 'PEA defends your first position' : 'PEA argues the other side';
  $('debate-bar-topic').textContent = debate?.topic ?? '';
  $('debate-switch').textContent = debate?.flipped ? 'Switch back' : 'Switch sides';
}
function endDebate() {
  debates.delete(profile);
  renderDebate();
  notice('Debate ended. Chat carries on as usual, and PEA no longer argues the other side.');
}
// The debate window, with a question already chosen when the owner named one.
function openDebate(ask = null) {
  const select = $('debate-topic');
  if (ask?.id) select.value = ask.id;
  else if (ask?.topic) {
    select.value = 'own';
    $('debate-own').value = ask.topic;
  }
  $('debate-note').textContent = '';
  select.onchange();
  $('debate').showModal();
  if (ask) $('debate-position').focus();
}
// Time management: a short interview in Chat that ends in three tasks and a day laid out in time
// slices. Held in this tab only, one per profile, and set aside while a debate is on.
const plans = new Map();
// The interview under way in this profile's Chat, or null. Like a debate, it lasts while its
// opening message is in the conversation.
function planNow(sending = '') {
  const plan = plans.get(profile);
  if (!plan || debateNow(sending)) return null;
  if (sending === plan.opening || history('chat').some((m) => m.role === 'user' && m.text === plan.opening)) return plan;
  if (!plan.starting) plans.delete(profile);
  return plan.starting ? plan : null;
}
// The newest reply of the interview that holds a day laid out in time slices, as a plan, or null.
// A reply written with a web page in view offers nothing to keep.
function planOffered() {
  const plan = planNow();
  if (plan?.scope !== 'day') return null;
  const said = history('chat'),
    from = said.findIndex((m) => m.role === 'user' && m.text === plan.opening);
  if (from < 0) return null;
  for (let i = said.length - 1; i > from; i--) {
    const m = said[i];
    if (m.role !== 'assistant' || m.incomplete || m.preview || m.fromPage) continue;
    const found = planFromReply(m.text);
    if (found) return found;
  }
  return null;
}
// The morning offer over Chat. It is drawn from the clock and what is kept here; pressing
// Plan my day is the same press as the Time management tile.
let planOffer = loadPlanOffer();
function renderPlanOffer() {
  const usable = profile === 'personal' || profile === 'work';
  $('plan-offer').hidden = !planOfferDue({
    now: Date.now(),
    preferences: planOffer,
    profile,
    kept: Boolean(board?.planStore.get(profile)),
    planning: Boolean(planNow()) || Boolean(debateNow()),
  });
  $('plan-offer-greeting').textContent = dayGreeting(Date.now());
  $('plan-offer-row').hidden = !usable;
  $('plan-offer-on').checked = planOffer.on;
  // Each list holds only the hours that keep "from" before "until".
  const hours = (id, first, last, chosen) => {
    const list = $(id);
    if (list.dataset.span !== `${first}-${last}`) {
      list.replaceChildren(
        ...Array.from({ length: last - first + 1 }, (_, i) => new Option(hourLabel(first + i), String(first + i))),
      );
      list.dataset.span = `${first}-${last}`;
    }
    list.value = String(chosen);
    list.disabled = !planOffer.on;
  };
  // The Mac notification: offered only where PEA for Mac is taking notifications, or already chosen.
  const mac = todos?.macStanding() ?? { connected: false, available: false },
    note = !planOffer.notify
      ? ''
      : !mac.connected
        ? 'Connect the local model again so this Mac’s notifications stay up to date.'
        : !mac.available
          ? 'PEA for Mac is not taking notifications now. Turn on Show Reminders as Notifications in its menu.'
          : '';
  $('plan-offer-notify-row').hidden = !(planOffer.notify || (mac.connected && mac.available));
  $('plan-offer-notify').checked = planOffer.notify;
  $('plan-offer-notify').disabled = !planOffer.on;
  $('plan-offer-notify-note').textContent = note;
  $('plan-offer-notify-note').hidden = !note;
  hours('plan-offer-from', 0, planOffer.until - 1, planOffer.from);
  hours('plan-offer-until', planOffer.from + 1, 24, planOffer.until);
  // Saturday and Sunday can have hours of their own.
  const weekend = planOffer.weekend;
  $('plan-offer-weekend').checked = Boolean(weekend);
  $('plan-offer-weekend').disabled = !planOffer.on;
  $('plan-offer-weekend-from-row').hidden = $('plan-offer-weekend-until-row').hidden = !weekend;
  if (weekend) {
    hours('plan-offer-weekend-from', 0, weekend.until - 1, weekend.from);
    hours('plan-offer-weekend-until', weekend.from + 1, 24, weekend.until);
  }
}
const planOfferSpan = () =>
  `from ${hourLabel(planOffer.from)} until ${hourLabel(planOffer.until)}` +
  (planOffer.weekend
    ? `, and from ${hourLabel(planOffer.weekend.from)} until ${hourLabel(planOffer.weekend.until)} at weekends,`
    : '');
function changePlanOffer(next, said) {
  planOffer = { ...planOffer, ...next };
  const saved = savePlanOffer(planOffer);
  renderPlanOffer();
  void todos?.macSync();
  notice(saved ? said : said + ' This browser refused to remember it, so it lasts until the page reloads.');
}
function renderPlan() {
  renderPlanOffer();
  const plan = planNow();
  $('plan-bar').hidden = !plan;
  $('plan-bar-scope').textContent = plan?.scope === 'week' ? 'your week' : 'your day';
  $('plan-keep').hidden = !planOffered();
}
// A day's plan the owner chose to keep: shown on Today for that day. The board holds it, so it
// is saved with the encrypted board when that is unlocked, and stays in this tab otherwise.
const dayPlanNotes = {
  saved: 'From your Time management interview, for today only. Saved with your encrypted board on this browser.',
  tab: 'From your Time management interview, for today only. It stays in this tab: turn on encrypted saving for the story board to keep it through a reload.',
  locked:
    'From your Time management interview, for today only. It stays in this tab until you unlock the story board, which then saves it.',
};
function renderDayPlan() {
  const now = Date.now(),
    store = board?.planStore,
    kept = store?.get(profile) ?? null,
    current = kept ? sliceNow(kept.slices, now) : -1;
  $('day-plan').hidden = !kept;
  renderPlanOffer();
  if (kept) $('day-plan-note').textContent = dayPlanNotes[store.where()];
  $('day-plan-tasks').hidden = !kept?.tasks.length;
  $('day-plan-tasks').replaceChildren(
    ...(kept?.tasks ?? []).map((what) => Object.assign(document.createElement('li'), { textContent: what })),
  );
  $('day-plan-slices').replaceChildren(
    ...(kept?.slices ?? []).map((slice, i) => {
      const li = document.createElement('li'),
        time = document.createElement('span'),
        what = document.createElement('span');
      time.className = 'day-plan-time';
      time.textContent = `${slice.start}–${slice.end}`;
      what.textContent = slice.what;
      li.append(time, what);
      if (i === current) {
        li.className = 'day-plan-now';
        li.setAttribute('aria-current', 'time');
      }
      return li;
    }),
  );
}
const dayPlanKept = {
  saved: 'Kept on Today for today and saved with your encrypted board.',
  tab: 'Kept on Today for today. It stays in this tab: the story board is not being saved on this browser.',
  locked: 'Kept on Today for today. Unlock the story board to save it; until then it stays in this tab.',
};
async function changeDayPlan(plan) {
  const store = board.planStore;
  try {
    await store.set(profile, plan);
    // A failed save reports itself and locks the board; say only what is true afterwards.
    notice(plan ? dayPlanKept[store.where()] : 'Today’s plan was removed.');
  } catch (error) {
    notice(error.message);
  }
  renderDayPlan();
}
function endPlan() {
  plans.delete(profile);
  renderPlan();
  notice('Time management ended. Chat carries on as usual.');
}
// The owner's own words in Chat about planning, by fixed rules. Returns null when the message is
// none of them, { done: true } when this page answered it, or { started } when it begins one.
function planWords(text) {
  const plan = planNow();
  if (plan) {
    if (planControl(text) !== 'end') return null;
    endPlan();
    return { done: true };
  }
  const scope = planAsk(text);
  if (!scope) return null;
  if (profile === 'blended') {
    notice('Choose Work or Personal to plan your ' + scope + '.');
    return { done: true };
  }
  if (debateNow()) {
    notice('End the debate first, then ask again.');
    return { done: true };
  }
  // The owner's own message opens the interview, as they wrote it.
  plans.set(profile, { scope, opening: text, starting: true });
  return { started: profile };
}
// The owner's own words in Chat about a debate, by fixed rules. Returns null when the message is
// none of them, { done: true } when this page answered it, or { send } with the words to send on.
function debateWords(text) {
  const debate = debateNow(),
    control = debate ? debateControl(text) : null;
  if (control === 'end') {
    endDebate();
    return { done: true };
  }
  if (control === 'sum') return { send: debateSumUp };
  if (control === 'switch') {
    debate.flipped = !debate.flipped;
    renderDebate();
    return { send: debateSwitch(debate.flipped) };
  }
  const ask = debate ? null : debateAsk(text);
  if (!ask) return null;
  if (profile === 'blended') {
    notice('Choose Work or Personal to start a debate.');
    return { done: true };
  }
  if (ask.kind === 'thesis') {
    // The message is already the opening argument: the debate starts with it, as the owner wrote it.
    const started = validDebate({ topic: debateOwnArgument, position: ask.position });
    if (!started) return null;
    debates.set(profile, { ...started, opening: text, starting: true });
    return { send: text, started: profile };
  }
  openDebate(ask);
  return { done: true };
}
async function sayInChat(text) {
  tab('chat');
  await memory?.ready;
  const used = await atWork('chat', () => live.run(() => live.chat('chat', text, () => {})));
  renderDebate();
  renderPlan();
  // With no model connected nothing was sent, and a press must never pass in silence.
  if (used === false)
    notice('PEA needs a model for this, and none is connected. Choose a model in Connections first. Nothing was sent.');
  return used !== false;
}
{
  const select = $('debate-topic'),
    own = 'own';
  select.replaceChildren(
    ...debateTopics.map((t) => Object.assign(document.createElement('option'), { value: t.id, textContent: t.title })),
    Object.assign(document.createElement('option'), { value: own, textContent: 'A question of my own…' }),
  );
  const show = () => {
    const topic = debateTopics.find((t) => t.id === select.value);
    $('debate-own').hidden = $('debate-own-label').hidden = Boolean(topic);
    $('debate-sides').hidden = !topic;
    $('debate-one').textContent = topic?.one ?? '';
    $('debate-other').textContent = topic?.other ?? '';
  };
  select.onchange = show;
  $('home-debate').onclick = () => openDebate();
  $('debate-start').onclick = async () => {
    const topic = debateTopics.find((t) => t.id === select.value),
      debate = validDebate({ topic: topic ? topic.title : $('debate-own').value, position: $('debate-position').value });
    if (!debate)
      return ($('debate-note').textContent = topic
        ? 'Say where you stand in a few words first.'
        : 'Write your question and where you stand first.');
    if (live.isBusy()) return ($('debate-note').textContent = 'Finish the current request first.');
    if (profile === 'blended')
      return ($('debate-note').textContent = 'Choose Work or Personal first.');
    const who = profile;
    debates.set(who, { ...debate, starting: true });
    $('debate').close();
    $('debate-position').value = $('debate-own').value = '';
    let sent = false;
    try {
      sent = await sayInChat(debateOpening(debate));
    } finally {
      const kept = debates.get(who);
      if (kept && !sent && !history('chat', who).some((m) => m.text === debateOpening(debate))) debates.delete(who);
      else if (kept) delete kept.starting;
      renderDebate();
    }
  };
  $('debate-sum').onclick = () => {
    if (live.isBusy()) return notice('Finish the current request first.');
    void sayInChat(debateSumUp);
  };
  $('debate-switch').onclick = () => {
    const debate = debateNow();
    if (!debate) return;
    if (live.isBusy()) return notice('Finish the current request first.');
    debate.flipped = !debate.flipped;
    renderDebate();
    void sayInChat(debateSwitch(debate.flipped));
  };
  // Talking suits a debate: the same voice room as Chat's own button, and the debate stays on.
  $('debate-voice').onclick = () => $('chat-voice').click();
  $('debate-end').onclick = endDebate;
  new MutationObserver(() => {
    renderDebate();
    renderPlan();
  }).observe($('messages'), { childList: true });
  // The tile on Today starts a day; "plan my week" in Chat starts a week.
  $('home-plan').onclick = async () => {
    if (live.isBusy()) return notice('Finish the current request first.');
    if (profile === 'blended') return notice('Choose Work or Personal to plan your day.');
    if (debateNow()) return notice('End the debate first, then ask again.');
    if (planNow()) return tab('chat');
    const who = profile,
      opening = planOpening('day');
    plans.set(who, { scope: 'day', opening, starting: true });
    let sent = false;
    try {
      sent = await sayInChat(opening);
    } finally {
      const kept = plans.get(who);
      if (kept && !sent && !history('chat', who).some((m) => m.text === opening)) plans.delete(who);
      else if (kept) delete kept.starting;
      renderPlan();
    }
  };
  // Keeping is the owner's own press: the lines of that reply go on Today exactly as written.
  $('plan-keep').onclick = () => {
    const found = planOffered();
    if (!found) return notice('There is no day laid out in time slices to keep yet.');
    void changeDayPlan({ day: planDay(Date.now()), ...found });
  };
  $('day-plan-remove').onclick = () => void changeDayPlan(null);
  $('plan-voice').onclick = () => $('chat-voice').click();
  $('plan-end').onclick = endPlan;
  $('plan-offer-start').onclick = () => $('home-plan').click();
  $('plan-offer-skip').onclick = () =>
    changePlanOffer(
      { skipped: { ...planOffer.skipped, [profile]: planDay(Date.now()) } },
      'No planning offer for the rest of today. Time management is still on its tile.',
    );
  $('plan-offer-stop').onclick = () =>
    changePlanOffer({ on: false }, 'PEA will not offer Time management. Turn it back on under Today.');
  $('plan-offer-on').onchange = () =>
    changePlanOffer(
      { on: $('plan-offer-on').checked },
      $('plan-offer-on').checked
        ? `PEA will offer Time management ${planOfferSpan()} while it is open.`
        : 'PEA will not offer Time management.',
    );
  $('plan-offer-notify').onchange = async () => {
    const box = $('plan-offer-notify');
    if (!box.checked) {
      changePlanOffer(
        { notify: false },
        todos?.macStanding().connected
          ? 'PEA for Mac will not notify you of the Time management offer.'
          : 'Turned off here. Connect the local model to withdraw the notifications this Mac already has.',
      );
      return;
    }
    box.checked = false;
    const ok = await live.review(
      'Hand the Time management offer to PEA for Mac',
      `PEA for Mac will be given one fixed line, “${planOfferNotice}”, and the first hour you chose for that day, for each of the next seven days, and again as the days pass.\n\nIt asks macOS to show that line as a notification at that hour, even when this page or the PEA app is closed. While this page is open and in view it withdraws that day’s notification, because the bar over Chat shows instead.\n\nNothing about your day, your plan, your to-dos or your chat is handed over with it.\n\nTurning this off again withdraws them from the Mac.`,
    );
    if (!ok) return renderPlanOffer();
    changePlanOffer({ notify: true }, `PEA for Mac will notify you at ${hourLabel(planOffer.from)}${planOffer.weekend ? `, or ${hourLabel(planOffer.weekend.from)} at weekends,` : ''} when this page is closed or out of view.`);
  };
  for (const edge of ['from', 'until']) {
    $(`plan-offer-${edge}`).onchange = () => {
      planOffer = planOfferPreferences({ ...planOffer, [edge]: Number($(`plan-offer-${edge}`).value) });
      changePlanOffer({}, `PEA will offer Time management ${planOfferSpan()} while it is open.`);
    };
    $(`plan-offer-weekend-${edge}`).onchange = () => {
      planOffer = planOfferPreferences({
        ...planOffer,
        weekend: { ...planOffer.weekend, [edge]: Number($(`plan-offer-weekend-${edge}`).value) },
      });
      changePlanOffer({}, `PEA will offer Time management ${planOfferSpan()} while it is open.`);
    };
  }
  // Weekend hours start as a copy of the usual ones, for the owner to move.
  $('plan-offer-weekend').onchange = () =>
    $('plan-offer-weekend').checked
      ? changePlanOffer(
          { weekend: { from: planOffer.from, until: planOffer.until } },
          'Saturday and Sunday now have hours of their own. Choose them beside the switch.',
        )
      : changePlanOffer({ weekend: null }, `PEA will offer Time management ${planOfferSpan()} every day while it is open.`);
  // The morning starts and ends by the clock, with the page open or brought back into view.
  setInterval(renderPlanOffer, 60000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) renderPlanOffer();
    // In view, this page shows the offer itself; out of view, the Mac's notification stands.
    void todos?.macSync();
  });
}
$('home-connections').onclick = () => $('connections-open').click();
function addReply(surface, text) {
  const reply = message('assistant', '', { incomplete: true });
  history(surface).push(message('user', text), reply);
  // Sending is a reason to see the answer arrive.
  toLatest(surface === 'chat' ? chatScroller : $('collab-messages'));
  return reply;
}
function renderCollaboration() {
  const nodes = history('greenhouse').map((m) => {
    const d = document.createElement('div');
    d.className = `utterance ${m.role}`;
    d.append(messageHead(m, m.role === 'user' ? 'YOU' : 'PEA · GREENHOUSE'), messageBody(m));
    const trail = trailNode(m);
    if (trail) d.querySelector('.utterance-head').after(trail);
    const working = workingNode(m, 'greenhouse');
    if (working) d.append(working);
    const documentWork = docTrailNode(m);
    if (documentWork) d.append(documentWork);
    const action = proposalButton(m, 'greenhouse');
    if (action) d.append(action);
    if (!m.incomplete) makeMessageDraggable(d, m.id);
    return d;
  });
  drawFollowing($('collab-messages'), $('collab-thought'), showCollabJump, () =>
    $('collab-messages').replaceChildren(...nodes),
  );
  renderHarvest();
}
// "I type, you talk": while it is on, every reply to a message sent from the page is read aloud.
// The microphone is not used. It is off whenever the page is opened, so PEA never talks out loud
// unexpectedly. `listenReading` is set while a reply is being read for it: the reading is then not
// cut off when the owner looks at another window, and a button to stop it is shown.
let listenMode = false,
  listenReading = false,
  // Counts readings, so the end of one that was cut off is not taken for the end of the next.
  listenTurn = 0,
  // Set only for the one press of Read reply that the mode itself makes.
  listenAuto = false;
const typedHints = { thought: $('thought').placeholder, 'collab-thought': $('collab-thought').placeholder };
function showListenMode() {
  for (const id of ['chat-listen', 'collab-listen']) {
    $(id).setAttribute('aria-pressed', String(listenMode));
    $(id).classList.toggle('on', listenMode);
  }
  for (const id of ['chat-quiet', 'collab-quiet']) $(id).hidden = !(listenMode && listenReading);
  for (const [id, usual] of Object.entries(typedHints))
    $(id).placeholder = listenMode ? 'Type — PEA will answer aloud…' : usual;
}
// Ends the reading without leaving the mode.
function quietListening() {
  listenTurn++;
  listenReading = false;
  if ($('speech-length').open) $('speech-length').close();
  stopVoices();
  showListenMode();
}
for (const id of ['chat-quiet', 'collab-quiet']) $(id).onclick = quietListening;
for (const id of ['chat-listen', 'collab-listen'])
  $(id).onclick = () => {
    listenMode = !listenMode;
    if (!listenMode) quietListening();
    showListenMode();
    notice(
      listenMode
        ? 'I type, you talk is on until you turn it off or reload: PEA reads each reply aloud. It does not listen; the microphone is not used.'
        : 'I type, you talk is off.',
    );
  };
showListenMode();
// `aloud` is set when the words came from the voice room with reading aloud on. `plain` is set
// for a message PEA itself made from a navigation move, which is sent as it is and never read as
// another command, whatever numbers its quoted words hold.
// `room` is set by the voice room, which reads its own replies, and `spoken` when it will.
async function submit(surface, { aloud = false, plain = false, room = false, spoken = false } = {}) {
  voice?.stop();
  // The saved chats open in the first moment after the page loads. A message sent in that moment
  // waits for it, so the chat is never redrawn under a request.
  await memory?.ready;
  const listening = listenMode && !room,
    who = profile,
    previous = history(surface, who).at(-1)?.id;
  // A new message ends whatever was being read.
  if (listening) {
    quietListening();
    aloud = true;
  }
  const field = surface === 'chat' ? $('thought') : $('collab-thought');
  let text = field.value.trim();
  if (!text) return;
  // A number, said or typed, names one of the answers the newest reply offers. What is sent is
  // that answer's own words, so the model never has to guess what "two" meant.
  const offered = liveChoice(surface),
    picked = offered ? spokenChoice(text, offered.options) : -1;
  if (picked >= 0) {
    if (text !== offered.options[picked]) notice(`Sent answer ${picked + 1}: ${offered.options[picked]}`);
    text = field.value = offered.options[picked];
  }
  // "List feeds", "1.2", "point 2": a move through numbered lists, matched by fixed rules and
  // answered by this page. Only a point of the last reply goes on to the model, as its own words.
  const moved = picked < 0 && !plain ? numbered?.command(text, surface, { aloud }) : null;
  if (moved?.handled) {
    if (!moved.send) {
      field.value = '';
      return;
    }
    text = field.value = moved.send;
  }
  const destination = ownerNavigation(text);
  if (destination) {
    if (live.isBusy()) {
      notice('Finish the current request before changing tabs.');
      return;
    }
    field.value = '';
    tab(destination);
    notice('Opened ' + { chat: 'Chat', today: 'Today', greenhouse: 'Greenhouse' }[destination] + '.');
    return;
  }
  // "open web search settings", "where do I enter my Brave key": the owner's own words, by fixed
  // rules. It opens that panel and nothing else.
  const place = ownerSettings(text);
  if (place) {
    field.value = '';
    if (settings.go(place)) notice('Opened ' + settingsPlace(place).title + '.');
    return;
  }
  // "debate me on voting", and "switch sides" or "wrap up" while a debate is on. Chat only.
  const debating = surface === 'chat' && !plain ? debateWords(text) : null;
  if (debating?.done) {
    field.value = '';
    return;
  }
  if (debating?.send) {
    if (live.isBusy()) {
      if (debating.started) debates.delete(debating.started);
      notice('Finish the current request first.');
      return;
    }
    text = field.value = debating.send;
  }
  // "plan my day" or "plan my week", and "end planning" while an interview is on. Chat only.
  const planning = surface === 'chat' && !plain && !debating ? planWords(text) : null;
  if (planning?.done) {
    field.value = '';
    return;
  }
  if (planning?.started && live.isBusy()) {
    plans.delete(planning.started);
    notice('Finish the current request first.');
    return;
  }
  // "read https://…" in the owner's own words. Chat only; the review comes before anything is asked.
  const address = surface === 'chat' && !debating ? ownerRead(text) : null;
  if (address) {
    field.value = '';
    await research.read(address, 'owner');
    return;
  }
  // "papers on …" in the owner's own words: one reviewed search of the public index of papers.
  // Likewise "wikipedia …" and "tv show …".
  const search = surface === 'chat' && !debating ? (ownerPapers(text) ?? ownerLookup(text) ?? ownerSearch(text)) : null;
  if (search) {
    field.value = '';
    await research.lookup(search, 'owner');
    return;
  }
  // A debate begun by this message counts as started only once the message is in the conversation.
  const settleDebate = (sent) => {
    if (!debating?.started) return;
    const kept = debates.get(debating.started);
    if (kept && !sent) debates.delete(debating.started);
    else if (kept) delete kept.starting;
    renderDebate();
  };
  // The same for a planning interview begun by this message.
  const settlePlan = (sent) => {
    if (!planning?.started) return;
    const kept = plans.get(planning.started);
    if (kept && !sent) plans.delete(planning.started);
    else if (kept) delete kept.starting;
    renderPlan();
  };
  try {
    if (!debating && !planning && board.command(text)) {
      field.value = '';
      return;
    }
  } catch (error) {
    notice(error.message);
    return;
  }
  if (history(surface).length >= 199) {
    settleDebate(false);
    settlePlan(false);
    notice('Start a fresh conversation from Past chats & memory. This thread has reached 200 messages.');
    return;
  }
  // From here until the request ends, the reply being written shows PEA at work.
  let used;
  try {
    used = await atWork(surface, () =>
      live.run(() => live.chat(surface, text, undefined, { spoken: listening || spoken })),
    );
  } finally {
    settleDebate(true);
    settlePlan(true);
  }
  if (used === false) {
    history(surface).push(
      message('user', text),
      message(
        'assistant',
        'This is the local preview. Connect your own OpenRouter key to collaborate with a live model. No message was sent to a provider.',
        { preview: true },
      ),
    );
    memory.record(surface);
  }
  field.value = '';
  renderChat();
  renderCollaboration();
  const reply = history(surface, who).at(-1);
  if (
    listening &&
    listenMode &&
    who === profile &&
    activeTab === surface &&
    reply?.id !== previous &&
    reply?.role === 'assistant' &&
    !reply.incomplete &&
    !reply.preview
  ) {
    listenReading = listenAuto = true;
    $(surface === 'chat' ? 'chat-read' : 'collab-read').click();
    listenAuto = false;
    showListenMode();
  }
}
$('chat-stop').onclick = () => {
  listenTurn++;
  listenReading = false;
  showListenMode();
  if ($('speech-length').open) $('speech-length').close();
  voice?.stop();
  stopVoices();
  $('request-stop').click();
};
$('composer').onsubmit = (e) => {
  e.preventDefault();
  void submit('chat');
};
$('collab-send').onclick = () => void submit('greenhouse');
// Enter sends, as in other chats; Shift+Enter makes a new line. Not while a word is still being
// composed (as with Japanese or Chinese input), where Enter finishes the word.
for (const [id, surface] of [
  ['thought', 'chat'],
  ['collab-thought', 'greenhouse'],
])
  $(id).addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    void submit(surface);
  });
$('attach-open').onclick = () => tab('greenhouse');
$('discuss').onclick = () => {
  if (!selected) return;
  try {
    live.attach(selected);
    $('collab-thought').value = `Discuss “${selected.name}”`;
    tab('greenhouse');
  } catch (error) {
    notice(error.message);
  }
};
for (const id of ['days', 'recent-query', 'file-query']) $(id).oninput = renderLists;
$('view-mode').onchange = renderPreview;
$('local-open').onclick = () => $('local-file').click();
// Opens one local file for preview. The file picker and a drop both come through here.
async function openLocalFile(f) {
  if (!f) return null;
  const accepted = localFileKind(f.name, f.type, f.size);
  if (accepted.error) {
    notice(accepted.error);
    return null;
  }
  const who = profile;
  const content = accepted.image ? '' : await f.text();
  if (who !== profile) return null;
  if (imageURL) URL.revokeObjectURL(imageURL);
  const item = {
    id: crypto.randomUUID(),
    profile,
    name: f.name,
    mimeType: accepted.mimeType,
    kind: accepted.kind,
    properties: {},
    createdTime: new Date().toISOString(),
    local: true,
    content,
  };
  if (accepted.image) {
    imageURL = URL.createObjectURL(f);
    item.url = imageURL;
  }
  files.push(item);
  renderLists();
  await selectFile(item);
  return item;
}
$('local-file').onchange = async () => {
  const f = $('local-file').files?.[0];
  $('local-file').value = '';
  await openLocalFile(f);
};
window.addEventListener('pagehide', () => {
  if (imageURL) URL.revokeObjectURL(imageURL);
});
live = installConnections({
  secrets: () => memory?.secrets ?? null,
  todoGuidance: (shared) => todos?.guidance(shared) ?? '',
  weatherGuidance: (shared) => weather?.guidance(shared) ?? '',
  debate: (text, options) => debateText(text, options),
  plan(text, options) {
    const plan = planNow(text);
    return plan ? planGuidance(plan.scope, options) : '';
  },
  projectGuidance: () => (projects?.available() ? projectGuidance : ''),
  localChanged: () => {
    todos?.connectionChanged();
    void projects?.connectionChanged();
    void updates?.refresh();
  },
  profile: () => profile,
  surface: () => (activeTab === 'greenhouse' ? 'greenhouse' : 'chat'),
  history,
  notice,
  files: () => visible(),
  selected: () => selected,
  context: (text) => memory.context(text),
  canon: (text) => canon?.pick(text) ?? null,
  life: () => canon?.life() ?? null,
  canonSent: (count) => canon?.sent(count),
  days: () => days?.pick() ?? null,
  // The board's own buttons follow the request too; without this they stay as they were last drawn.
  busyChanged: () => {
    memory?.render();
    board?.render();
  },
  setSchedule(events, mail, calendarOn, mailOn) {
    schedules[profile] = { events, mail, calendarOn, mailOn };
    renderLists();
  },
  setFiles(items) {
    for (let i = files.length - 1; i >= 0; i--)
      if (files[i].profile === profile && !files[i].local) files.splice(i, 1);
    files.push(...items);
    selected = null;
    $('file-preview').replaceChildren();
    $('file-name').textContent = 'Choose something to explore.';
    renderLists();
  },

  page: () => research?.current() ?? null,
  canSearch: () => research?.canSearch() ?? false,
  // The built-in lookups the owner has on or off under Knowledge sources.
  lookups: () => lookups?.all() ?? {},
  // The open episode's brief and digest, unless the owner switched Talk from briefs off.
  brief: () => (curated?.talks() === false ? null : (numbered?.brief() ?? null)),
  // The followed shows, for the line that tells a model the knowledge sources exist. Their names
  // go only while "Talk from briefs" is on; otherwise only how many there are.
  followed: () => {
    const shows = curated?.shows() ?? [];
    return {
      count: shows.length,
      names:
        curated?.talks() === false
          ? null
          : shows.map((s, i) => ({ number: s.number ?? i + 1, name: s.name, episodes: s.episodes.length })),
    };
  },
  // The place in the settings that is open beside the page, so the model can help with it.
  settingsOpen: () => settings?.open() ?? null,
  beginReply(surface, text, { sourced = false, steps = null, detail = null } = {}) {
    const reply = addReply(surface, text);
    if (sourced) sourcedReplies.add(reply.id);
    if (steps) {
      trails.set(reply.id, startTrail(steps, performance.now(), detail));
      // Kept for this tab only, and not without end.
      if (trails.size > 400) trails.delete(trails.keys().next().value);
    }
    renderChat();
    renderCollaboration();
    memory.record(surface);
    return reply;
  },
  appendReply(surface, reply, delta) {
    reply.raw = (reply.raw ?? '') + delta;
    reply.text = visibleReply(reply.raw);
    firstWords(trails.get(reply.id), performance.now());
    if (!reply.frame)
      reply.frame = requestAnimationFrame(() => {
        reply.frame = null;
        if (surface === 'chat') renderChat();
        else renderCollaboration();
      });
  },
  finishReply(surface, reply, complete, { stopped = false } = {}) {
    const raw = reply.raw ?? '',
      // A reply written with a web page in view offers nothing to approve: words from a stranger's
      // page must not be able to steer the owner toward an action, however it is worded.
      sourced = sourcedReplies.delete(reply.id),
      offer = complete && !sourced,
      items = offer ? storyProposals(raw) : [],
      emails = offer ? emailProposals(raw) : [],
      docs = offer ? documentProposals(raw) : [],
      events = offer ? calendarProposals(raw) : [],
      // A change or removal counts only if its ref names an event the model was actually given.
      edits = (offer ? calendarEdits(raw) : [])
        .map((edit) => ({ edit, target: live.ownEvent(edit.ref) }))
        .filter((x) => x.target),
      navs = offer ? navigationProposals(raw) : [],
      changes = offer ? todoProposals(raw) : [],
      written = offer ? docProposals(raw, live.currentDocument()) : [],
      opens = offer ? openProposals(raw) : [],
      // One address to read, or one search of the index of papers: both are read by the same reader.
      reads = offer
        ? [...readProposals(raw), ...paperProposals(raw), ...lookupProposals(raw), ...searchProposals(raw)]
        : [],
      choices = offer ? choiceProposals(raw) : [],
      // A project draft is offered only where this server has a project engine to leave it in.
      drafts = offer && projects?.available() ? projectProposals(raw) : [];
    // A note about her own day, kept only while the owner has notes on. Never from a sourced reply.
    if (offer && surface === 'chat') days?.noteFrom(raw);
    reply.text = visibleReply(raw);
    if (complete && sourced && /```pea-/i.test(relabelNavigation(raw))) reply.text += '\n\n' + sourcedNotice;
    // Addresses in a reply written with a stranger's page in view are never made pressable.
    if (sourced) reply.fromPage = true;
    if (offer && !reads.length && claimsRead(reply.text))
      reply.text +=
        '\n\nPEA did not read a web page for this reply. It reads one only after you approve its exact address.';
    if (complete && warnsOfUnconfirmedStory(reply.text))
      reply.text += '\n\nNo story was added by this reply. Review and approve a proposal before it is added.';
    if (complete && warnsOfUnconfirmedEmail(reply.text))
      reply.text += '\n\nPEA did not send an email. Review and send it yourself in your mail app.';
    if (complete && !written.length && (warnsOfUnconfirmedDocument(reply.text) || claimsDocument(reply.text)))
      reply.text +=
        '\n\nPEA did not create a document from this reply. Review and approve a proposal before anything is written.';
    if (complete && warnsOfUnconfirmedCalendar(reply.text))
      reply.text +=
        '\n\nPEA did not schedule an event from this reply. Nothing is added until you review and approve a proposal.';
    if (complete && claimsCalendarEdit(reply.text))
      reply.text +=
        '\n\nPEA did not change or remove an event from this reply. Nothing changes until you review and approve a proposal.';
    if (complete && !changes.length && claimsTodoChange(reply.text))
      reply.text +=
        '\n\nPEA did not change your to-do list. Review and approve a proposal before anything changes.';
    if (complete && projects?.available() && claimsProject(reply.text))
      reply.text +=
        '\n\nPEA did not create or start a project. A suggestion only fills the form on Today; you review and send the draft, and the engine runs nothing until you approve it there.';
    if (complete && !opens.length && claimsOpen(reply.text))
      reply.text +=
        '\n\nPEA did not call, text or open directions. Review and approve a proposal, then press the link yourself.';
    // PEA never passes as human. If the reply claimed to be, or dodged a sincere question about
    // what it is, the app adds the plain sentence itself.
    if (complete) {
      const asked = history(surface)
        .filter((m) => m.role === 'user')
        .at(-1)?.text;
      if (needsHonestyCorrection(reply.text, asked) && !reply.text.includes(honestyCorrection))
        reply.text += '\n\n' + honestyCorrection;
    }
    delete reply.raw;
    reply.incomplete = !complete;
    if (items.length === 1 && !emails.length) proposals.set(reply.id, { profile, ...items[0] });
    else if (emails.length === 1 && !items.length)
      proposals.set(reply.id, { profile, kind: 'email', ...emails[0] });
    else if (docs.length === 1 && !items.length && !emails.length)
      proposals.set(reply.id, { profile, kind: 'document-proposal', draft: docs[0] });
    else if (events.length === 1 && !items.length && !emails.length && !docs.length)
      proposals.set(reply.id, { profile, kind: 'calendar-proposal', draft: events[0] });
    else if (edits.length === 1 && !items.length && !emails.length && !docs.length && !events.length)
      proposals.set(reply.id, {
        profile,
        kind: 'calendar-edit',
        edit: edits[0].edit,
        target: { id: edits[0].target.id, title: edits[0].target.title },
      });
    else if (navs.length === 1 && !items.length && !emails.length && !docs.length && !events.length)
      proposals.set(reply.id, { profile, kind: 'navigation', tab: navs[0].tab, place: navs[0].place });
    else if (
      changes.length &&
      !items.length &&
      !emails.length &&
      !docs.length &&
      !events.length &&
      !navs.length
    )
      proposals.set(reply.id, { profile, kind: 'todo', requests: changes });
    else if (
      written.length === 1 &&
      !items.length &&
      !emails.length &&
      !docs.length &&
      !events.length &&
      !navs.length
    )
      proposals.set(reply.id, { profile, kind: 'doc', request: written[0] });
    else if (
      opens.length === 1 &&
      !items.length &&
      !emails.length &&
      !docs.length &&
      !events.length &&
      !navs.length
    )
      proposals.set(reply.id, { profile, kind: 'open', action: opens[0] });
    else if (
      reads.length === 1 &&
      !items.length &&
      !emails.length &&
      !docs.length &&
      !events.length &&
      !navs.length &&
      !changes.length &&
      !written.length
    )
      proposals.set(reply.id, { profile, kind: 'read', address: reads[0] });
    else if (drafts.length === 1)
      proposals.set(reply.id, { profile, kind: 'project', draft: drafts[0], title: drafts[0].title });
    // A question with set answers. Its block is the only one in the reply, so nothing else is offered.
    else if (choices.length === 1) proposals.set(reply.id, { profile, kind: 'choices', ...choices[0] });
    endTrail(
      trails.get(reply.id),
      {
        complete,
        stopped,
        offered: proposals.has(reply.id),
        result: {
          shown: [...reply.text].length,
          raw: [...raw].length,
          corrected: reply.text !== visibleReply(raw),
          kind: proposals.get(reply.id)?.kind ?? (proposals.has(reply.id) ? 'story' : ''),
        },
      },
      performance.now(),
    );
    memory.record(surface);
    if (surface === 'chat') renderChat();
    else renderCollaboration();
  },
});
// Clipboard is read only after a deliberate paste click; it is never logged or sent by this control.
for (const button of document.querySelectorAll('[data-paste-target]'))
  button.onclick = async () => {
    const input = $(button.dataset.pasteTarget),
      feedback = button.parentElement.querySelector('.paste-feedback'),
      who = profile,
      dialog = button.closest('dialog');
    feedback.textContent = '';
    try {
      if (!navigator.clipboard?.readText)
        throw new Error('Clipboard access is unavailable. Paste directly into the field.');
      const text = await navigator.clipboard.readText();
      if (who !== profile || !dialog?.open) throw new Error('Setup changed. Open it again before pasting.');
      if (!text.trim()) throw new Error('The clipboard is empty.');
      if (input.maxLength > 0 && text.length > input.maxLength)
        throw new Error('Clipboard text is too long for this field.');
      input.value = text.trim();
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.focus();
      feedback.textContent = 'Pasted. Review before connecting.';
    } catch (error) {
      feedback.textContent =
        error.name === 'NotAllowedError'
          ? 'Clipboard access was not granted. Paste directly into the field.'
          : error.message || 'Clipboard access failed. Paste directly into the field.';
    }
  };
$('copy-google-origin').onclick = async () => {
  try {
    if (!navigator.clipboard?.writeText) throw new Error();
    await navigator.clipboard.writeText(location.origin);
    $('origin-feedback').textContent = 'Origin copied.';
  } catch {
    $('origin-feedback').textContent = 'Could not copy. Select the origin and copy it manually.';
  }
};
// The guided setup walks through the same controls Settings has; opening it sends nothing.
$('connections-open').onclick = () => {
  if (!live.isBusy()) settings.setup();
  else notice('Finish the current request first.');
};
board = installBoard({
  boardChanged: () => todos?.render(),
  plansChanged: () => renderDayPlan(),
  review: live.review,
  dictate: (target) => requestDictation(target ?? 'board-command'),
  stopDictation: () => {
    if (voiceTarget === 'story-edit-dictation') voice?.stop();
  },
  lastRequest: () =>
    history(lastConversationSurface)
      .filter((m) => m.role === 'user')
      .at(-1)?.text,
  profile: () => profile,
  busy: () => live.isBusy(),
  notice,
  today: () => tab('today'),
  model: (surface, role) => live.model(surface, role),
  confirmStart: (surface, role) =>
    live.review(
      'Start a fresh task thread',
      `This replaces the visible ${surface} thread in this browser tab with the assigned story. Earlier eligible browser messages remain in your local library; encrypted saving is optional. Chat's configured model stays unchanged. Greenhouse uses the selected ${role} profile. Continue?`,
    ),
  async execute(surface, role, text, onDispatch) {
    const who = profile;
    if (surface === 'greenhouse') live.setRole(role);
    await memory.clearSurface(surface);
    tab(surface);
    let dispatched = false;
    const result = await atWork(surface, () =>
      live.run(() =>
        live.chat(surface, text, () => {
          dispatched = true;
          onDispatch();
        }),
      ),
    );
    if (who !== profile) return { started: dispatched, complete: false, text: 'Profile changed.' };
    const last = history(surface).at(-1);
    return result && typeof result === 'object'
      ? result
      : { started: dispatched, complete: false, text: last?.role === 'assistant' ? last.text : '' };
  },
});
todos = installTodos({
  store: board.todoStore,
  profile: () => profile,
  notice,
  review: live.review,
  mac: {
    key: () => live.localKey(),
    send: (key, list) => live.macReminders(key, list),
    // The Time management offer goes to the Mac in the same list, when the owner asked for it.
    extra: () =>
      planOfferNotices({
        now: Date.now(),
        preferences: planOffer,
        keptToday: ['personal', 'work'].some((who) => Boolean(board?.planStore.get(who))),
        visible: !document.hidden,
      }),
    drew: () => renderPlanOffer(),
  },
  changed: () => home?.render(),
});
memory = installMemory({
  libraryChanged: (unlocked) => live.libraryChanged(unlocked),
  goPlace: (id) => settings.go(id),
  profile: () => profile,
  history,
  busy: () => live.isBusy(),
  notice,
  review: live.review,
  tab,
  contextChanged: (reloading) => live.contextChanged(reloading),
  replace(surface, messages) {
    const current = history(surface);
    current.splice(0, current.length, ...messages);
    // A page that was read belongs to the conversation it was read in.
    if (surface === 'chat') research?.clear();
    renderChat();
    renderCollaboration();
  },
  clearAll() {
    proposals.clear();
    trails.clear();
    consumed.clear();
    emailReady.clear();
    calendarReady.clear();
    calendarAdded.clear();
    calendarEdited.clear();
    eventIds.clear();
    todoDone.clear();
    projectDone.clear();
    docDone.clear();
    docTrails.clear();
    numbered?.clear();
    openReady.clear();
    live.forgetDocument();
    voice?.stop();
    stopVoices();
    for (const key of Object.keys(chats)) delete chats[key];
    for (const id of ['thought', 'collab-thought']) $(id).value = '';
    renderChat();
    renderCollaboration();
  },
});
// Her history: cards the owner's model writes on request. Kept in this browser, Personal only.
canon = installCanon({
  profile: () => profile,
  interview: () => memory.context(''),
  review: live.review,
  run: live.run,
  compose: live.compose,
  isBusy: live.isBusy,
  key: live.localKey,
  read: live.readPage,
});
// Deck projects in Greenhouse: an outline, then slides, each from one reviewed request.
decks = installDecks({
  profile: () => profile,
  review: live.review,
  run: live.run,
  compose: live.compose,
  isBusy: live.isBusy,
});
// The owner's project engine: read-only progress and a reviewed draft. Never reached by a model.
projects = installProjects({
  localKey: () => live.localKey(),
  ask: (key, body) => live.projects(key, body),
  review: live.review,
  isBusy: live.isBusy,
  changed: () => renderHarvest(),
  // A draft that came from a reply leaves its receipt on that reply, if it is still there.
  drafted(from, text) {
    if (!history(from.surface, from.profile).some((x) => x.id === from.id)) return;
    projectDone.set(from.id, text);
    proposals.delete(from.id);
    renderChat();
    renderCollaboration();
  },
});
updates = installUpdates({
  localKey: () => live.localKey(),
  ask: (key, body) => live.update(key, body),
  review: live.review,
  isBusy: live.isBusy,
  notice,
});
// One encrypted file that carries the profile in view to another PEA; bringing one in only adds.
portable = installBackup({
  profile: () => profile,
  review: live.review,
  isBusy: live.isBusy,
  notice,
  memory: () => memory,
  todos: () => todos,
  canon: () => canon,
  days: () => days,
  decks: () => decks,
  // Plans kept on Today travel in the whole backup; a restored one shows on Today at once.
  dayPlans: () =>
    board && {
      all: () => board.planStore.all(),
      where: () => board.planStore.where(),
      set: (who, plan) => board.planStore.set(who, plan).then(renderDayPlan),
    },
  // Only for a file the owner ticks the box for: the keys held in this tab, and the way back.
  keys: () => ({ ...live.keys(), ...(research?.keys() ?? {}), ...(speech?.keys() ?? {}) }),
  offerKeys: (keys) => [
    ...live.offerKeys(keys),
    ...(research?.offerKeys(keys) ?? []),
    ...(speech?.offerKeys(keys) ?? []),
  ],
});
// Provider voices for reading aloud, through the owner's gateway with the owner's key.
speech = installSpeech({
  voices: live.voices,
  speak: live.speak,
  localKey: live.localKey,
  profile: () => profile,
  review: live.review,
  notice,
});
// Her days: dated lines about the character's own life. Kept in this browser, Personal only.
days = installDays({
  profile: () => profile,
  interview: () => memory.context(''),
  cards: () => canon.cards(),
  life: () => canon.lifeBrief(),
  review: live.review,
  run: live.run,
  compose: live.compose,
  isBusy: live.isBusy,
  notice,
});
// Export this chat: a plain text file of the Chat conversation in this profile, made in the
// browser when the owner asks. With debug detail it also carries what PEA did for each reply.
// Nothing is sent anywhere; the file goes only where the owner saves it.
let chatExportURL = '';
function clearChatExport() {
  if (chatExportURL) URL.revokeObjectURL(chatExportURL);
  chatExportURL = '';
  $('chat-export-download').hidden = true;
  $('chat-export-download').removeAttribute('href');
  $('chat-export-note').textContent = '';
}
$('menu-export-chat').onclick = () => {
  $('workspace-menu').open = false;
  clearChatExport();
  $('chat-export-debug').checked = false;
  $('chat-export-dialog').showModal();
};
$('chat-export-dialog').addEventListener('close', clearChatExport);
$('chat-export-debug').onchange = clearChatExport;
$('chat-export-submit').onclick = () => {
  clearChatExport();
  const said = history('chat').filter((m) => !m.preview);
  if (!said.length) {
    $('chat-export-note').textContent = 'There is no conversation in Chat to export yet.';
    return;
  }
  const debug = $('chat-export-debug').checked,
    now = Date.now(),
    text = chatExport({
      messages: said,
      trailFor: (id) => trails.get(id) ?? null,
      workFor: (id) => docTrails.get(id) ?? null,
      debug,
      profile,
      version: $('footer-build').textContent,
      now,
    });
  chatExportURL = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const link = $('chat-export-download');
  link.href = chatExportURL;
  link.download = chatExportName(now, debug);
  link.hidden = false;
  $('chat-export-note').textContent =
    `Ready: ${said.length} ${said.length === 1 ? 'message' : 'messages'}${debug ? ', with debug detail' : ''}. The file is plain text and not encrypted.`;
};
for (const [id, target] of [
  ['menu-new-chat', 'library-new-chat'],
  ['menu-history', 'library-open'],
  ['menu-interview', 'interview-open'],
  ['menu-settings', 'collab-config'],
  ['menu-privacy', 'settings-open'],
])
  $(id).onclick = () => {
    $('workspace-menu').open = false;
    $(target).click();
  };
$('menu-sources').onclick = () => {
  $('workspace-menu').open = false;
  settings.go('curated-sources');
};
function requestDictation(target) {
  if (live.isBusy()) {
    notice('Finish or stop the model request first.');
    return;
  }
  if (voice.active) {
    voice.stop();
    return;
  }
  voiceTarget = target;
  $('voice-consent').showModal();
}
let deviceVoice = loadVoicePreferences();
function voiceChoices() {
  return globalThis.speechSynthesis?.getVoices?.() ?? [];
}
function updateVoiceControls() {
  const select = $('device-voice'),
    voices = voiceChoices();
  select.replaceChildren(new Option('Device default', ''));
  for (const v of voices)
    if (v.voiceURI && v.voiceURI.length <= 300) select.add(new Option(`${v.name} · ${v.lang}`, v.voiceURI));
  select.value = voices.some((v) => v.voiceURI === deviceVoice.voice) ? deviceVoice.voice : '';
  $('device-rate').value = String(deviceVoice.rate);
  $('device-rate-value').textContent = deviceVoice.rate.toFixed(2) + '×';
  $('device-voice-note').textContent =
    deviceVoice.voice && !voices.some((v) => v.voiceURI === deviceVoice.voice)
      ? 'Saved voice is unavailable here; using the device default.'
      : '';
}
function saveDeviceVoice() {
  deviceVoice = voicePreferences({ voice: $('device-voice').value, rate: $('device-rate').value });
  const saved = saveVoicePreferences(deviceVoice);
  updateVoiceControls();
  $('device-voice-note').textContent = saved
    ? 'Saved on this browser.'
    : 'Storage unavailable; this choice lasts only until reload.';
}
function configureSpeech(utterance, delivery = { rate: 1, pitch: 1 }) {
  const selected = voiceChoices().find((v) => v.voiceURI === deviceVoice.voice);
  if (selected) utterance.voice = selected;
  utterance.rate = Math.max(0.5, Math.min(2, deviceVoice.rate * delivery.rate));
  utterance.pitch = delivery.pitch;
  return utterance;
}
$('device-voice').onchange = saveDeviceVoice;
$('device-rate').onchange = saveDeviceVoice;
$('device-rate').oninput = () => {
  $('device-rate-value').textContent = Number($('device-rate').value).toFixed(2) + '×';
};
$('device-voice-preview').onclick = () => {
  if (!globalThis.speechSynthesis || !globalThis.SpeechSynthesisUtterance) {
    $('device-voice-note').textContent = 'Device speech is unavailable in this browser.';
    return;
  }
  voice.stop();
  stopVoices();
  speechSynthesis.speak(configureSpeech(new SpeechSynthesisUtterance('Hello! Ready when you are.')));
};
globalThis.speechSynthesis?.addEventListener?.('voiceschanged', updateVoiceControls);
updateVoiceControls();
voice = new Dictation({
  Recognition: globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition,
  onText(target, text) {
    const field = $(target);
    if (
      target.startsWith('bio-') &&
      (!$('interview').open || !field || field.disabled || field.value.trim())
    ) {
      notice('The answer changed or the interview closed. Your existing answer was not replaced.');
      return;
    }
    if (target === 'story-edit-dictation' && (!$('story-edit').open || field.value.trim())) {
      if ($('story-edit').open)
        $('story-edit-dictation-note').textContent =
          'Draft changed while listening. Existing text was not replaced.';
      return;
    }
    if (target === 'story-edit-dictation' && text.length > 2400) {
      $('story-edit-dictation-note').textContent = 'The dictated draft is too long. Try a shorter passage.';
      return;
    }
    field.value = text;
    if (target === 'story-edit-dictation')
      $('story-edit-dictation-note').textContent = 'Draft ready to review.';
    if (target === 'voice-transcript') $('voice-room-status').textContent = 'Transcript ready to review.';
    notice('Transcript ready. Review, then Send or Apply when you choose.');
  },
  onState(on) {
    for (const id of ['collab-mic', 'board-mic'])
      $(id).textContent = on ? 'Stop listening' : id === 'board-mic' ? 'Dictate command' : 'Dictate';
    for (const b of document.querySelectorAll('.interview-dictate[data-target]'))
      b.textContent = on && b.dataset.target === voiceTarget ? 'Stop listening' : 'Dictate answer';
    $('voice-room-mic').classList.toggle('listening', on);
    $('voice-room-mic').setAttribute('aria-pressed', String(on));
    if (on) $('voice-room-status').textContent = 'Listening…';
    else if ($('voice-room-status').textContent === 'Listening…')
      $('voice-room-status').textContent = 'Not listening.';
  },
  onError(message) {
    $('voice-room-status').textContent = message;
    notice(message);
  },
});
$('collab-mic').onclick = () => requestDictation('collab-thought');
$('voice-start').onclick = () => {
  $('voice-consent').close();
  if (voiceTarget?.startsWith('bio-') && !$('interview').open) {
    notice('Open the interview before dictating.');
    return;
  }
  if (voiceTarget === 'story-edit-dictation' && !$('story-edit').open) {
    notice('Open the story editor before dictating.');
    return;
  }
  voice.start(voiceTarget);
};
for (const field of document.querySelectorAll(
  '#interview input[id^="bio-"]:not([type="checkbox"]), #interview textarea[id^="bio-"]',
)) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'interview-dictate';
  b.dataset.target = field.id;
  b.textContent = 'Dictate answer';
  b.setAttribute(
    'aria-label',
    'Dictate answer for ' +
      (field.closest('label')?.childNodes[0]?.textContent?.trim() || 'interview question'),
  );
  b.onclick = () => {
    if (voice.active) {
      voice.stop();
      return;
    }
    if (field.disabled) {
      notice('Choose a Personal or Work profile first.');
      return;
    }
    if (field.value.trim()) {
      notice('This answer already has text. Clear it before dictating, or edit it directly.');
      return;
    }
    requestDictation(field.id);
  };
  field.closest('label').insertAdjacentElement('afterend', b);
  const speak = document.createElement('button');
  speak.type = 'button';
  speak.className = 'interview-dictate';
  speak.textContent = 'Read question';
  const question = field.closest('label')?.childNodes[0]?.textContent?.trim() || '';
  speak.setAttribute('aria-label', 'Read question: ' + question);
  speak.onclick = () => {
    if (!globalThis.speechSynthesis || !globalThis.SpeechSynthesisUtterance) {
      notice('Device speech is unavailable in this browser.');
      return;
    }
    voice.stop();
    globalThis.speechSynthesis.cancel();
    globalThis.speechSynthesis.speak(configureSpeech(new SpeechSynthesisUtterance(question)));
  };
  b.insertAdjacentElement('afterend', speak);
}
$('interview').addEventListener('close', () => {
  if (voiceTarget?.startsWith('bio-')) voice.stop();
  stopVoices();
});
for (const id of ['interview-back', 'interview-next', 'interview-save'])
  $(id).addEventListener('click', () => {
    if (voiceTarget?.startsWith('bio-')) voice.stop();
  });
let voiceRoomSurface = 'chat',
  voiceRoomProfile = profile;
const voiceDrafts = new Map();
function openVoiceRoom(surface) {
  if (live.isBusy()) {
    notice('Finish the current request first.');
    return;
  }
  voiceRoomSurface = surface;
  voiceRoomProfile = profile;
  $('voice-transcript').value = voiceDrafts.get(profile + ':' + surface) ?? '';
  $('voice-room-context').textContent =
    surface === 'greenhouse' ? 'Greenhouse · ' + $('greenhouse-role').selectedOptions[0].textContent : 'Chat';
  updateVoiceControls();
  $('voice-room-status').textContent = 'Ready when you are.';
  // The answers the newest reply offers are shown here too, to press or to say by number.
  const offered = liveChoice(surface);
  $('voice-room-choices').hidden = !offered;
  $('voice-room-choices').replaceChildren(
    ...(offered
      ? [
          choiceBox(offered, (option) => {
            $('voice-transcript').value = option;
            $('voice-room-send').click();
          }),
        ]
      : []),
  );
  $('voice-room').showModal();
}
$('voice-open').onclick = () => openVoiceRoom('chat');
$('chat-voice').onclick = () => openVoiceRoom('chat');
$('collab-voice').onclick = () => openVoiceRoom('greenhouse');
$('voice-origin').textContent = location.origin;
$('voice-room-mic').onclick = () => requestDictation('voice-transcript');
$('voice-room').addEventListener('close', () => {
  voice.stop();
  voiceDrafts.set(voiceRoomProfile + ':' + voiceRoomSurface, $('voice-transcript').value);
});
$('profile').addEventListener('change', () => {
  if ($('voice-room').open) $('voice-room').close();
  voiceDrafts.clear();
  $('voice-transcript').value = '';
});
window.addEventListener('pagehide', () => {
  voiceDrafts.clear();
  $('voice-transcript').value = '';
});
$('voice-room-send').onclick = async () => {
  const text = $('voice-transcript').value.trim(),
    surface = voiceRoomSurface,
    field = $(surface === 'chat' ? 'thought' : 'collab-thought');
  if (!text) {
    $('voice-room-status').textContent = 'Speak or type a message first.';
    return;
  }
  if (field.value.trim()) {
    $('voice-room-status').textContent =
      'Your typed ' +
      (surface === 'chat' ? 'chat' : 'Greenhouse') +
      ' draft is still open. Send or clear it first.';
    return;
  }
  if (live.isBusy()) {
    $('voice-room-status').textContent = 'Finish the current request first.';
    return;
  }
  if (profile !== voiceRoomProfile || activeTab !== surface) {
    $('voice-room-status').textContent = 'The profile or workspace changed. Open voice chat again.';
    return;
  }
  const who = profile,
    previous = history(surface, who).at(-1)?.id,
    read = $('voice-auto-read').checked;
  voice.stop();
  // A move through numbered lists is answered here, in the room, so the next one can be said.
  const moved =
    liveChoice(surface) && spokenChoice(text, liveChoice(surface).options) >= 0
      ? null
      : numbered.command(text, surface, { aloud: read });
  if (moved?.handled && !moved.send) {
    $('voice-transcript').value = '';
    $('voice-room-status').textContent = 'Shown below. Say the next number, or speak to PEA.';
    return;
  }
  field.value = moved?.send ?? text;
  $('voice-room').close();
  await submit(surface, { plain: Boolean(moved?.send), room: true, spoken: read });
  const reply = history(surface, who).at(-1);
  if (who === profile && reply?.id !== previous && reply?.role === 'assistant') {
    voiceDrafts.delete(who + ':' + surface);
    if (voiceRoomProfile === who && voiceRoomSurface === surface) $('voice-transcript').value = '';
  }
  if (
    read &&
    who === profile &&
    activeTab === surface &&
    !document.hidden &&
    reply?.id !== previous &&
    reply?.role === 'assistant' &&
    !reply.incomplete &&
    !reply.preview
  )
    $(surface === 'chat' ? 'chat-read' : 'collab-read').click();
};
let pendingSpeech = null;
function playReply(selection, short = false) {
  if (
    !selection ||
    selection.profile !== profile ||
    activeTab !== selection.surface ||
    !history(selection.surface, selection.profile).some(
      (m) => m.id === selection.id && m.text === selection.text && !m.incomplete,
    )
  ) {
    notice('The conversation changed. Choose the reply again.');
    return;
  }
  const text = short ? selection.excerpt : (selection.spoken ?? selection.text);
  // When this reading ends by itself, the stop-speaking button of I type, you talk goes away.
  const turn = ++listenTurn,
    ended = () => {
      if (turn !== listenTurn) return;
      listenReading = false;
      showListenMode();
    };
  if (speech?.chosen()) {
    void Promise.resolve(speech.read(text)).then(ended, ended);
    return;
  }
  const utterance = configureSpeech(new SpeechSynthesisUtterance(text), presenceAt(memory.presence()));
  utterance.onend = utterance.onerror = ended;
  globalThis.speechSynthesis.speak(utterance);
  notice('Reading with your browser/device voice. Stop ends playback.');
}
$('speech-length').addEventListener('close', () => {
  // Closing is reported a moment later. If the choice has been opened again by then, that late
  // report belongs to the previous time and must not empty this one.
  if ($('speech-length').open) return;
  pendingSpeech = null;
  $('speech-excerpt').textContent = '';
});
for (const [id, short] of [
  ['speech-full', false],
  ['speech-short', true],
])
  $(id).onclick = () => {
    const selection = pendingSpeech;
    $('speech-length').close();
    if (selection) playReply(selection, short);
  };
$('speech-text').onclick = () => $('speech-length').close();
for (const [id, surface] of [
  ['chat-read', 'chat'],
  ['collab-read', 'greenhouse'],
])
  $(id).onclick = () => {
    voice.stop();
    const reply = history(surface)
      .filter((m) => m.role === 'assistant' && !m.incomplete)
      .at(-1);
    if (!reply) {
      notice('There is no completed reply to read yet.');
      return;
    }
    // A chosen provider voice is used on its own terms; it is never swapped for the device voice.
    if (!speech?.chosen() && (!globalThis.speechSynthesis || !globalThis.SpeechSynthesisUtterance)) {
      notice('Device speech is unavailable in this browser.');
      return;
    }
    stopVoices();
    // Copy boxes are never read aloud; only the prose around them is.
    // The answers a reply offers are read after it, with their numbers, so one can be said back.
    const answers = proposals.get(reply.id),
      aloud = answers?.kind === 'choices' && liveChoice(surface) === answers ? choicesAloud(answers) : '',
      spoken = [spokenReply(reply.text), aloud].filter(Boolean).join(' ');
    if (!spoken) {
      notice('This reply is only text to copy, so there is nothing to read aloud.');
      return;
    }
    const plan = speechReadPlan(spoken),
      selection = { profile, surface, id: reply.id, text: reply.text, spoken, excerpt: plan.excerpt };
    // In I type, you talk a long reply is read whole by the device voice without asking. A
    // provider voice costs by length, so its question about length is still asked.
    if (plan.long && !(listenAuto && !speech?.chosen())) {
      pendingSpeech = selection;
      $('speech-excerpt').textContent = plan.excerpt;
      $('speech-length').showModal();
      return;
    }
    playReply(selection);
  };
document.addEventListener('visibilitychange', () => {
  // A reply being read for I type, you talk keeps going while the owner works in another window.
  if (document.hidden && !(listenMode && listenReading)) {
    if ($('speech-length').open) $('speech-length').close();
    voice.stop();
    stopVoices();
  }
});
window.addEventListener('pagehide', () => voice.stop());
renderLists();
const workspace = installWorkspace({
  onFocus: focusChanged,
  profile: () => profile,
  peek: peekFor,
  // Overdue and due-today counts move with the clock, so Today is redrawn as it comes into view.
  onShow: (name) => {
    if (name === 'today') home?.render();
  },
});
workspace.render();
installDragDrop({
  openLocalFile,
  // The same step as Discuss: the text is selected for the next request, which is reviewed before sending.
  selectForChat(file) {
    try {
      live.attach(file);
      tab('chat');
    } catch (error) {
      notice(error.message);
    }
  },
  // Only a message in the active profile's own conversations can be dropped.
  messageText: (id) =>
    [...history('chat'), ...history('greenhouse')].find((m) => m.id === id && !m.incomplete)?.text ?? null,
  context: () => ({
    profile,
    busy: live.isBusy(),
    dialogOpen: Boolean(document.querySelector('dialog[open]')),
  }),
  notice,
  tab,
});
installCommands({
  workspace,
  tab,
  goSetting: (id) => settings.go(id),
  context: () => ({ ...workspace.layout(), wide: workspace.wide(), profile, busy: live.isBusy() }),
});
// Takes the owner to a place in the settings: by their own words, a button, or an address.
settings = installSettings({
  openers: {
    // The full list, as the setup guide's own buttons open it.
    connections: () => $('collab-config').click(),
    preferences,
    library: () => $('library-open').click(),
  },
  tab,
  notice,
  // What is known about a section without opening it, for its tile.
  status: (id) =>
    id === 'local-model'
      ? live.localKey()
        ? 'Connected'
        : 'Not connected'
      : id === 'web-search'
        ? research?.canSearch()
          ? 'Key entered'
          : 'No key'
        : id === 'models'
          ? $('connection-status').textContent.trim()
          : id === 'google'
            ? live.googleAccount()
              ? 'Connected'
              : ''
            : '',
});
if (placeInAddress(location.hash)) settings.fromAddress();
else if (location.hash.slice(1)) tab(location.hash.slice(1));

void installReleaseUI();
// The switches for the built-in lookups come first: the cards they govern ask them before fetching.
lookups = installLookups({
  changed(id, on) {
    if (id === 'weather') {
      weather?.render();
      if (on) void weather?.refresh();
    }
    home?.render();
  },
});
weather = installWeather({
  notice,
  review: live.review,
  changed: () => home?.render(),
  on: () => lookups.on('weather'),
  home: () => homeAnswer(memory?.context('')?.assistantHome),
});
research = installResearch({
  lookupOn: (id) => lookups.on(id),
  profile: () => profile,
  notice,
  review: live.review,
  run: live.run,
  isBusy: live.isBusy,
  key: live.localKey,
  read: live.readPage,
  search: live.searchWeb,
  secrets: () => memory?.secrets ?? null,
});
numbered = installNumbered({
  // A publisher's transcript, read once the owner approves its address; kept in this tab only.
  transcripts: installTranscripts({ review: live.review, key: live.localKey, read: live.readPage, notice }),
  groups: () => headlines?.groups() ?? [],
  shows: () => curated?.shows() ?? [],
  quiet: () => stopVoices(),
  // The globe beside a section, and the tip that names a search, show only when one can be made.
  canSearch: () => Boolean(research?.canSearch() && lookups.on('search')),
  lastReply: (surface) =>
    history(surface)
      .filter((m) => m.role === 'assistant' && !m.incomplete && !m.preview)
      .at(-1)?.text ?? '',
  // The same review as "Read in Chat" on a headline.
  readInChat(address, feed) {
    if ($('voice-room').open) $('voice-room').close();
    tab('chat');
    void research.read(address, 'feed', feed);
  },
  // "Check studies" or "search this section": the same review as the typed commands, with the
  // section's own words as the search. Nothing is asked until the owner approves the exact words.
  lookup({ kind, query }) {
    const wanted = kind === 'papers' ? papersAddress(query) : searchRequest(query);
    if (!wanted) return notice('This section has no words PEA can search with.');
    if ($('voice-room').open) $('voice-room').close();
    tab('chat');
    void research.lookup(wanted, 'owner');
  },
  // Lists are read with this device's own voice only, so a headline's title goes to no provider.
  speak(words) {
    if (!globalThis.speechSynthesis || !globalThis.SpeechSynthesisUtterance) return;
    stopVoices();
    globalThis.speechSynthesis.speak(configureSpeech(new SpeechSynthesisUtterance(words)));
  },
  profile: () => profile,
});
// A pressed point is sent the way a typed message is.
numbered.sendWith((surface, text) => {
  const field = surface === 'chat' ? $('thought') : $('collab-thought');
  if (live.isBusy()) return notice('Finish the current request first.');
  if (field.value.trim()) return notice('Your typed draft is still open. Send or clear it first.');
  if ($('voice-room').open) $('voice-room').close();
  field.value = text;
  void submit(surface, { plain: true });
});
// Curated sources fetch nothing until the owner browses; every file is checked before use.
curated = installCurated({ review: live.review, key: live.localKey, read: live.readPage });
headlines = installHeadlines({
  on: () => lookups.on('headlines'),
  changed: () => home?.render(),
  review: live.review,
  key: live.localKey,
  read: live.readPage,
  // A headline's own page is read like any other: Chat opens and the usual review names the address.
  readInChat(address, feed) {
    tab('chat');
    void research.read(address, 'feed', feed);
  },
});
// The summary at the top of Today repeats what the cards below hold; it asks nothing of anyone.
home = installHome({
  weather: () => weather.summary(),
  // Only a connected calendar's next event; the sample event is not the owner's day.
  event: () => (schedules[profile]?.calendarOn ? (schedules[profile].events[0] ?? null) : null),
  todos: () => todos.open(),
  headlines: () => headlines.top(3),
});
