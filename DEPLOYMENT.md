# Service Marketplace - Production Deployment Guide

## 🚀 Overview

This guide covers deploying your Service Marketplace platform to production, including:
- Backend API (Node.js/Express/SQLite)
- CMS Admin Panel (Web-based)
- Mobile App (React Native/Expo)

## 📋 Pre-Deployment Checklist

### Backend Preparation
- [x] Health check endpoint added (`/health`)
- [x] Environment variables configured (`.env.example`)
- [x] Docker configuration created
- [x] Database schema complete with all required columns
- [x] All API endpoints tested and working
- [x] CORS configured for production domains

### Security Checklist
- [ ] Change default JWT_SECRET in production
- [ ] Set strong ADMIN_PASSWORD
- [ ] Configure HTTPS/SSL certificates
- [ ] Set up rate limiting for production
- [ ] Review and secure all API endpoints

## 🖥️ Backend Deployment Options

### Option 1: Railway (Recommended - Easiest)

1. **Create Railway Account**: Visit [railway.app](https://railway.app)
2. **Connect GitHub**: Link your repository
3. **Deploy**: 
   ```bash
   # Push your code to GitHub first
   git add .
   git commit -m "Prepare for production deployment"
   git push origin main
   ```
4. **Configure Environment Variables** in Railway dashboard:
   - `NODE_ENV=production`
   - `JWT_SECRET=your-secure-secret`
   - `PORT=3000`
   - `DATABASE_URL=./database.db`

### Option 2: Render

1. **Create Render Account**: Visit [render.com](https://render.com)
2. **Create Web Service**: Connect your GitHub repository
3. **Use Configuration**: The `render.yaml` file is already configured
4. **Set Environment Variables** in Render dashboard

### Option 3: Docker Deployment

```bash
# Build and run locally for testing
docker-compose up --build

# For production deployment to any Docker-compatible platform
docker build -t service-marketplace-backend .
docker run -p 3000:3000 service-marketplace-backend
```

## 🔧 CMS Admin Panel Deployment

The CMS admin panel is served by the backend at `/admin` route.

**Production URL**: `https://your-backend-domain.com/admin`

### Admin Access
- Default admin access is configured in the backend
- Change default credentials in production environment variables
- Access via: `https://your-domain.com/admin`

## 📱 Mobile App Deployment

### Update API Endpoints

1. **Update Mobile App Configuration**:
   ```javascript
   // In ServiceMarketplaceApp/services/AuthService.js
   const API_BASE_URL = 'https://your-backend-domain.com';
   
   // In ServiceMarketplaceApp/services/JobService.js
   const API_BASE_URL = 'https://your-backend-domain.com';
   ```

### Expo/EAS Build Deployment

1. **Install EAS CLI**:
   ```bash
   npm install -g @expo/eas-cli
   ```

2. **Configure EAS**:
   ```bash
   cd /Users/mauriciobeltran/CascadeProjects/ServiceMarketplaceApp
   eas login
   eas build:configure
   ```

3. **Build for Production**:
   ```bash
   # Build for both platforms
   eas build --platform all
   
   # Or build individually
   eas build --platform ios
   eas build --platform android
   ```

4. **Submit to App Stores**:
   ```bash
   # Submit to App Store and Google Play
   eas submit --platform all
   ```

## 🌐 Domain Configuration

### Custom Domain Setup
1. **Purchase Domain**: Choose a domain for your platform
2. **Configure DNS**: Point domain to your backend deployment
3. **SSL Certificate**: Most platforms (Railway, Render) provide automatic HTTPS
4. **Update CORS**: Add your domain to `ALLOWED_ORIGINS` environment variable

### Recommended Domain Structure
- **Backend API**: `api.yourplatform.com`
- **CMS Admin**: `admin.yourplatform.com` or `api.yourplatform.com/admin`
- **Landing Page**: `yourplatform.com` (optional)

## 🔒 Security Configuration

### Production Environment Variables
```bash
NODE_ENV=production
JWT_SECRET=your-super-secure-jwt-secret-min-32-characters
ADMIN_PASSWORD=your-secure-admin-password
ALLOWED_ORIGINS=https://yourplatform.com,https://admin.yourplatform.com
RATE_LIMIT_MAX_REQUESTS=100
BCRYPT_ROUNDS=12
```

### Database Security
- SQLite database is included in the deployment
- For high-traffic production, consider migrating to PostgreSQL
- Regular database backups recommended

## 📊 Monitoring & Maintenance

### Health Monitoring
- Health check endpoint: `https://your-domain.com/health`
- Monitor uptime and performance
- Set up alerts for downtime

### Logging
- Application logs available in platform dashboards
- Monitor error rates and performance metrics
- Set up log aggregation for production

## 🚀 Deployment Steps Summary

1. **Prepare Backend**:
   - Set production environment variables
   - Test health check endpoint
   - Push code to GitHub

2. **Deploy Backend**:
   - Choose platform (Railway recommended)
   - Connect repository
   - Configure environment variables
   - Deploy and test

3. **Update Mobile App**:
   - Update API endpoints to production URLs
   - Test with production backend
   - Build with EAS

4. **Deploy Mobile App**:
   - Build production versions
   - Submit to app stores
   - Test final deployment

## 📞 Support

- Backend Health Check: `/health`
- CMS Admin Panel: `/admin`
- API Documentation: Available in code comments

## 🎯 Next Steps After Deployment

1. **User Testing**: Invite beta users to test the platform
2. **Performance Monitoring**: Monitor response times and errors
3. **Analytics**: Track user engagement and platform usage
4. **Feedback Collection**: Gather user feedback for improvements
5. **Scaling**: Plan for increased traffic and users

---

**Ready to deploy?** Follow the steps above and your Service Marketplace platform will be live and accessible to users worldwide! 🌍
