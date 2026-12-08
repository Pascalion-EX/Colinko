import { useEffect, useRef, useState } from 'react'
import './App.css'
import AccountPanel from './AccountPanel.jsx'
import VerificationForm from './VerificationForm.jsx'

function validateCredentials({ name, email, password }, isLogin) {
  const errors = {}

  if (!isLogin && !name) {
    errors.name = 'Enter your name.'
  }

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)) {
    errors.email = 'Enter a valid email address.'
  }

  if (isLogin && !password) {
    errors.password = 'Enter your password.'
  } else if (!isLogin && [...password].length < 12) {
    errors.password = 'Use at least 12 characters.'
  } else if (new TextEncoder().encode(password).length > 72) {
    errors.password = 'Use 72 bytes or fewer. Some characters use more than one byte.'
  }

  return errors
}

function App() {
  const isLogin = /^\/login\/?$/u.test(window.location.pathname)
  const route = isLogin ? 'login' : 'register'
  const pageTitle = isLogin ? 'Sign in' : 'Create an account'
  const emailId = `${route}-email`
  const passwordId = `${route}-password`
  const [errors, setErrors] = useState({})
  const [requestError, setRequestError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [verification, setVerification] = useState(null)
  const [accessToken, setAccessToken] = useState('')
  const heading = useRef(null)
  const restoreFormFocus = useRef(false)

  useEffect(() => {
    const title = verification ? 'Verify your email' : pageTitle
    document.title = `${title} | Colinko`
  }, [pageTitle, verification])

  useEffect(() => {
    if (restoreFormFocus.current) {
      heading.current?.focus()
      restoreFormFocus.current = false
    }
  }, [accessToken])

  function signOut() {
    restoreFormFocus.current = true
    setShowPassword(false)
    setAccessToken('')
  }

  function finishVerification(token) {
    if (!isLogin) {
      window.history.replaceState(null, '', '/login')
    }
    setVerification(null)
    setAccessToken(token)
  }

  function clearError(event) {
    const { name } = event.target
    if (errors[name]) {
      setErrors({ ...errors, [name]: undefined })
    }
    if (requestError) {
      setRequestError('')
    }
  }

  async function submitCredentials(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const credentials = {
      ...(!isLogin && { name: data.get('name').trim() }),
      email: data.get('email').trim(),
      password: data.get('password'),
    }
    const validationErrors = validateCredentials(credentials, isLogin)
    const firstInvalidField = Object.keys(validationErrors)[0]
    setErrors(validationErrors)
    setRequestError('')

    if (firstInvalidField) {
      form.elements.namedItem(firstInvalidField).focus()
      return
    }

    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/users/${route}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      })

      if (!isLogin && response.status === 409) {
        setErrors({ email: 'This email is already registered. Sign in to continue.' })
        form.elements.namedItem('email').focus()
        return
      }

      if (isLogin && response.status === 401) {
        setRequestError('That email and password did not match. Check your details and try again.')
        return
      }

      const result = await response.json().catch(() => null)
      const verificationToken = typeof result?.verificationToken === 'string' ? result.verificationToken : ''
      const verificationEmail = isLogin ? result?.email : result?.userData?.email
      const needsVerification = isLogin
        ? response.status === 403 && result?.code === 'EMAIL_VERIFICATION_REQUIRED'
        : response.ok && result?.success === true
      if (response.ok && result?.success === true && isLogin && typeof result.token === 'string' && result.token) {
        setAccessToken(result.token)
      } else if (needsVerification && verificationToken && typeof verificationEmail === 'string') {
        setVerification({ email: verificationEmail, token: verificationToken, codeSent: result.codeSent })
      } else if (response.status === 400 && typeof result?.message === 'string') {
        setRequestError(result.message)
      } else {
        setRequestError(isLogin ? 'Could not sign in. Try again in a moment.' : 'Your account could not be created. Try again in a moment.')
      }
    } catch {
      setRequestError('Could not reach Colinko. Check your connection and try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="auth-layout">
      <header className="brand-panel">
        <div className="wordmark">
          <span className="brand-mark wordmark-symbol" aria-hidden="true"><span /></span>
          Colinko
        </div>
        <div className="brand-mark brand-emblem" aria-hidden="true"><span /></div>
      </header>

      <main className="auth-panel">
        <div className="auth-content">
          {accessToken ? (
            <AccountPanel token={accessToken} onSignOut={signOut} />
          ) : verification ? (
            <VerificationForm {...verification} onVerified={finishVerification} />
          ) : (
            <>
              <h1 ref={heading} tabIndex={-1}>{pageTitle}</h1>
              <form className="auth-form" onSubmit={submitCredentials} onChange={clearError} noValidate>
                <div className="form-fields">
                  {!isLogin && (
                    <div className="form-field">
                      <label htmlFor="register-name">Name</label>
                      <input
                        id="register-name"
                        name="name"
                        autoComplete="name"
                        required
                        readOnly={isSubmitting}
                        aria-invalid={Boolean(errors.name)}
                        aria-describedby={errors.name ? 'name-error' : undefined}
                      />
                      {errors.name && <p id="name-error" className="field-error" role="alert">{errors.name}</p>}
                    </div>
                  )}

                  <div className="form-field">
                    <label htmlFor={emailId}>Email address</label>
                    <input
                      id={emailId}
                      name="email"
                      type="email"
                      autoComplete={isLogin ? 'username' : 'email'}
                      required
                      readOnly={isSubmitting}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'email-error' : undefined}
                    />
                    {errors.email && <p id="email-error" className="field-error" role="alert">{errors.email}</p>}
                  </div>

                  <div className="form-field">
                    <label htmlFor={passwordId}>Password</label>
                    <div className="password-field">
                      <input
                        id={passwordId}
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={isLogin ? 'current-password' : 'new-password'}
                        required
                        readOnly={isSubmitting}
                        aria-invalid={Boolean(errors.password)}
                        aria-describedby={errors.password ? 'password-error' : isLogin ? undefined : 'password-hint'}
                      />
                      <button
                        className="password-toggle"
                        type="button"
                        aria-controls={passwordId}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword((visible) => !visible)}
                      >
                        {showPassword ? 'Hide' : 'Show'}
                      </button>
                    </div>
                    {errors.password && <p id="password-error" className="field-error" role="alert">{errors.password}</p>}
                    {!isLogin && !errors.password && <p id="password-hint" className="field-hint">Use at least 12 characters.</p>}
                  </div>
                </div>

                <div className="form-actions">
                  {requestError && <p className="request-error" role="alert">{requestError}</p>}
                  <button className="primary-button" type="submit" disabled={isSubmitting}>
                    {isLogin ? (isSubmitting ? 'Signing in…' : 'Sign in') : (isSubmitting ? 'Creating account…' : 'Create account')}
                  </button>
                </div>
              </form>
              <p className="auth-switch">
                {isLogin ? <>New to Colinko? <a href="/register">Create an account</a></> : <>Already have an account? <a href="/login">Sign in</a></>}
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  )
}

export default App
