'use client';
import { FormEvent, useId, useState } from 'react';
import { DEALERSHIP_NAME } from '@/lib/supabase/config';
import { api } from '@/lib/utils/api';
import {
  getAuthEmailError,
  getConfirmPasswordError,
  getNewPasswordError,
  getRegistrationPhoneError,
  getRequiredNameError,
  getSignInPasswordError,
  TERMS_REQUIRED_ERROR,
} from '@/lib/validators/registration';
import {
  CtaPill,
  IconAlertCircle,
  IconArrowLeft,
  IconCheck,
  IconEye,
  IconEyeOff,
} from '@/components/ui/Icons';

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
      <small>{DEALERSHIP_NAME} · Customer Portal</small>
    </section>
  );
}

function RequiredLabel({ text, required = true }: { text: string; required?: boolean }) {
  return (
    <span className="auth-label-text">
      {text}
      {required && (
        <span className="required-star" aria-hidden="true">
          *
        </span>
      )}
    </span>
  );
}

function AuthTextField({
  label,
  name,
  type = 'text',
  value,
  error,
  onChange,
  onBlur,
  autoComplete,
  placeholder,
  inputMode,
  autoFocus,
  required = true,
  className,
}: {
  label: string;
  name: string;
  type?: 'text' | 'email' | 'tel';
  value: string;
  error: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  autoComplete?: string;
  placeholder?: string;
  inputMode?: 'numeric' | 'email' | 'text';
  autoFocus?: boolean;
  required?: boolean;
  className?: string;
}) {
  const errorId = useId();
  const hasError = Boolean(error);

  return (
    <label className={className}>
      <RequiredLabel text={label} required={required} />
      <span className={`auth-input-wrap${hasError ? ' has-error' : ''}`}>
        <input
          name={name}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          autoComplete={autoComplete}
          placeholder={placeholder}
          inputMode={inputMode}
          autoFocus={autoFocus}
          required={required}
          aria-invalid={hasError || undefined}
          aria-describedby={hasError ? errorId : undefined}
          className={hasError ? 'is-invalid' : undefined}
        />
        {hasError && (
          <span className="auth-input-actions">
            <span className="auth-input-alert" aria-hidden="true">
              <IconAlertCircle />
            </span>
          </span>
        )}
      </span>
      {hasError && (
        <span id={errorId} className="field-error-text" role="alert">
          {error}
        </span>
      )}
    </label>
  );
}

function PasswordField({
  label,
  name,
  value,
  error,
  onChange,
  onBlur,
  autoComplete,
  placeholder,
  autoFocus,
  required = true,
  toggleLabel = 'password',
}: {
  label: string;
  name: string;
  value: string;
  error: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  autoComplete?: string;
  placeholder?: string;
  autoFocus?: boolean;
  required?: boolean;
  toggleLabel?: string;
}) {
  const [visible, setVisible] = useState(false);
  const errorId = useId();
  const hasError = Boolean(error);

  return (
    <label>
      <RequiredLabel text={label} required={required} />
      <span className={`auth-input-wrap has-toggle${hasError ? ' has-error' : ''}`}>
        <input
          name={name}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          autoComplete={autoComplete}
          placeholder={placeholder}
          autoFocus={autoFocus}
          required={required}
          aria-invalid={hasError || undefined}
          aria-describedby={hasError ? errorId : undefined}
          className={hasError ? 'is-invalid' : undefined}
        />
        <span className="auth-input-actions">
          {hasError && (
            <span className="auth-input-alert" aria-hidden="true">
              <IconAlertCircle />
            </span>
          )}
          <button
            type="button"
            className="password-toggle-btn"
            aria-label={visible ? `Hide ${toggleLabel}` : `Show ${toggleLabel}`}
            aria-pressed={visible}
            onClick={() => setVisible((shown) => !shown)}
          >
            {visible ? <IconEyeOff /> : <IconEye />}
          </button>
        </span>
      </span>
      {hasError && (
        <span id={errorId} className="field-error-text" role="alert">
          {error}
        </span>
      )}
    </label>
  );
}

function SignInForm({
  onAuthenticated,
  onChangeView,
}: AuthFlowProps & { onChangeView: (view: AuthView) => void }) {
  const [serverError, setServerError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const emailError = emailTouched ? getAuthEmailError(email) : '';
  const passwordError = passwordTouched ? getSignInPasswordError(password) : '';

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setEmailTouched(true);
    setPasswordTouched(true);
    setServerError('');
    if (getAuthEmailError(email) || getSignInPasswordError(password)) {
      return;
    }
    const trimmedEmail = email.trim();
    setSubmitting(true);
    api
      .signIn(trimmedEmail, password)
      .then(() => onAuthenticated(trimmedEmail))
      .catch((e: Error) => setServerError(e.message))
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
        {serverError && (
          <div className="auth-alert" role="alert">
            {serverError}
          </div>
        )}
        <AuthTextField
          label="Email address"
          name="email"
          type="email"
          value={email}
          error={emailError}
          onChange={(next) => {
            setEmail(next);
            if (serverError) setServerError('');
          }}
          onBlur={() => setEmailTouched(true)}
          autoComplete="email"
          placeholder="name@dealership.com"
          autoFocus
        />
        <PasswordField
          label="Password"
          name="password"
          value={password}
          error={passwordError}
          onChange={(next) => {
            setPassword(next);
            if (serverError) setServerError('');
          }}
          onBlur={() => setPasswordTouched(true)}
          autoComplete="current-password"
          placeholder="Enter your password"
          toggleLabel="password"
        />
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
  const [serverError, setServerError] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [terms, setTerms] = useState(false);
  const [touched, setTouched] = useState({
    firstName: false,
    lastName: false,
    email: false,
    phone: false,
    password: false,
    confirmation: false,
    terms: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const termsErrorId = useId();

  const touch = (field: keyof typeof touched) =>
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));

  const firstNameError = touched.firstName ? getRequiredNameError(firstName, 'first name') : '';
  const lastNameError = touched.lastName ? getRequiredNameError(lastName, 'last name') : '';
  const emailError = touched.email ? getAuthEmailError(email) : '';
  const phoneError = touched.phone ? getRegistrationPhoneError(phone) : '';
  const passwordError = touched.password ? getNewPasswordError(password) : '';
  const confirmError = touched.confirmation ? getConfirmPasswordError(password, confirmation) : '';
  const termsError = touched.terms && !terms ? TERMS_REQUIRED_ERROR : '';

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setTouched({
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      password: true,
      confirmation: true,
      terms: true,
    });
    setServerError('');

    const hasErrors = Boolean(
      getRequiredNameError(firstName, 'first name') ||
        getRequiredNameError(lastName, 'last name') ||
        getAuthEmailError(email) ||
        getRegistrationPhoneError(phone) ||
        getNewPasswordError(password) ||
        getConfirmPasswordError(password, confirmation) ||
        !terms,
    );
    if (hasErrors) return;

    setSubmitting(true);
    api
      .signUp({
        email: email.trim(),
        password,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        customerType,
      })
      .then(() => onChangeView('account-created'))
      .catch((e: Error) => setServerError(e.message))
      .finally(() => setSubmitting(false));
  }

  return (
    <>
      <div className="auth-heading">
        <p className="eyebrow">Customer registration</p>
        <h2>Create account</h2>
        <span>Enter your information to create a Toyota customer account.</span>
      </div>
      <form className="auth-form auth-registration" onSubmit={submit} noValidate>
        {serverError && (
          <div className="auth-alert auth-wide" role="alert">
            {serverError}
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
        <AuthTextField
          label="First name"
          name="first"
          value={firstName}
          error={firstNameError}
          onChange={setFirstName}
          onBlur={() => touch('firstName')}
          autoComplete="given-name"
        />
        <AuthTextField
          label="Last name"
          name="last"
          value={lastName}
          error={lastNameError}
          onChange={setLastName}
          onBlur={() => touch('lastName')}
          autoComplete="family-name"
        />
        <AuthTextField
          className="auth-wide"
          label="Email address"
          name="email"
          type="email"
          value={email}
          error={emailError}
          onChange={(next) => {
            setEmail(next);
            if (serverError) setServerError('');
          }}
          onBlur={() => touch('email')}
          autoComplete="email"
        />
        <AuthTextField
          label="Phone number"
          name="phone"
          type="tel"
          inputMode="numeric"
          placeholder="09171234567"
          value={phone}
          error={phoneError}
          onChange={setPhone}
          onBlur={() => touch('phone')}
          autoComplete="tel"
        />
        <label>
          <RequiredLabel text="Customer type" />
          <input value={customerType} readOnly required />
        </label>
        <PasswordField
          label="Password"
          name="password"
          value={password}
          error={passwordError}
          onChange={setPassword}
          onBlur={() => touch('password')}
          autoComplete="new-password"
          toggleLabel="password"
        />
        <PasswordField
          label="Confirm password"
          name="confirmation"
          value={confirmation}
          error={confirmError}
          onChange={setConfirmation}
          onBlur={() => touch('confirmation')}
          autoComplete="new-password"
          toggleLabel="confirm password"
        />
        <div className="checkbox-field-wrap auth-wide">
          <label className="checkbox-label">
            <input
              name="terms"
              type="checkbox"
              checked={terms}
              onChange={(event) => {
                setTerms(event.target.checked);
                touch('terms');
              }}
              required
              aria-invalid={Boolean(termsError) || undefined}
              aria-describedby={termsError ? termsErrorId : undefined}
            />
            <span>
              I agree to the Terms & Conditions and Privacy Policy.
              <span className="required-star" aria-hidden="true">
                {' '}*
              </span>
            </span>
          </label>
          {termsError && (
            <span id={termsErrorId} className="field-error-text" role="alert">
              <IconAlertCircle />
              <span>{termsError}</span>
            </span>
          )}
        </div>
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
  const [emailTouched, setEmailTouched] = useState(false);
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const emailError = emailTouched ? getAuthEmailError(email) : '';

  function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setEmailTouched(true);
    setServerError('');
    if (getAuthEmailError(email)) return;
    const trimmedEmail = email.trim();
    setSubmitting(true);
    api
      .requestPasswordReset(trimmedEmail)
      .then(() => onSent(trimmedEmail))
      .catch((e: Error) => setServerError(e.message))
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
        {serverError && (
          <div className="auth-alert" role="alert">
            {serverError}
          </div>
        )}
        <AuthTextField
          label="Email address"
          name="email"
          type="email"
          value={email}
          error={emailError}
          onChange={(next) => {
            setEmail(next);
            if (serverError) setServerError('');
          }}
          onBlur={() => setEmailTouched(true)}
          autoComplete="email"
          placeholder="name@dealership.com"
          autoFocus
        />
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
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [confirmTouched, setConfirmTouched] = useState(false);
  const [serverPasswordError, setServerPasswordError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const passwordError = (passwordTouched ? getNewPasswordError(password) : '') || serverPasswordError;
  const confirmError = confirmTouched ? getConfirmPasswordError(password, confirmation) : '';

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setPasswordTouched(true);
    setConfirmTouched(true);
    setServerPasswordError('');
    if (getNewPasswordError(password) || getConfirmPasswordError(password, confirmation)) {
      return;
    }
    setSubmitting(true);
    api
      .updatePassword(password)
      .then(() => onChangeView('password-updated'))
      .catch((e: Error) => setServerPasswordError(e.message))
      .finally(() => setSubmitting(false));
  }

  return (
    <>
      <div className="auth-heading">
        <p className="eyebrow">Create a new password</p>
        <h2>Reset your password</h2>
        <span>Use 8 or more alphanumeric characters with at least one uppercase letter and one number.</span>
      </div>
      <form className="auth-form" onSubmit={submit} noValidate>
        <PasswordField
          label="New password"
          name="password"
          value={password}
          error={passwordError}
          onChange={(next) => {
            setPassword(next);
            if (serverPasswordError) setServerPasswordError('');
          }}
          onBlur={() => setPasswordTouched(true)}
          autoComplete="new-password"
          autoFocus
          toggleLabel="new password"
        />
        <PasswordField
          label="Confirm new password"
          name="confirmation"
          value={confirmation}
          error={confirmError}
          onChange={setConfirmation}
          onBlur={() => setConfirmTouched(true)}
          autoComplete="new-password"
          toggleLabel="confirm new password"
        />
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
