import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'

import './App.css'
import './styles/winter-theme.css'
import SnowfallOverlay from './components/SnowfallOverlay'
import WinterMusicBar from './components/WinterMusicBar'
import CreateRoom from './pages/CreateRoom'
import JoinRoom from './pages/JoinRoom'
import Register from './pages/Register'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import ProtectedRoute from './components/ProtectedRoute'
import RoomDetail from './pages/RoomDetail'
import EmailConfirmed from './pages/EmailConfirmed'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import TwinkleLights from './components/TwinkleLights'

function Home() {
  return (
    <div className="app home-landing-page">
      <TwinkleLights count={18} />

      <nav className="navbar">
        <h2 className="logo">🎅 Secret Santa</h2>

        <Link to="/login">
          <button type="button" className="login-button">
            Login
          </button>
        </Link>
      </nav>

      <main className="hero-section">
        <div className="hero-landing-grid">
          <div className="hero-copy-col">
            <p className="eyebrow">THE MAGIC OF GIVING</p>

            <h1>
              Make someone&apos;s Christmas
              <span> a little more magical.</span>
            </h1>

            <p className="description">
              Create your Secret Santa room, invite your favourite people, and let
              the mystery of gifting begin.
            </p>

            <div className="hero-buttons">
              <Link to="/create-room" className="primary-button">
                Create a Room
              </Link>
              <Link to="/join-room" className="secondary-button">
                Join a Room
              </Link>
            </div>

            <p className="footer-note">
              One room. Many surprises. Endless memories.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}

function AppShell({ children }) {
  return (
    <div className="app">
      <SnowfallOverlay count={65} />
      <TwinkleLights count={20} />
      {children}
      <WinterMusicBar floating />
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
          <Route path="/email-confirmed" element={<EmailConfirmed />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* Protected Routes (Require Login) */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/create-room"
            element={
              <ProtectedRoute>
                <CreateRoom />
              </ProtectedRoute>
            }
          />
          <Route
            path="/join-room"
            element={
              <ProtectedRoute>
                <JoinRoom />
              </ProtectedRoute>
            }
          />
          <Route
            path="/room/:roomId"
            element={
              <ProtectedRoute>
                <RoomDetail />
              </ProtectedRoute>
            }
          />
        </Routes>
      </AppShell>
    </BrowserRouter>
  )
}

export default App