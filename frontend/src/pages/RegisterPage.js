import React, { useState, useEffect, useRef } from "react";
import { buildApiUrl } from "../config";
import { useNavigate } from "react-router-dom";
import "./RegisterPage.css";
//window.location.href = "/login";

function RegisterPage() {
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    password_confirmation: "",
    valid_id: null,
    selfie: null,
    contact_number: "",
    address: "",
    latitude: "",
    longitude: "",
    accepted_terms: false,  // ✅ add this
  });
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const [selfieBlob, setSelfieBlob] = useState(null);
  const [validIdPreview, setValidIdPreview] = useState(null);
  const videoSelfieRef = useRef(null);
  const canvasSelfieRef = useRef(null);
  const [selfieCameraOn, setSelfieCameraOn] = useState(false);
  // Modal for verification notice
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [code, setCode] = useState('');
  const [codeLoading, setCodeLoading] = useState(false);
  const [codeError, setCodeError] = useState('');
  const [codeMessage, setCodeMessage] = useState('');
  const [resendLoading, setResendLoading] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);
  const [registrationError, setRegistrationError] = useState('');
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const emailTimeoutRef = useRef(null);
  const navigate = useNavigate();
  // Use front camera by default; no flip control

  useEffect(() => {
    // Load Leaflet CSS
    const leafletCss = document.createElement('link');
    leafletCss.rel = 'stylesheet';
    leafletCss.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    leafletCss.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
    leafletCss.crossOrigin = '';
    document.head.appendChild(leafletCss);

    const ensureLeaflet = () => new Promise((resolve, reject) => {
      if (window.L) return resolve(window.L);
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
      script.crossOrigin = '';
      script.onload = () => resolve(window.L);
      script.onerror = reject;
      document.body.appendChild(script);
    });

    ensureLeaflet().then((L) => {
      const container = document.getElementById('register-map');
      if (!container) return;
      // Use a static initial center; later effect will re-center if form has coords
      const startLat = 10.3157; // Cebu fallback
      const startLng = 123.8854;
      const map = L.map('register-map').setView([startLat, startLng], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      mapRef.current = map;

      map.on('click', (e) => {
        const { lat, lng } = e.latlng;
        if (markerRef.current) markerRef.current.setLatLng([lat, lng]);
        else markerRef.current = L.marker([lat, lng]).addTo(map);
        setForm((prev) => ({ ...prev, latitude: lat.toFixed(6), longitude: lng.toFixed(6) }));
      });
    }).catch(() => {});

    const initialVideoEl = videoSelfieRef.current;
    return () => {
      // best-effort cleanup
      try {
        if (initialVideoEl && initialVideoEl.srcObject) {
          initialVideoEl.srcObject.getTracks().forEach(t => t.stop());
        }
      } catch (_) {}
      
      // Clear email timeout
      if (emailTimeoutRef.current) {
        clearTimeout(emailTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    // When latitude/longitude change, update the map view and marker
    if (!mapRef.current || !window.L) return;
    if (form.latitude && form.longitude) {
      const lat = parseFloat(form.latitude);
      const lng = parseFloat(form.longitude);
      mapRef.current.setView([lat, lng], 15);
      if (markerRef.current) markerRef.current.setLatLng([lat, lng]);
      else markerRef.current = window.L.marker([lat, lng]).addTo(mapRef.current);
    }
  }, [form.latitude, form.longitude]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation not supported');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const lat = Number(latitude.toFixed(6));
        const lng = Number(longitude.toFixed(6));
        setForm((prev) => ({ ...prev, latitude: lat.toFixed(6), longitude: lng.toFixed(6) }));
        if (mapRef.current) {
          mapRef.current.setView([lat, lng], 16);
          if (markerRef.current) markerRef.current.setLatLng([lat, lng]);
          else if (window.L) markerRef.current = window.L.marker([lat, lng]).addTo(mapRef.current);
        }
      },
      (err) => {
        alert('Failed to get location: ' + err.message);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const startSelfieCamera = () => {
    setSelfieCameraOn(true);
  };

  const stopSelfieCamera = () => {
    try {
      if (videoSelfieRef.current && videoSelfieRef.current.srcObject) {
        videoSelfieRef.current.srcObject.getTracks().forEach(t => t.stop());
        videoSelfieRef.current.srcObject = null;
      }
    } catch (_) {}
    setSelfieCameraOn(false);
  };

  useEffect(() => {
    let cancelled = false;
    const cleanupVideoEl = videoSelfieRef.current;
    const attachStream = async () => {
      if (!selfieCameraOn) return;
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          alert('Camera not supported in this browser. Try Chrome/Edge or use Upload Selfie.');
          setSelfieCameraOn(false);
          return;
        }
        const tryConstraints = async (constraintsArr) => {
          for (const c of constraintsArr) {
            try {
              const stream = await navigator.mediaDevices.getUserMedia(c);
              return stream;
            } catch (e) {
              // continue
            }
          }
          throw new Error('All camera constraints failed');
        };
        const stream = await tryConstraints([
          { video: { facingMode: { exact: 'user' } }, audio: false },
          { video: { facingMode: { ideal: 'user' } }, audio: false },
          { video: { facingMode: { ideal: 'environment' } }, audio: false },
          { video: true, audio: false },
        ]);
        if (cancelled) return;
        const videoEl = videoSelfieRef.current;
        if (!videoEl) return;
        videoEl.srcObject = stream;
        const p = videoEl.play();
        if (p && p.catch) p.catch(() => {});
      } catch (e) {
        if (!cancelled) alert('Unable to access camera: ' + e.message);
        setSelfieCameraOn(false);
      }
    };
    attachStream();
    return () => {
      cancelled = true;
      try {
        const videoEl = cleanupVideoEl;
        if (videoEl && videoEl.srcObject) {
          videoEl.srcObject.getTracks().forEach(t => t.stop());
          videoEl.srcObject = null;
        }
      } catch (_) {}
    };
  }, [selfieCameraOn]);

  const captureSelfie = () => {
    const video = videoSelfieRef.current;
    const canvas = canvasSelfieRef.current;
    if (!video || !canvas) return;
    const w = video.videoWidth;
    const h = video.videoHeight;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, w, h);
    canvas.toBlob((blob) => {
      if (blob) {
        setSelfieBlob(blob);
        stopSelfieCamera();
        // Clear any previously selected file
        setForm(prev => ({ ...prev, selfie: null }));
      }
    }, 'image/jpeg', 0.9);
  };

  const removeCapturedSelfie = () => {
    setSelfieBlob(null);
  };

  const removeValidIdPreview = () => {
    setValidIdPreview(null);
    setForm({ ...form, valid_id: null });
  };

  // Check if email is already taken
  const checkEmailAvailability = async (email) => {
    if (!email || !email.includes('@')) {
      setEmailError('');
      return;
    }

    setIsCheckingEmail(true);
    setEmailError('');

    try {
      const response = await fetch(buildApiUrl('/api/auth/check-email'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();
      
      if (response.ok) {
        if (data.available) {
          setEmailError('');
        } else {
          setEmailError('This email is already registered. Please use a different email.');
        }
      } else {
        setEmailError(data.message || 'Error checking email availability');
      }
    } catch (error) {
      console.error('Email check error:', error);
      setEmailError('Unable to verify email availability');
    } finally {
      setIsCheckingEmail(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (files) {
      setForm({ ...form, [name]: files[0] });
      
      // Handle file previews
      if (name === 'selfie') {
        setSelfieBlob(null); // Clear captured blob when file is selected
      } else if (name === 'valid_id') {
        // Create preview for valid ID
        const file = files[0];
        if (file) {
          if (file.type.startsWith('image/')) {
            // Handle image files
            const reader = new FileReader();
            reader.onload = (e) => {
              setValidIdPreview(e.target.result);
            };
            reader.readAsDataURL(file);
          } else if (file.type === 'application/pdf') {
            // Handle PDF files - show PDF icon instead of preview
            setValidIdPreview('pdf');
          }
        }
      }
    } else {
      setForm({ ...form, [name]: value });
      
      // Check email availability when email changes
      if (name === 'email') {
        // Clear previous errors
        setEmailError('');
        setRegistrationError('');
        
        // Clear existing timeout
        if (emailTimeoutRef.current) {
          clearTimeout(emailTimeoutRef.current);
        }
        
        // Debounce email check
        emailTimeoutRef.current = setTimeout(() => {
          checkEmailAvailability(value);
        }, 500);
      }
    }
  };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Clear previous errors
        setRegistrationError('');

        // Check if email has error before submitting
        if (emailError) {
            setRegistrationError('Please fix the email error before submitting.');
            return;
        }

        // Check if email is being validated
        if (isCheckingEmail) {
            setRegistrationError('Please wait while we verify your email address.');
            return;
        }

        // Basic form validation
        if (!form.first_name || !form.last_name || !form.email || !form.password || !form.password_confirmation) {
            setRegistrationError('Please fill in all required fields.');
            return;
        }

        if (form.password !== form.password_confirmation) {
            setRegistrationError('Passwords do not match.');
            return;
        }

        if (form.password.length < 6) {
            setRegistrationError('Password must be at least 6 characters long.');
            return;
        }

        // Check if terms are accepted
        if (!form.accepted_terms) {
            setRegistrationError('You must accept the Terms and Conditions to continue.');
            return;
        }

        const formData = new FormData();
        formData.append("first_name", form.first_name);
        formData.append("last_name", form.last_name);
        formData.append("email", form.email);
        formData.append("password", form.password);
        formData.append("password_confirmation", form.password_confirmation);
        formData.append("valid_id", form.valid_id);

    // Prefer captured selfie over uploaded file
    if (selfieBlob) {
      const selfieFile = new File([selfieBlob], `selfie_${Date.now()}.jpg`, { type: 'image/jpeg' });
      formData.append("selfie", selfieFile);
    } else {
        formData.append("selfie", form.selfie);
    }

        formData.append("contact_number", form.contact_number);
        formData.append("address", form.address);
    if (form.latitude) formData.append("latitude", form.latitude);
    if (form.longitude) formData.append("longitude", form.longitude);
    formData.append("accepted_terms", form.accepted_terms);  // ✅ add this

        try {
            const response = await fetch(buildApiUrl('/api/auth/register'), {
                method: "POST",
                body: formData,
            });

            if (response.ok) {
                // Show verification modal instead of logging in immediately
                setShowVerifyModal(true);
            } else {
                const data = await response.json();
                
                // Handle specific validation errors
                if (data.errors) {
                    let errorMessage = 'Registration failed:\n';
                    Object.keys(data.errors).forEach(key => {
                        errorMessage += `• ${key}: ${data.errors[key].join(', ')}\n`;
                    });
                    setRegistrationError(errorMessage);
                } else if (data.message) {
                    setRegistrationError(data.message);
                } else {
                    setRegistrationError('Registration failed. Please try again.');
                }
            }
        } catch (error) {
            console.error('Registration error:', error);
            setRegistrationError('Network error. Please check your connection and try again.');
        }
    };

  // Submit verification code
  const submitVerificationCode = async () => {
    setCodeLoading(true);
    setCodeError('');
    setCodeMessage('');
    try {
      const email = form.email;
      const response = await fetch(buildApiUrl('/api/auth/verify-code'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code }),
      });
      const data = await response.json();
      if (response.ok) {
        setCodeMessage('Email verified! You can now log in.');
        setTimeout(() => {
          setShowVerifyModal(false);
          navigate('/login');
        }, 2000);
      } else {
        setCodeError(data.message || 'Invalid verification code');
      }
    } catch {
      setCodeError('An error occurred. Please try again.');
    }
    setCodeLoading(false);
  };

  // Resend verification code
  const resendVerificationCode = async () => {
    setResendLoading(true);
    setResendSuccess(false);
    setCodeError('');
    setCodeMessage('');
    try {
      const email = form.email;
      console.log('Resending verification code for:', email);
      const response = await fetch(buildApiUrl('/api/auth/resend-verification'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      console.log('Response status:', response.status);
      const data = await response.json().catch(() => ({}));
      console.log('Response data:', data);
      if (response.ok) {
        setResendSuccess(true);
        setCodeMessage('Verification code sent! Please check your email.');
      } else {
        setCodeError(data.message || `Failed to resend verification code (${response.status})`);
      }
    } catch (error) {
      console.error('Resend verification error:', error);
      setCodeError('Network error. Please check your connection and try again.');
    }
    setResendLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        {/* Main Registration Card */}
        <div className="bg-white rounded-xl shadow-lg p-8">
          {/* Header with Tabs */}
          <div className="mb-8">
            {/* Login/Register Tabs */}
            <div className="bg-gray-100 rounded-lg p-1 mb-6">
              <div className="flex">
                <button
                  onClick={() => navigate('/login')}
                  className="flex-1 flex items-center justify-center py-3 px-4 rounded-md transition-all duration-200 text-gray-500 hover:text-gray-700"
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  Login
                </button>
                <button className="flex-1 flex items-center justify-center py-3 px-4 rounded-md bg-white shadow-md text-gray-900">
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                  </svg>
                  Register
                </button>
              </div>
            </div>

            {/* Create Account Header */}
            <div className="flex items-center mb-2">
              <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center mr-4">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Create Account</h1>
                <p className="text-gray-500">Join the PetID community</p>
              </div>
            </div>

            {/* Registration Progress */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium text-gray-700">Registration Progress</h3>
                <span className="text-sm text-gray-500">0% complete</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full" style={{ width: '0%' }}></div>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} encType="multipart/form-data" className="space-y-8">
            {/* Personal Information Section */}
            <div>
              <div className="flex items-center mb-4">
                <svg className="w-5 h-5 text-gray-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <h3 className="text-lg font-semibold text-gray-900">Personal Information</h3>
        </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">First Name *</label>
        <input
          type="text"
          name="first_name"
                    placeholder="John"
          value={form.first_name}
          onChange={handleChange}
          required
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 outline-none"
        />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Last Name *</label>
        <input
          type="text"
          name="last_name"
                    placeholder="Doe"
          value={form.last_name}
          onChange={handleChange}
          required
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 outline-none"
        />
                </div>
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Email Address *</label>
                <div className="relative">
        <input
          type="email"
          name="email"
                    placeholder="john.doe@gmail.com"
          value={form.email}
          onChange={handleChange}
          required
                    className={`w-full px-4 py-3 pr-10 bg-gray-50 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 outline-none ${
                      emailError 
                        ? 'border-red-300 focus:ring-red-500' 
                        : form.email && !emailError && !isCheckingEmail 
                        ? 'border-green-300 focus:ring-green-500' 
                        : 'border-gray-200'
                    }`}
                  />
                  {isCheckingEmail && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                    </div>
                  )}
                  {form.email && !emailError && !isCheckingEmail && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                      <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  )}
                </div>
                {emailError && (
                  <p className="mt-2 text-sm text-red-600 flex items-center">
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {emailError}
                  </p>
                )}
              </div>
            </div>

            {/* Security Section */}
            <div>
              <div className="flex items-center mb-4">
                <svg className="w-5 h-5 text-gray-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                <h3 className="text-lg font-semibold text-gray-900">Security</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Password *</label>
        <input
          type="password"
          name="password"
                    placeholder="Min. 8 characters"
          value={form.password}
          onChange={handleChange}
          required
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 outline-none"
        />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Confirm Password *</label>
        <input
          type="password"
          name="password_confirmation"
                    placeholder="Repeat password"
          value={form.password_confirmation}
          onChange={handleChange}
          required
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Verification Documents Section */}
            <div>
              <div className="flex items-center mb-4">
                <svg className="w-5 h-5 text-gray-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <h3 className="text-lg font-semibold text-gray-900">Verification Documents</h3>
                <span className="ml-2 px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">For Security</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Valid ID Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Valid ID (Driver's License, Passport, etc.)
                  </label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
          <input
            type="file"
            name="valid_id"
            accept="image/*,.pdf"
            onChange={handleChange}
            required
                      className="hidden"
                      id="valid_id"
                    />
                    
                    {validIdPreview ? (
                      <div>
                        <div className="mb-3">
                          {validIdPreview === 'pdf' ? (
                            <div className="w-full max-w-xs mx-auto bg-red-50 border border-red-200 rounded-lg p-8 text-center">
                              <svg className="w-12 h-12 text-red-500 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                              </svg>
                              <p className="text-sm text-red-700 font-medium">PDF Document</p>
                              <p className="text-xs text-red-600">{form.valid_id?.name}</p>
                              <p className="text-xs text-red-500">
                                {(form.valid_id?.size / 1024 / 1024).toFixed(2)} MB
                              </p>
                            </div>
                          ) : (
                            <div>
                              <img 
                                src={validIdPreview} 
                                alt="Valid ID preview" 
                                className="w-full max-w-xs mx-auto rounded-lg border border-gray-200 shadow-sm"
                              />
                              <p className="text-xs text-gray-500 mt-1">
                                {form.valid_id?.name} ({(form.valid_id?.size / 1024 / 1024).toFixed(2)} MB)
                              </p>
                            </div>
                          )}
                        </div>
                        <div className="flex gap-2 justify-center">
                          <label htmlFor="valid_id" className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700 transition-colors cursor-pointer">
                            Change File
                          </label>
                          <button
                            type="button"
                            onClick={removeValidIdPreview}
                            className="bg-gray-600 text-white px-3 py-1 rounded text-sm hover:bg-gray-700 transition-colors"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ) : (
                      <label htmlFor="valid_id" className="cursor-pointer">
                        <svg className="w-8 h-8 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                        <p className="text-sm text-gray-600">Click to upload or drag & drop</p>
        </label>
                    )}
                  </div>
                </div>

                {/* Selfie Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    Recent Selfie
                  </label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
          {!selfieBlob && !selfieCameraOn && (
                      <div>
                        <button
                          type="button"
                          onClick={startSelfieCamera}
                          className="mb-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 transition-colors"
                        >
                          Open Camera
                        </button>
                        <div className="mt-2">
                          <input
                            type="file"
                            name="selfie"
                            accept="image/*"
                            capture="user"
                            onChange={handleChange}
                            className="hidden"
                            id="selfie"
                          />
                          <label htmlFor="selfie" className="cursor-pointer">
                            <svg className="w-8 h-8 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
        </label>
                        </div>
            </div>
          )}

          {selfieCameraOn && (
                      <div>
                        <video ref={videoSelfieRef} className="w-full max-w-xs mx-auto rounded-lg bg-black mb-2" muted playsInline autoPlay />
                        <div className="flex gap-2 justify-center">
                          <button
                            type="button"
                            onClick={captureSelfie}
                            className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700 transition-colors"
                          >
                            Capture
                          </button>
                          <button
                            type="button"
                            onClick={stopSelfieCamera}
                            className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700 transition-colors"
                          >
                            Close
                          </button>
              </div>
                        <canvas ref={canvasSelfieRef} className="hidden" />
            </div>
          )}

          {selfieBlob && (
                      <div>
                        <img src={URL.createObjectURL(selfieBlob)} alt="Selfie preview" className="w-full max-w-xs mx-auto rounded-lg mb-2" />
                        <div className="flex gap-2 justify-center">
                          <button
                            type="button"
                            onClick={() => { setSelfieBlob(null); startSelfieCamera(); }}
                            className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700 transition-colors"
                          >
                            Retake
                          </button>
                          <button
                            type="button"
                            onClick={removeCapturedSelfie}
                            className="bg-gray-600 text-white px-3 py-1 rounded text-sm hover:bg-gray-700 transition-colors"
                          >
                            Remove
                          </button>
              </div>
            </div>
          )}
                  </div>
                </div>
              </div>
        </div>

            {/* Additional Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Contact Number</label>
        <input
          type="text"
          name="contact_number"
                  placeholder="+63 912 345 6789"
          value={form.contact_number}
          onChange={handleChange}
          required
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 outline-none"
        />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
        <input
          type="text"
          name="address"
                  placeholder="123 Main St, City, Philippines"
          value={form.address}
          onChange={handleChange}
          required
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 outline-none"
                />
              </div>
            </div>

            {/* Map Section */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Select Location on Map</label>
              <button
                type="button"
                onClick={handleUseMyLocation}
                className="mb-3 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 transition-colors"
              >
            Use My Location
          </button>
              <div id="register-map" className="w-full h-64 rounded-lg border border-gray-200" />
              <div className="mt-2 text-sm text-gray-500">
            {form.latitude && form.longitude ? (
              <>
                Selected: {form.latitude}, {form.longitude}
                <a
                  href={`https://www.google.com/maps?q=${form.latitude},${form.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                      className="ml-2 text-blue-600 hover:text-blue-800 underline"
                >
                  Open in Google Maps
                </a>
              </>
            ) : (
              "Click on the map to set your location."
            )}
          </div>
        </div>
 
            {/* Registration Error Display */}
            {registrationError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-start">
                  <svg className="w-5 h-5 text-red-500 mr-3 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <p className="text-sm font-medium text-red-800 mb-1">Registration Error</p>
                    <p className="text-sm text-red-700 whitespace-pre-line">{registrationError}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Information Alert */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start">
                <svg className="w-5 h-5 text-blue-500 mr-3 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm text-blue-800">
                  Your documents are securely encrypted and only used for identity verification. Admin approval is required before your account becomes active.
                </p>
              </div>
            </div>

            {/* Terms and Conditions Checkbox */}
            <div className="flex items-start space-x-3">
              <input
                type="checkbox"
                id="accepted_terms"
                name="accepted_terms"
                checked={form.accepted_terms}
                onChange={handleChange}
                className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label htmlFor="accepted_terms" className="text-sm text-gray-700">
                I agree to the{' '}
                <button 
                  type="button"
                  onClick={() => setShowTermsModal(true)}
                  className="text-blue-600 hover:text-blue-800 underline focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 rounded"
                >
                  Terms and Conditions
                </button>
                {' '}and{' '}
                <button 
                  type="button"
                  onClick={() => setShowPrivacyModal(true)}
                  className="text-blue-600 hover:text-blue-800 underline focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 rounded"
                >
                  Privacy Policy
                </button>
              </label>
            </div>

            {/* Create Account Button */}
            <button
              type="submit"
              disabled={emailError || isCheckingEmail || registrationError || !form.accepted_terms}
              className={`w-full py-4 px-6 rounded-lg font-medium transition-all duration-200 flex items-center justify-center ${
                emailError || isCheckingEmail || registrationError || !form.accepted_terms
                  ? 'bg-gray-400 text-gray-200 cursor-not-allowed'
                  : 'bg-green-600 text-white hover:bg-green-700 focus:ring-4 focus:ring-green-200'
              }`}
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              {isCheckingEmail ? 'Verifying Email...' : 'Create Account'}
            </button>

            {/* Footer Text */}
            <p className="text-center text-sm text-gray-500">
              By registering, you agree to our Terms of Service and Privacy Policy
            </p>
      </form>
        </div>

        {/* Verification Modal */}
        {showVerifyModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[2000]">
            <div className="bg-white rounded-xl p-6 w-full max-w-md">
              <h2 className="text-xl font-bold text-gray-900 mb-2">Registration Successful!</h2>
              <p className="text-gray-600 mb-4">Thank you for registering with the Smart Pet ID System.</p>
              
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <p className="font-semibold text-blue-900 mb-2">📧 Email Verification Required</p>
                <p className="text-sm text-blue-800 mb-3">
                  Enter the verification code sent to your email below to activate your account.
                </p>
                <input
                  type="text"
                  value={code}
                  onChange={e => setCode(e.target.value)}
                  placeholder="Verification code"
                  maxLength={6}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg mb-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <div className="flex gap-2">
                  <button
                    onClick={submitVerificationCode}
                    disabled={codeLoading || !code}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {codeLoading ? 'Verifying...' : 'Verify'}
                  </button>
                  <button
                    onClick={resendVerificationCode}
                    disabled={resendLoading}
                    className="bg-gray-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {resendLoading ? 'Sending...' : 'Resend Code'}
                  </button>
                </div>
                {resendSuccess && (
                  <p className="text-green-600 text-sm mt-2">Verification code sent!</p>
                )}
                {codeError && (
                  <p className="text-red-600 text-sm mt-2">{codeError}</p>
                )}
                {codeMessage && (
                  <p className="text-green-600 text-sm mt-2">{codeMessage}</p>
                )}
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                <p className="font-semibold text-yellow-900 mb-2">👨‍💼 Admin Verification</p>
                <p className="text-sm text-yellow-800">
                  After email verification, your account will be reviewed by an administrator. 
                  You'll be able to log in once both verifications are complete.
                </p>
              </div>

              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => window.location.href = '/'}
                  className="bg-gray-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-gray-700 transition-colors"
                >
                  Close
                </button>
                <button
                  onClick={() => window.location.href = '/login'}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 transition-colors"
                >
                  Go to Login
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Terms and Conditions Modal */}
        {showTermsModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[3000]">
            <div className="modal-overlay" onClick={() => setShowTermsModal(false)}>
              <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                  <h2 className="modal-title">Terms and Conditions</h2>
                  <button 
                    className="modal-close"
                    onClick={() => setShowTermsModal(false)}
                  >
                    ✕
                  </button>
                </div>
                <div className="modal-body">
                  <div className="terms-content">
                    <h3>1. Acceptance of Terms</h3>
                    <p>By accessing and using the Smart Pet Identification System ("Service"), you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to abide by the above, please do not use this service.</p>
                    
                    <h3>2. Description of Service</h3>
                    <p>The Smart Pet Identification System is a digital platform that allows pet owners to register their pets, generate QR codes for pet identification, and manage lost and found pet reports. The service includes:</p>
                    <ul>
                      <li>Pet registration and profile management</li>
                      <li>QR code generation for pet identification</li>
                      <li>Lost and found pet reporting system</li>
                      <li>User account management</li>
                      <li>Admin dashboard for system management</li>
                    </ul>
                    
                    <h3>3. User Accounts</h3>
                    <p>To use certain features of the Service, you must register for an account. You agree to:</p>
                    <ul>
                      <li>Provide accurate, current, and complete information during registration</li>
                      <li>Maintain and update your account information to keep it accurate and current</li>
                      <li>Maintain the security of your password and account</li>
                      <li>Accept responsibility for all activities under your account</li>
                      <li>Notify us immediately of any unauthorized use of your account</li>
                    </ul>
                    
                    <h3>4. Pet Information and Privacy</h3>
                    <p>By registering your pet with our Service, you agree that:</p>
                    <ul>
                      <li>All pet information provided is accurate and current</li>
                      <li>You have the legal right to register the pet</li>
                      <li>Pet photos and information may be used for identification purposes</li>
                      <li>Contact information may be shared with individuals who find your lost pet</li>
                      <li>We may use anonymized data for system improvement and analytics</li>
                    </ul>
                    
                    <h3>5. Prohibited Uses</h3>
                    <p>You may not use our Service:</p>
                    <ul>
                      <li>For any unlawful purpose or to solicit others to perform unlawful acts</li>
                      <li>To violate any international, federal, provincial, or state regulations, rules, laws, or local ordinances</li>
                      <li>To infringe upon or violate our intellectual property rights or the intellectual property rights of others</li>
                      <li>To harass, abuse, insult, harm, defame, slander, disparage, intimidate, or discriminate</li>
                      <li>To submit false or misleading information</li>
                      <li>To upload or transmit viruses or any other type of malicious code</li>
                    </ul>
                    
                    <h3>6. Content and Intellectual Property</h3>
                    <p>The Service and its original content, features, and functionality are and will remain the exclusive property of the Smart Pet Identification System and its licensors. The Service is protected by copyright, trademark, and other laws.</p>
                    
                    <h3>7. Privacy Policy</h3>
                    <p>Your privacy is important to us. Our Privacy Policy explains how we collect, use, and protect your information when you use our Service. By using our Service, you agree to the collection and use of information in accordance with our Privacy Policy.</p>
                    
                    <h3>8. Contact Information</h3>
                    <p>If you have any questions about these Terms and Conditions, please contact us at:</p>
                    <ul>
                      <li>Email: smartpetid@gmail.com</li>
                      <li>Phone: +639625857358</li>
                      <li>Address: Cordova, Cebu, Philippines</li>
                    </ul>
                    <p className="last-updated">Last updated: September 18, 2025</p>
                  </div>
                </div>
                <div className="modal-footer">
                  <button 
                    className="modal-btn secondary"
                    onClick={() => setShowTermsModal(false)}
                  >
                    Close
                  </button>
                  <button 
                    className="modal-btn primary"
                    onClick={() => {
                      setForm(prev => ({ ...prev, accepted_terms: true }));
                      setShowTermsModal(false);
                    }}
                  >
                    I Accept
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Privacy Policy Modal */}
        {showPrivacyModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[3000]">
            <div className="modal-overlay" onClick={() => setShowPrivacyModal(false)}>
              <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                  <h2 className="modal-title">Privacy Policy</h2>
                  <button 
                    className="modal-close"
                    onClick={() => setShowPrivacyModal(false)}
                  >
                    ✕
                  </button>
                </div>
                <div className="modal-body">
                  <div className="privacy-content">
                    <h3>Introduction</h3>
                    <p>Welcome to the Smart Pet Identification System. We are committed to protecting your privacy and ensuring the security of your personal information. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our service.</p>
                    
                    <h3>Information We Collect</h3>
                    <h4>Personal Information</h4>
                    <p>We collect the following personal information when you register:</p>
                    <ul>
                      <li>Full name (first name and last name)</li>
                      <li>Email address</li>
                      <li>Contact number</li>
                      <li>Physical address</li>
                      <li>Location coordinates (latitude and longitude)</li>
                      <li>Valid government-issued ID (for verification purposes)</li>
                      <li>Selfie photograph (for identity verification)</li>
                    </ul>

                    <h4>Pet Information</h4>
                    <p>When you register your pets, we collect:</p>
                    <ul>
                      <li>Pet name, species, breed, age, and gender</li>
                      <li>Pet photographs</li>
                      <li>Pet location and contact information</li>
                      <li>QR code data for pet identification</li>
                    </ul>

                    <h4>Technical Information</h4>
                    <p>We automatically collect certain technical information:</p>
                    <ul>
                      <li>IP address and device information</li>
                      <li>Browser type and version</li>
                      <li>Operating system</li>
                      <li>Usage patterns and preferences</li>
                      <li>Cookies and similar tracking technologies</li>
                    </ul>
                    
                    <h3>How We Use Your Information</h3>
                    <p>We use your information for the following purposes:</p>
                    <ul>
                      <li><strong>Account Management:</strong> To create and manage your user account</li>
                      <li><strong>Identity Verification:</strong> To verify your identity using provided documents</li>
                      <li><strong>Pet Registration:</strong> To register and manage your pets in our system</li>
                      <li><strong>Lost Pet Services:</strong> To help reunite lost pets with their owners</li>
                      <li><strong>Communication:</strong> To send verification codes, notifications, and updates</li>
                      <li><strong>Customer Support:</strong> To provide assistance and respond to inquiries</li>
                      <li><strong>System Improvement:</strong> To analyze usage patterns and improve our service</li>
                      <li><strong>Legal Compliance:</strong> To comply with applicable laws and regulations</li>
                    </ul>
                    
                    <h3>Information Sharing and Disclosure</h3>
                    <h4>Limited Sharing</h4>
                    <p>We may share your information in the following limited circumstances:</p>
                    <ul>
                      <li><strong>Lost Pet Recovery:</strong> Contact information may be shared with individuals who find your lost pet</li>
                      <li><strong>Legal Requirements:</strong> When required by law or to protect our rights</li>
                      <li><strong>Service Providers:</strong> With trusted third-party service providers who assist in our operations</li>
                      <li><strong>Emergency Situations:</strong> In cases of emergency involving pet safety</li>
                    </ul>

                    <h4>What We Don't Share</h4>
                    <p>We do not sell, rent, or trade your personal information to third parties for marketing purposes.</p>
                    
                    <h3>Data Security</h3>
                    <p>We implement appropriate security measures to protect your information:</p>
                    <ul>
                      <li>Encryption of sensitive data in transit and at rest</li>
                      <li>Secure storage of uploaded documents and images</li>
                      <li>Regular security audits and updates</li>
                      <li>Access controls and authentication measures</li>
                      <li>Staff training on data protection practices</li>
                    </ul>
                    <p>However, no method of transmission over the internet or electronic storage is 100% secure. While we strive to protect your information, we cannot guarantee absolute security.</p>
                    
                    <h3>Contact Information</h3>
                    <p>If you have any questions about this Privacy Policy or our data practices, please contact us:</p>
                    <ul>
                      <li><strong>Email:</strong> smartpetid@gmail.com</li>
                      <li><strong>Phone:</strong> +639625857358</li>
                      <li><strong>Address:</strong> Cordova, Cebu, Philippines</li>
                    </ul>
                    <p className="last-updated">Last updated: September 18, 2025</p>
                  </div>
                </div>
                <div className="modal-footer">
                  <button 
                    className="modal-btn secondary"
                    onClick={() => setShowPrivacyModal(false)}
                  >
                    Close
                  </button>
                  <button 
                    className="modal-btn primary"
                    onClick={() => {
                      setForm(prev => ({ ...prev, accepted_terms: true }));
                      setShowPrivacyModal(false);
                    }}
                  >
                    I Accept
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default RegisterPage;
