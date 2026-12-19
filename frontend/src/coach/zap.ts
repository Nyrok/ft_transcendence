let audio: AudioContext | undefined

// A falling saw wave: the browser makes the sound, there is no file to load.
export function zap() {
  audio ??= new AudioContext()
  const now = audio.currentTime
  const tone = audio.createOscillator()
  const volume = audio.createGain()
  tone.type = 'sawtooth'
  tone.frequency.setValueAtTime(2200, now)
  tone.frequency.exponentialRampToValueAtTime(140, now + 0.22)
  volume.gain.setValueAtTime(0.16, now)
  volume.gain.exponentialRampToValueAtTime(0.001, now + 0.26)
  tone.connect(volume).connect(audio.destination)
  tone.start(now)
  tone.stop(now + 0.27)
}
