# Admin Dashboard - Smart Pet Identification System

## Overview
A modern, responsive admin dashboard built with React and Recharts for the Smart Pet Identification System. The dashboard provides comprehensive analytics and management tools for administrators.

## Features

### 📊 Dashboard Overview
- **Stat Cards**: Real-time statistics showing:
  - Total Pets Registered 🐶
  - Total Pets Lost 📍
  - Total Pets Found ✅
  - Total Users 👤

### 📈 Interactive Charts
1. **Pet Registrations Over Time** (Area Chart)
   - Monthly registration trends
   - Lost vs Found tracking
   - Visual representation of system growth

2. **Lost vs Found Pets** (Bar Chart)
   - Current status comparison
   - Quick overview of pet recovery rates

3. **Pet Species Distribution** (Pie Chart)
   - Breakdown by species (dogs, cats, others)
   - Color-coded segments for easy identification

### 👥 User Management
- View all registered users
- User verification system
- Document management (Valid ID, Selfie)
- User deletion capabilities
- Status badges for verification status

### 🐕 Pet Management
- Complete pet registry view
- Status management (Lost/Found)
- Photo display
- Breed and species information
- Quick status updates

### 📋 Reports & Analytics
- Detailed system reports
- Performance metrics
- Data visualization
- Export capabilities (coming soon)

## Technical Stack

### Frontend
- **React 19.1.0** - Modern React with hooks
- **Recharts 2.12.0** - Professional charting library
- **CSS Custom Properties** - Modern styling with design tokens
- **Responsive Design** - Mobile-first approach

### Backend Integration
- **Laravel API** - RESTful endpoints
- **Real-time Data** - Live statistics and charts
- **Authentication** - Secure admin access
- **Data Processing** - Server-side analytics

## API Endpoints

### Dashboard Data
```
GET /api/admin/reports
```
Returns comprehensive dashboard data including:
- Statistics (total pets, users, lost/found counts)
- Chart data (registrations, species distribution)
- Monthly trends

### User Management
```
GET /api/admin/users
POST /api/admin/users/{id}/verify
DELETE /api/admin/users/{id}
```

### Pet Management
```
GET /api/admin/pets
PUT /api/admin/pets/{id}/status
```

## Design Features

### Modern UI/UX
- **Glassmorphism** - Translucent cards with backdrop blur
- **Gradient Backgrounds** - Professional color schemes
- **Smooth Animations** - Hover effects and transitions
- **Responsive Grid** - Adaptive layouts for all devices

### Accessibility
- **Keyboard Navigation** - Full keyboard support
- **Screen Reader** - ARIA labels and semantic HTML
- **High Contrast** - Readable color combinations
- **Focus Indicators** - Clear focus states

### Performance
- **Lazy Loading** - Efficient data fetching
- **Optimized Charts** - Smooth animations
- **Caching** - Reduced API calls
- **Error Handling** - Graceful fallbacks

## Installation & Setup

1. **Install Dependencies**
   ```bash
   cd frontend
   npm install
   ```

2. **Start Development Server**
   ```bash
   npm start
   ```

3. **Access Dashboard**
   - Navigate to `/admin` route
   - Login with admin credentials
   - Dashboard will load automatically

## Customization

### Colors & Themes
The dashboard uses CSS custom properties for easy theming:
```css
:root {
  --primary-600: #2563eb;
  --secondary-600: #16a34a;
  --red-600: #dc2626;
  --yellow-600: #d97706;
}
```

### Chart Configuration
Charts can be customized through Recharts props:
```jsx
<AreaChart data={data}>
  <Area dataKey="registrations" fill="#3b82f6" />
  <Tooltip />
  <Legend />
</AreaChart>
```

## Future Enhancements

### Planned Features
- **Real-time Updates** - WebSocket integration
- **Export Functionality** - PDF/Excel reports
- **Advanced Filtering** - Date ranges, species filters
- **Notification System** - Admin alerts
- **User Activity Logs** - Audit trails

### Performance Improvements
- **Virtual Scrolling** - Large dataset handling
- **Chart Optimization** - Reduced re-renders
- **Caching Strategy** - Intelligent data caching
- **Bundle Optimization** - Code splitting

## Browser Support
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Mobile Support
- Responsive design for all screen sizes
- Touch-friendly interactions
- Optimized chart displays
- Swipe gestures for navigation

---

**Built with ❤️ for the Smart Pet Identification System**
