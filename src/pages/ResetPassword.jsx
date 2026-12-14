import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'

function ResetPassword() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [checkingLink, setCheckingLink] = useState(true)
  const [readyToReset, setReadyToReset] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    let isMounted = true

    async function verifyRecoverySession() {
      // 1. Listen for Supabase recovery / sign-in event
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event, session) => {
        if (!isMounted) return
        if (
          event === 'PASSWORD_RECOVERY' ||
          event === 'SIGNED_IN' ||
          Boolean(session)
        ) {
          setReadyToReset(true)
          setCheckingLink(false)
        }
      })

      // 2. If URL has a PKCE ?code=..., wait briefly for Supabase client to exchange it
      const code = searchParams.get('code')
      if (code) {
        // Give supabase-js automatic URL detection a moment, or exchange explicitly if needed
        const { data } = await supabase.auth.getSession()
        if (data?.session && isMounted) {
          setReadyToReset(true)
          setCheckingLink(false)
          return () => subscription.unsubscribe()
        }
      }

      // 3. Check existing session after short delay so PKCE exchange can complete
      setTimeout(async () => {
        if (!isMounted) return
        const { data } = await supabase.auth.getSession()
        if (data?.session) {
          setReadyToReset(true)
        }
        setCheckingLink(false)
      }, 800)

      return () => subscription.unsubscribe()
    }

    const cleanupPromise = verifyRecoverySession()
    return () => {
      isMounted = false
      cleanupPromise.then((cleanup) => cleanup && cleanup())
    }
  }, [searchParams])

  async function handleSubmit(event) {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    if (newPassword.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.')
      return
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match.')
      return
    }

    setLoading(true)

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    })

    setLoading(false)

    if (error) {
      setErrorMessage(error.message)
      return
    }

    setSuccessMessage('Password updated! Redirecting you to your dashboard...')
    setTimeout(() => {
      navigate('/dashboard')
    }, 1500)
  }

  return (
    <div className="app page-reset-password">
      <main className="auth-container">
        

        <div className="auth-card">
          <Link to="/login" className="back-link">
            ← Back to Login
          </Link>
          <h1>Set a New Password</h1>
          <p className="description">
            Choose a strong new password for your Secret Santa account.
          </p>

          {checkingLink ? (
            <p>Verifying your password reset link...</p>
          ) : !readyToReset ? (
            <div>
              <p className="form-error">
                Reset link is missing or expired. Please request a new password
                reset link.
              </p>
              <Link
                to="/forgot-password"
                className="primary-button"
                style={{ width: '100%', marginTop: '0.75rem' }}
              >
                Request New Reset Link
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <label htmlFor="newPassword">New Password</label>
              <input
                id="newPassword"
                type="password"
                placeholder="At least 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />

              <label htmlFor="confirmPassword">Confirm New Password</label>
              <input
                id="confirmPassword"
                type="password"
                placeholder="Re-enter your new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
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
                {loading ? 'Updating Password...' : 'Update Password'}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  )
}

export default ResetPassword