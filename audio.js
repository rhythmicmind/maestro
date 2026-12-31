import { banks, nearest } from "./music.mjs";
export const ctx = new AudioContext({ latencyHint: "interactive" });
const expression = ctx.createGain(),
  master = ctx.createGain(),
  filter = ctx.createBiquadFilter(),
  limit = ctx.createDynamicsCompressor();
export const capture = ctx.createMediaStreamDestination();
expression
  .connect(filter)
  .connect(master)
  .connect(limit)
  .connect(ctx.destination);
limit.connect(capture);
limit.threshold.value = -13;
filter.Q.value = -0.5;
export function levels(e, v) {
  expression.gain.setTargetAtTime(e / 100, ctx.currentTime, 0.025);
  filter.frequency.setTargetAtTime(1100 + e * 155, ctx.currentTime, 0.03);
  master.gain.setTargetAtTime(0.007 * v, ctx.currentTime, 0.02);
}
const buffers = new Map(),
  voices = new Map();
export async function load(name) {
  await Promise.all(
    banks[name].map(async (n) => {
      const id = name + "-" + n;
      if (buffers.has(id)) return;
      const res = await fetch("./samples/" + id + ".mp3");
      if (!res.ok) throw Error(id);
      const buf = await ctx.decodeAudioData(await res.arrayBuffer());
      // Blend the pre-loop audio into the last 200 ms of the loop.
      if (!["Piano", "Timpani"].includes(name)) {
        const data = buf.getChannelData(0),
          rate = buf.sampleRate,
          len = Math.floor(rate * 0.2);
        for (let i = 0; i < len; i++) {
          let t = i / len,
            k = rate * 5 - len + i;
          data[k] =
            data[k] * Math.cos((t * Math.PI) / 2) +
            data[rate * 2 - len + i] * Math.sin((t * Math.PI) / 2);
        }
      }
      buffers.set(id, buf);
    }),
  );
}
export function play(id, name, n, velocity) {
  release(id, true);
  if (voices.size >= 20) release(voices.keys().next().value, true);
  if (name === "Bansuri") return bamboo(id, n, velocity);
  const root = nearest(name, n),
    source = ctx.createBufferSource(),
    gain = ctx.createGain(),
    t = ctx.currentTime;
  source.buffer = buffers.get(name + "-" + root);
  source.playbackRate.value = 2 ** ((n - root) / 12);
  source.loop = !["Piano", "Timpani"].includes(name);
  source.loopStart = 2;
  source.loopEnd = 5;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(
    velocity,
    t + (name === "Flute" ? 0.009 : source.loop ? 0.045 : 0.004),
  );
  source.connect(gain).connect(expression);
  const voice = { source, gain, name };
  voices.set(id, voice);
  source.onended = () => {
    if (voices.get(id) === voice) voices.delete(id);
    source.disconnect();
    gain.disconnect();
  };
  // Skip the quiet lead-in without changing the loop points.
  const offset = {60:0.165,64:0.128,69:0.034,72:0.025,76:0.046,81:0.047};
  source.start(t, name === "Flute" ? offset[root] : 0);
}
export function release(id, force = false) {
  const v = voices.get(id);
  if (!v) return;
  const { gain, source, name } = v;
  if (!force && name === "Timpani") return;
  voices.delete(id);
  const t = ctx.currentTime;
  gain.gain.cancelScheduledValues(t);
  gain.gain.setTargetAtTime(0.00001, t, force ? 0.009 : 0.048);
  source.stop(t + (force ? 0.06 : 0.32));
}
export function silence() {
  for (const id of voices.keys()) release(id, true);
}

// A soft harmonic core, a filtered air jet and a small settling pitch bend.
let air, wave;
function bamboo(id, midi, velocity) {
  if (!air) {
    air = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = air.getChannelData(0);
    for (let i=0; i<data.length; i++) data[i] = Math.random()*2-1;
    wave = ctx.createPeriodicWave(new Float32Array(7),
      Float32Array.from([0,1,0.19,0.085,0.035,0.018,0.009]));
  }
  const t = ctx.currentTime, f = 440 * 2 ** ((midi-69)/12);
  const tone = ctx.createOscillator(), wind = ctx.createBufferSource();
  const gain = ctx.createGain(), breath = ctx.createGain(), band = ctx.createBiquadFilter();
  const vibrato = ctx.createOscillator(), depth = ctx.createGain();
  tone.setPeriodicWave(wave);
  tone.frequency.setValueAtTime(f*0.991,t);
  tone.frequency.linearRampToValueAtTime(f,t+0.045);
  vibrato.frequency.value = 4.9;
  depth.gain.setValueAtTime(0,t);
  depth.gain.linearRampToValueAtTime(7,t+0.42);
  vibrato.connect(depth).connect(tone.detune);
  wind.buffer = air;
  wind.loop = true;
  band.type = "bandpass";
  band.frequency.value = Math.min(6100, 1200+f*2);
  band.Q.value = 1.8;
  breath.gain.setValueAtTime(0.35,t);
  breath.gain.setTargetAtTime(0.10,t+0.009,0.035);
  wind.connect(band).connect(breath).connect(gain);
  tone.connect(gain).connect(expression);
  gain.gain.setValueAtTime(0,t);
  gain.gain.linearRampToValueAtTime(0.46*velocity,t+0.008);
  gain.gain.setTargetAtTime(0.36*velocity,t+0.009,0.055);
  const nodes = [tone, wind, vibrato];
  const source = { stop(end) { nodes.forEach(node => node.stop(end)); } };
  voices.set(id,{source,gain,name:"Bansuri"});
  tone.onended = () => [...nodes,depth,band,breath,gain].forEach(node=>node.disconnect());
  nodes.forEach(node=>node.start(t));
}
