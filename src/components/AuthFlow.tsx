'use client';
import { FormEvent, useState } from 'react';
import { api } from '../lib/api';

export type AuthView = 'sign-in' | 'create-account' | 'account-created' | 'forgot-password' | 'check-email' | 'reset-password' | 'password-updated';

type AuthFlowProps = {
  onAuthenticated: (email: string, remember: boolean) => void;
  portal?: 'customer' | 'staff';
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
      copy: 'Manage inventory, customer relationships, and appointments through one secure workspace.',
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
      title: 'Get back to your customers faster.',
      copy: 'We’ll help you securely restore access to your dealership workspace.',
    },
    'check-email': {
      eyebrow: 'Email sent',
      title: 'Your recovery link is on its way.',
      copy: 'Use the secure link in your inbox to choose a new password.',
    },
    'reset-password': {
      eyebrow: 'Secure access',
      title: 'Protect the work your team depends on.',
      copy: 'Choose a strong password that you do not use for another account.',
    },
    'password-updated': {
      eyebrow: 'All set',
      title: 'You’re ready to get back to work.',
      copy: 'Your password has been updated and your account is secure.',
    },
  };

  const message = messages[view];
  return (
    <section className="auth-artwork">
      <AuthBrand />
      <div className="auth-artwork-content">
        <p>{message.eyebrow}</p>
        <h1>{message.title}</h1>
        <span>{message.copy}</span>
      </div>
      <div className="auth-artwork-lines" aria-hidden="true"><i /><i /><i /></div>
      <small>Northside Toyota · Authorized personnel only</small>
    </section>
  );
}

function SignInForm({ onAuthenticated, onChangeView, portal = 'customer' }: AuthFlowProps & { onChangeView: (view: AuthView) => void }) {
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email')).trim();
    const password = String(data.get('password'));
    const remember = data.get('remember') === 'on';

    if (!email.includes('@')) {
      setError('Enter a valid work email address.');
      return;
    }
    if (password.length < 6) {
      setError('Your password must contain at least 6 characters.');
      return;
    }
    api.signIn(email, password).then(() => onAuthenticated(email, remember)).catch((e: Error) => setError(e.message));
  }

  return (
    <>
      <div className="auth-heading">
        <p className="eyebrow">{portal === 'staff' ? 'Secure staff access' : 'Customer account'}</p>
        <h2>Welcome back</h2>
        <span>{portal === 'staff' ? 'Sign in to the dealership management system.' : 'Sign in to manage your Toyota customer account.'}</span>
      </div>
      <form className="auth-form" onSubmit={submit} noValidate>
        {error && <div className="auth-alert" role="alert">{error}</div>}
        <label>Work email<input name="email" type="email" autoComplete="email" placeholder="name@dealership.com" autoFocus /></label>
        <label>Password
          <span className="password-field">
            <input name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" />
            <button type="button" onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? 'Hide' : 'Show'}</button>
          </span>
        </label>
        <div className="auth-form-options">
          <label className="checkbox-label"><input name="remember" type="checkbox" />Remember me</label>
          <button type="button" className="auth-link" onClick={() => onChangeView('forgot-password')}>Forgot password?</button>
        </div>
        <button className="primary-button auth-submit" type="submit">Sign in</button>
        {portal === 'customer' && <button type="button" className="auth-create-link" onClick={() => onChangeView('create-account')}>New to Toyota? Create an account</button>}
        {!api.live && <p className="auth-demo">Demo access: use any valid email and a password with 6 or more characters.</p>}
      </form>
    </>
  );
}

function CreateAccountForm({ onChangeView }: { onChangeView: (view: AuthView) => void }) {
  const [customerType, setCustomerType] = useState<'Individual' | 'Corporate'>('Individual');
  const [error, setError] = useState('');
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const password = String(data.get('password'));
    const confirmation = String(data.get('confirmation'));
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      setError('Use at least 8 characters with an uppercase letter and a number.');
      return;
    }
    if (password !== confirmation) {
      setError('The passwords do not match.');
      return;
    }
    api.signUp({ email: String(data.get('email')).trim(), password, firstName: String(data.get('first')), lastName: String(data.get('last')), phone: String(data.get('phone')), customerType }).then(() => onChangeView('account-created')).catch((e: Error) => setError(e.message));
  }
  return (
    <>
      <div className="auth-heading"><p className="eyebrow">Customer registration</p><h2>Create account</h2><span>Enter your information to create a Toyota customer account.</span></div>
      <form className="auth-form auth-registration" onSubmit={submit}>
        {error && <div className="auth-alert auth-wide" role="alert">{error}</div>}
        <div className="auth-type-picker auth-wide"><button type="button" className={customerType === 'Individual' ? 'active' : ''} onClick={() => setCustomerType('Individual')}>Individual</button><button type="button" className={customerType === 'Corporate' ? 'active' : ''} onClick={() => setCustomerType('Corporate')}>Corporate</button></div>
        <label>First name<input name="first" required /></label><label>Last name<input name="last" required /></label>
        <label className="auth-wide">Email address<input name="email" type="email" required /></label>
        <label>Phone number<input name="phone" required placeholder="+63 9XX XXX XXXX" /></label><label>Customer type<input value={customerType} readOnly /></label>
        <label>Password<input name="password" type="password" required /></label><label>Confirm password<input name="confirmation" type="password" required /></label>
        <label className="checkbox-label auth-wide"><input type="checkbox" required />I agree to the Terms & Conditions and Privacy Policy.</label>
        <button className="primary-button auth-submit auth-wide" type="submit">Create customer account</button>
        <button type="button" className="auth-back auth-wide" onClick={() => onChangeView('sign-in')}>Already have an account? Sign in</button>
      </form>
    </>
  );
}

function ForgotPasswordForm({ onChangeView }: { onChangeView: (view: AuthView) => void }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!email.includes('@')) {
      setError('Enter the work email connected to your account.');
      return;
    }
    window.sessionStorage.setItem('toyota-recovery-email', email);
    api.requestPasswordReset(email).then(() => onChangeView('check-email')).catch((e: Error) => setError(e.message));
  }

  return (
    <>
      <div className="auth-heading"><p className="eyebrow">Password recovery</p><h2>Forgot your password?</h2><span>Enter your work email and we’ll send reset instructions.</span></div>
      <form className="auth-form" onSubmit={submit} noValidate>
        {error && <div className="auth-alert" role="alert">{error}</div>}
        <label>Work email<input value={email} onChange={(event) => setEmail(event.target.value)} type="email" autoComplete="email" placeholder="name@dealership.com" autoFocus /></label>
        <button className="primary-button auth-submit" type="submit">Send reset link</button>
        <button type="button" className="auth-back" onClick={() => onChangeView('sign-in')}>Back to sign in</button>
      </form>
    </>
  );
}

function CheckEmail({ onChangeView }: { onChangeView: (view: AuthView) => void }) {
  const email = window.sessionStorage.getItem('toyota-recovery-email') || 'your work email';
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  async function resend() {
    setError('');
    setMessage('');
    try {
      const sent = await api.requestPasswordReset(email);
      setMessage(sent ? 'Email sent again.' : 'Email delivery is disabled in demo mode.');
    } catch (reason) {
      setError((reason as Error).message);
    }
  }
  return (
    <div className="auth-message">
      <span className="auth-message-icon">✓</span>
      <div className="auth-heading"><p className="eyebrow">{api.live ? 'Check your inbox' : 'Demo mode'}</p><h2>{api.live ? 'Reset link sent' : 'Demo reset ready'}</h2><span>{api.live ? <>We sent password reset instructions to <strong>{email}</strong>.</> : 'Email delivery is disabled. Use the demo reset link below.'}</span></div>
      {!api.live && <button className="primary-button auth-submit" onClick={() => onChangeView('reset-password')}>Open demo reset link</button>}
      {message && <p role="status">{message}</p>}
      {error && <div className="auth-alert" role="alert">{error}</div>}
      <button className="auth-back" onClick={resend}>Resend email</button>
      <button className="auth-link" onClick={() => onChangeView('sign-in')}>Return to sign in</button>
    </div>
  );
}

function ResetPasswordForm({ onChangeView }: { onChangeView: (view: AuthView) => void }) {
  const [error, setError] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
    api.updatePassword(password).then(() => onChangeView('password-updated')).catch((e: Error) => setError(e.message));
  }

  return (
    <>
      <div className="auth-heading"><p className="eyebrow">Create a new password</p><h2>Reset your password</h2><span>Use at least 8 characters for your new password.</span></div>
      <form className="auth-form" onSubmit={submit}>
        {error && <div className="auth-alert" role="alert">{error}</div>}
        <label>New password<input name="password" type="password" autoComplete="new-password" autoFocus /></label>
        <label>Confirm new password<input name="confirmation" type="password" autoComplete="new-password" /></label>
        <button className="primary-button auth-submit" type="submit">Update password</button>
      </form>
    </>
  );
}

export function AuthFlow({ onAuthenticated, portal = 'customer', onBack, initialView }: AuthFlowProps) {
  const [view, setView] = useState<AuthView>(initialView ?? 'sign-in');

  return (
    <main className="auth-page">
      <div className="auth-shell">
        <AuthArtwork view={view} />
        <section className="auth-panel">
          {onBack && <button className="auth-exit" onClick={onBack}>← Back to dealership</button>}
          <div className="auth-mobile-brand"><AuthBrand /></div>
          {view === 'sign-in' && <SignInForm onAuthenticated={onAuthenticated} onChangeView={setView} portal={portal} />}
          {view === 'create-account' && <CreateAccountForm onChangeView={setView} />}
          {view === 'account-created' && <div className="auth-message"><span className="auth-message-icon">✓</span><div className="auth-heading"><p className="eyebrow">Account created</p><h2>Registration successful</h2><span>{api.live ? 'Check your email to confirm your account, then sign in.' : 'Your Toyota customer account is now active.'}</span></div><button className="primary-button auth-submit" onClick={() => setView('sign-in')}>Continue to login</button></div>}
          {view === 'forgot-password' && <ForgotPasswordForm onChangeView={setView} />}
          {view === 'check-email' && <CheckEmail onChangeView={setView} />}
          {view === 'reset-password' && <ResetPasswordForm onChangeView={setView} />}
          {view === 'password-updated' && (
            <div className="auth-message">
              <span className="auth-message-icon">✓</span>
              <div className="auth-heading"><p className="eyebrow">Password updated</p><h2>Your account is secure</h2><span>You can now sign in using your new password.</span></div>
              <button className="primary-button auth-submit" onClick={() => setView('sign-in')}>Continue to sign in</button>
            </div>
          )}
          <p className="auth-support">Need help? Contact your dealership administrator.</p>
        </section>
      </div>
    </main>
  );
}
