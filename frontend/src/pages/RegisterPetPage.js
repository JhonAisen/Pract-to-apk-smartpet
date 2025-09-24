import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./RegisterPetPage.css";
import { buildApiUrl } from "../config";

function RegisterPetPage() {
  const [form, setForm] = useState({
    name: "",
    species: "",
    breed: "",
    color: "",
    age: "",
    gender: "",
    address: "",
    contact_number: "",
    medical_info: "",
    photo: null,
  });
  const [loading, setLoading] = useState(false);
  const [qrData, setQrData] = useState(null);
  const [uploadHover, setUploadHover] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [user, setUser] = useState(null);
  const fileInputRef = useRef(null);
  const profileMenuRef = useRef(null);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (files) {
      setForm({ ...form, [name]: files[0] });
    } else {
      setForm({ ...form, [name]: value });
    }
  };

  const onDropFiles = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const files = e.dataTransfer?.files;
    if (files && files[0]) {
      setForm({ ...form, photo: files[0] });
    }
    setUploadHover(false);
  };

  const openFilePicker = () => fileInputRef.current && fileInputRef.current.click();

  // Fetch user data on component mount
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    // Fetch user information
    fetch(buildApiUrl('/api/user'), {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (res.status === 401) {
          localStorage.removeItem("token");
          navigate("/login");
          return;
        }
        const text = await res.text();
        const data = text ? JSON.parse(text) : {};
        const uRoot = data?.data?.user ?? data?.user ?? data?.data ?? data ?? {};
        setUser(uRoot);
      })
      .catch(() => {});
  }, [navigate]);

  // Close profile menu on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setShowProfileMenu(false);
      }
    }
    if (showProfileMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showProfileMenu]);

  const handleProfileClick = () => {
    setShowProfileMenu((prev) => !prev);
  };

  const handleGoToProfile = () => {
    setShowProfileMenu(false);
    navigate("/profile");
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    window.location.href = "/login";
  };

  // Get user's full name
  const getUserName = () => {
    if (!user) return "User";
    const firstName = user.first_name || user.firstName || "";
    const lastName = user.last_name || user.lastName || "";
    return `${firstName} ${lastName}`.trim() || user.email || "User";
  };

  const buildPublicUrlFromToken = (token) => `${window.location.origin}/p/${token}`;
  const buildQrImageUrlFromToken = (token, _size = 300) => `${(window.__PUBLIC_BASE__ || window.location.origin)}/qrcodes/${token}.png`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const token = localStorage.getItem("token");
    if (!token) {
      alert("You must be logged in.");
      navigate("/login");
      return;
    }

    const formData = new FormData();
    Object.entries(form).forEach(([key, value]) => formData.append(key, value));

    try {
      const response = await fetch(buildApiUrl('/api/pets'), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        const token = data?.qr?.token || data?.token || data?.pet?.qr_token || data?.qr_token || "";
        const imageUrl = token ? buildQrImageUrlFromToken(token, 300) : data?.qr?.image_url;
        setQrData({ token, image_url: imageUrl, debug_info: data });
      } else {
        alert("Pet registration failed: " + (data.message || JSON.stringify(data.errors)));
      }
    } catch (error) {
      alert("Pet registration failed: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  if (qrData) {
    // Show QR code after successful registration as modal overlay
    return (
      <div className="qr-overlay" onClick={() => setQrData(null)}>
        <div className="qr-modal" onClick={(e)=> e.stopPropagation()}>
          <div className="qr-card">
            <button className="qr-close-btn" onClick={()=> setQrData(null)} aria-label="Close">×</button>
          <div className="qr-header">
            <h2 className="qr-title">Pet Registered Successfully!</h2>
            <div className="qr-subtitle">Scan or print this QR code for your pet</div>
          </div>
          <div className="qr-body">
            <div className="qr-frame">
              <img 
                src={(qrData.image_url || (qrData.token ? buildQrImageUrlFromToken(qrData.token, 300) : '')) + `?t=${Date.now()}`}
             alt="Pet QR Code" 
             className="qr-image"
             onError={(e) => {
                  const token = qrData.token;
                  if (token) {
                    e.currentTarget.src = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(buildPublicUrlFromToken(token))}`;
                  } else {
                    e.currentTarget.style.display = "none";
                  }
                }}
              />
           </div>
            <div className="qr-token"><b>QR Token:</b> {qrData.token}</div>
            <div className="qr-actions">
              <button className="btn secondary" onClick={() => navigate("/dashboard")}>Back to Dashboard</button>
           <button 
                className="btn warning"
             onClick={() => {
               const w = window.open('', '_blank');
               if (!w) return;
               const html = `<!doctype html><html><head><title>Print QR Code</title><meta charset="utf-8"/><style>
                 @media print { body { margin:0; } .qr { width: 80vw; max-width: 600px; } }
                 body { display:flex; flex-direction:column; align-items:center; justify-content:center; height:100vh; font-family: Arial, sans-serif; padding: 24px; }
                 .info { text-align:center; margin-bottom: 16px; }
               </style></head><body>
                 <div class="info">
                   <h2>Pet QR Code</h2>
                   <p>Token: ${qrData.token}</p>
                 </div>
                    <img class="qr" src="${qrData.image_url || (qrData.token ? buildQrImageUrlFromToken(qrData.token, 512) : '')}" alt="QR Code"/>
                 <script>window.onload = function(){ window.print(); setTimeout(function(){ window.close(); }, 300); }</script>
               </body></html>`;
               w.document.open();
               w.document.write(html);
               w.document.close();
             }}
           >
             Print QR Code
           </button>
            </div>
          </div>
        </div>
         </div>
      </div>
    );
  }

  return (
    <div className="register-page">
      <header className="dashboard-header">
        <div className="header-left">
          <div className="logo">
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
            <span className="logo-text">Smart Pet Identification</span>
          </div>
          <div className="user-badges">
            <span className="badge owner-badge">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
              </svg>
              Owner
            </span>
            <span className="badge verified-badge">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z"/>
              </svg>
              Verified
            </span>
          </div>
        </div>
        <div className="header-right">
          <button className="notification-btn">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/>
            </svg>
            <span className="notification-label">Notifications</span>
          </button>
          <div className="profile-menu-container" ref={profileMenuRef}>
            <div className="user-profile" onClick={handleProfileClick}>
              <div className="profile-avatar">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                </svg>
              </div>
              <div className="profile-info">
                <div className="profile-name">{getUserName()}</div>
                <div className="profile-email">{user?.email || ""}</div>
              </div>
            </div>
            {showProfileMenu && (
              <div className="profile-dropdown">
                <div className="profile-card">
                  <div className="profile-card-avatar">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                    </svg>
                  </div>
                  <div className="profile-card-info">
                    <div className="profile-card-name">{getUserName()}</div>
                    <div className="profile-card-email">{user?.email || ""}</div>
                    <div className="profile-card-badges">
                      <span className="badge owner-badge">
                        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
                        Owner
                      </span>
                      <span className="badge verified-badge">
                        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z"/></svg>
                        Verified
                      </span>
                    </div>
                  </div>
                </div>
                <div className="profile-menu-list">
                  <button className="profile-menu-item" onClick={handleGoToProfile}>
                    <span>Profile Settings</span>
                  </button>
                  <button className="profile-menu-item danger" onClick={handleLogout}>
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="register-content">
        <h1 className="register-title">Register Your Pet</h1>
        <p className="register-subtitle">Create a comprehensive digital profile for your beloved companion</p>

        <div className="progress">
          <div className="progress-bar" style={{ width: "0%" }} />
          <div className="progress-label">0% complete</div>
        </div>

        <form className="register-grid" onSubmit={handleSubmit} encType="multipart/form-data">
          <section className="card upload-card"
            onDragOver={(e)=>{e.preventDefault(); setUploadHover(true);}}
            onDragLeave={()=>setUploadHover(false)}
            onDrop={onDropFiles}
          >
            <div className="card-title">
              <div className="title-icon cam">📷</div>
              <div>
                <div className="title-main">Pet Photo</div>
                <div className="title-sub">Add a recent photo of your pet</div>
              </div>
            </div>
            <div className={`upload-box ${uploadHover ? 'hover' : ''}`} onClick={openFilePicker}>
              {form.photo ? (
                <div className="upload-preview">
                  <img src={URL.createObjectURL(form.photo)} alt="preview" />
                </div>
              ) : (
                <div className="upload-empty">
                  <div className="camera">📷</div>
                  <div className="upload-title">Upload Pet Photo</div>
                  <div className="upload-sub">Drag & drop or click to select a photo</div>
                  <div className="upload-hint">Recommended: Clear, recent photo showing your pet's face</div>
                </div>
              )}
              <input ref={fileInputRef} type="file" name="photo" accept="image/*" onChange={handleChange} style={{ display: 'none' }} required />
            </div>
          </section>

          <section className="card info-card">
            <div className="card-title">
              <div className="title-icon paw">🐾</div>
              <div>
                <div className="title-main">Pet Information</div>
                <div className="title-sub">Basic details about your pet</div>
              </div>
            </div>
            <div className="form-grid">
              <div className="field">
                <label>Pet Type *</label>
                <input type="text" name="species" placeholder="Select pet type" value={form.species} onChange={handleChange} required />
              </div>
              <div className="field">
                <label>Pet Name *</label>
                <input type="text" name="name" placeholder="e.g., Buddy, Luna, Max" value={form.name} onChange={handleChange} required />
              </div>
              <div className="field">
                <label>Breed *</label>
                <input type="text" name="breed" placeholder="Select breed" value={form.breed} onChange={handleChange} required />
              </div>
              <div className="field">
                <label>Age Range</label>
                <input type="number" name="age" placeholder="Select age range" value={form.age} onChange={handleChange} required />
              </div>
              <div className="field span-2">
                <label>Color & Distinctive Markings</label>
                <input type="text" name="color" placeholder="Describe your pet's color, markings, and any distinctive features that would help identify them..." value={form.color} onChange={handleChange} />
              </div>
              <div className="field span-2">
                <label>Medical Information & Special Needs</label>
                <textarea name="medical_info" placeholder="Allergies, medications, medical conditions, behavioral notes, special dietary needs..." value={form.medical_info} onChange={handleChange} rows={4} style={{ resize: 'vertical' }} />
              </div>
              <div className="field span-2">
                <label>Gender *</label>
        <select name="gender" value={form.gender} onChange={handleChange} required>
          <option value="">Select Gender</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
        </select>
              </div>
              <div className="field span-2">
                <label>Complete Address *</label>
                <input type="text" name="address" placeholder="Complete Address" value={form.address} onChange={handleChange} required />
              </div>
              <div className="field span-2">
                <label>Contact Number *</label>
                <input type="text" name="contact_number" placeholder="Contact Number" value={form.contact_number} onChange={handleChange} required />
              </div>
            </div>
            <div className="actions">
              <button type="submit" disabled={loading} className="submit-btn">{loading ? 'Registering...' : 'Register Pet'}</button>
            </div>
          </section>
      </form>
      </main>
    </div>
  );
}

export default RegisterPetPage;
