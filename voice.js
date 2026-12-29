/* "Hey Logistics": talk to the app and it talks back. Free: uses the speech-to-text and voices built into the browser
   (no AI service, no account, nothing on our server). Chrome and Edge send the audio to the browser maker to turn it into text.
   Tap Speak and ask, with or without "Hey Logistics". Hands-free keeps listening for "Hey Logistics" while the app is on screen;
   it is off until someone turns it on, and turns itself off after 5 quiet minutes or when the app is hidden. */
window.startVoice = function () {
  "use strict";
  const A = window.App, { $, S, toast } = A, SR = window.SpeechRecognition || window.webkitSpeechRecognition, TTS = window.speechSynthesis;
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const NAME = "Logistics", WAKE = /^(?:.*?\b(?:hey|hay|hi|hello|ok|okay|yo|play|pay|they|hate|a)[\s,.!]+(?:the\s+)?|\s*)logistics?\b[\s,.!?:-]*/i, QUIET = 5 * 60000, OPEN = 9000;
  const V = { rec: null, hands: false, talking: false, heard: 0, openTill: 0, quietAt: 0, run: 0, said: "", turn: 0, primed: false, ok: false };
  let closing = null;   // set while the last listening session is still letting go of the microphone
  const get = (k, d) => { try { const v = localStorage.getItem("nissanVoice_" + k); return v === null ? d : v === "1"; } catch { return d; } }, put = (k, v) => { try { localStorage.setItem("nissanVoice_" + k, v ? "1" : "0"); } catch { /* fine */ } };
  let talkBack = get("talk", true);

  const first = () => (/team|arcbest|nissan/i.test(S.name) ? "" : S.name.split(/\s+/)[0]), hi = () => { const h = new Date().getHours(); return `Good ${h < 12 ? "morning" : h < 17 ? "afternoon" : "evening"}`; };
  const who = () => (first() ? `, ${first()}` : ""), pick = (a) => a[Math.floor(Math.random() * a.length)];
  const strip = (q) => String(q || "").replace(WAKE, "").trim();

  /* the small talk it knows; anything else goes to the question reader */
  function chat(raw) {
    const woke = WAKE.test(raw), q = strip(raw).toLowerCase().replace(/[^a-z' ]/g, "").replace(/\s+/g, " ").trim();
    if (!q) return woke ? { say: `${hi()}${who()}. What do you need?`, more: true } : null;
    if (/^(hi|hello|hey|good (morning|afternoon|evening)|howdy)( there)?( logistics)?$/.test(q)) return { say: `${hi()}${who()}. Ask me about any engine, transmission, dealer or load.`, more: true };
    if (/^(ok |okay )?(thanks|thank you|thx|appreciate it)\b/.test(q)) return { say: pick([`Anytime${who()}.`, `You bet${who()}.`, `Happy to help${who()}.`]) };
    if (/^(how are you|hows it going|how is it going)\b/.test(q)) return { say: "Running on schedule. What can I look up for you?", more: true };
    if (/^(who are you|whats your name|what is your name|what are you)\b/.test(q)) return { say: `I'm ${NAME}. I look up engines, transmissions, dealers and loads at Logistics Warehouse in Fort Smith.` };
    if (/^(what can (you|i) (do|ask)|help)\b/.test(q)) return { say: "Ask me what's on hand, what came in, what shipped or went to scrap, or the story of any Return Auth.", more: true };
    if (/\bjoke\b/.test(q)) return { say: pick(["Why did the transmission get promoted? It handled every shift.", "Why did the pallet get promoted? It was outstanding under pressure.", "I had a joke about freight, but it's still in transit."]) };
    if (/^(bye|goodbye|good night|good bye|stop|stop listening|thats all|that is all|never ?mind|cancel)\b/.test(q)) return { say: pick([`Talk soon${who()}.`, `All right${who()}. I'll be here.`]), stop: true };
    return null;
  }

  /* app.js already words the answer for speaking */
  const spoken = (a) => (a ? a.say : "");
  function voice() { const l = TTS.getVoices().filter((v) => /^en[-_]US/i.test(v.lang)); return l.find((v) => /natural|premium|enhanced/i.test(v.name)) || l.find((v) => /google us|samantha|aria|jenny|zira/i.test(v.name)) || l.find((v) => v.localService) || l[0] || null; }
  /* stop talking; anything the old answer still had planned is dropped, so it can't close or restart the next question */
  function hush() { V.turn++; clearTimeout(V.cap); V.talking = false; if (TTS && (TTS.speaking || TTS.pending)) TTS.cancel(); }
  function say(text, then) {
    halt(); hush(); if (!TTS || !talkBack || !text) { if (then) then(); return; }
    V.talking = true; const my = V.turn, done = () => { if (my !== V.turn) return; hush(); if (then) then(); }; bar("talk", text);
    freed(() => {
      if (my !== V.turn) return; const u = new SpeechSynthesisUtterance(text); u.lang = "en-US"; u.rate = 1.03; const v = voice(); if (v) u.voice = v;
      u.onend = u.onerror = done; V.said = u; V.cap = setTimeout(done, 3000 + text.length * 110); TTS.speak(u);     // some browsers never report the end
    });
  }

  /* ---------- the listening bar ---------- */
  function bar(kind, text) {
    const b = $("voiceBar"); b.hidden = !kind; if (!kind) return; b.dataset.k = kind;
    $("vbTitle").textContent = { listen: "Listening", wait: `Say "Hey ${NAME}"`, talk: NAME }[kind]; $("vbText").textContent = text || (kind === "listen" ? 'Try "What shipped last week?"' : kind === "wait" ? "Hands-free is on" : "");
    $("vbStop").textContent = kind === "talk" ? "Quiet" : kind === "wait" ? "Turn off" : "Cancel";
  }
  /* Phones have one microphone session: a new one started before the last has closed never hears anything. So closing is waited for (at most 0.8 s). */
  function halt() {
    const r = V.rec; V.rec = null; V.run++; clearTimeout(V.dog); clearTimeout(V.still); document.querySelectorAll("[data-mic]").forEach((b) => b.classList.remove("on"));
    if (!r) return; r.onstart = r.onresult = r.onerror = null; if (r.over) { r.onend = null; return; }
    const c = (closing = new Promise((ok) => { r.onend = ok; setTimeout(ok, 800); })); c.then(() => { if (closing === c) closing = null; }); try { r.abort(); } catch { /* already stopped */ }
  }
  const freed = (f) => (closing ? closing.then(f) : f());
  function off(quiet) { V.hands = false; halt(); hush(); bar(null); paint(); if (quiet) toast(quiet); }

  async function heard(text) {
    halt(); const run = V.run; V.quietAt = Date.now(); bar("listen", text); const c = chat(text); let r; try { r = c ? { a: { ...c, chat: true } } : { a: await window.Hub.ask(strip(text), null) }; } catch { return off("That didn't go through. Tap Speak and try again."); }
    if (run !== V.run) return;   // cancelled, or a new question was started
    if (c && !c.stop) $("vbText").textContent = c.say;
    const after = () => { if (c && c.stop) return off(); if (c && c.more && !V.hands) return listen(true); if (V.hands) { V.openTill = Date.now() + OPEN; return wait(); } bar(null); };
    say(spoken(r.a), after);
  }
  const TROUBLE = { "not-allowed": "Allow the microphone for this site, then tap Speak again.", "service-not-allowed": "This browser won't let the app listen. Open it in Chrome or Safari, not from the home screen icon.", "audio-capture": "No microphone was found on this device.", network: "Speech needs an internet connection. Try again in a moment." };

  /* one question */
  function listen(again) {
    const wait_ = TTS && TTS.speaking ? 250 : 0;   // give the speaker a moment to let go
    halt(); hush(); bar("listen"); const run = V.run, go = () => { if (run === V.run) begin(again, 0); };
    if (TTS && !again && talkBack && !V.primed) { V.primed = true; const u = new SpeechSynthesisUtterance(" "); u.volume = 0; TTS.speak(u); }   // iPhones only allow talking back after a tap. Once is enough: doing it again takes the sound away from the microphone
    freed(() => (wait_ ? setTimeout(go, wait_) : go()));
  }
  function begin(again, tries) {
    const r = new SR(), run = ++V.run; let last = "", fin = false, err = ""; r.lang = "en-US"; r.interimResults = true; r.maxAlternatives = 1; V.rec = r;
    const retry = () => { halt(); if (tries) return off("The microphone didn't start. Tap Speak again."); const now = V.run; freed(() => { if (now === V.run) begin(again, 1); }); };
    const finish = () => { if (fin || run !== V.run) return; fin = true; heard(last); };
    if (V.ok) V.dog = setTimeout(retry, 3000);     // it has worked before, so there is no permission question holding it up
    r.onstart = () => { V.ok = true; clearTimeout(V.dog); V.dog = setTimeout(() => { if (!last) try { r.stop(); } catch { /* closing */ } }, 15000); bar("listen"); document.querySelectorAll("[data-mic]").forEach((b) => b.classList.add("on")); };
    r.onresult = (e) => { last = Array.from(e.results).map((x) => x[0].transcript).join(" ").trim() || last; if (!last) return; $("vbText").textContent = last; clearTimeout(V.still); if (e.results[e.results.length - 1].isFinal) finish(); else V.still = setTimeout(finish, 2200); };   // iPhones don't always say when a question is over
    r.onerror = (e) => { err = e.error; if (TROUBLE[err]) { fin = true; r.over = true; off(TROUBLE[err]); } };
    r.onend = () => { r.over = true; if (fin || run !== V.run) return; if (last) return finish(); if (err === "aborted" && !tries) return retry(); halt(); if (V.hands) return wait(); bar(null); if (!again) toast("I didn't hear anything. Tap Speak and try again."); };
    try { r.start(); } catch { r.over = true; retry(); }
  }

  /* hands-free: listens in a loop, answers only what starts with "Hey Logistics" (or comes right after an answer) */
  function wait() {
    if (!V.hands) return; halt(); if (Date.now() - V.quietAt > QUIET) return off("Hands-free turned off after 5 quiet minutes.");
    const now = V.run; freed(() => { if (now === V.run && V.hands) loop(); });
  }
  function loop() {
    const r = new SR(), run = V.run, t0 = Date.now(); r.lang = "en-US"; r.interimResults = true; r.continuous = true; V.rec = r; let take = false; bar("wait", Date.now() < V.openTill ? "Go ahead with another question, or say it later" : "");
    r.onresult = (e) => { const x = e.results[e.results.length - 1], s = x[0].transcript.trim(), woke = WAKE.test(s); if (woke && !x.isFinal) bar("listen", strip(s) || " "); if (!x.isFinal || take) return; if (woke || Date.now() < V.openTill) { take = true; V.openTill = 0; heard(woke ? s : s); } else bar("wait"); };
    r.onerror = (e) => { if (TROUBLE[e.error] && e.error !== "network") { take = true; r.over = true; off(TROUBLE[e.error]); } };
    r.onend = () => { r.over = true; if (take || run !== V.run) return; setTimeout(() => { if (run === V.run && V.hands) wait(); }, Date.now() - t0 < 1000 ? 1500 : 200); };   // browsers stop listening every so often
    try { r.start(); } catch { r.over = true; off("The microphone is busy. Try again."); }
  }

  function paint() { $("vTalk").textContent = `Talk back: ${talkBack ? "on" : "off"}`; $("vTalk").setAttribute("aria-pressed", String(talkBack)); $("vHands").textContent = `Hands-free: ${V.hands ? "on" : "off"}`; $("vHands").setAttribute("aria-pressed", String(V.hands)); }
  const can = !!SR; $("voiceOpts").hidden = !can; $("vHands").hidden = !can || IOS; $("vTalk").hidden = !TTS;
  document.querySelectorAll("[data-mic]").forEach((b) => { b.hidden = !can; b.onclick = () => (V.rec && !V.hands ? off() : listen()); });
  $("vTalk").onclick = () => { talkBack = !talkBack; put("talk", talkBack); if (!talkBack && V.talking) off(); paint(); };
  $("vHands").onclick = () => { if (V.hands) return off(); A.openModal("Hands-free", `<p>The app will keep listening for <strong>"Hey ${NAME}"</strong> while it's on this screen, then answer out loud.</p><p>While it's on, your browser's speech service hears whatever is said near this device. It turns off after 5 quiet minutes, or when you leave the app.</p>`, [{ label: "Not now" }, { label: "Turn it on", cls: "primary", onClick: () => { A.closeModal(); V.hands = true; V.quietAt = Date.now(); paint(); say(`Hands-free is on. Just say, Hey ${NAME}.`, wait); } }]); };
  $("vbStop").onclick = () => { if (V.talking && V.hands) { hush(); return wait(); } off(); };
  document.addEventListener("visibilitychange", () => { if (document.hidden && (V.rec || V.hands || V.talking)) off(); });
  $("logoutBtn").addEventListener("click", () => off());
  if (TTS) TTS.getVoices(); paint();
  window.Voice = { say: (t) => say(t, () => bar(null)), off };
};
