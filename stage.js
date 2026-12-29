export function draw(canvas, energy) {
  const c = canvas.getContext("2d"),
    reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let last = -100,
    power = 0;
  function frame(ms) {
    requestAnimationFrame(frame);
    if (canvas.hidden || ms - last < (reduce ? 180 : 32)) return;
    last = ms;
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      r = Math.min(devicePixelRatio, 2);
    if (
      canvas.width !== Math.round(w * r) ||
      canvas.height !== Math.round(h * r)
    ) {
      canvas.width = w * r;
      canvas.height = h * r;
      c.setTransform(r, 0, 0, r, 0, 0);
    }
    c.clearRect(0, 0, w, h);
    power += (energy() - power) * 0.18;
    const time = reduce ? 0 : ms * 0.00045;
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 64; i++) {
      const f = i / 63;
      c.beginPath();
      for (let x = 0; x <= w + 4; x += 4) {
        const u = x / w,
          z = Math.exp(-(((u - 0.69) / 0.25) ** 2));
        const y =
          h *
          (0.665 +
            (0.055 + z * (0.19 + power * 0.11)) *
              Math.sin(10 * u + time + f * 2.8) +
            0.065 * Math.cos(16 * u - time * 0.7 + f * 5) +
            0.05 * f);
        c.lineTo(x, y);
      }
      c.strokeStyle = i < 30 ? "rgba(61,173,157,.23)" : "rgba(238,166,78,.28)";
      c.lineWidth = i % 13 === 0 ? 1.6 : 0.65;
      c.stroke();
    }
    for (let i = 1; i < 220; i++) {
      c.fillStyle =
        "rgba(255,202,127," + (0.29 + 0.25 * Math.cos(i + time)) + ")";
      c.beginPath();
      c.arc(
        ((i * 0.618) % 1) * w,
        (0.54 + 0.29 * Math.sin(i * 71) + 0.045 * Math.sin(time + i)) * h,
        (i % 4) * 0.43,
        0,
        7,
      );
      c.fill();
    }
  }
  requestAnimationFrame(frame);
}
