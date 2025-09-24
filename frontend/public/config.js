// Runtime configuration for frontend. Override these in production by editing this file on the server.
// Example:
window.__API_BASE__ = 'https://smart-pet-identification-system.vercel.app';
window.__PUBLIC_BASE__ = 'https://smart-pet-identification-system.vercel.app';

window.__API_BASE__ = window.__API_BASE__ || 'http://localhost:8000';
window.__PUBLIC_BASE__ = window.__PUBLIC_BASE__ || window.__API_BASE__;


