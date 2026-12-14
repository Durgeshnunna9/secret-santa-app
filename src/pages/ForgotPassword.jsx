import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'

function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')
    setLoading(true)

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    })

    setLoading(false)

    if (error) {
      setErrorMessage(error.message)
      return
    }

    setSuccessMessage(
      'Password reset link sent! Please check your email inbox (and spam folder).'
    )
  }

  return (
    <div className="app page-forgot-password">
      <main className="auth-container">
        

        <div className="auth-card">
          <Link to="/login" className="back-link">
            ← Back to Login
          </Link>
          <h1>Forgot Password</h1>
          <p className="description">
            Enter your account email and we&apos;ll send you a link to set a new
            password.
          </p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="resetEmail">Email address</label>
            <input
              id="resetEmail"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            {errorMessage && (
              <p className="form-error" role="alert">
                {errorMessage}
              </p>
            )}

            {successMessage && (
              <p className="form-success" role="status">
                {successMessage}
              </p>
            )}

            <button type="submit" className="primary-button" disabled={loading}>
              {loading ? 'Sending Reset Link...' : 'Send Reset Link'}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}

export default ForgotPassword