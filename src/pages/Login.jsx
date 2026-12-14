import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { supabase } from '../lib/supabaseClient'
import BackToHome from '../components/BackToHome'

function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    if (loading) return

    setErrorMessage('')
    setLoading(true)

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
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
    <div className="app page-login">
      <main className="auth-container">
        

        <motion.div
          className="auth-card"
          initial={{ opacity: 0, y: 16, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        >
          {/* <BackToHome /> */}
          <Link className="back-link" to="/">← Back to Home</Link>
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
              autoComplete="email"
              required
            />

            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />

            {errorMessage && (
              <motion.p
                className="form-error"
                role="alert"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                {errorMessage}
              </motion.p>
            )}

            <div style={{ textAlign: 'right', marginBottom: '0.5rem' }}>
              <Link
                to="/forgot-password"
                style={{
                  color: 'var(--santa-red)',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                }}
              >
                Forgot password?
              </Link>
            </div>

            <motion.button
              type="submit"
              className="primary-button"
              disabled={loading}
              whileHover={loading ? undefined : { scale: 1.01, y: -1 }}
              whileTap={loading ? undefined : { scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 450, damping: 25 }}
            >
              {loading ? 'Logging in...' : 'Login'}
            </motion.button>
          </form>

          <p className="auth-footer">
            New here?{' '}
            <Link to="/register">Create an account</Link>
          </p>
        </motion.div>
      </main>
    </div>
  )
}

export default Login