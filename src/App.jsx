import { BrowserRouter,Routes, Route, Link } from "react-router-dom"

import './App.css'
import CreateRoom from './pages/CreateRoom'
import JoinRoom from './pages/JoinRoom'
import Register from "./pages/Register"
import Login from "./pages/Login"
import Dashboard from "./pages/Dashboard"
import ProtectedRoute from "./components/ProtectedRoute"
import RoomDetail from "./pages/RoomDetail"
import EmailConfirmed from "./pages/EmailConfirmed"
import ForgotPassword from "./pages/ForgotPassword"
import ResetPassword from "./pages/ResetPassword"

function Home() {
  return (
    <div className="app">

      {/* Navigation */}
      <nav className="navbar">
        <h2 className="logo">🎅 Secret Santa</h2>

        <button className="login-button">
          Login
        </button>
      </nav>

      {/* Hero Section */}
      <main className="hero-section">

        <p className="eyebrow">
          THE MAGIC OF GIVING
        </p>

        <h1>
          Make someone's Christmas
          <span> a little more magical.</span>
        </h1>

        <p className="description">
          Create your Secret Santa room, invite your favourite
          people, and let the mystery of gifting begin.
        </p>

        <div className="hero-buttons">
          <Link to="/register">
            <button className="primary-button">
              Create a Room
            </button>
          </Link>

          <Link to="/register">
            <button className="secondary-button">
              Join a Room
            </button>
          </Link>
        </div>

        <p className="footer-note">
          One room. Many surprises. Endless memories.
        </p>

      </main>

    </div>
  )
}

function App(){
  return(
    <BrowserRouter>
      <Routes>
        {/* Public Routes*/}
        <Route path="/" element={<Home />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/email-confirmed" element={<EmailConfirmed />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/*Protected Routes(Require Login)*/}
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/create-room" element={<ProtectedRoute><CreateRoom /></ProtectedRoute>} />
        <Route path="/join-room" element={<ProtectedRoute><JoinRoom /></ProtectedRoute>} />
        <Route path="/room/:roomId" element={<ProtectedRoute><RoomDetail /></ProtectedRoute>}/>

      </Routes>
    </BrowserRouter>  
  )
}

export default App
