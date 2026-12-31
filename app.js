import * as sound from "./audio.js";
import { pitch, label, banks, clamp } from "./music.mjs";
import { draw } from "./stage.js";
import { camera } from "./camera.js";
const $ = (id) => document.getElementById(id),
  letters = "ASDFGHJKL;",
  names = Object.keys(banks);
let name,
  ready = false,
  pedal = false,
  space = false,
  handPedal = false,
  recorder;
const held = new Map(),
  sustained = new Set();
const keys = Array.from(letters, (letter, i) => {
  const key = document.createElement("button");
  $("keys").append(key);
  key.onclick = (e) => {
    if (e.detail === 0) {
      const id = Symbol();
      down(id, i);
      setTimeout(() => up(id), 350);
    }
  };
  return key;
});
const note = (i) =>
  pitch(name, $("scale").selectedIndex, $("oct").selectedIndex - 1, i);
function render() {
  keys.forEach((key, i) =>
    key.classList.toggle("active", [...held.values()].includes(i)),
  );
  $("note").textContent = held.size
    ? label(note([...held.values()].at(-1)))
    : "—";
  $("pedal").setAttribute("aria-pressed", pedal || space || handPedal);
}
function up(id) {
  if (!held.delete(id)) return;
  if (pedal || space || handPedal) sustained.add(id);
  else sound.release(id);
  render();
}
function down(id, i, v = 0.77) {
  if (!ready || held.get(id) === i) return;
  sound.ctx.resume();
  up(id);
  sustained.delete(id);
  held.set(id, i);
  sound.play(id, name, note(i), v);
  render();
}
function flush() {
  if (!(space || pedal || handPedal)) {
    sustained.forEach((id) => sound.release(id));
    sustained.clear();
  }
  render();
}
let blocked = false;
function panic() {
  blocked = true;
  pedal = space = handPedal = false;
  held.clear();
  sustained.clear();
  sound.silence();
  render();
}
function tune() {
  panic();
  const ten = $("mode").value === "ten";
  keys.forEach((k,i) => k.hidden = !ten && i >= 8);
  keys.forEach(
    (k, i) => (k.innerHTML = label(note(i)) + "<kbd>" + letters[i] + "</kbd>"),
  );
}
$("oct").onchange = $("scale").onchange = tune;
const descriptions = [
  "Upright piano",
  "Bowed strings",
  "Cello section",
  "Concert flute",
  "Synthesized bamboo flute",
  "Orchestral percussion",
];
const tabs = names.map((n, i) => {
  const b = document.createElement("button");
  b.textContent = n;
  document.querySelector("nav").append(b);
  b.onclick = async () => {
    name = n;
    ready = false;
    tune();
    tabs.forEach((el) => el.setAttribute("aria-pressed", el === b));
    $("kind").textContent = descriptions[i];
    document.querySelector("h1").textContent = n;
    $("tip").textContent = [
      "Hold space to sustain your chords.",
      "Slide between keys for a connected bow stroke.",
      "Shape a long note with the expression slider.",
      "Hold a note and raise expression to swell.",
      "Hold a note to hear a gentle vibrato emerge.",
      "Strike lower on a key for a stronger hit.",
    ][i];
    $("status").textContent = "Loading samples…";
    try {
      await sound.load(n);
      if (name === n) {
        ready = true;
        $("status").textContent = "Play with the letter keys, mouse or touch";
      }
    } catch {
      if (name === n)
        $("status").textContent =
          "Sound unavailable. Select the instrument to retry.";
    }
  };
  return b;
});
tabs[0].click();
document.addEventListener("click", (e) => {
  if (e.detail && e.target.tagName === "BUTTON") e.target.blur();
});

const levels = () => sound.levels(+$("expr").value, +$("vol").value);
$("vol").oninput = $("expr").oninput = levels;
levels();
$("pedal").onclick = () => {
  pedal = !pedal;
  flush();
};
$("stop").onclick = panic;
const dialog = document.querySelector("dialog");
$("guide").onclick = () => {
  panic();
  dialog.showModal();
};
window.onblur = panic;
window.onkeydown = (e) => {
  if (e.key === "Escape") panic();
  if (
    e.repeat ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    dialog.open ||
    (e.target.tagName === "SELECT" && e.code === "Space")
  )
    return;
  const i = letters.indexOf(e.key.toUpperCase());
  if (i >= 0 && !keys[i].hidden) down(e.code, i, e.shiftKey ? 1 : 0.7);
  if (e.code === "Space" && e.target.tagName !== "BUTTON") {
    e.preventDefault();
    space = true;
    flush();
  }
};
window.onkeyup = (e) => {
  up(e.code);
  if (e.code === "Space") {
    space = false;
    flush();
  }
};
const board = $("keys");
function hit(e) {
  const key = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest("button"),
    i = keys.indexOf(key);
  if (i < 0) return up(e.pointerId);
  const r = key.getBoundingClientRect();
  down(e.pointerId, i, 0.34 + 0.66 * clamp((e.clientY - r.top) / r.height));
}
board.onpointerdown = (e) => {
  e.preventDefault();
  board.setPointerCapture(e.pointerId);
  hit(e);
};
board.onpointermove = (e) => {
  if (board.hasPointerCapture(e.pointerId)) hit(e);
};
board.onpointerup =
  board.onpointercancel =
  board.onlostpointercapture =
    (e) => up(e.pointerId);
draw($("waves"), () => (held.size ? $("expr").value / 100 : 0));
$("cam").addEventListener("click", () => sound.ctx.resume());
function motion(i, playing, hold, volume, attack) {
  if (!playing) blocked = false;
  keys.forEach((k, j) => k.classList.toggle("aim", i === j));
  if (volume !== undefined) {
    $("expr").value = 0.7 * $("expr").value + 0.3 * volume;
    levels();
  }
  if (handPedal !== hold) {
    handPedal = hold;
    flush();
  }
  if (!blocked && playing && !dialog.open && document.hasFocus())
    down("hand", i, attack);
  else up("hand");
}
function chord(notes) {
  if (!notes.length) blocked = false;
  const enabled = !blocked && !dialog.open && document.hasFocus();
  keys.forEach((key, i) => {
    const id = "finger-" + i;
    if (enabled && notes.includes(i)) down(id, i, 0.63);
    else up(id);
  });
}
$("mode").addEventListener("change", () => {
  tune();
  $("status").textContent = $("mode").value === "ten"
    ? "Open both palms, then curl a finger to play"
    : "Pinch thumb and index to play";
});
camera($, motion, () => {
  motion(-1, false, false);
  chord([]);
}, chord);
const record = $("record"),
  save = $("save");
if (!window.MediaRecorder) record.hidden = true;
record.onclick = () => {
  if (recorder?.state === "recording") {
    recorder.stop();
    record.disabled = true;
    return;
  }
  sound.ctx.resume();
  const chunks = [];
  try {
    recorder = new MediaRecorder(sound.capture.stream);
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = () => {
      const mime = recorder.mimeType;
      if (save.href) URL.revokeObjectURL(save.href);
      save.href = URL.createObjectURL(new Blob(chunks, { type: mime }));
      save.download =
        "Maestro." +
        (mime.includes("mp4") ? "m4a" : mime.includes("ogg") ? "ogg" : "webm");
      save.hidden = false;
      record.disabled = false;
      record.textContent = "●  Record";
    };
    recorder.start(1000);
    record.textContent = "■  Stop recording";
  } catch {
    record.textContent = "Recording unavailable";
    record.disabled = true;
  }
};
