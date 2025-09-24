import React, { useEffect, useState, useCallback } from "react";
import { buildApiUrl, buildPublicUrl } from "../config";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";
import "./AdminDashboard.css";

// SVG Icons
const DashboardIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/>
  </svg>
);

const UsersIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M16 4c0-1.11.89-2 2-2s2 .89 2 2-.89 2-2 2-2-.89-2-2zm4 18v-6h2.5l-2.54-7.63A1.5 1.5 0 0 0 18.54 8H17c-.8 0-1.54.37-2.01 1l-1.7 2.26V15h-1.5v-3.74L9.01 9A2.5 2.5 0 0 0 7 8H5.46c-.8 0-1.54.37-2.01 1L.96 16.37A1.5 1.5 0 0 0 2.5 18H5v6h2v-6h1.5l2.54-7.63A1.5 1.5 0 0 1 12.54 8H15c.8 0 1.54.37 2.01 1L18.7 15H20v6h2z"/>
  </svg>
);

const PetsIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M4.5 9.5m-2.5 0a2.5 2.5 0 1 1 5 0a2.5 2.5 0 1 1 -5 0"/>
    <path d="M9 5.5m-2.5 0a2.5 2.5 0 1 1 5 0a2.5 2.5 0 1 1 -5 0"/>
    <path d="M15 5.5m-2.5 0a2.5 2.5 0 1 1 5 0a2.5 2.5 0 1 1 -5 0"/>
    <path d="M19.5 9.5m-2.5 0a2.5 2.5 0 1 1 5 0a2.5 2.5 0 1 1 -5 0"/>
    <path d="M17.34 14.86c-.87-1.02-1.6-1.89-2.48-2.91-.46-.54-1.05-1.08-1.75-1.32-.11-.04-.22-.07-.33-.09-.25-.04-.52-.04-.78-.04s-.53 0-.79.05c-.11.02-.22.05-.33.09-.7.24-1.28.78-1.75 1.32-.87 1.02-1.6 1.89-2.48 2.91-1.31 1.31-2.92 2.76-2.62 4.79.29 1.02 1.02 2.03 2.33 2.32.73.15 3.06-.44 5.54-.44h.18c2.48 0 4.81.58 5.54.44 1.31-.29 2.04-1.31 2.33-2.32.31-2.04-1.3-3.49-2.61-4.8z"/>
  </svg>
);

const ReportsIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/>
  </svg>
);


// Stat Card Component
function StatCard({ title, value, icon, trend, trendValue, className }) {
  return (
    <div className={`stat-card ${className}`}>
      <div className="stat-header">
        <div className="stat-content">
          <h3>{value}</h3>
          <p>{title}</p>
          {trend && (
            <div className={`stat-trend ${trend}`}>
              <span>{trendValue}</span>
            </div>
          )}
        </div>
        <div className={`stat-icon ${className}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}


export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });
  const [dashboardData, setDashboardData] = useState({
    stats: {
      totalPets: 0,
      totalUsers: 0,
      lostPets: 0,
      foundPets: 0
    },
    charts: {
      registrations: [],
      lostVsFound: [],
      speciesDistribution: []
    }
  });
  const [users, setUsers] = useState([]);
  const [pets, setPets] = useState([]);

  const token = localStorage.getItem('token');

  // Generate mock data for charts
  const generateMockRegistrations = useCallback(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months.map((month, index) => ({
      month,
      registrations: Math.floor(Math.random() * 50) + 10,
      lost: Math.floor(Math.random() * 20) + 5,
      found: Math.floor(Math.random() * 15) + 3
    }));
  }, []);

  const generateMockLostVsFound = useCallback((lostCount, foundCount) => [
    { status: 'Lost', count: lostCount || 15 },
    { status: 'Found', count: foundCount || 12 }
  ], []);

  const generateMockSpeciesDistribution = useCallback(() => [
    { name: 'Dogs', value: 65, color: '#8884d8' },
    { name: 'Cats', value: 25, color: '#82ca9d' },
    { name: 'Others', value: 10, color: '#ffc658' }
  ], []);

  // Fetch dashboard data
  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      console.log('Fetching dashboard data with token:', token ? 'present' : 'missing');
      
      const response = await fetch(buildApiUrl('/api/admin/reports'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      console.log('Dashboard response status:', response.status);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('Dashboard error response:', errorData);
        throw new Error(`Failed to fetch dashboard data: ${response.status} - ${errorData.message || 'Unknown error'}`);
      }
      
      const data = await response.json();
      setDashboardData(data);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError(`Failed to load dashboard data: ${err.message}`);
      // Fallback to basic stats (no dependency on current pets/users to avoid effect loops)
      const lostCount = 0;
      const foundCount = 0;

      setDashboardData({
        stats: {
          totalPets: 0,
          totalUsers: 0,
          lostPets: lostCount,
          foundPets: foundCount
        },
        charts: {
          registrations: generateMockRegistrations(),
          lostVsFound: generateMockLostVsFound(lostCount, foundCount),
          speciesDistribution: generateMockSpeciesDistribution()
        }
      });
    } finally {
      setLoading(false);
    }
  }, [token, generateMockRegistrations, generateMockLostVsFound, generateMockSpeciesDistribution]);

  // Fetch users and pets
  const fetchUsers = useCallback(async () => {
    try {
      console.log('Fetching users with token:', token ? 'present' : 'missing');
      
      const response = await fetch(buildApiUrl('/api/admin/users'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      console.log('Users response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        setUsers(Array.isArray(data) ? data : []);
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.error('Users error response:', errorData);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
    }
  }, [token]);

  const fetchPets = useCallback(async () => {
    try {
      console.log('Fetching pets with token:', token ? 'present' : 'missing');
      
      const response = await fetch(buildApiUrl('/api/admin/pets'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      console.log('Pets response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        setPets(Array.isArray(data) ? data : []);
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.error('Pets error response:', errorData);
      }
    } catch (err) {
      console.error('Error fetching pets:', err);
    }
  }, [token]);

  // Helpers for Users table view like in the mock
  const getUserPetsCount = (userId) => {
    return pets.filter(p => p.user_id === userId || p.owner_id === userId).length;
  };

  const filteredUsers = (users || []).filter(u => {
    if (!u) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (u.first_name + ' ' + u.last_name).toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q)
    );
  });

  const formatJoined = (dateStr) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      const month = d.toLocaleString('en-US', { month: 'numeric' });
      const day = d.toLocaleString('en-US', { day: 'numeric' });
      const year = d.toLocaleString('en-US', { year: 'numeric' });
      return `${month}/${day}/${year}`;
    } catch { return dateStr; }
  };

  const exportUsersCsv = () => {
    const header = ['Name','Email','Role','Status','Pets','Joined'];
    const rows = filteredUsers.map(u => [
      `${u.first_name} ${u.last_name}`,
      u.email,
      u.role || (u.is_admin ? 'admin' : 'owner'),
      u.is_admin_verified ? 'Verified' : 'Unverified',
      getUserPetsCount(u.id),
      formatJoined(u.created_at)
    ]);
    const csv = [header, ...rows].map(r => r.map(v => `"${(v ?? '').toString().replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'users.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    // Check if user is logged in
    if (!token) {
      setError('No authentication token found. Please log in.');
      setLoading(false);
      return;
    }

    // Log token info for debugging
    console.log('Token present:', !!token);
    console.log('Token length:', token ? token.length : 0);

    // Only fetch data once when component mounts or token changes
    const loadData = async () => {
      await Promise.all([
        fetchUsers(),
        fetchPets(),
        fetchDashboardData()
      ]);
    };

    loadData();
  }, [token, fetchUsers, fetchPets, fetchDashboardData]);

  // Handle user verification
  const handleVerifyUser = async (userId) => {
    try {
      const response = await fetch(buildApiUrl(`/api/admin/users/${userId}/verify`), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const { user } = await response.json();
        setUsers(prev => prev.map(u => (u.id === user.id ? user : u)));
      }
    } catch (err) {
      console.error('Error verifying user:', err);
    }
  };

  // Handle user deletion
  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      return;
    }
    
    try {
      const response = await fetch(buildApiUrl(`/api/admin/users/${userId}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        setUsers(prev => prev.filter(u => u.id !== userId));
      } else {
        const errorData = await response.json().catch(() => ({}));
        alert(`Failed to delete user: ${errorData.message || 'Unknown error'}`);
      }
    } catch (err) {
      console.error('Error deleting user:', err);
      alert('Failed to delete user. Please try again.');
    }
  };

  // Delete action removed per request

  // Handle pet status change
  const handleChangePetStatus = async (petId, status) => {
    try {
      const response = await fetch(buildApiUrl(`/api/admin/pets/${petId}/status`), {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json', 
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ status }),
      });
      if (response.ok) {
        setPets(prev => prev.map(p => (p.id === petId ? { ...p, status } : p)));
      }
    } catch (err) {
      console.error('Error changing pet status:', err);
    }
  };

  // Handle logout
  const handleLogout = () => {
    localStorage.removeItem('token');
    window.location.href = '/login';
  };

  if (loading) {
    return (
      <div className="admin-dashboard">
        <header className="admin-topbar">
          <div className="admin-topbar-inner"/>
        </header>
        <div className="loading-screen">
          <div className="loading-center">
            <div className="spinner spinner-xl"/>
            <div className="loading-text">Loading dashboard...</div>
            <div className="loading-bar"><span/></div>
          </div>
          <div className="loading-skeleton">
            <div className="skeleton-row stats">
              <div className="skeleton-card"/>
              <div className="skeleton-card"/>
              <div className="skeleton-card"/>
              <div className="skeleton-card"/>
            </div>
            <div className="skeleton-row charts">
              <div className="skeleton-chart"/>
              <div className="skeleton-chart sm"/>
            </div>
          </div>
        </div>
      </div>
    );
  }


  return (
    <div className="admin-dashboard">
      {/* Top Navigation */}
      <header className="admin-topbar">
        <div className="admin-topbar-inner">
          <nav className="top-tabs">
            <button onClick={() => setActiveTab('dashboard')} className={`pill-tab ${activeTab==='dashboard' ? 'active' : ''}`}
            >
              <span style={{display:'inline-flex',alignItems:'center',gap:6}}><DashboardIcon/> Overview</span>
            </button>
            <button onClick={() => setActiveTab('users')} className={`pill-tab ${activeTab==='users' ? 'active' : ''}`}
            >
              <span style={{display:'inline-flex',alignItems:'center',gap:6}}><UsersIcon/> Users</span>
            </button>
            <button onClick={() => setActiveTab('pets')} className={`pill-tab ${activeTab==='pets' ? 'active' : ''}`}
            >
              <span style={{display:'inline-flex',alignItems:'center',gap:6}}><PetsIcon/> Pets</span>
            </button>
            <button onClick={() => setActiveTab('reports')} className={`pill-tab ${activeTab==='reports' ? 'active' : ''}`}
            >
              <span style={{display:'inline-flex',alignItems:'center',gap:6}}><ReportsIcon/> Reports</span>
            </button>
        </nav>

          <div style={{marginLeft:'auto'}}>
            <button onClick={handleLogout} className="action-btn secondary">Logout</button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="admin-main" style={{maxWidth:1100, margin:'0 auto'}}>
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {activeTab === 'dashboard' && (
          <>
            <div className="admin-header">
              <h2>Dashboard Overview</h2>
              <p>Monitor your Smart Pet Identification System</p>
            </div>

            {/* Stats Cards */}
            <div className="stats-grid">
              <StatCard
                title="Total Pets Registered"
                value={dashboardData.stats.totalPets}
                icon="🐶"
                className="pets-registered"
                trend="positive"
              />
              <StatCard
                title="Total Pets Lost"
                value={dashboardData.stats.lostPets}
                icon="📍"
                className="pets-lost"
                trend="negative"
              />
              <StatCard
                title="Total Pets Found"
                value={dashboardData.stats.foundPets}
                icon="✅"
                className="pets-found"
                trend="positive"
              />
              <StatCard
                title="Total Users"
                value={dashboardData.stats.totalUsers}
                icon="👤"
                className="total-users"
                trend="positive"
              />
            </div>

            {/* Charts Section */}
            <div className="charts-section">
              {/* Pet Registrations Line Chart */}
              <div className="chart-card">
                <div className="chart-header">
                  <h3>Pet Registrations Over Time</h3>
                </div>
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={dashboardData.charts.registrations}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Area
                        type="monotone"
                        dataKey="registrations"
                        stackId="1"
                        stroke="#3b82f6"
                        fill="#3b82f6"
                        fillOpacity={0.6}
                      />
                      <Area
                        type="monotone"
                        dataKey="lost"
                        stackId="2"
                        stroke="#ef4444"
                        fill="#ef4444"
                        fillOpacity={0.6}
                      />
                      <Area
                        type="monotone"
                        dataKey="found"
                        stackId="3"
                        stroke="#22c55e"
                        fill="#22c55e"
                        fillOpacity={0.6}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Lost vs Found Bar Chart */}
              <div className="chart-card">
                <div className="chart-header">
                  <h3>Lost vs Found Pets</h3>
                </div>
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dashboardData.charts.lostVsFound}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="status" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="count" fill="#8884d8" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Species Distribution Pie Chart */}
            <div className="chart-card">
              <div className="chart-header">
                <h3>Pet Species Distribution</h3>
              </div>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={dashboardData.charts.speciesDistribution}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {dashboardData.charts.speciesDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}

        {activeTab === 'users' && (
          <>
            <div className="admin-header">
              <h2>User Management</h2>
              <p>Manage user accounts and verification status</p>
            </div>

            <div className="data-table-container">
              {/* Search and Export Row */}
              <div className="users-toolbar">
                <input
                  type="text"
                  className="search-input"
                  placeholder="Search users by name or email..."
                  value={search}
                  onChange={(e)=>setSearch(e.target.value)}
                />
                <button className="action-btn secondary" onClick={exportUsersCsv}>Export Users</button>
                <button className="action-btn secondary" onClick={fetchUsers}>Refresh</button>
              </div>
              
              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Account</th>
                      <th>Documents</th>
                      <th>Pets</th>
                      <th>Joined</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map(user => (
                      <tr key={user.id}>
                        <td>
                          <div className="user-cell">
                            <div className="user-avatar">
                              {`${(user.first_name||'')[0]||''}${(user.last_name||'')[0]||''}`.toUpperCase()}
                            </div>
                            <div className="user-meta">
                              <span className="user-name">{user.first_name} {user.last_name}</span>
                              <span className="user-email">{user.email}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`role-badge ${user.role || (user.is_admin ? 'admin' : 'owner')}`}>
                            {user.role || (user.is_admin ? 'admin' : 'owner')}
                          </span>
                        </td>
                        <td>
                          {(() => {
                            // Debug logging
                            console.log('User data for status:', {
                              id: user.id,
                              is_active: user.is_active,
                              active: user.active,
                              status: user.status,
                              deleted_at: user.deleted_at,
                              email_verified_at: user.email_verified_at,
                              is_admin_verified: user.is_admin_verified
                            });
                            
                            // Derive accurate active/inactive status with robust fallbacks
                            const statusString = typeof user.status === 'string' ? user.status.toLowerCase() : undefined;
                            const truthy = (v) => v === true || v === 1 || v === '1' || v === 'true';
                            const falsy = (v) => v === false || v === 0 || v === '0' || v === 'false';
                            let isActive;
                            if (user.hasOwnProperty('is_active')) isActive = truthy(user.is_active) ? true : (falsy(user.is_active) ? false : undefined);
                            if (isActive === undefined && user.hasOwnProperty('active')) isActive = truthy(user.active) ? true : (falsy(user.active) ? false : undefined);
                            if (isActive === undefined && statusString) isActive = statusString === 'active';
                            if (isActive === undefined) isActive = user.deleted_at ? false : !!(user.email_verified_at || user.is_admin_verified);
                            
                            console.log('Calculated isActive:', isActive);
                            
                            return (
                              <span className={`status-badge ${isActive ? 'active' : 'inactive'}`}>
                                {isActive ? 'Active' : 'Inactive'}
                              </span>
                            );
                          })()}
                        </td>
                        <td>
                          {(() => {
                            console.log('User verification data:', {
                              id: user.id,
                              is_admin_verified: user.is_admin_verified,
                              email_verified_at: user.email_verified_at
                            });
                            
                            const isVerified = !!user.is_admin_verified;
                            console.log('Calculated isVerified:', isVerified);
                            
                            return (
                              <span className={`status-badge ${isVerified ? 'verified' : 'unverified'}`}>
                                {isVerified ? 'Verified' : 'Unverified'}
                              </span>
                            );
                          })()}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                            {user.valid_id && (
                              <button
                                type="button"
                                className="action-btn secondary"
                                onClick={() => setPreview({ open: true, url: buildPublicUrl(`/storage/${user.valid_id}`), title: 'Valid ID' })}
                                title="View Valid ID"
                              >
                                View ID
                              </button>
                            )}
                            {user.selfie && (
                              <button
                                type="button"
                                className="action-btn secondary"
                                onClick={() => setPreview({ open: true, url: buildPublicUrl(`/storage/${user.selfie}`), title: 'Selfie' })}
                                title="View Selfie"
                              >
                                View Selfie
                              </button>
                            )}
                            {!user.valid_id && !user.selfie && (
                              <span style={{ color: '#666' }}>No files</span>
                            )}
                          </div>
                        </td>
                        <td>{getUserPetsCount(user.id)} pets</td>
                        <td>{formatJoined(user.created_at)}</td>
                        <td className="align-right">
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            {!user.is_admin_verified && (
                              <>
                                <button
                                  onClick={() => handleVerifyUser(user.id)}
                                  className="action-btn success"
                                >
                                  Verify
                                </button>
                                <button
                                  onClick={() => handleDeleteUser(user.id)}
                                  className="action-btn danger"
                                >
                                  Delete
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredUsers.length === 0 && (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
                          No users found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {activeTab === 'pets' && (
          <>
            <div className="admin-header">
              <h2>Manage Pets</h2>
              <p>View and manage pet registrations</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
              {pets.map(pet => (
                <div key={pet.id} className="chart-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 'bold' }}>{pet.name}</h4>
                      <p style={{ margin: '0.25rem 0 0 0', color: '#666', fontSize: '0.9rem' }}>
                        {pet.species} • {pet.breed}
                      </p>
                    </div>
                    <span className={`status-badge ${pet.status}`}>
                      {pet.status}
                    </span>
                  </div>
                  
                  {pet.photo && (
                    <img
                      src={buildPublicUrl(`/storage/${pet.photo}`)}
                      alt={pet.name}
                      style={{
                        width: '100%',
                        height: '200px',
                        objectFit: 'cover',
                        borderRadius: '0.75rem',
                        marginBottom: '1rem'
                      }}
                    />
                  )}
                  
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <select
                      value={pet.status}
                      onChange={(e) => handleChangePetStatus(pet.id, e.target.value)}
                      style={{
                        padding: '0.5rem',
                        border: '1px solid #d1d5db',
                        borderRadius: '0.5rem',
                        flex: 1
                      }}
                    >
                      <option value="found">Found</option>
                      <option value="lost">Lost</option>
                    </select>
                  </div>
                </div>
              ))}
              
              {pets.length === 0 && (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2rem', color: '#666' }}>
                  No pets found
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'reports' && (
          <>
            <div className="admin-header">
              <h2>Reports & Analytics</h2>
              <p>Detailed system reports and analytics</p>
            </div>

            <div className="stats-grid">
              <StatCard
                title="Total Users"
                value={dashboardData.stats.totalUsers}
                icon="👤"
                className="total-users"
              />
              <StatCard
                title="Total Pets"
                value={dashboardData.stats.totalPets}
                icon="🐶"
                className="pets-registered"
              />
              <StatCard
                title="Lost Pets"
                value={dashboardData.stats.lostPets}
                icon="📍"
                className="pets-lost"
              />
              <StatCard
                title="Found Pets"
                value={dashboardData.stats.foundPets}
                icon="✅"
                className="pets-found"
              />
            </div>

            <div className="chart-card">
              <div className="chart-header">
                <h3>Lost vs Found Ratio</h3>
              </div>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dashboardData.charts.lostVsFound}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="status" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="#8884d8" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}

        {activeTab === 'settings' && (
          <>
            <div className="admin-header">
              <h2>Settings</h2>
              <p>System configuration and preferences</p>
            </div>

            <div className="chart-card">
              <div style={{ textAlign: 'center', padding: '2rem' }}>
                <h3>Admin Settings</h3>
                <p style={{ color: '#666', marginTop: '1rem' }}>
                  System configuration and admin preferences coming soon.
                </p>
              </div>
            </div>
          </>
        )}
      </main>

      {preview.open && (
        <div className="image-modal" onClick={() => setPreview({ open:false, url:'', title:'' })}>
          <div className="image-modal-card" onClick={(e)=>e.stopPropagation()}>
            <div className="image-modal-header">
              <div className="image-modal-title">{preview.title}</div>
              <button className="image-modal-close" onClick={() => setPreview({ open:false, url:'', title:'' })} aria-label="Close">✕</button>
            </div>
            <div className="image-modal-body">
              <img src={preview.url} alt={preview.title} onError={(e)=>{ e.currentTarget.alt='Image not found'; e.currentTarget.style.opacity='0.6'; }} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Image Preview Modal
// Rendered inside component return above (conditional near end)

