import React from "react";
// Removed react-qr-reader due to React 19 peer dependency conflict.
// Using the existing camera scanner in LandingPage and asd.js; this page can be a simple redirect or fallback.
import { useNavigate } from "react-router-dom";

export default function QRScannerPage() {
  const navigate = useNavigate();
  return (
    <div style={{ textAlign: "center", padding: "20px" }}>
      <h1>📷 QR Scanner</h1>
      <p>Use the scanner on the Home page. This standalone scanner is disabled in this build.</p>
      <button onClick={() => navigate('/')} style={{ marginTop: 12 }}>Go to Home Scanner</button>
    </div>
  );
}
