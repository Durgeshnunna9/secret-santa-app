import { useEffect, useRef, useState } from 'react'
import {
  addBgmTracks,
  nextBgmTrack,
  prevBgmTrack,
  subscribeBgmState,
  toggleBgmPlayPause,
} from '../utils/santaAudio.js'

export default function WinterMusicBar({ floating = false }) {
  const [bgmState, setBgmState] = useState({
    tracks: [],
    currentIndex: 0,
    currentTrack: null,
    isPlaying: false,
  })
  const fileInputRef = useRef(null)

  useEffect(() => {
    return subscribeBgmState(setBgmState)
  }, [])

  function handleUploadSongs(e) {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    const uploadedTracks = files.map((file, idx) => ({
      id: `upload-${Date.now()}-${idx}`,
      title: file.name.replace(/\.[^/.]+$/, ''),
      url: URL.createObjectURL(file),
    }))

    addBgmTracks(uploadedTracks, true)
    e.target.value = ''
  }

  return (
    <div
      className={`winter-music-bar ${floating ? 'winter-music-bar--fixed' : ''}`}
      role="region"
      aria-label="Winter Songs Player"
    >
      <button
        type="button"
        className="lux-pill-btn"
        onClick={toggleBgmPlayPause}
        title={bgmState.isPlaying ? 'Pause song' : 'Play song'}
      >
        {bgmState.isPlaying ? '⏸ Pause' : '▶ Play'}
      </button>

      <button
        type="button"
        className="lux-pill-btn"
        onClick={prevBgmTrack}
        title="Previous song"
      >
        ⏮
      </button>

      <span className="winter-track-title" title={bgmState.currentTrack?.title}>
        ♪ {bgmState.currentTrack?.title || 'Winter Song'}
      </span>

      <button
        type="button"
        className="lux-pill-btn"
        onClick={nextBgmTrack}
        title="Next song"
      >
        ⏭
      </button>

      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        multiple
        style={{ display: 'none' }}
        onChange={handleUploadSongs}
      />
      <button
        type="button"
        className="lux-pill-btn"
        onClick={() => fileInputRef.current?.click()}
        title="Add your own songs"
      >
        + Songs
      </button>
    </div>
  )
}
