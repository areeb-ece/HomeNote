// Samples to a 16-bit PCM WAV file.

/** @param {Float32Array[]} channels all the same length, values from -1 to 1 (others are clipped) */
export function encodeWav(channels, sampleRate) {
  const count = channels.length;
  if (!count || channels.some((c) => c.length !== channels[0].length)) throw new RangeError("channels must be of one length");
  const frames = channels[0].length, block = 2 * count, size = frames * block;
  const buffer = new ArrayBuffer(44 + size), view = new DataView(buffer);
  const text = (at, s) => { for (let i = 0; i < s.length; i++) view.setUint8(at + i, s.charCodeAt(i)); };
  text(0, "RIFF"); view.setUint32(4, 36 + size, true); text(8, "WAVE");
  text(12, "fmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, count, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * block, true);
  view.setUint16(32, block, true); view.setUint16(34, 16, true);
  text(36, "data"); view.setUint32(40, size, true);
  let at = 44;
  for (let i = 0; i < frames; i++) for (let c = 0; c < count; c++, at += 2) {
    const v = Math.max(-1, Math.min(1, channels[c][i] || 0));
    view.setInt16(at, Math.round(v * 32767), true);
  }
  return buffer;
}
