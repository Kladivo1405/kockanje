"use strict";

const icons = {
  dice: '<path d="m12 2 9 5v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10"/><g fill="currentColor" stroke="none"><ellipse cx="12" cy="7" rx="1.6" ry=".9"/><ellipse cx="6" cy="12" rx=".9" ry="1.4"/><ellipse cx="9" cy="16.5" rx=".9" ry="1.4"/><ellipse cx="16.5" cy="15.2" rx="1" ry="1.5"/></g>',
  book: '<path d="M3 5.5c3-1.2 6-1 9 1.2 3-2.2 6-2.4 9-1.2v13c-3-1.1-6-.9-9 1.2-3-2.1-6-2.3-9-1.2zM12 6.7v13"/>',
  sound:
    '<path d="M4 10h4l5-4v12l-5-4H4zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute: '<path d="M4 10h4l5-4v12l-5-4H4zm13 0 4 5m0-5-4 5"/>',
  play: '<path d="m7 4 13 8-13 8z" fill="currentColor" stroke="none"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
  users:
    '<circle cx="9" cy="8" r="3"/><path d="M3 19v-2a6 6 0 0 1 12 0v2m1-14a3 3 0 0 1 0 6m2 2c2 1 3 2 3 5"/>',
  phone:
    '<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.5h2"/>',
  levels: '<path d="M4 18v-4h3v4zm6 0V9h3v9zm6 0V4h3v14z"/>',
  close: '<path d="m5 5 14 14m0-14L5 19"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
  tick: '<path d="m4 12 5 5L20 6"/>',
  hand: '<path d="M5 11 8 15V6a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v6c0 4-2 6-6 6h-1c-3 0-5-1-7-4l-3-4a1.4 1.4 0 0 1 2-2Z"/>',
  shake: '<path d="m8 6 7-2 4 14-7 2zM4 8l-1 3 2 2m15-9 2 2-1 3"/>',
};
const icon = (name) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  icons[name] +
  "</svg>";
document.querySelectorAll("[data-icon]").forEach((el) => {
  el.innerHTML = icon(el.dataset.icon);
});
const main = document.querySelector("#main");
const dialog = document.querySelector("#dialog");
const byId = (id) => document.getElementById(id);
const escapeText = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const actions = (label, action, symbol = "arrow", other = "") =>
  '<button class="primary" data-action="' +
  action +
  '" ' +
  other +
  ">" +
  label +
  icon(symbol) +
  "</button>";
const ranks = [];
for (let high = 2; high <= 6; high++)
  for (let low = 1; low < high; low++) ranks.push(10 * high + low);
for (let n = 1; n <= 6; n++) ranks.push(11 * n);
function throwDie() {
  const byte = new Uint8Array(1);
  do {
    crypto.getRandomValues(byte);
  } while (byte[0] >= 252);
  return (byte[0] % 6) + 1;
}
const pips = [
  [],
  [5],
  [1, 9],
  [1, 5, 9],
  [1, 3, 7, 9],
  [1, 3, 5, 7, 9],
  [1, 3, 4, 6, 7, 9],
];
function die(n) {
  return (
    '<span class="die" aria-hidden="true">' +
    Array.from(
      { length: 9 },
      (_, i) =>
        "<i" + (pips[n].includes(i + 1) ? ' class="pip"' : "") + "></i>",
    ).join("") +
    "</span>"
  );
}
let phase = "home",
  count = 2,
  names = Array(8).fill(""),
  players = [],
  current = 0,
  round = 1,
  floor = 0,
  result = 0,
  claim = 0,
  sound = true;
let audioContext,
  settleTimer,
  loadTimer,
  lastMotion = 0,
  lastTap = 0,
  gravitySample = null,
  motionGranted = false,
  shaken = false;
const next = () => (current + 1) % players.length;
const nameAt = (index) => escapeText(players[index]);
function updateSound() {
  const btn = document.querySelector(".sound");
  btn.innerHTML = icon(sound ? "sound" : "mute");
  btn.setAttribute("aria-label", sound ? "Izklopi zvok" : "Vklopi zvok");
  btn.setAttribute("aria-pressed", String(sound));
}
document.querySelector(".sound").onclick = () => {
  sound = !sound;
  updateSound();
  if (sound) {
    initSound();
    clack();
  }
};
function initSound() {
  if (!sound) return;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (Audio) {
      audioContext ||= new Audio();
      if (audioContext.state === "suspended")
        audioContext.resume().catch(() => {});
    }
  } catch {}
}
function clack() {
  if (!sound || audioContext?.state !== "running") return;
  for (const delay of [0, 0.054]) {
    const ctx = audioContext,
      osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      start = ctx.currentTime + delay;
    osc.type = "triangle";
    osc.frequency.setValueAtTime(560 + Math.random() * 190, start);
    osc.frequency.exponentialRampToValueAtTime(165, start + 0.043);
    gain.gain.setValueAtTime(0.14, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.06);
  }
}
function home() {
  cleanup();
  phase = "home";
  main.innerHTML =
    '<section class="hero"><div class="hero-intro"><div class="eyebrow"><span class="rule"></span>DRUŽABNA IGRA BLEFIRANJA</div><h1>Kocka mi je<br><em>dušu pojela<span>.</span></em></h1><p class="lead">Stresi lonček, skrij svoj met in prepričaj naslednjega igralca. Ti bo verjel?</p></div><div class="hero-actions"><button class="primary start" data-action="setup">' +
    icon("play") +
    "Start Game" +
    icon("arrow") +
    '</button><div class="meta"><span>' +
    icon("users") +
    "2–8 igralcev</span><b>·</b><span>" +
    icon("phone") +
    'En telefon</span></div></div><figure class="table-photo"><picture><source media="(max-width:660px)" srcset="assets/table-wide.webp"><img src="assets/table.webp" alt="Bordo usnjen lonček z zlatim vtisom in slonokoščeni kocki na igralni mizi."></picture><div class="photo-frame"></div><figcaption><i class="tiny-diamond"></i> IGRALNA MIZA</figcaption><span class="photo-pips" aria-hidden="true">⚄ ⚂</span></figure></section>' +
    ranking();
}
function ranking() {
  return (
    '<aside class="ranking"><div class="rank-head"><span class="rank-icon">' +
    icon("levels") +
    '</span><h2>Moč meta</h2></div><div class="rank-group"><small>RAZLIČNI KOCKI</small><div class="tokens"><b>21</b><span class="range">–</span><b>65</b></div></div><div class="rank-group doubles"><small>DVOJICE <span>·</span> NAJMOČNEJŠE</small><div class="tokens">' +
    [11, 22, 33, 44, 55, 66].map((v) => "<b>" + v + "</b>").join("") +
    "</div></div></aside>"
  );
}
function setup() {
  phase = "setup";
  main.innerHTML =
    '<section class="panel setup"><button class="back" data-action="home">' +
    icon("back") +
    'Začetni meni</button><div class="eyebrow"><span class="rule"></span>PRED ZAČETKOM</div><h1>Kdo <em>igra?</em></h1><form id="setup-form"><fieldset><legend>Število igralcev</legend><div class="counts">' +
    Array.from(
      { length: 7 },
      (_, i) =>
        '<button type="button" class="count" data-count="' +
        (i + 2) +
        '" aria-pressed="' +
        (count === i + 2) +
        '">' +
        (i + 2) +
        "</button>",
    ).join("") +
    '</div></fieldset><fieldset><legend>Imena igralcev</legend><div class="names">' +
    names
      .slice(0, count)
      .map(
        (name, i) =>
          "<label><span>Igralec " +
          (i + 1) +
          '</span><input data-index="' +
          i +
          '" maxlength="24" required placeholder="Vpiši ime" value="' +
          escapeText(name) +
          '" autocomplete="off"></label>',
      )
      .join("") +
    '</div></fieldset><button type="submit" class="primary">Začni igro' +
    icon("arrow") +
    "</button></form></section>";
  byId("setup-form").oninput = (e) => {
    if (e.target.matches("input")) {
      names[Number(e.target.dataset.index)] = e.target.value;
      e.target.setCustomValidity("");
    }
  };
  byId("setup-form").onsubmit = (e) => {
    e.preventDefault();
    const inputs = [...main.querySelectorAll("input")];
    const empty = inputs.find((el) => !el.value.trim());
    if (empty) {
      empty.setCustomValidity("Vpiši ime igralca.");
      empty.reportValidity();
      return;
    }
    players = names.slice(0, count).map((n) => n.trim());
    round = 1;
    current = 0;
    floor = 0;
    initSound();
    beginTurn();
  };
}
function cleanup() {
  clearTimeout(settleTimer);
  clearTimeout(loadTimer);
  window.removeEventListener("devicemotion", onMotion);
  gravitySample = null;
}
function beginTurn(alreadyLoaded = false) {
  cleanup();
  phase = alreadyLoaded ? "shake" : "load";
  result = 0;
  claim = 0;
  shaken = false;
  lastMotion = 0;
  lastTap = 0;
  renderGame();
  if (alreadyLoaded) listen();
}
function gameTitle() {
  return (
    '<div class="game-top"><span class="eyebrow"><span class="rule"></span>KROG ' +
    String(round).padStart(2, "0") +
    '</span><span class="target">' +
    (floor ? "Prejšnja napoved <b>" + floor + "</b>" : "Prvi met kroga") +
    "</span></div>"
  );
}
function stage(mode, diceValue) {
  const showDice = ["load", "reveal", "outcome"].includes(mode);
  const a = diceValue ? Math.floor(diceValue / 10) : 3,
    b = diceValue ? diceValue % 10 : 5;
  return (
    '<div class="stage ' +
    mode +
    '" id="stage"><div class="stage-ring"></div><img class="cup" src="assets/' +
    (mode === "decision" ? "covered" : "cup") +
    '.webp" alt="Usnjen lonček" draggable="false">' +
    (showDice
      ? '<div class="dice-pair" ' +
        (mode === "load" ? "data-movable" : "") +
        ">" +
        die(a) +
        die(b) +
        "</div>"
      : "") +
    "</div>"
  );
}
function renderGame() {
  let body = "",
    person = nameAt(current);
  const who = "<h1>" + person + "<em>,</em></h1>";
  if (phase === "load")
    body =
      who +
      '<p class="instruction">na vrsti si. Spravi kocki v lonček.</p>' +
      stage("load") +
      actions("Kocki v lonček", "load", "hand");
  if (phase === "shake")
    body =
      who +
      '<p class="instruction">stresi telefon in počakaj, da se kocki umirita.</p>' +
      stage("shake") +
      '<p id="motion-status" class="stage-status" role="status">Pripravljeno za mešanje</p>' +
      actions("Poglej", "peek", "eye", 'id="peek" disabled') +
      '<button class="text-btn" data-action="manual">' +
      icon("shake") +
      "Premešaj z gumbom</button>" +
      (typeof navigator.vibrate === "function"
        ? '<button class="text-btn" data-action="vibration-test">Preizkusi vibracijo</button><p class="helper" id="vibration-status" role="status" hidden></p>'
        : '<p class="helper">Ta brskalnik ne podpira vibracij pri tresenju.</p>');
  if (phase === "reveal") {
    body =
      '<div class="eyebrow private">' +
      icon("eye") +
      " SAMO ZA " +
      person +
      "</div><h1>Tvoj met <em>" +
      result +
      "</em></h1>" +
      stage("reveal", result) +
      '<label class="announce">Kaj boš napovedal?' +
      '<select id="claim">' +
      ranks
        .slice(Math.max(0, ranks.indexOf(floor)))
        .map(
          (v) =>
            "<option " +
            (v === claim ? "selected" : "") +
            ">" +
            v +
            "</option>",
        )
        .join("") +
      '</select></label><p class="helper">Povej napoved na glas, nato skrij kocki.</p>' +
      actions("OK, skrij kocki", "hide", "tick");
  }
  if (phase === "decision")
    body =
      '<div class="eyebrow private">' +
      icon("phone") +
      " PREDAJ TELEFON</div><h1>" +
      nameAt(next()) +
      '<em>,</em></h1><p class="instruction">' +
      person +
      " napoveduje <strong>" +
      claim +
      "</strong>. Verjameš?</p>" +
      stage("decision") +
      '<div class="choices">' +
      actions("Verjamem", "believe", "tick") +
      '<button class="secondary" data-action="challenge">Laže' +
      icon("eye") +
      "</button></div>";
  if (phase === "outcome") {
    const honest = result === claim;
    body =
      '<div class="eyebrow private">' +
      (honest ? "PO RESNICI" : "RAZKRIT BLEF") +
      "</div><h1>Pije <em>" +
      nameAt(honest ? next() : current) +
      '</em>.</h1><p class="instruction">Napoved je bila <strong>' +
      claim +
      "</strong>. Dejanski met je <strong>" +
      result +
      "</strong>.</p>" +
      stage("outcome", result) +
      '<p class="helper">Naslednji krog začne ' +
      nameAt(next()) +
      ".</p>" +
      actions("Začni naslednji krog", "round");
  }
  main.innerHTML =
    '<section class="panel game">' + gameTitle() + body + "</section>";
  if (phase === "load") {
    const pair = main.querySelector(".dice-pair"),
      cup = main.querySelector(".cup");
    let start = null;
    pair.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      start = { x: e.clientX, y: e.clientY };
      pair.setPointerCapture(e.pointerId);
    };
    pair.onpointermove = (e) => {
      if (!start) return;
      pair.style.translate =
        e.clientX - start.x + "px " + (e.clientY - start.y) + "px";
    };
    pair.onpointerup = (e) => {
      if (!start) return;
      const box = cup.getBoundingClientRect();
      const tapped = Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8;
      const overCup =
        e.clientX >= box.left &&
        e.clientX <= box.right &&
        e.clientY >= box.top &&
        e.clientY <= box.bottom;
      start = null;
      pair.style.translate = "";
      if (tapped || overCup) loadCup();
    };
    pair.onpointercancel = () => {
      start = null;
      pair.style.translate = "";
    };
  }
}
async function requestMotion() {
  if (motionGranted) return;
  try {
    const dev = window.DeviceMotionEvent;
    if (dev)
      motionGranted =
        typeof dev.requestPermission === "function"
          ? (await dev.requestPermission()) === "granted"
          : true;
  } catch {
    motionGranted = false;
  }
}
function loadCup() {
  if (phase !== "load") return;
  phase = "loading";
  initSound();
  requestMotion().then(() => {
    if (phase === "shake") listen();
  });
  clack();
  byId("stage").classList.add("loading");
  main.querySelector(".primary").disabled = true;
  loadTimer = setTimeout(() => {
    phase = "shake";
    renderGame();
    listen();
  }, 460);
}
function listen() {
  if (motionGranted) window.addEventListener("devicemotion", onMotion);
}
function onMotion(e) {
  if (phase !== "shake" || dialog.open || document.hidden) return;
  const linear = e.acceleration;
  const raw = e.accelerationIncludingGravity;
  let force = 0;
  if (linear && [linear.x, linear.y, linear.z].every(Number.isFinite))
    force = Math.hypot(linear.x, linear.y, linear.z);
  // Some devices provide a zero linear reading even while the raw sensor moves.
  if (raw && [raw.x, raw.y, raw.z].every(Number.isFinite)) {
    if (gravitySample) {
      const change = Math.hypot(
        raw.x - gravitySample.x,
        raw.y - gravitySample.y,
        raw.z - gravitySample.z,
      );
      force = Math.max(force, change * 2);
    }
    gravitySample = { x: raw.x, y: raw.y, z: raw.z };
  }
  if (force > 7 && performance.now() - lastMotion > 65) {
    lastMotion = performance.now();
    shake(330);
  }
}
function vibrate(pattern) {
  try {
    return navigator.vibrate?.(pattern) === true;
  } catch {
    return false;
  }
}
function vibrationMessage(message) {
  const status = byId("vibration-status");
  if (status && (status.hidden || status.textContent !== message)) {
    status.hidden = false;
    status.textContent = message;
  }
}
function shake(delay) {
  if (phase !== "shake") return;
  const stage = byId("stage");
  stage.classList.add("mixing");
  byId("peek").disabled = true;
  byId("motion-status").textContent = "Mešanje …";
  if (performance.now() - lastTap > 140) {
    if (!vibrate(80))
      vibrationMessage("Brskalnik je zavrnil zahtevo za vibracijo.");
    clack();
    lastTap = performance.now();
  }
  clearTimeout(settleTimer);
  settleTimer = setTimeout(() => {
    const a = throwDie(),
      b = throwDie();
    result = Math.max(a, b) * 10 + Math.min(a, b);
    shaken = true;
    stage.classList.remove("mixing");
    byId("peek").disabled = false;
    byId("motion-status").textContent = "Kocki sta se umirili.";
  }, delay);
}
function openDialog(html) {
  byId("dialog-content").innerHTML =
    '<button data-close class="dialog-close icon-button" aria-label="Zapri">' +
    icon("close") +
    "</button>" +
    html;
  if (!dialog.open) dialog.showModal();
}
function showRules() {
  openDialog(
    '<div class="eyebrow"><span class="rule"></span>KOCKANJE</div><h2>Pravila <em>igre</em></h2><ol class="rules-list"><li><strong>Stresi in poglej.</strong> Igralec na skrivaj pogleda svoj met. Večja kocka je prva, zato 6 in 5 pomenita 65.</li><li><strong>Napovej svoj met.</strong> Povej resnico ali blefiraj. Napoved mora biti vsaj tako močna kot prejšnja. Vsaka dvojica premaga 65, med dvojicami velja 11 &lt; 22 &lt; 33 &lt; 44 &lt; 55 &lt; 66.</li><li><strong>Verjamem ali Laže?</strong> Naslednji igralec sprejme napoved in meša naprej ali zahteva razkritje. Če se met razlikuje od napovedi, pije metalec. Pri pravilni napovedi pije izzivalec.</li><li><strong>Nov krog.</strong> Po razkritju začne izzivalec. Prvi met novega kroga je brez spodnje meje.</li></ol><button class="primary" data-close>Razumem' +
      icon("tick") +
      "</button>",
  );
}
byId("rules-button").onclick = showRules;
byId("brand").onclick = () => {
  if (["home", "setup"].includes(phase)) {
    home();
    return;
  }
  openDialog(
    '<h2>Zapustiš <em>igro?</em></h2><p>Trenutni krog se bo končal.</p><div class="choices"><button class="secondary" data-close>Nadaljuj igro</button>' +
      actions("Zapusti igro", "quit") +
      "</div>",
  );
};
dialog.onclick = (e) => {
  if (e.target.closest("[data-close]") || e.target === dialog) dialog.close();
  if (e.target.closest('[data-action="quit"]')) {
    dialog.close();
    home();
  }
};
main.onclick = (e) => {
  const countButton = e.target.closest("[data-count]");
  if (countButton) {
    count = Number(countButton.dataset.count);
    setup();
    main.querySelector('[data-count="' + count + '"]').focus();
    return;
  }
  const action = e.target.closest("[data-action]")?.dataset.action;
  switch (action) {
    case "setup":
      setup();
      break;
    case "home":
      home();
      break;
    case "load":
      loadCup();
      break;
    case "manual":
      initSound();
      shake(630);
      break;
    case "vibration-test":
      vibrationMessage(
        vibrate([160, 90, 160])
          ? "Začutiti bi moral dva sunka. Če ju ne čutiš, preveri nastavitve vibriranja telefona."
          : "Brskalnik je zavrnil zahtevo za vibracijo.",
      );
      break;
    case "peek":
      if (shaken && !byId("peek").disabled) {
        cleanup();
        phase = "reveal";
        claim = ranks.indexOf(result) >= ranks.indexOf(floor) ? result : floor;
        renderGame();
      }
      break;
    case "hide":
      claim = Number(byId("claim").value);
      phase = "decision";
      renderGame();
      break;
    case "believe":
      floor = claim;
      current = next();
      beginTurn(true);
      break;
    case "challenge":
      phase = "outcome";
      renderGame();
      break;
    case "round":
      current = next();
      floor = 0;
      round++;
      beginTurn();
      break;
  }
};
updateSound();
home();
