
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { supabase } from '../lib/supabaseClient'

function Login() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function handleGoogleLogin() {
    if (loading) return

    setErrorMessage('')
    setLoading(true)

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    })

    if (error) {
      setErrorMessage(error.message)
      setLoading(false)
    }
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
          <Link className="back-link" to="/">
            ← Back to Home
          </Link>

          <h1>Welcome, Santa! 🎅</h1>

          <p className="description">
            Your next gifting adventure awaits.
          </p>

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

          <motion.button
            type="button"
            className="primary-button"
            onClick={handleGoogleLogin}
            disabled={loading}
            whileHover={loading ? undefined : { scale: 1.01, y: -1 }}
            whileTap={loading ? undefined : { scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 450, damping: 25 }}
          >
            {loading ? (
              'Connecting to Google...'
            ) : (
              <>
                <img
                  src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                  alt=""
                  width="20"
                  height="20"
                  style={{ marginRight: '10px', verticalAlign: 'middle' }}
                />
                Continue with Google
              </>
            )}
          </motion.button>

          <p className="auth-footer">
            Sign in securely with your Google account.
          </p>
        </motion.div>
      </main>
    </div>
  )
}

export default Login
