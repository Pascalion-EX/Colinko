import { useEffect, useRef, useState } from 'react'

function AccountPanel({ token, onSignOut }) {
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const heading = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    heading.current.focus()

    async function loadProfile() {
      try {
        const response = await fetch('/api/users/me', {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        })

        if (response.status === 401) {
          setError('Your session ended. Sign in again.')
          return
        }

        if (!response.ok) {
          throw new Error('Could not load the profile.')
        }

        const result = await response.json()
        if (result?.success !== true || typeof result.userData?.email !== 'string') {
          throw new Error('The server did not return a profile.')
        }

        setProfile(result.userData)
      } catch {
        if (!controller.signal.aborted) {
          setError('Could not load your account. Sign in again to retry.')
        }
      }
    }

    loadProfile()
    return () => controller.abort()
  }, [token])

  return (
    <div className="confirmation">
      <h1 ref={heading} tabIndex={-1}>{error ? 'Account unavailable' : 'Signed in'}</h1>
      {error && <p className="request-error" role="alert">{error}</p>}
      {!error && !profile && <p role="status">Loading your account…</p>}
      {profile && <p>Signed in as <strong>{profile.name}</strong> ({profile.email}).</p>}
      <button className="primary-button account-action" type="button" onClick={onSignOut}>
        {error ? 'Back to sign in' : 'Sign out'}
      </button>
    </div>
  )
}

export default AccountPanel
