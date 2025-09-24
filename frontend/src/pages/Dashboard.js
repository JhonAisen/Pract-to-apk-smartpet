import React, { useEffect, useState, useRef } from "react";
import { buildApiUrl, buildPublicUrl } from "../config";
import "./Dashboard.css";
import { useNavigate } from "react-router-dom";

function Dashboard() {
  const [pets, setPets] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [viewPet, setViewPet] = useState(null);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileMenuRef = useRef(null);
  const navigate = useNavigate();
  const [lostDetailsPet, setLostDetailsPet] = useState(null);
  const [lostDetails, setLostDetails] = useState({ lastSeenAt: '', lastKnownLocation: '', bounty: '' });
  const [savingLostDetails, setSavingLostDetails] = useState(false);

  // Fetch user's pets and user info after login
  useEffect(() => {
    // Get token from localStorage
    const token = localStorage.getItem("token");
    if (!token) {
      window.location.href = "/login";
      return;
    }


    // Fetch user information
    fetch(buildApiUrl('/api/user'), {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (res.status === 401) {
          localStorage.removeItem("token");
          window.location.href = "/login";
          return;
        }
        const text = await res.text();
        const data = text ? JSON.parse(text) : {};
        const uRoot = data?.data?.user ?? data?.user ?? data?.data ?? data ?? {};
        setUser(uRoot);
      })
      .catch(() => {});

    // Fetch pets
    fetch(buildApiUrl('/api/pets'), {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(async (res) => {
        if (res.status === 401) {
          // Token invalid/expired
          localStorage.removeItem("token");
          window.location.href = "/login";
        }
        const data = await res.json();
        setPets(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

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

  const handleLogout = () => {
    localStorage.removeItem("token");
    window.location.href = "/login";
  };

  const handleRegisterPet = () => {
    window.location.href = "/register-pet";
  };

  const handleProfileClick = () => {
    setShowProfileMenu((prev) => !prev);
  };

  const handleGoToProfile = () => {
    setShowProfileMenu(false);
    navigate("/profile");
  };

  const handleOpenPetView = (pet) => setViewPet(pet);
  const handleClosePetView = () => setViewPet(null);


  const handleDeletePet = async (petId) => {
    const confirmed = window.confirm('Delete this pet? This cannot be undone.');
    if (!confirmed) return;
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(buildApiUrl(`/api/pets/${petId}`), {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.ok) {
        setPets(prev => prev.filter(p => p.id !== petId));
        if (viewPet?.id === petId) setViewPet(null);
        // QR modal removed
      } else {
        console.error('Failed to delete pet');
      }
    } catch (err) {
      console.error('Error deleting pet:', err);
    }
  };

  const handleToggleLost = async (petId) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(buildApiUrl(`/api/pets/${petId}/toggle-lost`), {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        // Update the pet in the local state
        setPets(pets.map(pet => {
          if (pet.id !== petId) return pet;
          const becameLost = !pet.is_lost;
          return becameLost
            ? { ...pet, is_lost: true }
            : { ...pet, is_lost: false, last_seen_at: null, last_known_location: null, bounty: null };
        }));
      } else {
        console.error('Failed to toggle lost status');
      }
    } catch (error) {
      console.error('Error toggling lost status:', error);
    }
  };

  const handleOpenLostDetailsModal = (pet) => {
    setLostDetailsPet(pet);
    setLostDetails({
      lastSeenAt: new Date().toISOString().slice(0, 16),
      lastKnownLocation: pet.address || '',
      bounty: ''
    });
  };

  const handleCloseLostDetailsModal = () => {
    setLostDetailsPet(null);
    setSavingLostDetails(false);
  };

  const handleSaveLostDetails = async () => {
    if (!lostDetailsPet) return;
    try {
      setSavingLostDetails(true);
      const token = localStorage.getItem("token");
      const response = await fetch(buildApiUrl(`/api/pets/${lostDetailsPet.id}/lost-details`), {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          last_seen_at: lostDetails.lastSeenAt,
          last_known_location: lostDetails.lastKnownLocation,
          bounty: Number(lostDetails.bounty || 0)
        })
      });
      if (response.ok) {
        const updated = pets.map(p => p.id === lostDetailsPet.id ? {
          ...p,
          last_seen_at: lostDetails.lastSeenAt,
          last_known_location: lostDetails.lastKnownLocation,
          bounty: Number(lostDetails.bounty || 0),
          is_lost: true
        } : p);
        setPets(updated);
        if (viewPet?.id === lostDetailsPet.id) {
          setViewPet({ ...viewPet, is_lost: true });
        }
        handleCloseLostDetailsModal();
      } else {
        console.error('Failed to save lost details');
        handleCloseLostDetailsModal();
      }
    } catch (e) {
      console.error('Error saving lost details', e);
      handleCloseLostDetailsModal();
    }
  };


  // Get user's full name
  const getUserName = () => {
    if (!user) return "User";
    const firstName = user.first_name || user.firstName || "";
    const lastName = user.last_name || user.lastName || "";
    return `${firstName} ${lastName}`.trim() || user.email || "User";
  };

  return (
    <div className="dashboard-container">
      {/* Top Navigation Bar */}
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

      {/* Welcome Section */}
      <div className="welcome-section">
        <h1 className="welcome-title">
          Welcome back, {user?.first_name || "User"}!
        </h1>
        <p className="welcome-subtitle">
          Manage your pets, track their safety, and keep their information up to date
        </p>
      </div>

      {/* Navigation Tabs */}
      <nav className="nav-tabs">
        <button 
          className={`nav-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/>
          </svg>
          Dashboard
        </button>
      </nav>


      {/* Your Pets Section */}
      <div className="pets-section">
        <div className="pets-header">
          <h2>Your Pets</h2>
          <button className="add-pet-btn" onClick={handleRegisterPet}>
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/>
            </svg>
             Add New Pet
          </button>
        </div>

      {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
        <p>Loading pets...</p>
          </div>
      ) : pets.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🐾</div>
            <h3>No pets registered yet</h3>
            <p>Add your first pet to get started with Smart PetID</p>
            <button className="add-pet-btn primary" onClick={handleRegisterPet}>
              Add Your First Pet
            </button>
          </div>
        ) : (
          <div className="pets-grid">
          {pets.map((pet) => (
            <div className="pet-card" key={pet.id}>

                <div className="pet-header">
                  <div className="pet-name-section">
                    <div className="pet-avatar">
                      {pet.photo ? (
                        <img 
                          src={buildPublicUrl(`/storage/${pet.photo}`)}
                alt={pet.name}
                          className="pet-avatar-img"
                          onError={(e) => {
                            e.target.style.display = "none";
                            e.target.nextSibling.style.display = "flex";
                          }}
                        />
                      ) : null}
                      <div className="pet-avatar-fallback" style={{ display: pet.photo ? "none" : "flex" }}>
                        🐾
                      </div>
                    </div>
                    <div className="pet-name-info">
                      <h3 className="pet-name">{pet.name}</h3>
                    </div>
                  </div>
                  <div className="header-actions">
                    <button className="action-icon" title="View" onClick={() => handleOpenPetView(pet)}>
                      <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>
                      </svg>
                    </button>
                    {/* QR view icon removed */}
                    <button className="action-icon" title="Delete" onClick={() => handleDeletePet(pet.id)}>
                      <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
                      </svg>
                    </button>
              </div>
            </div>
              </div>
            ))}
          </div>
        )}
        </div>

        {viewPet && (
          <div className="modal-overlay" onClick={handleClosePetView}>
            <div className="modal-card" onClick={(e)=>e.stopPropagation()}>
              <div className="modal-header">
                <div className="modal-title">
                  <span className="modal-title-avatar">
                    {viewPet.photo ? (
                      <img src={buildPublicUrl(`/storage/${viewPet.photo}`)} alt={viewPet.name} />
                    ) : (
                      <span className="modal-avatar-fallback">🐾</span>
                    )}
                  </span>
                  <div className="modal-title-text">
                    <div className="modal-name">{viewPet.name}</div>
                    <div className="modal-sub">
                      <span className="pill">{viewPet.breed || viewPet.species}</span>
                      <span className="pill neutral">{viewPet.age} yrs</span>
                      {viewPet.is_lost ? (
                        <span className="pill danger">Lost</span>
                      ) : (
                        <span className="pill success">Safe</span>
                      )}
                    </div>
                  </div>
                </div>
                <button className="modal-close" onClick={handleClosePetView}>✕</button>
              </div>
              <div className="modal-body">
                <div className="modal-photo">
                  {viewPet.photo ? (
                    <img src={buildPublicUrl(`/storage/${viewPet.photo}`)} alt={viewPet.name} />
                  ) : (
                    <div className="photo-placeholder"><span>📷</span><p>No photo</p></div>
                  )}
                </div>
                <div className="modal-info">
                  <div className="info-rows">
                    <div className="info-row"><span className="info-label">Species</span><span className="info-value">{viewPet.species || '—'}</span></div>
                    <div className="info-row"><span className="info-label">Breed</span><span className="info-value">{viewPet.breed || '—'}</span></div>
                    <div className="info-row"><span className="info-label">Age</span><span className="info-value">{viewPet.age || '—'}</span></div>
                    <div className="info-row"><span className="info-label">Color</span><span className="info-value">{viewPet.color || 'Not specified'}</span></div>
                    <div className="info-row wrap"><span className="info-label">Medical</span><span className="info-value medical">{viewPet.medical_info || 'None'}</span></div>
                    <div className="divider"></div>
                    <div className="section-title"></div>
                    <div className="info-row"><span className="info-label">Contact</span><span className="info-value">{viewPet.contact_number || 'No contact'}</span></div>
                    <div className="info-row wrap"><span className="info-label">Address</span><span className="info-value">{viewPet.address || 'No address'}</span></div>
                  </div>
                </div>
              </div>
              <div className="modal-actions">
                <div className="lost-toggle">
                  <label className="toggle-label">
                    <input
                      type="checkbox"
                      className="toggle-input"
                      checked={!!viewPet?.is_lost}
                      onChange={() => {
                        if (!viewPet) return;
                        const willBeLost = !viewPet.is_lost;
                        handleToggleLost(viewPet.id);
                        setViewPet({ ...viewPet, is_lost: willBeLost });
                        if (willBeLost) {
                          handleOpenLostDetailsModal(viewPet);
                        }
                      }}
                    />
                    <span className="toggle-slider"></span>
                    Mark as Lost
                  </label>
                </div>
              </div>
          </div>
        </div>
      )}
      {lostDetailsPet && (
        <div className="modal-overlay" onClick={handleCloseLostDetailsModal}>
          <div className="modal-card" onClick={(e)=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <div className="modal-title-text">
                  <div className="modal-name">Lost Pet Details</div>
                  <div className="modal-sub"><span className="pill danger">Help others find {lostDetailsPet.name}</span></div>
                </div>
              </div>
              <button className="modal-close" onClick={handleCloseLostDetailsModal}>✕</button>
            </div>
            <div className="modal-body">
              <div className="modal-info">
                <div className="info-rows">
                  <div className="info-row"><span className="info-label">Last seen</span>
                    <input type="datetime-local" className="info-input" value={lostDetails.lastSeenAt} onChange={(e)=>setLostDetails({ ...lostDetails, lastSeenAt: e.target.value })} />
                  </div>
                  <div className="info-row wrap"><span className="info-label">Last known location</span>
                    <textarea className="info-input" rows="3" placeholder="Street, Barangay/City" value={lostDetails.lastKnownLocation} onChange={(e)=>setLostDetails({ ...lostDetails, lastKnownLocation: e.target.value })}></textarea>
                  </div>
                  <div className="info-row"><span className="info-label">Bounty (₱)</span>
                    <input type="number" min="0" step="50" className="info-input" placeholder="Optional" value={lostDetails.bounty} onChange={(e)=>setLostDetails({ ...lostDetails, bounty: e.target.value })} />
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button className="add-pet-btn primary" disabled={savingLostDetails} onClick={handleSaveLostDetails}>{savingLostDetails ? 'Saving...' : 'Save Details'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
