/** Two short high notes mean go on. A long low one means stop and look. */
const NOTES = { CONFIRMED: [[880, 0], [1320, 0.08]], REPEATED: [[660, 0]], EXTRA: [[196, 0], [196, 0.2]], FAILED: [[196, 0], [147, 0.2]] } as const;

let audio: AudioContext | undefined;

export function play(result: keyof typeof NOTES) {
  audio ??= new AudioContext();
  const long = result === 'EXTRA' || result === 'FAILED';
  for (const [pitch, delay] of NOTES[result]) {
    const note = audio.createOscillator();
    const volume = audio.createGain();
    const start = audio.currentTime + delay;
    const end = start + (long ? 0.18 : 0.07);
    note.type = long ? 'square' : 'sine';
    note.frequency.value = pitch;
    volume.gain.setValueAtTime(long ? 0.08 : 0.2, start);
    volume.gain.exponentialRampToValueAtTime(0.001, end);
    note.connect(volume).connect(audio.destination);
    note.start(start);
    note.stop(end);
  }
}
