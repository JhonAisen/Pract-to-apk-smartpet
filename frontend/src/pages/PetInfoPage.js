import React, { useState, useEffect, useCallback } from "react";
import { buildApiUrl, buildPublicUrl } from "../config";
import { useParams, useNavigate } from "react-router-dom";
import "./PetInfoPage.css";

function PetInfoPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [petInfo, setPetInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchPetInfo = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(buildApiUrl(`/api/public/pets/${token}`));
      
      if (response.ok) {
        const data = await response.json();
        const root = data?.data?.pet ?? data?.data ?? data?.pet ?? data ?? {};
        const lost = root.lost_details ?? root.lostDetails ?? root.lost ?? {};
        const merged = {
          ...root,
          last_seen_at: root.last_seen_at ?? root.lastSeenAt ?? lost.last_seen_at ?? lost.lastSeenAt ?? null,
          last_known_location: root.last_known_location ?? root.lastKnownLocation ?? lost.last_known_location ?? lost.lastKnownLocation ?? null,
          bounty: root.bounty ?? root.reward ?? lost.bounty ?? lost.reward ?? null,
          medical_info: root.medical_info ?? root.medicalInfo ?? null,
          status: root.status ?? (root.is_lost ? 'lost' : 'found')
        };
        setPetInfo(merged);
      } else {
        setError("Pet not found or invalid QR code");
      }
    } catch (error) {
      console.error("Error fetching pet info:", error);
      setError("Error fetching pet information");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchPetInfo();
  }, [fetchPetInfo]);

  const handleContactOwner = () => {
    if (petInfo?.owner_contact_number) {
      window.open(`tel:${petInfo.owner_contact_number}`, '_self');
    }
  };

  const handleBackToHome = () => {
    navigate("/");
  };

  const formatDateTime = (value) => {
    if (!value) return "Unknown";
    try {
      const d = new Date(value);
      if (Number.isNaN(d.getTime())) return String(value);
      return d.toLocaleString();
    } catch (_) {
      return String(value);
    }
  };

  const formatCurrency = (num) => {
    const amount = Number(num || 0);
    if (!amount) return null;
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'PHP', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 }).format(amount);
  };

  if (loading) {
    return (
      <div className="pet-info-container">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Loading pet information...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="pet-info-container">
        <div className="error-message">
          <h2>❌ {error}</h2>
          <p>The QR code may be invalid or the pet information is no longer available.</p>
          <button onClick={handleBackToHome} className="btn-primary">
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pet-info-container">
      <div className="pet-info-card">
        <div className="pet-header">
          <h1>{petInfo.name || 'Pet'}</h1>
          <div className={`status-badge ${petInfo.status}`}>
            {petInfo.status.toUpperCase()}
          </div>
        </div>

        {String(petInfo.status).toLowerCase() === 'lost' && (
          <div className="lost-alert">
            <div className="alert-title">This pet is currently LOST!</div>
            <ul className="alert-list">
              <li>
                <span className="alert-dot">•</span>
                <span>Last seen: <strong>{formatDateTime(petInfo.last_seen_at)}</strong></span>
              </li>
              <li>
                <span className="alert-dot">•</span>
                <span>Last known location: <strong>{petInfo.last_known_location || 'Unknown'}</strong></span>
              </li>
              <li>
                <span className="alert-dot">•</span>
                <span>Bounty: <strong>{formatCurrency(petInfo.bounty) || 'None'}</strong></span>
              </li>
            </ul>
            <p className="alert-note">If you have found this pet, please contact the owner immediately!</p>
          </div>
        )}

        <div className="pet-content">
                     <div className="pet-photo-section">
             {petInfo.photo && (
               <>
                <img 
                  src={buildPublicUrl(`/storage/${petInfo.photo}`)}
                   alt={petInfo.name}
                   className="pet-photo"
                   onError={(e) => {
                     e.target.style.display = "none";
                     e.target.nextSibling.style.display = "block";
                   }}
                 />
                 <div className="photo-placeholder" style={{ display: "none" }}>
                   <span>📷</span>
                   <p>Photo not available</p>
                 </div>
               </>
             )}
           </div>

          <div className="pet-details">
            <h2>{petInfo.name}</h2>
            
            <div className="info-grid">
              <div className="info-item">
                <label>Species:</label>
                <span>{petInfo.species}</span>
              </div>
              
              <div className="info-item">
                <label>Breed:</label>
                <span>{petInfo.breed}</span>
              </div>
              
              <div className="info-item">
                <label>Age:</label>
                <span>{petInfo.age} years old</span>
              </div>
              
              <div className="info-item">
                <label>Gender:</label>
                <span>{petInfo.gender}</span>
              </div>
              
              <div className="info-item">
                <label>Location:</label>
                <span>{petInfo.address}</span>
              </div>
            </div>
          </div>

          <div className="owner-section">
            <h3>Owner Contact</h3>
            <div className="owner-details">
              <div className="info-item">
                <label>Name:</label>
                <span>{petInfo.owner_first_name} {petInfo.owner_last_name}</span>
              </div>
              
              <div className="info-item">
                <label>Contact:</label>
                <span>{petInfo.owner_contact_number}</span>
              </div>
              <div className="info-item">
                <label>Address:</label>
                <span>{petInfo.address}</span>
              </div>
            </div>
            
            {petInfo.owner_contact_number && (
              <button 
                onClick={handleContactOwner}
                className="btn-contact"
              >
                Call Owner
              </button>
            )}

            <button
              onClick={() => {
                const hasLatLng = petInfo.owner_latitude && petInfo.owner_longitude;
                const url = hasLatLng
                  ? `https://www.google.com/maps?q=${petInfo.owner_latitude},${petInfo.owner_longitude}`
                  : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(petInfo.address || '')}`;
                window.open(url, '_blank');
              }}
              className="btn-primary"
              style={{ marginTop: '0.75rem' }}
            >
              📍 Open Owner Location
            </button>
          </div>

          {petInfo.medical_info && (
            <div className="medical-section">
              <h3>❤️ Important Medical Information</h3>
              <div className="medical-box">{petInfo.medical_info}</div>
            </div>
          )}

          {formatCurrency(petInfo.bounty) && (
            <div className="bounty-section">
              <h3>🏆 Bounty Reward</h3>
              <p className="bounty-text">Incentivize the community to help find your missing pet</p>
              <div className="bounty-amount">{formatCurrency(petInfo.bounty)}</div>
            </div>
          )}

          <div className="action-buttons">
            <button onClick={handleBackToHome} className="btn-secondary">
              ← Back to Home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PetInfoPage;
