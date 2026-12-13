import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'

function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setErrorMessage('')
    setLoading(true)

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    setLoading(false)

    if (error) {
      setErrorMessage(error.message)
      return
    }

    navigate('/dashboard')
  }

  return (
    <div className="app">
      <main className="auth-container">
        <Link to="/" className="back-link">
          ← Back to home
        </Link>

        <div className="auth-card">
          <h1>Welcome back, Santa!</h1>

          <p className="description">
            Your next gifting adventure awaits.
          </p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {errorMessage && (
              <p className="form-error" role="alert">
                {errorMessage}
              </p>
            )}

            <div style={{ textAlign: 'right', marginBottom: '0.5rem' }}>
                <Link to="/forgot-password" style={{ color: 'var(--santa-red)', fontSize: '0.9rem', fontWeight: 600 }}> Forgot password? </Link>
            </div>

            <button type="submit" className="primary-button" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>

          <p className="auth-footer">
            New here?{' '}
            <Link to="/register">Create an account</Link>
          </p>
        </div>
      </main>
    </div>
  )
}

export default Login