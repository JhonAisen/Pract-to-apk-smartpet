import React, { useState, useEffect } from "react";
import { buildApiUrl } from "../config";
import "./ProfilePage.css";

function ProfilePage() {
  const [profile, setProfile] = useState({
    first_name: "",
    last_name: "",
    email: "",
    contact_number: "",
    address: "",
    bio: "",
    profile_img: "",
  });

  const [passwords, setPasswords] = useState({
    current_password: "",
    new_password: "",
    new_password_confirmation: "",
  });

  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState({ open: false, type: 'info', message: '' });
  const [showPw, setShowPw] = useState({ current: false, next: false, confirm: false });

  const handleBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = '/dashboard';
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      window.location.href = "/login";
      return;
    }
    fetch(buildApiUrl('/api/user'), {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        const text = await res.text();
        const data = text ? JSON.parse(text) : {};
        try {
          // Log the raw payload to help diagnose field names/shape differences
          console.log("/api/user payload:", data);
        } catch {}

        // Support common shapes: { user: {...} }, or values on root
        const uRoot =
          data?.data?.user ??
          data?.user ??
          data?.data ??
          data ?? {};
        const u = uRoot || {};

        // Derive names with robust fallbacks, including splitting a full name
        const fullName = u.name || u.full_name || u.display_name || "";
        let derivedFirst =
          u.first_name ||
          u.firstName ||
          u.given_name ||
          u.fname ||
          "";
        let derivedLast =
          u.last_name ||
          u.lastName ||
          u.family_name ||
          u.lname ||
          "";
        if ((!derivedFirst || !derivedLast) && fullName) {
          const parts = fullName.trim().split(/\s+/);
          if (!derivedFirst) derivedFirst = parts[0] || "";
          if (!derivedLast) derivedLast = parts.length > 1 ? parts.slice(1).join(" ") : "";
        }

        setProfile({
          first_name: derivedFirst,
          last_name: derivedLast,
          email: u.email || "",
          contact_number:
            u.contact_number ||
            u.phone ||
            "",
          address: u.address || "",
          bio: u.bio || "",
          profile_img: u.image || u.profile_img || "",
        });
        setLoading(false);
      });
  }, []);

  const handlePasswordChange = (e) => {
    setPasswords({ ...passwords, [e.target.name]: e.target.value });
  };

  

  // 🔥 Unified Save Function
  const handleSave = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");

    try {
      // Only proceed if password fields are filled
      const isPasswordProvided = !!(passwords.current_password || passwords.new_password || passwords.new_password_confirmation);
      if (!isPasswordProvided) {
        setNotice({ open: true, type: 'error', message: 'No changes to save. Enter your current and new password to update.' });
        return;
      }

      // 1) Update Password (validate and submit)
      if (isPasswordProvided) {
        if (!passwords.current_password || !passwords.new_password || !passwords.new_password_confirmation) {
          setNotice({ open: true, type: 'error', message: 'Please enter your current password and confirm the new password.' });
          return;
        }
        if (passwords.new_password !== passwords.new_password_confirmation) {
          setNotice({ open: true, type: 'error', message: 'New password and confirmation do not match.' });
          return;
        }
        const passRes = await fetch(
          buildApiUrl('/api/user/change-password'),
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              current_password: passwords.current_password,
              new_password: passwords.new_password,
              new_password_confirmation: passwords.new_password_confirmation,
            }),
          }
        );
         if (!passRes.ok) {
          const errText = await passRes.text();
          let message = "Password update failed";
          try {
            const errJson = errText ? JSON.parse(errText) : {};
            message = errJson.message || message;
          } catch {}
           throw new Error(message);
        }
        // Clear password fields after successful change
        setPasswords({ current_password: "", new_password: "", new_password_confirmation: "" });
      }

      setNotice({ open: true, type: 'success', message: 'Password updated successfully.' });
    } catch (error) {
      setNotice({ open: true, type: 'error', message: error.message || 'Something went wrong.' });
    }
  };

  if (loading) return <div className="profile-container">Loading...</div>;

  return (
    <>
      <header className="profile-header">
        <div className="profile-header-left">
          <div className="profile-logo">
            <div className="profile-logo-icon">
              <img src="/logo.png" alt="Smart Pet Identification" className="profile-logo-img" onError={(e)=>{ e.currentTarget.style.display='none'; }} />
            </div>
            <span className="profile-logo-text">Smart Pet Identification</span>
          </div>
        </div>
        <div className="profile-header-right">
          <div className="profile-user">
            <div className="profile-avatar">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
            </div>
            <div className="profile-user-info">
              <div className="profile-user-name">{[profile.first_name, profile.last_name].filter(Boolean).join(' ') || 'User'}</div>
              <div className="profile-user-email">{profile.email}</div>
            </div>
          </div>
        </div>
      </header>
      <div className="profile-container">
      <div className="back-row">
        <button type="button" className="back-btn" onClick={handleBack}>← Back</button>
      </div>
      <h1>Profile Settings</h1>
      <form onSubmit={handleSave}>
        {/* Security Settings */}
        <div className="card security-card">
          <div className="card-title">
            <span className="title-icon" aria-hidden>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2C8.686 2 6 4.686 6 8v2H5a1 1 0 00-1 1v9a1 1 0 001 1h14a1 1 0 001-1v-9a1 1 0 00-1-1h-1V8c0-3.314-2.686-6-6-6zm-4 8V8a4 4 0 118 0v2H8z" fill="currentColor"/></svg>
            </span>
            <span className="title-text">Security Settings</span>
          </div>

          <div className="field span-2">
            <label>Current Password</label>
            <div className="input-wrap">
              <input
                type={showPw.current ? 'text' : 'password'}
                name="current_password"
                placeholder="Current Password"
                autoComplete="current-password"
                value={passwords.current_password}
                onChange={handlePasswordChange}
              />
              <button type="button" className="toggle-visibility" onClick={() => setShowPw({ ...showPw, current: !showPw.current })} aria-label={showPw.current ? 'Hide password' : 'Show password'}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 5C7 5 2.73 8.11 1 12c1.73 3.89 6 7 11 7s9.27-3.11 11-7c-1.73-3.89-6-7-11-7zm0 12a5 5 0 110-10 5 5 0 010 10z" fill="currentColor"/></svg>
              </button>
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label>New Password</label>
              <div className="input-wrap">
                <input
                  type={showPw.next ? 'text' : 'password'}
                  name="new_password"
                  placeholder="New Password"
                  autoComplete="new-password"
                  value={passwords.new_password}
                  onChange={handlePasswordChange}
                />
                <button type="button" className="toggle-visibility" onClick={() => setShowPw({ ...showPw, next: !showPw.next })} aria-label={showPw.next ? 'Hide password' : 'Show password'}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 5C7 5 2.73 8.11 1 12c1.73 3.89 6 7 11 7s9.27-3.11 11-7c-1.73-3.89-6-7-11-7zm0 12a5 5 0 110-10 5 5 0 010 10z" fill="currentColor"/></svg>
                </button>
              </div>
            </div>
            <div className="field">
              <label>Confirm New Password</label>
              <div className="input-wrap">
                <input
                  type={showPw.confirm ? 'text' : 'password'}
                  name="new_password_confirmation"
                  placeholder="Confirm New Password"
                  autoComplete="new-password"
                  value={passwords.new_password_confirmation}
                  onChange={handlePasswordChange}
                />
                <button type="button" className="toggle-visibility" onClick={() => setShowPw({ ...showPw, confirm: !showPw.confirm })} aria-label={showPw.confirm ? 'Hide password' : 'Show password'}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 5C7 5 2.73 8.11 1 12c1.73 3.89 6 7 11 7s9.27-3.11 11-7c-1.73-3.89-6-7-11-7zm0 12a5 5 0 110-10 5 5 0 010 10z" fill="currentColor"/></svg>
                </button>
              </div>
            </div>
          </div>
        </div>

         {/* Personal Information */}
        <div className="card">
          <h2>Personal Information</h2>
          <div className="info-grid">
            <div className="info-item">
              <label>First Name</label>
              <div className="info-value">{profile.first_name || "-"}</div>
            </div>
            <div className="info-item">
              <label>Last Name</label>
              <div className="info-value">{profile.last_name || "-"}</div>
            </div>
            <div className="info-item">
              <label>Email</label>
              <div className="info-value">{profile.email || "-"}</div>
            </div>
            <div className="info-item">
              <label>Phone Number</label>
              <div className="info-value">{profile.contact_number || "-"}</div>
            </div>
            <div className="info-item">
              <label>Address</label>
              <div className="info-value">{profile.address || "-"}</div>
            </div>
        </div>
        </div>
        <div className="save-bar">
          <button type="submit" className="save-btn">Save Changes</button>
        </div>
      </form>
      </div>

      {notice.open && (
        <div className="notice-overlay" onClick={() => setNotice({ ...notice, open: false })}>
          <div className={`notice-card ${notice.type}`} onClick={(e)=>e.stopPropagation()}>
            <div className="notice-title">{notice.type === 'success' ? 'Success' : 'Notice'}</div>
            <div className="notice-message">{notice.message}</div>
            <div className="notice-actions">
              <button className="notice-btn" onClick={() => setNotice({ ...notice, open: false })}>OK</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default ProfilePage;
