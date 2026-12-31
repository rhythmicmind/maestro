import { fingerBoard } from "./fingers.mjs";
import { gesture, lane, clamp } from "./music.mjs";
const path =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304";
let tracker;
async function init() {
  const { FilesetResolver, HandLandmarker } = await import(
    path + "/vision_bundle.mjs"
  );
  return HandLandmarker.createFromOptions(
    await FilesetResolver.forVisionTasks(path + "/wasm"),
    {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
      },
      runningMode: "VIDEO",
      numHands: 2,
    },
  );
}
export function camera($, update, reset, chord) {
  const board = fingerBoard();
  const button = $("cam"),
    video = document.querySelector("video"),
    canvas = $("hands"),
    c = canvas.getContext("2d");
  let session = 0,
    stream,
    active = false,
    last = -1,
    previous = -1,
    x = null,
    right = false,
    left = false,
    seen = 0,
    seenLeft = 0;
  function clear() {
    board.reset();
    right = left = false;
    previous = -1;
    x = null;
    reset();
  }
  function stop(msg = "Camera off") {
    session++;
    active = false;
    clear();
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    video.srcObject = null;
    video.classList.remove("on");
    canvas.width = 1;
    $("waves").hidden = $("title").hidden = false;
    $("live").hidden = true;
    button.textContent = "Enable camera";
    $("status").textContent = msg;
  }
  $("mode").addEventListener("change", clear);
  $("swap").onchange = clear;
  button.onclick = async () => {
    if (active) return stop();
    const id = ++session;
    active = true;
    button.textContent = "Cancel camera";
    $("status").textContent = "Allow camera access…";
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user",
        },
        audio: false,
      });
      if (session !== id) return media.getTracks().forEach((t) => t.stop());
      stream = media;
      video.srcObject = stream;
      stream.getVideoTracks()[0].onended = () => {
        if (id === session) stop();
      };
      $("status").textContent = "Loading hand tracking…";
      await video.play();
      tracker ??= await init();
      if (session !== id) return;
      video.classList.add("on");
      $("waves").hidden = $("title").hidden = true;
      $("live").hidden = false;
      button.textContent = "Stop camera";
      const pixels = document.createElement("canvas");
      pixels.width = video.videoWidth;
      pixels.height = video.videoHeight;
      const context = pixels.getContext("2d", { willReadFrequently: true });
      let frameTime = -1;
      function frame(t) {
        if (id !== session) return;
        try {
          if (
            t - last >= 33 &&
            video.readyState >= 2 &&
            frameTime !== video.currentTime
          ) {
            last = t;
            frameTime = video.currentTime;
            context.drawImage(video, 0, 0);
            const result = tracker.detectForVideo(
              context.getImageData(0, 0, pixels.width, pixels.height),
              t,
            );
            const W = (canvas.width = canvas.clientWidth),
              H = (canvas.height = canvas.clientHeight);
            const a = video.videoWidth / video.videoHeight,
              w = Math.min(W, H * a),
              h = w / a;
            const X = (u) => (W - w) / 2 + u * w,
              Y = (v) => (H - h) / 2 + v * h;
            const guides = $("overlay").checked;
            if ($("mode").value === "ten") {
              const {marks, notes} = board.read(result.landmarks, a, t, $("swap").checked);
              chord(notes);
              if (guides) {
                c.fillStyle = "#ffffff55";
                c.fillRect(X(0.5), Y(0.15), 1, h * 0.7);
                c.font = "bold 12px system-ui";
                c.textAlign = "center";
                for (const {point, key, active, armed} of marks) {
                  const px = X(1-point.x), py = Y(point.y);
                  c.fillStyle = active ? "#ffda94" : armed ? "#72e6d7" : "#aaaaaa";
                  c.beginPath();
                  c.arc(px, py, 9, 0, Math.PI*2);
                  c.fill();
                  c.fillStyle = "#121417";
                  c.fillText($("keys").children[key].querySelector("kbd").textContent, px, py+4);
                }
              }
              $("status").textContent = notes.length ? notes.length + " held · straighten to release"
                : marks.length ? "Curl to play · fold thumbs inward" : "Show open palms on opposite sides";
            } else {
              if (guides) {
                c.strokeStyle = "#ffffff40";
                for (let i = 0; i <= 8; i++) {
                  const px = X(0.15 + (i * 0.7) / 8);
                  c.beginPath();
                  c.moveTo(px, Y(0.17));
                  c.lineTo(px, Y(0.85));
                  c.stroke();
                }
              }
              let volume, attack;
              result.landmarks.forEach((p, i) => {
                const melody =
                  (result.handedness[i][0].categoryName === "Right") !==
                  $("swap").checked;
                if (melody) {
                  seen = t;
                  attack = 0.35 + 0.65 * clamp((p[8].y - 0.15) / 0.7);
                  right = gesture(p, a, right);
                  x = x === null ? 1 - p[8].x : 0.4 * x + 0.6 * (1 - p[8].x);
                  previous = lane(x, previous);
                } else {
                  seenLeft = t;
                  left = gesture(p, a, left);
                  volume = 100 * clamp((0.9 - p[9].y) / 0.75);
                }
                if (guides) {
                  c.fillStyle = melody ? "#ffe1a4" : "#72e6d7";
                  for (const [j, q] of p.entries()) {
                    c.beginPath();
                    c.arc(X(1 - q.x), Y(q.y), j === 8 ? 7 : 2.5, 0, 7);
                    c.fill();
                  }
                }
              });
              if (t - seen > 125) {
                right = false;
                previous = -1;
                x = null;
              }
              if (t - seenLeft > 150) left = false;
              update(previous, right, left, volume, attack);
              $("status").textContent =
                previous < 0
                  ? "Show your right palm"
                  : right
                    ? "Playing · open to release"
                    : "Pinch to play";
            }
          }
          if (t - last > 300) clear();
          requestAnimationFrame(frame);
        } catch (e) {
          console.error(e);
          stop("Tracking stopped. Try enabling the camera again.");
        }
      }
      requestAnimationFrame(frame);
    } catch (e) {
      if (id === session)
        stop(
          e.name === "NotAllowedError"
            ? "Camera permission denied. Keys still work."
            : "Camera or model unavailable. Check camera access and network.",
        );
    }
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && active) stop();
  });
  window.addEventListener("pagehide", () => {
    if (active) stop();
  });
}
