import React, { useState } from 'react';
import { buildApiUrl } from "../config";
import { useNavigate } from 'react-router-dom';
import './EmailVerification.css';

function CodeVerification() {
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  const navigate = useNavigate();

  // Submit verification code
  const submitVerificationCode = async () => {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const email = localStorage.getItem('email'); // email should be saved on registration
      const response = await fetch(buildApiUrl('/api/auth/verify-code'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code }),
      });
      const data = await response.json();
      if (response.ok) {
        setMessage('Code verified successfully! You can now log in.');
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setError(data.message || 'Invalid verification code');
      }
    } catch {
      setError('An error occurred. Please try again.');
    }
    setLoading(false);
  };

  // Resend verification code
  const resendVerificationCode = async () => {
    setResendLoading(true);
    setResendSuccess(false);
    setError('');
    setMessage('');
    try {
      const email = localStorage.getItem('email');
      const response = await fetch(buildApiUrl('/api/auth/resend-verification'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (response.ok) {
        setResendSuccess(true);
        setMessage('Verification code sent! Please check your email.');
      } else {
        setError(data.message || 'Failed to resend verification code');
      }
    } catch {
      setError('An error occurred. Please try again.');
    }
    setResendLoading(false);
  };

  return (
    <div className="verification-page">
      <div className="verification-container">
        <h1>Smart Pet ID System</h1>
        <p>Enter your verification code</p>

        <div className="verification-content">
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="6-digit code"
            maxLength={6}
            className="code-input"
          />
          <button
            className="btn-primary"
            onClick={submitVerificationCode}
            disabled={loading || !code}
          >
            {loading ? 'Verifying...' : 'Verify Code'}
          </button>
          <button
            className="btn-secondary"
            onClick={resendVerificationCode}
            disabled={resendLoading}
            style={{ marginLeft: '10px' }}
          >
            {resendLoading ? 'Sending...' : 'Resend Code'}
          </button>

          {resendSuccess && <p className="success-message">✅ Code sent!</p>}
          {message && <p className="success-message">{message}</p>}
          {error && <p className="error-message">{error}</p>}

          <button
            className="btn-secondary"
            onClick={() => navigate('/login')}
            style={{ marginTop: '15px' }}
          >
            Back to Login
          </button>
        </div>
      </div>
    </div>
  );
}

export default CodeVerification;
