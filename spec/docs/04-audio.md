# Audio

Everything is Web Audio, made in the browser. No samples to license, no network requests.

## 1. Sound notation in `lessons.json`

Tokens separated by spaces, played one after another. The default tempo is 96 BPM.

| Token | Meaning |
| --- | --- |
| `E3` | One note for one beat |
| `E3:.5` | The same for half a beat. The number after the colon is beats. |
| `C4+E4+G4:2` | Notes together for two beats |
| `r:1` | Silence |
| `X` `x` `g` | Unpitched hits: accented, normal, soft |

Octaves are scientific (C4 is middle C, A4 is 440 Hz) and give the sounding pitch. Staff notation for guitar is written an octave higher. Follow the spelling: `Eb4` and `D#4` sound the same but are drawn differently.

`hear.click: true` adds a click on every beat, for the lessons that ask about beats.

Rhythm patterns use one character per step (see `rhythms.json`). In `tunes.json`, notes are scale degrees and beats.

## 2. Engine

- **Unlock:** create or resume the `AudioContext` on the first press. Every play button must work as the first press.
- **Scheduling:** a timer every 25 ms schedules everything due in the next 100 ms at exact `currentTime` values. Never start notes from timers directly.
- **Pure rendering:** `renderNote(sound, hz, seconds, sampleRate, seed)` returns a `Float32Array` and runs in Node. Notes are cached as buffers.
- **Output:** a limiter at the end, equal loudness between sounds (match by RMS within 1 dB), 5 ms fades on every start and stop.
- **Stop:** one function silences everything within 20 ms. Leaving a screen calls it.
- **Bookkeeping:** the engine sets `lastPitchedAt` whenever it plays a pitched sound. Clicks and noise don't count.

## 3. Sounds

| Sound | How | Used for |
| --- | --- | --- |
| Keys | 8 partials, slightly stretched, faster decay for the high ones, short noise hammer | Default for ear drills |
| Clean guitar | Plucked-string model with a fractional delay so it stays in tune | Drills, lessons |
| Driven guitar | Plucked strings mixed first, then soft clipping and a cabinet-style low-pass around 5 kHz | Riffs, power chords |
| Bass | Plucked string, darker | Bass lines |
| Organ | 5 steady partials | Sustained chords |
| Pad | Two detuned saws, low-passed, slow attack | Drones |
| Flute-like | Sine with a weak second partial and light noise | Reference pitch variety |
| Drums | Kick (pitch-dropping sine), snare (noise and tone), hats (high-passed noise), click | Rhythm, practice songs |

Mix the strings before clipping. Clipping each note alone loses the interaction that makes a power chord sound like one.

Ear drills rotate the sounds. Reference pitch drills must change the sound on every question.

## 4. Listening to the mic

- Ask for the mic only when a drill needs it, with one sentence on why. Use `echoCancellation: false, noiseSuppression: false, autoGainControl: false`: all three damage pitch and onset detection. An audio interface with a guitar plugged in is a normal input, so let the person pick the device.
- Use the context's own sample rate. Read 4096 samples at a time from an `AnalyserNode`, about 30 times a second.
- **Detector:** YIN or the McLeod method, written by hand as `detectPitch(samples, rate) -> { hz, clarity }`. Range 70 to 1400 Hz. Ignore frames under -50 dBFS or with clarity under 0.9. Take the median of 5 frames, and treat a sudden octave jump as an error until it lasts 100 ms.
- **Speakers leak.** Without headphones the mic hears the app. If headphones are off in settings, stop all playback 150 ms before listening. Drones then alternate with listening instead of running under it.
- **Onsets:** energy rise over a short moving average, at least 60 ms apart.
- Stop the tracks when leaving the drill, so the browser's recording light goes out.

## 5. Latency

Bluetooth can add well over 100 ms, which would ruin rhythm scoring.

1. Calibration: 16 clicks at 100 BPM; the person taps along. Drop the first 4, take the median offset, and store it with the output device's name if known.
2. Convert taps to audio time using `getOutputTimestamp()` where available, otherwise `currentTime` minus `outputLatency`.
3. If offsets vary by more than 40 ms (interquartile range), say the result is unreliable and suggest wired headphones.

## 6. Own audio files in the Song lab

- `<input type="file" accept="audio/*">`, then an object URL on an `<audio>` element. Set `preservesPitch = true` and change `playbackRate` for slow-down.
- Draw the waveform from `file.arrayBuffer()` and `decodeAudioData`. Refuse files over 15 minutes, since decoding holds the whole song in memory.
- Revoke the URL when done. Never store the audio.

## 7. Tests

- Every sound, every third half step from E2 to E6: rendered pitch within 5 cents of the target, measured on the sustained part.
- Test the detector first on plain sine and sawtooth waves made in the test itself, so the renderer and the detector can't share a mistake.
- The detector finds E2 on the bass sound without an octave error, and ignores noise and silence.
- Rendered loudness within 1 dB between sounds.
- The event list for `w30-2` has the first hits together and the layers at 0, 1, 2 against 0, 1.5 beats.
