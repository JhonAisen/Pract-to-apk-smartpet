import React, { useState } from "react";
import { buildApiUrl } from "../config";
import { useNavigate, useLocation } from "react-router-dom";
import "./ResetPasswordPage.css";

function ResetPasswordPage() {
  const [step, setStep] = useState(1); // 1: email, 2: code, 3: new password
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [passwords, setPasswords] = useState({
    password: "",
    password_confirmation: "",
  });
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Pre-fill email if coming from forgot password page
  React.useEffect(() => {
    if (location.state?.email) {
      setEmail(location.state.email);
      setStep(2); // Skip email step if email is provided
    }
  }, [location.state]);

  const handleSendCode = async (e) => {
    e.preventDefault();
    setStatus("");
    setLoading(true);
    try {
      const res = await fetch(buildApiUrl('/api/auth/forgot-password'), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatus("Reset code sent to your email.");
        setStep(2);
      } else {
        setStatus(data.message || "Unable to send reset code.");
      }
    } catch (_) {
      setStatus("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e) => {
    e.preventDefault();
    setStatus("");
    setLoading(true);
    try {
      const res = await fetch(buildApiUrl('/api/auth/verify-reset-code'), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatus("Code verified successfully.");
        setStep(3);
      } else {
        setStatus(data.message || "Invalid or expired code.");
      }
    } catch (_) {
      setStatus("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (passwords.password !== passwords.password_confirmation) {
      setStatus("Passwords do not match.");
      return;
    }
    setStatus("");
    setLoading(true);
    try {
      const res = await fetch(buildApiUrl('/api/auth/reset-password'), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          code,
          password: passwords.password,
          password_confirmation: passwords.password_confirmation,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatus("Password reset successfully! Redirecting to login...");
        setShowSuccess(true);
        setTimeout(() => navigate("/login"), 2000);
      } else {
        setStatus(data.message || "Password reset failed.");
      }
    } catch (_) {
      setStatus("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = (e) => {
    setPasswords({ ...passwords, [e.target.name]: e.target.value });
  };

  const getStepTitle = () => {
    switch (step) {
      case 1: return "Reset Password";
      case 2: return "Verify Code";
      case 3: return "New Password";
      default: return "Reset Password";
    }
  };

  const getStepSubtitle = () => {
    switch (step) {
      case 1: return "Enter your email address to receive a reset code.";
      case 2: return `Enter the 6-digit code sent to ${email}`;
      case 3: return "Create a new password for your account.";
      default: return "Reset your password";
    }
  };

  return (
    <div className="reset-password-page">
      <div className="reset-password-container">
        <div className="reset-password-header">
          <div className="logo-section">
            <div className="logo-icon">
              <img
                src="/logo.png"
                alt="Smart Pet Identification"
                className="logo-img"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  if (e.currentTarget.nextSibling) {
                    e.currentTarget.nextSibling.style.display = 'block';
                  }
                }}
              />
              <svg viewBox="0 0 24 24" fill="currentColor" style={{ display: 'none' }}>
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
              </svg>
            </div>
            <h1 className="reset-password-title">{getStepTitle()}</h1>
            <p className="reset-password-subtitle">{getStepSubtitle()}</p>
          </div>
        </div>

        <div className="reset-password-content">
          {showSuccess ? (
            <div className="success-state">
              <div className="success-icon">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                </svg>
              </div>
              <h2>Password Reset Complete!</h2>
              <p>Your password has been successfully reset.</p>
              <p className="redirect-text">Redirecting to login page...</p>
            </div>
          ) : (
            <>
              {/* Step 1: Email */}
              {step === 1 && (
                <form className="reset-password-form" onSubmit={handleSendCode}>
                  <div className="form-group">
                    <label htmlFor="email" className="form-label">Email Address</label>
                    <div className="input-wrapper">
                      <div className="input-icon">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                          <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>
                        </svg>
                      </div>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        placeholder="Enter your email address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="form-input"
                      />
                    </div>
                  </div>

                  {status && (
                    <div className={`status-message ${status.includes('sent') ? 'success' : 'error'}`}>
                      <div className="status-icon">
                        {status.includes('sent') ? (
                          <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                          </svg>
                        ) : (
                          <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11H7v-2h10v2z"/>
                          </svg>
                        )}
                      </div>
                      <span>{status}</span>
                    </div>
                  )}

                  <button 
                    type="submit" 
                    disabled={loading}
                    className="submit-button"
                  >
                    {loading ? (
                      <>
                        <div className="loading-spinner"></div>
                        Sending Code...
                      </>
                    ) : (
                      <>
                        <svg viewBox="0 0 24 24" fill="currentColor">
                          <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
                        </svg>
                        Send Reset Code
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* Step 2: Verify Code */}
              {step === 2 && (
                <form className="reset-password-form" onSubmit={handleVerifyCode}>
                  <div className="form-group">
                    <label className="form-label">Email Address</label>
                    <div className="input-wrapper">
                      <div className="input-icon">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                          <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>
                        </svg>
                      </div>
                      <input
                        type="email"
                        value={email}
                        disabled
                        className="form-input disabled"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="code" className="form-label">Verification Code</label>
                    <div className="input-wrapper">
                      <div className="input-icon">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z"/>
                        </svg>
                      </div>
                      <input
                        type="text"
                        id="code"
                        name="code"
                        placeholder="Enter 6-digit code"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        maxLength="6"
                        required
                        className="form-input code-input"
                      />
                    </div>
                  </div>

                  {status && (
                    <div className={`status-message ${status.includes('verified') ? 'success' : 'error'}`}>
                      <div className="status-icon">
                        {status.includes('verified') ? (
                          <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                          </svg>
                        ) : (
                          <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11H7v-2h10v2z"/>
                          </svg>
                        )}
                      </div>
                      <span>{status}</span>
                    </div>
                  )}

                  <button 
                    type="submit" 
                    disabled={loading}
                    className="submit-button"
                  >
                    {loading ? (
                      <>
                        <div className="loading-spinner"></div>
                        Verifying...
                      </>
                    ) : (
                      <>
                        <svg viewBox="0 0 24 24" fill="currentColor">
                          <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                        </svg>
                        Verify Code
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* Step 3: New Password */}
              {step === 3 && (
                <form className="reset-password-form" onSubmit={handleResetPassword}>
                  <div className="form-group">
                    <label className="form-label">Email Address</label>
                    <div className="input-wrapper">
                      <div className="input-icon">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                          <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>
                        </svg>
                      </div>
                      <input
                        type="email"
                        value={email}
                        disabled
                        className="form-input disabled"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="password" className="form-label">New Password</label>
                    <div className="input-wrapper">
                      <div className="input-icon">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                          <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>
                        </svg>
                      </div>
                      <input
                        type="password"
                        id="password"
                        name="password"
                        placeholder="Enter new password"
                        value={passwords.password}
                        onChange={handlePasswordChange}
                        required
                        className="form-input"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="password_confirmation" className="form-label">Confirm New Password</label>
                    <div className="input-wrapper">
                      <div className="input-icon">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                          <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>
                        </svg>
                      </div>
                      <input
                        type="password"
                        id="password_confirmation"
                        name="password_confirmation"
                        placeholder="Confirm new password"
                        value={passwords.password_confirmation}
                        onChange={handlePasswordChange}
                        required
                        className="form-input"
                      />
                    </div>
                  </div>

                  {status && (
                    <div className={`status-message ${status.includes('successfully') ? 'success' : 'error'}`}>
                      <div className="status-icon">
                        {status.includes('successfully') ? (
                          <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                          </svg>
                        ) : (
                          <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11H7v-2h10v2z"/>
                          </svg>
                        )}
                      </div>
                      <span>{status}</span>
                    </div>
                  )}

                  <button 
                    type="submit" 
                    disabled={loading}
                    className="submit-button"
                  >
                    {loading ? (
                      <>
                        <div className="loading-spinner"></div>
                        Resetting Password...
                      </>
                    ) : (
                      <>
                        <svg viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                        </svg>
                        Reset Password
                      </>
                    )}
                  </button>
                </form>
              )}
            </>
          )}

          <div className="reset-password-footer">
            {step === 1 && (
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="back-button"
              >
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/>
                </svg>
                Back to Login
              </button>
            )}

            {step === 2 && (
              <div className="step-buttons">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="back-button"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/>
                  </svg>
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/login")}
                  className="cancel-button"
                >
                  Cancel
                </button>
              </div>
            )}

            {step === 3 && (
              <button
                type="button"
                onClick={() => setStep(2)}
                className="back-button"
              >
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/>
                </svg>
                Back
              </button>
            )}

            <p className="help-text">
              Remember your password?{" "}
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="link-button"
              >
                Sign in here
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ResetPasswordPage;
