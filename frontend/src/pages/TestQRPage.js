import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

function TestQRPage() {
  const navigate = useNavigate();
  const [testToken, setTestToken] = useState("");

  const handleTestQR = () => {
    if (testToken.trim()) {
      navigate(`/pet-info/${testToken}`);
    }
  };

  const handleTestURL = () => {
    if (testToken.trim()) {
      // Simulate the URL parameter format
      const testURL = `${window.location.origin}/?pet=${testToken}`;
      console.log("Testing URL:", testURL);
      
      // Extract token from URL
      const urlParams = new URLSearchParams(testURL.split('?')[1]);
      const extractedToken = urlParams.get('pet');
      console.log("Extracted token:", extractedToken);
      
      if (extractedToken) {
        navigate(`/pet-info/${extractedToken}`);
      }
    }
  };

  return (
    <div style={{ padding: "2rem", maxWidth: "600px", margin: "0 auto" }}>
      <h1>QR Code Test Page</h1>
      
      <div style={{ marginBottom: "2rem" }}>
        <h3>Test Direct Navigation</h3>
        <p>Enter a QR token to test direct navigation:</p>
        <input
          type="text"
          value={testToken}
          onChange={(e) => setTestToken(e.target.value)}
          placeholder="Enter QR token (e.g., 1U0QNPeBzImH7EVN)"
          style={{ 
            width: "100%", 
            padding: "0.5rem", 
            marginBottom: "1rem",
            fontSize: "1rem"
          }}
        />
        <button 
          onClick={handleTestQR}
          style={{
            backgroundColor: "#007bff",
            color: "white",
            border: "none",
            padding: "0.5rem 1rem",
            borderRadius: "4px",
            cursor: "pointer",
            marginRight: "1rem"
          }}
        >
          Test Direct Navigation
        </button>
        <button 
          onClick={handleTestURL}
          style={{
            backgroundColor: "#28a745",
            color: "white",
            border: "none",
            padding: "0.5rem 1rem",
            borderRadius: "4px",
            cursor: "pointer"
          }}
        >
          Test URL Parsing
        </button>
      </div>

      <div style={{ marginBottom: "2rem" }}>
        <h3>Available Test Tokens</h3>
        <p>Use these tokens from your database to test:</p>
        <ul>
          <li><code>1U0QNPeBzImH7EVN</code> - Pet ID 16</li>
          <li><code>a88ZlEwQsKZXwTzI</code> - Pet ID 15</li>
          <li><code>ZUVEs4V5BHyacaiX</code> - Pet ID 14</li>
          <li><code>PYMXpQgUAmPFt9s1</code> - Pet ID 17</li>
        </ul>
      </div>

      <div style={{ marginBottom: "2rem" }}>
        <h3>Test QR Code URLs</h3>
        <p>These URLs should work when scanned:</p>
        <ul>
          <li><code>{`${window.location.origin}/?pet=1U0QNPeBzImH7EVN`}</code></li>
          <li><code>{`${window.location.origin}/?pet=a88ZlEwQsKZXwTzI`}</code></li>
          <li><code>{`${window.location.origin}/?pet=ZUVEs4V5BHyacaiX`}</code></li>
        </ul>
      </div>

      <button 
        onClick={() => navigate("/")}
        style={{
          backgroundColor: "#6c757d",
          color: "white",
          border: "none",
          padding: "0.5rem 1rem",
          borderRadius: "4px",
          cursor: "pointer"
        }}
      >
        Back to Home
      </button>
    </div>
  );
}

export default TestQRPage;
