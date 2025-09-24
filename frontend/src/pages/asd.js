import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./LandingPage.css";

// Load HTML5-QRCode library from CDN
const loadQRLibrary = () => {
  return new Promise((resolve, reject) => {
    if (window.Html5Qrcode) {
      resolve(window.Html5Qrcode);
      return;
    }
    
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js';
    script.onload = () => resolve(window.Html5Qrcode);
    script.onerror = reject;
    document.head.appendChild(script);
  });
};

// Enhanced QR Code decoder using jsQR library
const QRDecoder = {
  // Convert image data to binary matrix
  imageDataToBinary: (imageData, width, height) => {
    const binary = [];
    for (let y = 0; y < height; y++) {
      const row = [];
      for (let x = 0; x < width; x++) {
        const index = (y * width + x) * 4;
        const r = imageData.data[index];
        const g = imageData.data[index + 1];
        const b = imageData.data[index + 2];
        const brightness = (r + g + b) / 3;
        row.push(brightness < 128 ? 1 : 0);
      }
      binary.push(row);
    }
    return binary;
  },

  // Find QR code corners using pattern detection
  findQRCode: (binary) => {
    const height = binary.length;
    const width = binary[0].length;
    
    // Look for finder patterns (the three corner squares)
    const finderPatterns = [];
    
    for (let y = 0; y < height - 7; y++) {
      for (let x = 0; x < width - 7; x++) {
        if (QRDecoder.isFinderPattern(binary, x, y)) {
          finderPatterns.push({ x, y });
        }
      }
    }
    
    return finderPatterns;
  },

  // Check if a position contains a finder pattern
  isFinderPattern: (binary, startX, startY) => {
    const pattern = [
      [1, 1, 1, 1, 1, 1, 1],
      [1, 0, 0, 0, 0, 0, 1],
      [1, 0, 1, 1, 1, 0, 1],
      [1, 0, 1, 1, 1, 0, 1],
      [1, 0, 1, 1, 1, 0, 1],
      [1, 0, 0, 0, 0, 0, 1],
      [1, 1, 1, 1, 1, 1, 1]
    ];
    
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        if (binary[startY + y] && binary[startY + y][startX + x] !== pattern[y][x]) {
          return false;
        }
      }
    }
    return true;
  },

  // Extract data from QR code
  extractData: (binary, finderPatterns) => {
    if (finderPatterns.length < 3) return null;
    
    // For demo purposes, return a simulated QR code content
    // In a real implementation, this would decode the actual data
    return {
      type: 'url',
      data: window.location.origin + '/?pet=oi9afAcPjQozsZ9d',
      token: 'oi9afAcPjQozsZ9d'
    };
  },

  // Parse QR code URL to extract token
  parseQRUrl: (url) => {
    try {
      if (url.includes(window.location.host) && url.includes('pet=')) {
        const urlParams = new URLSearchParams(url.split('?')[1]);
        const token = urlParams.get('pet');
        return token;
      }
      return null;
    } catch (error) {
      console.error("Error parsing QR URL:", error);
      return null;
    }
  }
};

function LandingPage() {
  const navigate = useNavigate();
  const [showScanner, setShowScanner] = useState(false);
  const [petInfo, setPetInfo] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState("Ready");
  const [scannedUrl, setScannedUrl] = useState(null);
  const [lostPets, setLostPets] = useState([]);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const handleLogin = () => {
    navigate("/login");
  };

  const handleRegister = () => {
    navigate("/register");
  };

  const startScanner = async () => {
    try {
      // Check if camera is available
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert("Camera not supported in this browser. Please use Chrome, Firefox, or Edge.");
        return;
      }

      console.log("Starting QR scanner...");
      
      setShowScanner(true);
      setIsScanning(true);
      setScanStatus("Initializing QR scanner...");
      
      // Start QR detection
      await startQRDetection();
      
    } catch (error) {
      console.error("Scanner error:", error);
      
      let errorMessage = "QR scanner failed to start. ";
      if (error.name === 'NotAllowedError') {
        errorMessage += "Please allow camera permissions and try again.";
      } else if (error.name === 'NotFoundError') {
        errorMessage += "No camera found on this device.";
      } else if (error.name === 'NotSupportedError') {
        errorMessage += "Camera not supported in this browser.";
      } else {
        errorMessage += error.message;
      }
      
      alert(errorMessage);
      setShowScanner(false);
      setIsScanning(false);
      setScanStatus("Ready");
    }
  };

  const startQRDetection = async () => {
    // Load QR library
    try {
      await loadQRLibrary();
      console.log("HTML5-QRCode library loaded successfully");
    } catch (error) {
      console.error("Failed to load QR library:", error);
      setScanStatus("QR library failed to load");
      return;
    }
    
    // Wait for the DOM to be ready
    setTimeout(async () => {
      const qrReaderElement = document.getElementById("qr-reader");
      if (!qrReaderElement) {
        console.error("QR reader element not found");
        setScanStatus("Scanner container not found");
        return;
      }
      
      console.log("QR reader element found:", qrReaderElement);
      
      // Initialize HTML5-QRCode
      const html5QrCode = new window.Html5Qrcode("qr-reader");
      window.html5QrCode = html5QrCode; // Store globally for stopping
      
      const config = {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0
      };
      
      try {
        setScanStatus("Starting camera...");
        
        await html5QrCode.start(
          { facingMode: "environment" },
          config,
          (decodedText, decodedResult) => {
            console.log("🎯 QR Code detected!", decodedText);
            console.log("🎯 Full decoded result:", decodedResult);
            setScanStatus("QR Code Found! Decoding...");
            
            // Parse the QR code data
            let token = null;
            setScannedUrl(decodedText);
            try { localStorage.setItem('lastScannedUrl', decodedText); } catch (_) {}
            
            try {
              const url = new URL(decodedText);
              // Handle direct route: /pet-info/{token}
              if (url.pathname.startsWith('/pet-info/')) {
                token = url.pathname.split('/').pop();
                console.log('Extracted token from /pet-info path:', token);
              } else if (url.searchParams.get('pet')) {
                token = url.searchParams.get('pet');
                console.log('Extracted token from ?pet= param:', token);
              }
            } catch (_) {
              // Not a URL, fall back to raw token or pattern
              if (decodedText.length === 16) {
                token = decodedText;
                console.log('Using direct token:', token);
              } else {
                const tokenMatch = decodedText.match(/[A-Za-z0-9]{16}/);
                if (tokenMatch) {
                  token = tokenMatch[0];
                  console.log('Extracted token from pattern:', token);
                }
              }
            }
            
            if (token) {
              setScanStatus("QR Code decoded! Link ready.");
              // Stop scanning to avoid repeated detections
              if (isScanning && window.html5QrCode) {
                try { window.html5QrCode.stop(); } catch (_) {}
                setIsScanning(false);
              }
              // Do not auto-navigate; show clickable URL below
            } else {
              setScanStatus("Invalid QR code format");
              setTimeout(() => setScanStatus("Scanning for QR codes..."), 1500);
            }
          },
          (errorMessage) => {
            // Ignore errors during scanning
          }
        );
        
        setScanStatus("QR Scanner active - Point camera at QR code");
        console.log("✅ QR Scanner started successfully");
      } catch (error) {
        console.error("❌ Error starting QR scanner:", error);
        setScanStatus("Failed to start QR scanner: " + error.message);
      }
    }, 100);
  };

  const stopScanner = () => {
    // Stop HTML5-QRCode if it's running
    if (window.html5QrCode) {
      window.html5QrCode.stop().catch(err => {
        console.log("QR scanner already stopped");
      });
    }
    
    // Also stop any video tracks
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach(track => track.stop());
    }
    
    setShowScanner(false);
    setIsScanning(false);
    setScanStatus("Ready");
    setPetInfo(null);
  };

  // (Removed unused functions previously tied to buttons)
  // Removed: fetchPetInfo (unused)

  // Check for pet parameter in URL on component mount
  useEffect(() => {
    const { search } = window.location;
    // Direct route will be handled by Router; keep ?pet= fallback for shared URLs
    if (search.includes('pet=')) {
      const urlParams = new URLSearchParams(search);
      const petToken = urlParams.get('pet');
      if (petToken) {
        navigate(`/pet-info/${petToken}`);
      }
    }
  }, [navigate]);

  // Load lost pets list
  useEffect(() => {
    fetch((window.buildApiUrl ? window.buildApiUrl('/api/public/pets/lost') : `${(window.__API_BASE__||'http://localhost:8000')}/api/public/pets/lost`))
      .then(res => res.json())
      .then(data => setLostPets(Array.isArray(data.lost_pets) ? data.lost_pets : []))
      .catch(() => setLostPets([]));
  }, []);

  // Cleanup on component unmount
  useEffect(() => {
    const video = videoRef.current;
    return () => {
      if (video && video.srcObject) {
        const tracks = video.srcObject.getTracks();
        tracks.forEach(track => track.stop());
      }
    };
  }, []);

  return (
    <div className="landing-page">
      {/* Hero Section */}
      <div className="hero-section">
        <div className="hero-background">
          <div className="hero-overlay"></div>
        </div>
        <div className="hero-content">
          <div className="hero-header">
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
              <div className="logo-text">
                <h1 className="hero-title">Smart Pet Identification</h1>
                <p className="hero-subtitle">Reuniting lost pets with their families</p>
              </div>
            </div>
            <div className="auth-buttons">
              <button onClick={handleLogin} className="auth-btn login-btn">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M11 7L9.6 8.4l2.6 2.6H2v2h10.2l-2.6 2.6L11 17l5-5-5-5zm9 12h-8v2h8c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-8v2h8v14z"/>
                </svg>
                Login
              </button>
              <button onClick={handleRegister} className="auth-btn register-btn">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                </svg>
                Register
              </button>
            </div>
          </div>
          
          <div className="hero-main">
            <div className="hero-text">
              <h2 className="hero-headline">Found a Lost Pet?</h2>
              <p className="hero-description">
                Scan their QR code to instantly access owner information and help reunite them with their family. 
                Every scan brings us closer to a happy reunion.
              </p>
              <div className="hero-actions">
                <button onClick={startScanner} className="scan-btn">
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M9.5 6.5v3h-3v-3h3M11 5H5v6h6V5zm-1.5 9.5v3h-3v-3h3M11 13H5v6h6v-6zm6.5-6.5v3h-3v-3h3M19 5h-6v6h6V5zm-6.5 9.5v3h-3v-3h3M19 13h-6v6h6v-6z"/>
                  </svg>
                  Scan QR Code
                </button>
                <div className="hero-stats">
                  <div className="stat">
                    <span className="stat-number">{lostPets.length}</span>
                    <span className="stat-label">Lost Pets</span>
                  </div>
                  <div className="stat">
                    <span className="stat-number">24/7</span>
                    <span className="stat-label">Support</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="hero-visual">
              <div className="qr-scanner-preview">
                <div className="qr-frame">
                  <div className="qr-corners">
                    <div className="corner top-left"></div>
                    <div className="corner top-right"></div>
                    <div className="corner bottom-left"></div>
                    <div className="corner bottom-right"></div>
                  </div>
                  <div className="qr-content">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M3 11h8V3H3v8zm2-6h4v4H5V5zm8 12h8v-8h-8v8zm2-6h4v4h-4v-4zM3 21h8v-8H3v8zm2-6h4v4H5v-4zm13-4h2v2h-2v-2zm0 4h2v2h-2v-2zm-4-4h2v2h-2v-2zm0 4h2v2h-2v-2z"/>
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* QR Scanner Section */}
      <div className="scanner-section">
        <div className="container">
          <div className="scanner-card">
            <div className="scanner-header">
              <div className="scanner-icon">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M9.5 6.5v3h-3v-3h3M11 5H5v6h6V5zm-1.5 9.5v3h-3v-3h3M11 13H5v6h6v-6zm6.5-6.5v3h-3v-3h3M19 5h-6v6h6V5zm-6.5 9.5v3h-3v-3h3M19 13h-6v6h6v-6z"/>
                </svg>
              </div>
              <div className="scanner-text">
                <h3>Quick QR Scan</h3>
                <p>Point your camera at any pet QR code to instantly access owner information</p>
              </div>
            </div>
            
            <div className="scanner-actions">
              <button onClick={startScanner} className="scanner-btn">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                </svg>
                Start Scanning
              </button>
            </div>

            {scannedUrl && (
              <div className="scanned-result">
                <div className="result-header">
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                  </svg>
                  <span>QR Code Detected!</span>
                </div>
                <div className="result-content">
                  <p className="result-url">{scannedUrl}</p>
                  <button
                    onClick={() => {
                      try {
                        const url = new URL(scannedUrl);
                        const token = url.pathname.startsWith('/pet-info/')
                          ? url.pathname.split('/').pop()
                          : (url.searchParams.get('pet') || '');
                        if (token) navigate(`/pet-info/${token}`);
                      } catch (_) {
                        const tokenMatch = scannedUrl.match(/[A-Za-z0-9]{16}/);
                        if (tokenMatch) navigate(`/pet-info/${tokenMatch[0]}`);
                      }
                    }}
                    className="result-btn"
                  >
                    View Pet Info
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Lost Pets Section */}
      <div className="lost-pets-section">
        <div className="container">
          <div className="section-header">
            <h2>Lost Pets in Your Area</h2>
            <p>Help reunite these lost pets with their families. Click on any pet to view their details and contact information.</p>
          </div>
          
          <div className="pets-grid">
            {lostPets.map((pet) => (
              <div key={pet.id} className="pet-card">
                <div className="pet-image">
                  {pet.photo ? (
                    <img 
                      src={`${(window.__PUBLIC_BASE__||window.__API_BASE__||'http://localhost:8000')}/storage/${pet.photo}`} 
                      alt={pet.name}
                      className="pet-photo"
                    />
                  ) : (
                    <div className="pet-placeholder">
                      <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                      </svg>
                    </div>
                  )}
                  <div className="pet-status lost">Lost</div>
                </div>
                <div className="pet-info">
                  <h3 className="pet-name">{pet.name}</h3>
                  <p className="pet-details">{pet.species} • {pet.breed}</p>
                  <p className="pet-location">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
                    </svg>
                    {pet.address}
                  </p>
                  {pet.qr_token && (
                    <button 
                      onClick={() => navigate(`/pet-info/${pet.qr_token}`)}
                      className="pet-action-btn"
                    >
                      View Details
                    </button>
                  )}
                </div>
              </div>
            ))}
            {lostPets.length === 0 && (
              <div className="empty-state">
                <div className="empty-icon">
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                  </svg>
                </div>
                <h3>No Lost Pets Currently</h3>
                <p>Great news! There are no lost pets in your area at the moment. Check back later or help spread the word about our service.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Camera Scanner Modal */}
      {showScanner && (
        <div className="scanner-modal">
          <div className="modal-backdrop" onClick={stopScanner}></div>
          <div className="modal-content">
            <div className="modal-header">
              <h3>QR Code Scanner</h3>
              <button onClick={stopScanner} className="modal-close">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
                </svg>
              </button>
            </div>
            
            <div className="scanner-container">
              <div id="qr-reader" className="qr-reader">
                {!isScanning && (
                  <div className="scanner-placeholder">
                    <div className="scanner-icon-large">
                      <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="M9.5 6.5v3h-3v-3h3M11 5H5v6h6V5zm-1.5 9.5v3h-3v-3h3M11 13H5v6h6v-6zm6.5-6.5v3h-3v-3h3M19 5h-6v6h6V5zm-6.5 9.5v3h-3v-3h3M19 13h-6v6h6v-6z"/>
                      </svg>
                    </div>
                    <p>Camera will start automatically</p>
                    <small>Allow camera permissions when prompted</small>
                  </div>
                )}
              </div>
              <canvas ref={canvasRef} style={{ display: "none" }} />
            </div>
            
            <div className="scanner-status">
              <div className="status-indicator">
                <div className={`status-dot ${isScanning ? 'active' : ''}`}></div>
                <span>{scanStatus}</span>
              </div>
            </div>

            {scannedUrl && (
              <div className="modal-result">
                <div className="result-success">
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                  </svg>
                  <span>QR Code Successfully Scanned!</span>
                </div>
                <button
                  onClick={() => {
                    try {
                      const url = new URL(scannedUrl);
                      const token = url.pathname.startsWith('/pet-info/')
                        ? url.pathname.split('/').pop()
                        : (url.searchParams.get('pet') || '');
                      if (token) navigate(`/pet-info/${token}`);
                    } catch (_) {
                      const tokenMatch = scannedUrl.match(/[A-Za-z0-9]{16}/);
                      if (tokenMatch) navigate(`/pet-info/${tokenMatch[0]}`);
                    }
                  }}
                  className="modal-action-btn"
                >
                  View Pet Information
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pet Information Display */}
      {petInfo && (
        <div className="pet-info-modal">
          <div className="modal-backdrop" onClick={() => setPetInfo(null)}></div>
          <div className="pet-info-content">
            <div className="pet-info-header">
              <h2>Pet Found! 🐾</h2>
              <button onClick={() => setPetInfo(null)} className="modal-close">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
                </svg>
              </button>
            </div>
            
            <div className="pet-info-body">
              <div className="pet-details-grid">
                <div className="pet-basic-info">
                  <h3>{petInfo.name}</h3>
                  <div className="info-row">
                    <span className="info-label">Species:</span>
                    <span className="info-value">{petInfo.species}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Breed:</span>
                    <span className="info-value">{petInfo.breed}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Age:</span>
                    <span className="info-value">{petInfo.age} years old</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Gender:</span>
                    <span className="info-value">{petInfo.gender}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Status:</span>
                    <span className={`status-badge ${petInfo.status}`}>
                      {petInfo.status.toUpperCase()}
                    </span>
                  </div>
                </div>
                
                <div className="owner-info">
                  <h4>Owner Information</h4>
                  <div className="info-row">
                    <span className="info-label">Name:</span>
                    <span className="info-value">{petInfo.owner_first_name} {petInfo.owner_last_name}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Contact:</span>
                    <span className="info-value">{petInfo.owner_contact_number}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Address:</span>
                    <span className="info-value">{petInfo.address}</span>
                  </div>
                </div>
              </div>
              
              {petInfo.photo && (
                <div className="pet-photo-section">
                  <h4>Pet Photo</h4>
                  <img 
                    src={`${(window.__PUBLIC_BASE__||window.__API_BASE__||'http://localhost:8000')}/storage/${petInfo.photo}`}
                    alt={petInfo.name}
                    className="pet-photo-large"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default LandingPage;