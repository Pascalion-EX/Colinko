import { useEffect, useRef, useState } from 'react'

function VerificationForm({ email, token, codeSent, onVerified }) {
  const [code, setCode] = useState('')
  const [pendingAction, setPendingAction] = useState('')
  const [feedback, setFeedback] = useState(codeSent === false ? {
    type: 'error',
    message: 'We couldn’t send a verification email. Wait a minute and request a new code.',
  } : null)
  const heading = useRef(null)
  const codeInput = useRef(null)

  useEffect(() => {
    heading.current.focus()
  }, [])

  async function requestVerification(action) {
    const isVerify = action === 'verify-email'
    setPendingAction(action)
    setFeedback(null)

    try {
      const response = await fetch(`/api/users/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(isVerify ? { code } : {}),
      })
      const result = await response.json().catch(() => null)

      if (response.status === 401) {
        setFeedback({ type: 'error', message: 'Your verification session expired. Sign in again to continue.' })
      } else if (!response.ok || result?.success !== true) {
        setFeedback({
          type: 'error',
          invalidCode: isVerify && response.status === 400,
          message: result?.message || 'Could not complete the request. Try again in a moment.',
        })
      } else if (!isVerify) {
        setCode('')
        setFeedback({ type: 'status', message: result.message })
        codeInput.current.focus()
      } else if (typeof result.token === 'string' && result.token) {
        onVerified(result.token)
      } else {
        setFeedback({ type: 'error', message: 'Sign in again to continue.' })
      }
    } catch {
      setFeedback({ type: 'error', message: 'Could not reach Colinko. Check your connection and try again.' })
    } finally {
      setPendingAction('')
    }
  }

  function submitCode(event) {
    event.preventDefault()
    if (pendingAction) return

    if (!/^\d{6}$/u.test(code.trim())) {
      setFeedback({ type: 'error', invalidCode: true, message: 'Enter the six-digit code.' })
      codeInput.current.focus()
      return
    }

    requestVerification('verify-email')
  }

  return (
    <div className="confirmation">
      <h1 ref={heading} tabIndex={-1}>Verify your email</h1>
      <p>{codeSent ? 'Enter the six-digit code sent to ' : 'Enter the six-digit code for '}<strong>{email}</strong>.</p>
      <form className="auth-form verification-form" onSubmit={submitCode} noValidate>
        <div className="form-field">
          <label htmlFor="verification-code">Verification code</label>
          <input
            className="verification-code"
            id="verification-code"
            name="code"
            ref={codeInput}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            readOnly={Boolean(pendingAction)}
            value={code}
            aria-invalid={Boolean(feedback?.invalidCode)}
            aria-describedby={feedback?.invalidCode ? 'verification-feedback' : undefined}
            onChange={(event) => {
              setCode(event.target.value)
              if (feedback?.invalidCode) setFeedback(null)
            }}
          />
          {feedback && (
            <p id="verification-feedback" className={feedback.type === 'error' ? 'request-error' : 'field-hint'} role={feedback.type === 'error' ? 'alert' : 'status'}>
              {feedback.message}
            </p>
          )}
        </div>
        <button className="primary-button" type="submit" disabled={Boolean(pendingAction)}>
          {pendingAction === 'verify-email' ? 'Verifying…' : 'Verify email'}
        </button>
      </form>
      <div className="auth-switch verification-actions">
        <button type="button" onClick={() => requestVerification('resend-verification')} disabled={Boolean(pendingAction)}>
          {pendingAction === 'resend-verification' ? 'Sending…' : 'Send a new code'}
        </button>
        <a href="/login">Back to sign in</a>
      </div>
    </div>
  )
}

export default VerificationForm
