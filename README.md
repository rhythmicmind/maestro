# Maestro

A browser instrument for playing sampled piano, violin, cello, concert flute and timpani plus a synthesized bansuri with a webcam, touch screen, mouse or computer keyboard.

## Play

Select an instrument and press **A S D F G H J K**. The keys follow the chosen scale. Chromatic mode covers eight consecutive semitones in Solo pinch and ten in 10 fingers. Hold Shift for a stronger attack, Space for sustain or Escape to clear notes. Use the sustain button on touch screens. Drag across keys to change pitch. Lower strikes produce a stronger attack.

**10 fingers** assigns one key to each finger. Select it under Play, enable the camera and open both palms with fingers pointing up. Keep one palm on each side of the mirrored preview. Curl a finger towards the palm to sound its key and straighten to release. Fold thumbs towards the little finger. Each finger must be seen open before it can play. Use the sliders and sustain button in this mode. Chords are supported on all instruments, including an ensemble effect on bansuri.

| Hand | Little | Ring | Middle | Index | Thumb |
| --- | --- | --- | --- | --- | --- |
| Left | A | S | D | F | G |
| Right | ; | L | K | J | H |

Camera tracking estimates finger bends from a 2D image. Overlap, crossed hands and a closed fist can confuse the tracker. Start with a two-note chord. Press Escape to silence and reopen both hands to begin again.

**Bansuri** uses a synthesized harmonic tone, filtered breath noise and delayed vibrato. The attack ramp is 8 ms. This is a synthesis setting, not a measurement of camera-to-speaker latency. Concert flute uses individual offsets to skip the quiet lead-in on each recording.

**Solo pinch** is the default. The camera is optional. Enable it and allow access. Face the camera in even light with the palm visible, then try the following.

1. Move your right index finger across the guides. The outlined key shows the selected note.
2. Touch index finger to thumb to play. Pinch lower in the frame to strike harder. Move sideways while pinched to retrigger adjacent notes. Open to release.
3. Raise your left palm to increase expression and brightness. Pinch that hand for sustain. Without a second hand, use the controls below the video.
4. Use **Swap hands** for reversed tracking or left-handed playing. Gold markers control notes and teal markers control expression.

Try a slow swell on flute. Start with your left hand low, hold a right pinch in one lane and gradually raise the left hand. Piano and timpani decay naturally. Violin, flute and cello can hold a note through a crossfaded sample loop.

**Record** captures the instrument mix only. Stop and select **Save audio** to keep the take. Format depends on browser support. Recording stays in memory, so keep takes short and save before leaving or replacing a take.

## Run locally

From the folder containing index.html, run `python -m http.server 8000` (Windows also supports `py -m http.server 8000`). Open http://localhost:8000 in a current desktop browser. Use a server because ES modules and audio files load over HTTP. There is no build step, API key or model server.

## Publish on GitHub Pages

1. Create an empty public GitHub repository named **maestro**. Upload the extracted files and folders together. Check that index.html is at the repository root and samples/ contains the MP3 files.
2. Commit to main. Under **Settings → Pages → Build and deployment**, select **Deploy from a branch**, then **main** and **/(root)**. Save.
3. When the Pages deployment finishes, open the HTTPS link from Settings → Pages. For rhythmicmind/maestro the default URL is https://rhythmicmind.github.io/maestro/ unless a custom domain is configured.
4. Test in a private window before linking from a portfolio. Open the site directly for camera access. A cross-origin iframe needs explicit camera permission from its parent.

To publish with Git instead of web upload, run these commands from the extracted folder after creating an empty repository. Substitute the account name.

```sh
git init -b main
git add .
git commit -m "Build Maestro solo studio"
git remote add origin https://github.com/USERNAME/maestro.git
git push -u origin main
```

## Design and limits

- app.js connects keyboard, multitouch pointers and gestures to the same voice controls. Each instrument loads on first selection. Decoded buffers are reused in this tab.
- audio.js uses Web Audio, nearest-sample transposition, attack envelopes, expression filtering, a 20-voice limit and dynamics compression. The sample set has one dynamic layer. Extreme octaves stretch timbre. Timpani tuning is approximate. Changing instruments clears the old voices.
- camera.js starts MediaPipe Hand Landmarker only on request. It requests a 640 × 480 feed, limits inference to roughly 30 fps, skips duplicate frames and releases missing hands after a short grace period. Inference runs on the main thread and can slow down on older devices. Use wired headphones to reduce monitoring delay.
- music.mjs holds tuning, lane hysteresis and palm-relative pinch thresholds. stage.js draws the responsive ribbons. The ribbons indicate activity, not a measured waveform.
- Camera frames stay in the browser. Enabling tracking requests the pinned Tasks Vision runtime from jsDelivr and the hand model from Google Storage. These services receive ordinary download requests. Blocked downloads disable gestures. Keyboard, touch and pointer controls use only this site's files. Switching tabs shuts down the camera.
- This release plays one instrument at a time. It does not identify mimed instruments or generate accompaniment. The player selects the instrument. No LLM is required.

## Tests

Run `node --test tests/*.mjs` with Node 20+ to check scale mapping, sample coverage, pitch boundaries and pinch hysteresis. For browser testing follow [the checklist](TESTING.md).

## Credits

All 35 isolated notes are adapted from [Versilian Studios Chamber Orchestra 2 Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/52ceb8232052f43e60090dbdccc6eff7d0252ac2) under [CC0](samples/CC0.txt). See [source filenames](samples/sources.txt). Samples were downmixed, trimmed, normalized, faded and compressed to mono MP3. Cello uses the cello section. The violin uses solo arco vibrato.

Hand tracking uses [Google MediaPipe](https://github.com/google-ai-edge/mediapipe) Tasks Vision 0.10.22-rc.20250304 and Hand Landmarker float16 v1, downloaded at runtime.
