/* K-Neuron Live Tutor: lesson-page client (owner directive 28 Nov 2026, owner_specification.md §20).
   Automatic lesson-specific welcome (text immediately, spoken on the first permitted interaction, once per lesson),
   Type and Speak questions, answers read aloud (browser voice, interruptible), video awareness through the official
   YouTube IFrame Player API (current time, pause on question, resume with consent, jump to chapter times).
   No student data is stored on the server; preferences and the preview access code stay in this browser only. */
(function () {
  "use strict";
  var root = document.getElementById("kn-tutor");
  if (!root) return;
  var code = root.getAttribute("data-code"), api = root.getAttribute("data-api") || "/api/tutor";
  var welcomeAudio = root.getAttribute("data-welcome-audio"), log = root.querySelector(".tlog");
  var form = root.querySelector("form.ask"), input = form.querySelector("textarea"), send = form.querySelector("button[type=submit]");
  var stat = root.querySelector(".tstatus"), history = [], player = null, resumeAfter = false, busy = false;
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  var prefs = { voice: store("kn-tutor-voice") !== "off", greet: store("kn-tutor-greet") !== "off", rate: parseFloat(store("kn-tutor-rate") || "1") };

  /* ---------- messages */
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function linkTimes(html) {  // "3:24" -> jump to that moment in the video
    return html.replace(/\b(\d{1,2}):([0-5]\d)\b/g, function (m, a, b) { return '<button type="button" class="tjump" data-t="' + (a * 60 + +b) + '">' + m + "</button>"; });
  }
  function tidy(t) {   // models sometimes emit markdown/LaTeX despite instructions: show clean text
    return t.replace(/\\[()\[\]]/g, "").replace(/\\(text|mathrm)\{([^}]*)\}/g, "$2").replace(/\\(cdot|times)/g, "×").replace(/\\;|\\,|\\!/g, " ")
            .replace(/\\Longrightarrow|\\Rightarrow/g, "⇒").replace(/\$([^$\n]{1,80})\$/g, "$1").replace(/^#+\s*/gm, "").replace(/\^\{\*\}/g, "*").replace(/_\{?([A-Za-z0-9]{1,3})\}?/g, "$1").replace(/\\/g, "");
  }
  function add(role, text, extra) {
    if (role === "tutor") text = tidy(text);
    var d = document.createElement("div"); d.className = "msg " + role;
    d.innerHTML = (role === "tutor" ? linkTimes(esc(text)).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/(^|\s)\*([^*\n]+)\*/g, "$1<i>$2</i>") : esc(text)).replace(/\n\n+/g, "</p><p>").replace(/\n/g, "<br>");
    d.innerHTML = "<p>" + d.innerHTML + "</p>" + (extra || "");
    log.appendChild(d); log.scrollTop = log.scrollHeight; return d;
  }
  function status(t) { stat.textContent = t || ""; }

  /* ---------- speech out (browser voice; stops instantly when the learner speaks or types) */
  var synth = window.speechSynthesis, voice = null;
  function pickVoice() {
    if (!synth) return;
    var v = synth.getVoices().filter(function (x) { return /^en(-|_)/i.test(x.lang); });
    voice = v.filter(function (x) { return /natural|neural|online|google/i.test(x.name); })[0] || v[0] || null;
  }
  if (synth) { pickVoice(); synth.onvoiceschanged = pickVoice; }
  function stopSpeaking() { if (synth) synth.cancel(); if (wa) { wa.pause(); } }
  function speak(text) {
    if (!prefs.voice || !synth) return;
    stopSpeaking();
    var clean = tidy(text).replace(/\*+/g, "").replace(/^\s*[-•]\s*/gm, "").replace(/\b(\d{1,2}):([0-5]\d)\b/g, "$1 minutes $2").replace(/\s*=\s*/g, " equals ").replace(/→|⇒/g, ", so ");
    var parts = clean.match(/[^.!?]+[.!?]*/g) || [clean];
    parts.forEach(function (p) { var u = new SpeechSynthesisUtterance(p.trim()); if (voice) u.voice = voice; u.rate = prefs.rate; synth.speak(u); });
  }

  /* ---------- automatic welcome: text is already on the page; audio once per lesson on the first permitted interaction */
  var wa = welcomeAudio ? new Audio(welcomeAudio) : null, greeted = store("kn-tutor-greeted:" + code) === "1";
  function playWelcome() {
    if (greeted || !prefs.greet || !prefs.voice) return;
    greeted = true; store("kn-tutor-greeted:" + code, "1");
    if (wa) { wa.playbackRate = prefs.rate; wa.play().catch(function () { speak(root.querySelector(".welcome").textContent); }); }
    else speak(root.querySelector(".welcome").textContent);
  }
  if (wa && prefs.greet && prefs.voice && !greeted) {
    wa.play().then(function () { greeted = true; store("kn-tutor-greeted:" + code, "1"); }).catch(function () {
      var once = function () { document.removeEventListener("pointerdown", once, true); document.removeEventListener("keydown", once, true); playWelcome(); };
      document.addEventListener("pointerdown", once, true); document.addEventListener("keydown", once, true);
    });
  }

  /* ---------- video awareness (official YouTube IFrame Player API) */
  var frame = document.querySelector(".video iframe");
  function initPlayer() { try { player = new YT.Player(frame); } catch (e) { player = null; } }
  if (frame) {
    if (frame.src.indexOf("enablejsapi=1") < 0) frame.src += (frame.src.indexOf("?") < 0 ? "?" : "&") + "enablejsapi=1&origin=" + encodeURIComponent(location.origin);
    var prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () { if (prev) prev(); initPlayer(); };
    var s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.async = true; document.head.appendChild(s);
  }
  function nowT() { try { return player && player.getCurrentTime ? player.getCurrentTime() : null; } catch (e) { return null; } }
  function playing() { try { return player && player.getPlayerState && player.getPlayerState() === 1; } catch (e) { return false; } }
  log.addEventListener("click", function (e) {
    var b = e.target.closest(".tjump");
    if (b && player && player.seekTo) { player.seekTo(+b.getAttribute("data-t"), true); player.playVideo(); stopSpeaking(); }
    if (e.target.closest(".tresume") && player) { player.playVideo(); e.target.closest(".tresume").remove(); stopSpeaking(); }
  });

  /* ---------- asking */
  function access() { return store("kn-tutor-access") || ""; }
  function ask(q) {
    q = (q || "").trim(); if (!q || busy) return;
    stopSpeaking(); busy = true; send.disabled = true;
    var t = nowT(); resumeAfter = playing();
    if (resumeAfter) try { player.pauseVideo(); } catch (e) {}
    add("you", q); status("Thinking…");
    var started = Date.now();
    fetch(api, { method: "POST", headers: { "content-type": "application/json" },
                 body: JSON.stringify({ code: code, question: q, t: t, history: history.slice(-6), access: access() }) })
      .then(function (r) { return r.json().then(function (j) { return { s: r.status, j: j }; }); })
      .then(function (x) {
        status("");
        if (x.s === 401) { add("tutor", x.j.message || "Please enter your preview access code."); showAccess(q); return; }
        if (x.s !== 200) { add("tutor", x.j.message || "Sorry, something went wrong. Please try again."); return; }
        var extra = resumeAfter ? '<button type="button" class="tresume">▶ Resume the video</button>' : "";
        add("tutor", x.j.answer, extra);
        history.push({ role: "user", content: q }, { role: "assistant", content: x.j.answer });
        speak(x.j.answer);
        root.setAttribute("data-last", JSON.stringify({ model: x.j.model, ms: x.j.latency_ms, client_ms: Date.now() - started }));
      })
      .catch(function () { status(""); add("tutor", "I couldn't connect just now. Please check your internet connection and try again."); })
      .then(function () { busy = false; send.disabled = false; });
  }
  form.addEventListener("submit", function (e) { e.preventDefault(); var q = input.value; input.value = ""; ask(q); });
  input.addEventListener("keydown", function (e) { stopSpeaking(); if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event("submit")); } });

  /* ---------- preview access (closed adult preview until the owner authorises public access) */
  function showAccess(pending) {
    if (root.querySelector(".taccess")) return;
    var f = document.createElement("form"); f.className = "taccess";
    f.innerHTML = '<label>Preview access code <input type="password" autocomplete="off" required></label><button type="submit">Unlock</button>';
    f.addEventListener("submit", function (e) { e.preventDefault(); store("kn-tutor-access", f.querySelector("input").value.trim()); f.remove(); if (pending) ask(pending); });
    root.insertBefore(f, form);
  }

  /* ---------- speak (browser speech recognition, only after the learner presses Speak) */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition, rec = null, listening = false;
  var speakBtn = root.querySelector('[data-m="speak"]'), boardBtn = root.querySelector('[data-m="board"]'), typeBtn = root.querySelector('[data-m="type"]');
  if (!SR) { speakBtn.disabled = true; speakBtn.title = "Voice input isn't supported in this browser. Please type your question."; }
  speakBtn.addEventListener("click", function () {
    if (!SR) return;
    stopSpeaking();
    if (listening && rec) { rec.stop(); return; }
    rec = new SR(); rec.lang = "en-US"; rec.interimResults = true; rec.maxAlternatives = 1;
    var finalText = "";
    rec.onstart = function () { listening = true; speakBtn.setAttribute("aria-pressed", "true"); status("Listening… (microphone on)"); };
    rec.onresult = function (ev) { var s = ""; for (var i = 0; i < ev.results.length; i++) s += ev.results[i][0].transcript; input.value = s; if (ev.results[ev.results.length - 1].isFinal) finalText = s; };
    rec.onerror = function (ev) { status(ev.error === "not-allowed" ? "Microphone permission was not given. You can type instead." : ""); };
    rec.onend = function () { listening = false; speakBtn.setAttribute("aria-pressed", "false"); status(""); var q = (finalText || input.value).trim(); input.value = ""; if (q) ask(q); };
    rec.start();
  });
  typeBtn.addEventListener("click", function () { input.focus(); });
  boardBtn.addEventListener("click", function () { add("tutor", "The interactive whiteboard is being built and will arrive in a coming update. For now I'll explain in words, and I can point you to the right moment in the video."); });

  /* ---------- settings */
  var set = root.querySelector(".tset");
  set.querySelector("[name=voice]").checked = prefs.voice;
  set.querySelector("[name=greet]").checked = prefs.greet;
  set.querySelector("[name=rate]").value = String(prefs.rate);
  set.addEventListener("change", function (e) {
    var n = e.target.name;
    if (n === "voice") { prefs.voice = e.target.checked; store("kn-tutor-voice", prefs.voice ? "on" : "off"); if (!prefs.voice) stopSpeaking(); }
    if (n === "greet") { prefs.greet = e.target.checked; store("kn-tutor-greet", prefs.greet ? "on" : "off"); }
    if (n === "rate") { prefs.rate = parseFloat(e.target.value) || 1; store("kn-tutor-rate", String(prefs.rate)); }
  });
})();
