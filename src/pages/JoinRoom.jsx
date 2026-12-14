import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import BackToDashboard from '../components/BackToDashboard'

function JoinRoom() {
  const navigate = useNavigate()
  const [roomCode, setRoomCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setErrorMessage('')
    setLoading(true)

    const { error } = await supabase.rpc('join_room_by_code', {
      target_room_code: roomCode,
    })

    setLoading(false)

    if (error) {
      setErrorMessage(error.message)
      return
    }

    navigate('/dashboard')
  }

  return (
    <div className="app page-join-room">
      <main className="auth-container">

        <div className="auth-card">
          <BackToDashboard />
          <h1 style={{marginTop:"30px"}}>Join a Secret Santa Room</h1>
          <p className="description">
            Enter the room code shared by your organizer to step inside.
          </p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="roomCode">Room Code</label>
            <input
              id="roomCode"
              type="text"
              placeholder="e.g., SANTA-8K4P2X"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              required
            />

            {errorMessage && (
              <p className="form-error" role="alert">
                {errorMessage}
              </p>
            )}

            <button type="submit" className="primary-button" disabled={loading}>
              {loading ? 'Joining Room...' : 'Join Room'}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}

export default JoinRoom