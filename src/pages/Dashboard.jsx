import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'

function Dashboard() {
  const navigate = useNavigate()
  const [rooms, setRooms] = useState([])
  const [userName, setUserName] = useState('')
  const [loadingRooms, setLoadingRooms] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    async function loadDashboard() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) return

      const displayName =
        user.user_metadata?.full_name || user.email
      setUserName(displayName)

      // Fetch rooms where this user is a member (with their per-room role)
      const { data, error } = await supabase
        .from('room_participants')
        .select(`
          role,
          rooms (
            id,
            room_name,
            room_code,
            gift_budget,
            registration_status
          )
        `)
        .eq('user_id', user.id)
        .order('joined_at', { ascending: false })

      if (error) {
        setErrorMessage(error.message)
      } else if (data) {
        const formattedRooms = data
          .filter((entry) => entry.rooms)
          .map((entry) => ({
            id: entry.rooms.id,
            name: entry.rooms.room_name,
            code: entry.rooms.room_code,
            budget: entry.rooms.gift_budget,
            status: entry.rooms.registration_status,
            role: entry.role,
          }))
        setRooms(formattedRooms)
      }

      setLoadingRooms(false)
    }

    loadDashboard()
  }, [])

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/login')
  }

  return (
    <main className="dashboard-page page-dashboard">
      <header className="dashboard-header">
        <div>
          <h1>
            {userName ? `Welcome, ${userName}!` : 'Your Secret Santa Rooms'}
          </h1>
          <p>Manage rooms you host or jump into an exchange you joined.</p>
        </div>

        <div className="dashboard-actions">
          <Link to="/create-room" className="btn-primary">
            Create a Room
          </Link>
          <Link to="/join-room" className="btn-secondary">
            Join a Room
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="login-button"
          >
            Logout
          </button>
        </div>
      </header>

      {errorMessage && (
        <p className="form-error" role="alert">
          {errorMessage}
        </p>
      )}

      {loadingRooms ? (
        <p>Loading your Secret Santa rooms...</p>
      ) : rooms.length === 0 ? (
        <section className="dashboard-empty">
          <p>You aren&apos;t in any Secret Santa rooms yet.</p>
          <Link to="/create-room" className="btn-primary">
            Create your first room
          </Link>
        </section>
      ) : (
        <section className="rooms-list" aria-label="Your rooms">
          {rooms.map((room) => (
            <article key={room.id} className="room-card">
              <h2>{room.name}</h2>
              <p>
                <strong>Room Code:</strong> {room.code}
              </p>
              <p>
                <strong>Role:</strong>{' '}
                {room.role === 'admin' ? 'Admin' : 'Participant'}
              </p>
              {room.budget && (
                <p>
                  <strong>Budget:</strong> {room.budget}
                </p>
              )}
              <p>
                <strong>Status:</strong>{' '}
                {room.status === 'open'
                  ? 'Registration Open'
                  : 'Registration Closed'}
              </p>
              <Link to={`/room/${room.id}`} className="btn-primary" style={{ marginTop: '0.75rem' }}>  Open Room</Link>
            </article>
            
          ))}
        </section>
      )}
    </main>
  )
}

export default Dashboard