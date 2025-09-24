import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import RegisterPage from "./pages/RegisterPage";
import LoginPage from "./pages/LoginPage";
import Dashboard from "./pages/Dashboard";
import RegisterPetPage from "./pages/RegisterPetPage";
import ProfilePage from "./pages/ProfilePage";
import PetInfoPage from "./pages/PetInfoPage";
import QRScannerPage from "./pages/QRScannerPage";
import TestQRPage from "./pages/TestQRPage";
import AdminDashboard from "./pages/AdminDashboard";
import EmailVerification from "./pages/EmailVerification";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";


function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/register-pet" element={<RegisterPetPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/pet-info/:token" element={<PetInfoPage />} />
        <Route path="/qr-scanner" element={<QRScannerPage />} />
        <Route path="/test-qr" element={<TestQRPage />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/verify-email" element={<EmailVerification />} />
        <Route path="/verify-email/:id/:hash" element={<EmailVerification />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Routes>
    </Router>
  );
}

export default App;
