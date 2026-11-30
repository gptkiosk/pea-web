// Provider voices in Connections → Voice providers, and reading a reply aloud with one.
// The key lives in this tab's memory only. The first read-aloud with a voice in a profile is
// reviewed; a failure is explained and nothing else is read in its place.
import {
  describeSpeechReview,
  speechChoice,
  speechFailure,
  speechProviders,
  voicesFound,
  speechText,
  validSpeechKey,
  validVoiceId,
  voiceRows,
} from './speech.mjs';

const $ = (id) => document.getElementById(id);
const storageKey = 'pea-provider-voice-v1';

export function installSpeech({ voices, speak, localKey, profile, review, notice }) {
  let choice = speechChoice(null),
    key = '',
    listed = [],
    working = false,
    generation = 0,
    stopper = null,
    playing = null;
  const approved = new Set();
  try {
    choice = speechChoice(JSON.parse(globalThis.localStorage.getItem(storageKey) || 'null'));
  } catch {
    // Nothing usable was saved; the device voice is used.
  }
  const store = () => {
    try {
      if (choice.provider) globalThis.localStorage.setItem(storageKey, JSON.stringify(choice));
      else globalThis.localStorage.removeItem(storageKey);
    } catch {
      // Private browsing may refuse storage; the choice then lasts for this tab.
    }
  };
  const say = (text) => ($('provider-voice-note').textContent = text);
  const state = (value) => ($('provider-voice-note').dataset.state = value);
  const name = () => speechProviders[choice.provider]?.name ?? '';
  const ready = () => Boolean(choice.provider && choice.voice && validSpeechKey(key) && localKey());

  function render() {
    const on = Boolean(choice.provider);
    $('provider-voice').value = choice.provider;
    // One step at a time: the key first, then finding a voice, then trying it.
    const keyed = on && validSpeechKey(key);
    $('provider-voice-key-row').hidden = !on;
    $('provider-voice-load').hidden = $('provider-voice-pick').hidden = !keyed;
    $('provider-voice-test').hidden = !keyed || !choice.voice;
    $('provider-voice-forget').hidden = !on && !key;
    $('provider-voice-actions').hidden = $('provider-voice-test').hidden && $('provider-voice-forget').hidden;
    $('provider-voice-key-label').textContent = on ? `Your ${name()} key` : 'Provider key';
    $('provider-voice-id-help').textContent = speechProviders[choice.provider]?.idHelp ?? '';
    $('provider-voice-load').textContent = listed.length ? 'Load voices again' : 'Load voices';
    $('provider-voice-load').disabled = $('provider-voice-test').disabled = working;
    const select = $('provider-voice-choice'),
      rows = listed.some((v) => v.id === choice.voice)
        ? listed
        : choice.voice
          ? [{ id: choice.voice, name: choice.name }, ...listed]
          : listed;
    const option = (v) => new Option(v.name, v.id),
      group = (label, list) => {
        const g = document.createElement('optgroup');
        g.label = label;
        g.append(...list.map(option));
        return g;
      },
      own = rows.filter((v) => !v.shared),
      shared = rows.filter((v) => v.shared);
    select.replaceChildren(
      new Option(rows.length ? 'Choose a voice' : 'Press Load voices, or paste a voice ID below', ''),
      ...(shared.length
        ? [
            ...(own.length ? [group('Your voices', own)] : []),
            group(speechProviders[choice.provider].library, shared),
          ]
        : own.map(option)),
    );
    select.value = choice.voice;
    $('provider-voice-status').textContent = !on
      ? 'Reading aloud uses your browser or device voice. No provider is contacted.'
      : !localKey()
        ? `${name()} needs your PEA gateway. Connect it under Local model first, with its connection token; no local model has to be running. A provider voice cannot be used without it.`
        : !validSpeechKey(key)
          ? `Paste your ${name()} key to use this voice. It is kept in this tab only and is asked for again after a reload.`
          : !choice.voice
            ? 'Load voices and choose one, or paste a voice ID.'
            : `Read aloud uses ${choice.name} from ${name()}. Each read-aloud is billed to your ${name()} account.`;
  }
  function changed() {
    approved.clear();
    stop();
    store();
    render();
  }

  // Stops a request that is on its way and any speech that is playing.
  function stop() {
    generation++;
    stopper?.abort();
    stopper = null;
    if (playing) {
      const { source, context } = playing;
      playing = null;
      try {
        source.onended = null;
        source.stop();
      } catch {
        // It had not started or had already ended.
      }
      context.close().catch(() => {});
    }
    state('idle');
  }

  // Reads `text` with the chosen provider voice. Resolves true if speech started.
  async function read(text, { test = false } = {}) {
    stop();
    if (!ready()) {
      notice(
        'The provider voice is not ready: it needs your PEA gateway, your key and a chosen voice. Nothing was read aloud.',
      );
      return false;
    }
    const plan = speechText(text);
    if (!plan.ok) {
      notice(plan.why);
      return false;
    }
    const who = profile(),
      provider = choice.provider,
      voice = choice.voice,
      ticket = `${who}|${provider}|${voice}`,
      mine = ++generation;
    if (!approved.has(ticket)) {
      const ok = await review(
        `Read aloud with ${name()}?`,
        describeSpeechReview({ provider, voice: choice.name, profile: who, origin: location.origin }) +
          (test ? '\n\nThis first try reads one short greeting.' : ''),
      );
      if (
        !ok ||
        mine !== generation ||
        who !== profile() ||
        provider !== choice.provider ||
        voice !== choice.voice
      )
        return false;
      approved.add(ticket);
    }
    stopper = new AbortController();
    const signal = stopper.signal;
    state('asking');
    say(`Asking ${name()} for speech…`);
    let data;
    try {
      data = await speak(localKey(), { provider, key, voice, text: plan.text }, signal);
    } catch (error) {
      if (mine !== generation) return false;
      state('idle');
      const why = signal.aborted ? 'Stopped. Nothing was read aloud.' : error.message;
      say(why);
      notice(why);
      return false;
    }
    if (mine !== generation) return false;
    try {
      const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext,
        context = new Context(),
        source = context.createBufferSource();
      playing = { source, context };
      source.buffer = await context.decodeAudioData(data);
      if (mine !== generation) return false;
      source.connect(context.destination);
      source.onended = () => {
        if (playing?.source !== source) return;
        playing = null;
        context.close().catch(() => {});
        state('idle');
        say(`Finished reading with ${choice.name}.`);
      };
      // A browser may hold sound back until the page has been clicked. Waiting on it forever would
      // leave PEA saying it is reading while nothing is heard.
      await Promise.race([context.resume(), new Promise((resolve) => setTimeout(resolve, 2500))]);
      if (mine !== generation) return false;
      if (context.state !== 'running') throw new Error('held');
      source.start();
    } catch {
      if (mine !== generation) return false;
      stop();
      const why = `${name()} answered, but this browser did not play it: the sound was not playable, or the browser is holding sound back until you click the page. Nothing was read aloud, and the request may still have been billed.`;
      say(why);
      notice(why);
      return false;
    }
    state('playing');
    say(`Reading with ${choice.name} from ${name()}. Stop ends playback.`);
    notice(`Reading with ${choice.name} from ${name()}. Stop ends playback.`);
    return true;
  }

  $('provider-voice').onchange = () => {
    const provider = $('provider-voice').value;
    if (provider === choice.provider) return;
    // A key belongs to one provider; it is never carried over to another.
    key = '';
    listed = [];
    $('provider-voice-key').value = '';
    $('provider-voice-id').value = '';
    choice = speechChoice({ provider });
    changed();
    say('');
  };
  $('provider-voice-key').onchange = () => {
    const typed = $('provider-voice-key').value.trim();
    key = validSpeechKey(typed) ? typed : '';
    listed = [];
    approved.clear();
    render();
    say(typed && !key ? 'That does not look like a provider key. Nothing was sent.' : '');
  };
  // Pasting or typing a whole key moves to the next step at once, without waiting for the field to lose focus.
  $('provider-voice-key').oninput = () => {
    const typed = $('provider-voice-key').value.trim();
    if (validSpeechKey(typed) !== Boolean(key) || (key && typed !== key)) $('provider-voice-key').onchange();
  };
  $('provider-voice-load').onclick = async () => {
    if (working) return;
    $('provider-voice-key').onchange();
    if (!localKey()) return say('Connect your PEA gateway under Local model first.');
    if (!key) return say(`Paste your ${name()} key first.`);
    const provider = choice.provider;
    working = true;
    render();
    say(`Asking ${name()} for voices…`);
    try {
      const sent = key,
        own = voiceRows(await voices(localKey(), provider, sent));
      // A provider with licensed voices is asked for those too, so someone who has made no voice
      // of their own still has a list to choose from. That list failing does not hide their own.
      let shared = speechProviders[provider].library ? null : [];
      if (shared === null && provider === choice.provider && sent === key)
        try {
          shared = voiceRows(await voices(localKey(), provider, sent, true))
            .filter((v) => !own.some((mine) => mine.id === v.id))
            .map((v) => ({ ...v, shared: true }));
        } catch {
          // Said below; the owner's own voices are still listed.
        }
      if (provider !== choice.provider || sent !== key) return;
      listed = [...own, ...(shared ?? [])];
      say(voicesFound(provider, own.length, shared && shared.length));
    } catch (error) {
      if (provider === choice.provider) say(error.message);
    } finally {
      working = false;
      render();
    }
  };
  $('provider-voice-choice').onchange = () => {
    const id = $('provider-voice-choice').value,
      row = listed.find((v) => v.id === id);
    choice = speechChoice({ provider: choice.provider, voice: id, name: row?.name });
    $('provider-voice-id').value = '';
    changed();
    say(id ? `Voice set to ${choice.name}.` : '');
  };
  $('provider-voice-id').onchange = () => {
    const id = $('provider-voice-id').value.trim();
    if (!id) return;
    if (!validVoiceId(id)) return say('A voice ID is 8 to 64 letters and digits. Nothing was changed.');
    choice = speechChoice({ provider: choice.provider, voice: id, name: 'Voice ' + id.slice(0, 8) });
    changed();
    say(`Voice set to the ID you entered.`);
  };
  $('provider-voice-test').onclick = () => {
    $('provider-voice-key').onchange();
    void read('Hello! Ready when you are.', { test: true });
  };
  $('provider-voice-forget').onclick = () => {
    key = '';
    listed = [];
    $('provider-voice-key').value = '';
    $('provider-voice-id').value = '';
    choice = speechChoice(null);
    changed();
    say('Provider voice turned off and the key forgotten in this tab. Reading aloud uses the device voice.');
  };

  state('idle');
  render();
  return {
    render,
    read,
    stop,
    // Whether Read aloud should go to a provider. A provider that is chosen but not ready still
    // counts, so PEA says what is missing instead of quietly using another voice.
    chosen: () => Boolean(choice.provider),
    // For a backup file the owner chose to put keys in, and back from one after its review. The
    // key belongs to the provider chosen now; one for another provider waits until that is chosen.
    keys: () => (key && choice.provider ? { ['voice-' + choice.provider]: key } : {}),
    offerKeys(keys) {
      const mine = choice.provider ? keys['voice-' + choice.provider] : '';
      if (!mine) return [];
      $('provider-voice-key').value = mine;
      $('provider-voice-key').onchange();
      return ['voice-' + choice.provider];
    },
  };
}
