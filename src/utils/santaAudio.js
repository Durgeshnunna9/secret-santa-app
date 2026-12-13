const DEFAULT_SANTA_URL = '/sounds/ho-ho-ho.mp3'

export const DEFAULT_WINTER_TRACKS = [
  { id: 'winter-1', title: 'Winter Bells', url: '/sounds/song-1.mp3' },
  { id: 'winter-2', title: 'Fireside Carol', url: '/sounds/song-2.mp3' },
  { id: 'winter-3', title: 'Snowfall Waltz', url: '/sounds/song-3.mp3' },
  { id: 'winter-4', title: 'Winter Bells', url: '/sounds/song-4.mp3' },
  { id: 'winter-5', title: 'Fireside Carol', url: '/sounds/song-5.mp3' },
  { id: 'winter-6', title: 'Snowfall Waltz', url: '/sounds/song-6.mp3' },
  { id: 'winter-7', title: 'Winter Bells', url: '/sounds/song-7.mp3' },
  { id: 'winter-8', title: 'Fireside Carol', url: '/sounds/song-8.mp3' },
]

let audioCtx = null
let customSantaUrl = null
let bgmAudio = null
let tracks = [...DEFAULT_WINTER_TRACKS]
let currentTrackIndex = 0
let isBgmPlaying = false
const bgmListeners = new Set()

function notifyBgmListeners() {
  const snapshot = {
    tracks,
    currentIndex: currentTrackIndex,
    currentTrack: tracks[currentTrackIndex] || null,
    isPlaying: isBgmPlaying,
  }
  bgmListeners.forEach((fn) => fn(snapshot))
}

export function subscribeBgmState(listener) {
  bgmListeners.add(listener)
  listener({
    tracks,
    currentIndex: currentTrackIndex,
    currentTrack: tracks[currentTrackIndex] || null,
    isPlaying: isBgmPlaying,
  })
  return () => {
    bgmListeners.delete(listener)
  }
}

function getBgmAudio() {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null
  if (!bgmAudio) {
    bgmAudio = new Audio()
    bgmAudio.preload = 'auto'
    bgmAudio.volume = 0.32

    bgmAudio.addEventListener('ended', () => {
      if (tracks.length > 0) {
        currentTrackIndex = (currentTrackIndex + 1) % tracks.length
        loadAndPlayTrack(currentTrackIndex, true)
      }
    })

    bgmAudio.addEventListener('play', () => {
      isBgmPlaying = true
      notifyBgmListeners()
    })

    bgmAudio.addEventListener('pause', () => {
      isBgmPlaying = false
      notifyBgmListeners()
    })
  }
  return bgmAudio
}

function loadAndPlayTrack(index, shouldPlay) {
  const audio = getBgmAudio()
  const track = tracks[index]
  if (!audio || !track) return

  currentTrackIndex = index
  if (audio.src !== new URL(track.url, window.location.origin).href) {
    audio.src = track.url
  }

  if (shouldPlay) {
    audio.play().catch(() => {
      isBgmPlaying = false
      notifyBgmListeners()
    })
  }
  notifyBgmListeners()
}

export function setBgmPlaylist(newTracks, startIndex = 0, autoPlay = false) {
  if (!Array.isArray(newTracks) || newTracks.length === 0) return
  tracks = newTracks
  currentTrackIndex = Math.max(0, Math.min(startIndex, tracks.length - 1))
  loadAndPlayTrack(currentTrackIndex, autoPlay)
}

export function addBgmTracks(extraTracks, autoPlayNew = true) {
  if (!Array.isArray(extraTracks) || extraTracks.length === 0) return
  const startAt = tracks.length
  tracks = [...tracks, ...extraTracks]
  loadAndPlayTrack(startAt, autoPlayNew)
}

export function selectBgmTrack(index, autoPlay = true) {
  if (tracks.length === 0) return
  const wrapped = ((index % tracks.length) + tracks.length) % tracks.length
  loadAndPlayTrack(wrapped, autoPlay)
}

export function nextBgmTrack() {
  selectBgmTrack(currentTrackIndex + 1, isBgmPlaying || true)
}

export function prevBgmTrack() {
  selectBgmTrack(currentTrackIndex - 1, isBgmPlaying || true)
}

export function toggleBgmPlayPause() {
  const audio = getBgmAudio()
  if (!audio || tracks.length === 0) return

  if (!audio.src) {
    loadAndPlayTrack(currentTrackIndex, true)
    return
  }

  if (audio.paused) {
    audio.play().catch(() => {})
  } else {
    audio.pause()
  }
}

function duckBgmTemporarily(durationMs = 2600) {
  const audio = getBgmAudio()
  if (!audio || audio.paused) return
  const prevVol = audio.volume
  audio.volume = Math.min(prevVol, 0.1)
  window.setTimeout(() => {
    if (bgmAudio) bgmAudio.volume = prevVol
  }, durationMs)
}

function getAudioContext() {
  if (typeof window === 'undefined') return null
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) return null

  if (!audioCtx) {
    audioCtx = new AudioContextClass()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

export function setCustomHoHoHoFile(file) {
  if (!file) return null
  if (customSantaUrl) {
    URL.revokeObjectURL(customSantaUrl)
  }
  customSantaUrl = URL.createObjectURL(file)
  return customSantaUrl
}

/**
 * Plays a gentle rolling/ratchet sound + ascending bell shimmer (jingle)
 * while the wish gumball dispenses.
 */
export function playDispenseRollSound(muted = false) {
  if (muted) return
  const ctx = getAudioContext()
  if (!ctx) return

  duckBgmTemporarily(2200)
  const now = ctx.currentTime

  // Soft mechanical roll clicks (8 quick taps over ~0.9s)
  for (let i = 0; i < 8; i += 1) {
    const start = now + i * 0.11
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'triangle'
    osc.frequency.setValueAtTime(240 + i * 28, start)
    osc.frequency.exponentialRampToValueAtTime(140, start + 0.06)

    gain.gain.setValueAtTime(0.001, start)
    gain.gain.linearRampToValueAtTime(0.06, start + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.065)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start(start)
    osc.stop(start + 0.07)
  }

  // Subtle chime arpeggio as it exits the chute
  const chimeNotes = [523.25, 659.25, 783.99, 1046.5] // C5, E5, G5, C6
  chimeNotes.forEach((freq, idx) => {
    const t = now + 0.55 + idx * 0.12
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, t)

    gain.gain.setValueAtTime(0.001, t)
    gain.gain.linearRampToValueAtTime(0.055, t + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.45)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start(t)
    osc.stop(t + 0.48)
  })
}

/**
 * Plays your custom uploaded Santa sound or /sounds/santa-hohoho.mp3
 * right when the ball finishes rolling.
 */
export function playHoHoHoSound(muted = false) {
  if (muted || typeof Audio === 'undefined') return
  duckBgmTemporarily(2500)

  const url = customSantaUrl || DEFAULT_SANTA_URL
  const santaAudio = new Audio(url)
  santaAudio.volume = 1.0
  santaAudio.play().catch(() => {})
}