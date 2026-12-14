import { Link } from 'react-router-dom'

function EmailConfirmed() {
  return (
    <div className="app page-email-confirmed">
      <main className="auth-container">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <p className="eyebrow" style={{ marginBottom: '0.5rem' }}>
            VERIFICATION COMPLETE
          </p>
          <h1>Email Confirmed!</h1>
          <p className="description">
            Your account is verified and ready for the Secret Santa gift
            exchange. Step inside to create or join a room!
          </p>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
              marginTop: '1.5rem',
            }}
          >
            <Link to="/dashboard" className="primary-button">
              Go to Dashboard
            </Link>
            <Link to="/login" className="secondary-button">
              Sign In with Email
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}

export default EmailConfirmed