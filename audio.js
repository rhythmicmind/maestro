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
    t + (source.loop ? 0.045 : 0.004),
  );
  source.connect(gain).connect(expression);
  const voice = { source, gain, name };
  voices.set(id, voice);
  source.onended = () => {
    if (voices.get(id) === voice) voices.delete(id);
    source.disconnect();
    gain.disconnect();
  };
  source.start();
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
