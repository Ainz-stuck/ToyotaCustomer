'use client';
import { FormEvent, useState } from 'react';
import { api } from '../lib/api';
import { CtaPill, IconArrowLeft, IconCheck } from './Icons';

export type AuthView =
  | 'sign-in'
  | 'create-account'
  | 'account-created'
  | 'forgot-password'
  | 'check-email'
  | 'reset-password'
  | 'password-updated';

type AuthFlowProps = {
  onAuthenticated: (email: string) => void;
  onBack?: () => void;
  initialView?: AuthView;
};

function AuthBrand() {
  return (
    <div className="auth-brand" aria-label="Toyota dealer portal">
      <span className="auth-brand-emblem">T</span>
      <span>TOYOTA</span>
    </div>
  );
}

function AuthArtwork({ view }: { view: AuthView }) {
  const messages: Record<AuthView, { eyebrow: string; title: string; copy: string }> = {
    'sign-in': {
      eyebrow: 'Dealer network',
      title: 'Everything your dealership needs, in one place.',
      copy: 'Manage saved vehicles, inquiries, and test drive schedules through one refined workspace.',
    },
    'create-account': {
      eyebrow: 'Customer registration',
      title: 'Become part of the Toyota family.',
      copy: 'Create your customer account to organize inquiries, saved vehicles, and test drive appointments.',
    },
    'account-created': {
      eyebrow: 'Account confirmation',
      title: 'Welcome to the Toyota family.',
      copy: 'Your customer account is ready for vehicle discovery and dealership assistance.',
    },
    'forgot-password': {
      eyebrow: 'Account recovery',
      title: 'Get back to your plans faster.',
      copy: 'We’ll help you securely restore access to your dealership account.',
    },
    'check-email': {
      eyebrow: 'Email sent',
      title: 'Your recovery link is on its way.',
      copy: 'Use the secure link in your inbox to choose a new password.',
    },
    'reset-password': {
      eyebrow: 'Secure access',
      title: 'Protect your customer account.',
      copy: 'Choose a strong password that you do not use for another account.',
    },
    'password-updated': {
      eyebrow: 'All set',
      title: 'You’re ready to continue.',
      copy: 'Your password has been updated and your account is secure.',
    },
  };

  const message = messages[view];
  return (
    <section className="auth-artwork">
      <AuthBrand />
      <div className="auth-artwork-content">
        <p className="eyebrow eyebrow-dark">{message.eyebrow}</p>
        <h1>{message.title}</h1>
        <span>{message.copy}</span>
      </div>
      <div className="auth-artwork-lines" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <small>Northside Toyota · Customer Portal</small>
    </section>
  );
}

function SignInForm({
  onAuthenticated,
  onChangeView,
}: AuthFlowProps & { onChangeView: (view: AuthView) => void }) {
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email')).trim();
    const password = String(data.get('password'));
    if (!email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Your password must contain at least 6 characters.');
      return;
    }
    setError('');
    setSubmitting(true);
    api
      .signIn(email, password)
      .then(() => onAuthenticated(email))
      .catch((e: Error) => setError(e.message))
      .finally(() => setSubmitting(false));
  }

  return (
    <>
      <div className="auth-heading">
        <p className="eyebrow">Customer account</p>
        <h2>
          Welcome <em className="serif-accent">back</em>
        </h2>
        <span>Sign in to manage your Toyota customer account.</span>
      </div>
      <form className="auth-form" onSubmit={submit} noValidate>
        {error && (
          <div className="auth-alert" role="alert">
            {error}
          </div>
        )}
        <label>
          Email address
          <input
            name="email"
            type="email"
            autoComplete="email"
            placeholder="name@dealership.com"
            autoFocus
          />
        </label>
        <label>
          Password
          <span className="password-field">
            <input
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
            />
            <button type="button" onClick={() => setShowPassword((visible) => !visible)}>
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </span>
        </label>
        <div className="auth-form-options">
          <button
            type="button"
            className="auth-link"
            onClick={() => onChangeView('forgot-password')}
          >
            Forgot password?
          </button>
        </div>
        <CtaPill className="auth-submit" type="submit" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </CtaPill>
        <button
          type="button"
          className="auth-create-link"
          onClick={() => onChangeView('create-account')}
        >
          New to Toyota? Create an account
        </button>
        {!api.live && (
          <p className="auth-demo">
            Demo access: use any valid email and a password with 6 or more characters.
          </p>
        )}
      </form>
    </>
  );
}

function CreateAccountForm({ onChangeView }: { onChangeView: (view: AuthView) => void }) {
  const [customerType, setCustomerType] = useState<'Individual' | 'Corporate'>('Individual');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const data = new FormData(event.currentTarget);
    const firstName = String(data.get('first') ?? '').trim();
    const lastName = String(data.get('last') ?? '').trim();
    const phone = String(data.get('phone') ?? '').trim();
    const password = String(data.get('password'));
    const confirmation = String(data.get('confirmation'));
    if (!firstName || !lastName) {
      setError('Enter your first and last name.');
      return;
    }
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      setError('Use at least 8 characters with an uppercase letter and a number.');
      return;
    }
    if (password !== confirmation) {
      setError('The passwords do not match.');
      return;
    }
    setError('');
    setSubmitting(true);
    api
      .signUp({
        email: String(data.get('email') ?? '').trim(),
        password,
        firstName,
        lastName,
        phone,
        customerType,
      })
      .then(() => onChangeView('account-created'))
      .catch((e: Error) => setError(e.message))
      .finally(() => setSubmitting(false));
  }

  return (
    <>
      <div className="auth-heading">
        <p className="eyebrow">Customer registration</p>
        <h2>Create account</h2>
        <span>Enter your information to create a Toyota customer account.</span>
      </div>
      <form className="auth-form auth-registration" onSubmit={submit}>
        {error && (
          <div className="auth-alert auth-wide" role="alert">
            {error}
          </div>
        )}
        <div className="auth-type-picker auth-wide">
          <button
            type="button"
            className={customerType === 'Individual' ? 'active' : ''}
            onClick={() => setCustomerType('Individual')}
          >
            Individual
          </button>
          <button
            type="button"
            className={customerType === 'Corporate' ? 'active' : ''}
            onClick={() => setCustomerType('Corporate')}
          >
            Corporate
          </button>
        </div>
        <label>
          First name
          <input name="first" required />
        </label>
        <label>
          Last name
          <input name="last" required />
        </label>
        <label className="auth-wide">
          Email address
          <input name="email" type="email" required />
        </label>
        <label>
          Phone number
          <input name="phone" required placeholder="+63 9XX XXX XXXX" />
        </label>
        <label>
          Customer type
          <input value={customerType} readOnly />
        </label>
        <label>
          Password
          <input name="password" type="password" required />
        </label>
        <label>
          Confirm password
          <input name="confirmation" type="password" required />
        </label>
        <label className="checkbox-label auth-wide">
          <input type="checkbox" required />
          <span>I agree to the Terms & Conditions and Privacy Policy.</span>
        </label>
        <CtaPill className="auth-submit auth-wide" type="submit" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create customer account'}
        </CtaPill>
        <button
          type="button"
          className="auth-back auth-wide"
          onClick={() => onChangeView('sign-in')}
        >
          Already have an account? Sign in
        </button>
      </form>
    </>
  );
}

function ForgotPasswordForm({
  onChangeView,
  onSent,
}: {
  onChangeView: (view: AuthView) => void;
  onSent: (email: string) => void;
}) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    const trimmedEmail = email.trim();
    if (!trimmedEmail.includes('@')) {
      setError('Enter the email connected to your account.');
      return;
    }
    setError('');
    setSubmitting(true);
    api
      .requestPasswordReset(trimmedEmail)
      .then(() => onSent(trimmedEmail))
      .catch((e: Error) => setError(e.message))
      .finally(() => setSubmitting(false));
  }

  return (
    <>
      <div className="auth-heading">
        <p className="eyebrow">Password recovery</p>
        <h2>Forgot your password?</h2>
        <span>Enter your email and we’ll send reset instructions.</span>
      </div>
      <form className="auth-form" onSubmit={submit} noValidate>
        {error && (
          <div className="auth-alert" role="alert">
            {error}
          </div>
        )}
        <label>
          Email address
          <input
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            type="email"
            autoComplete="email"
            placeholder="name@dealership.com"
            autoFocus
          />
        </label>
        <CtaPill className="auth-submit" type="submit" disabled={submitting}>
          {submitting ? 'Sending…' : 'Send reset link'}
        </CtaPill>
        <button type="button" className="auth-back" onClick={() => onChangeView('sign-in')}>
          Back to sign in
        </button>
      </form>
    </>
  );
}

function CheckEmail({ email, onChangeView }: { email: string; onChangeView: (view: AuthView) => void }) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [resending, setResending] = useState(false);

  async function resend() {
    if (resending || !email) return;
    setError('');
    setMessage('');
    setResending(true);
    try {
      const sent = await api.requestPasswordReset(email);
      setMessage(sent ? 'Email sent again.' : 'Email delivery is disabled in demo mode.');
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="auth-message">
      <span className="auth-message-icon" aria-hidden="true">
        <IconCheck />
      </span>
      <div className="auth-heading">
        <p className="eyebrow">{api.live ? 'Check your inbox' : 'Demo mode'}</p>
        <h2>{api.live ? 'Reset link sent' : 'Demo reset ready'}</h2>
        <span>
          {api.live ? (
            email ? (
              <>
                We sent password reset instructions to <strong>{email}</strong>.
              </>
            ) : (
              'We sent password reset instructions to your email.'
            )
          ) : (
            'Email delivery is disabled. Use the demo reset link below.'
          )}
        </span>
      </div>
      {!api.live && (
        <CtaPill className="auth-submit" onClick={() => onChangeView('reset-password')}>
          Open demo reset link
        </CtaPill>
      )}
      {message && <p role="status">{message}</p>}
      {error && (
        <div className="auth-alert" role="alert">
          {error}
        </div>
      )}
      {email && (
        <button type="button" className="auth-back" disabled={resending} onClick={resend}>
          {resending ? 'Sending…' : 'Resend email'}
        </button>
      )}
      <button type="button" className="auth-link" onClick={() => onChangeView('sign-in')}>
        Return to sign in
      </button>
    </div>
  );
}

function ResetPasswordForm({ onChangeView }: { onChangeView: (view: AuthView) => void }) {
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const data = new FormData(event.currentTarget);
    const password = String(data.get('password'));
    const confirmation = String(data.get('confirmation'));
    if (password.length < 8) {
      setError('Choose a password with at least 8 characters.');
      return;
    }
    if (password !== confirmation) {
      setError('The passwords do not match.');
      return;
    }
    setError('');
    setSubmitting(true);
    api
      .updatePassword(password)
      .then(() => onChangeView('password-updated'))
      .catch((e: Error) => setError(e.message))
      .finally(() => setSubmitting(false));
  }

  return (
    <>
      <div className="auth-heading">
        <p className="eyebrow">Create a new password</p>
        <h2>Reset your password</h2>
        <span>Use at least 8 characters for your new password.</span>
      </div>
      <form className="auth-form" onSubmit={submit}>
        {error && (
          <div className="auth-alert" role="alert">
            {error}
          </div>
        )}
        <label>
          New password
          <input name="password" type="password" autoComplete="new-password" autoFocus />
        </label>
        <label>
          Confirm new password
          <input name="confirmation" type="password" autoComplete="new-password" />
        </label>
        <CtaPill className="auth-submit" type="submit" disabled={submitting}>
          {submitting ? 'Updating…' : 'Update password'}
        </CtaPill>
        <button type="button" className="auth-back" onClick={() => onChangeView('sign-in')}>
          Back to sign in
        </button>
      </form>
    </>
  );
}

export function AuthFlow({
  onAuthenticated,
  onBack,
  initialView,
}: AuthFlowProps) {
  const [view, setView] = useState<AuthView>(initialView ?? 'sign-in');
  const [recoveryEmail, setRecoveryEmail] = useState('');

  return (
    <main className="auth-page">
      <div className="bezel-shell auth-shell-bezel">
        <div className="bezel-core auth-shell">
          <AuthArtwork view={view} />
          <section className="auth-panel">
            {onBack && (
              <button type="button" className="auth-exit" onClick={onBack}>
                <IconArrowLeft />
                <span>Back to dealership</span>
              </button>
            )}
            <div className="auth-mobile-brand">
              <AuthBrand />
            </div>
            {view === 'sign-in' && (
              <SignInForm
                onAuthenticated={onAuthenticated}
                onChangeView={setView}
              />
            )}
            {view === 'create-account' && <CreateAccountForm onChangeView={setView} />}
            {view === 'account-created' && (
              <div className="auth-message">
                <span className="auth-message-icon" aria-hidden="true">
                  <IconCheck />
                </span>
                <div className="auth-heading">
                  <p className="eyebrow">Account created</p>
                  <h2>Registration successful</h2>
                  <span>
                    {api.live
                      ? 'Check your email to confirm your account, then sign in.'
                      : 'Your Toyota customer account is now active.'}
                  </span>
                </div>
                <CtaPill className="auth-submit" onClick={() => setView('sign-in')}>
                  Continue to login
                </CtaPill>
              </div>
            )}
            {view === 'forgot-password' && (
              <ForgotPasswordForm
                onChangeView={setView}
                onSent={(email) => {
                  setRecoveryEmail(email);
                  setView('check-email');
                }}
              />
            )}
            {view === 'check-email' && <CheckEmail email={recoveryEmail} onChangeView={setView} />}
            {view === 'reset-password' && <ResetPasswordForm onChangeView={setView} />}
            {view === 'password-updated' && (
              <div className="auth-message">
                <span className="auth-message-icon" aria-hidden="true">
                  <IconCheck />
                </span>
                <div className="auth-heading">
                  <p className="eyebrow">Password updated</p>
                  <h2>Your account is secure</h2>
                  <span>You can now sign in using your new password.</span>
                </div>
                <CtaPill className="auth-submit" onClick={() => setView('sign-in')}>
                  Continue to sign in
                </CtaPill>
              </div>
            )}
            <p className="auth-support">Need help? Contact your dealership administrator.</p>
          </section>
        </div>
      </div>
    </main>
  );
}
