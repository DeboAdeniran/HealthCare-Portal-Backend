# Healthcare Portal Backend API

Complete backend API for the Healthcare Portal application built with Node.js, Express, MongoDB, and Socket.IO.

## 🚀 Features

- ✅ JWT & Session-based Authentication
- ✅ Role-based Access Control (Patient/Doctor)
- ✅ Real-time Chat with Socket.IO
- ✅ File Upload to Cloudinary
- ✅ Email Notifications
- ✅ Appointment Management System
- ✅ Prescription & Medical Notes
- ✅ Lifestyle Plans & Progress Tracking
- ✅ Rate Limiting & Security
- ✅ Input Validation
- ✅ Error Handling

## 📋 Prerequisites

- Node.js >= 14.x
- MongoDB (local or Atlas)
- Cloudinary Account (free)
- Email Service (Mailtrap for dev, Gmail for production)

## 🛠️ Installation

### 1. Clone and Install Dependencies

```bash
cd healthcare-backend
npm install
```

### 2. Environment Setup

Create `.env` file from `.env.example`:

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
# MongoDB
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/healthcare-portal

# JWT Secrets (generate random strings)
JWT_SECRET=your-super-secret-jwt-key-min-32-characters
JWT_REFRESH_SECRET=your-super-secret-refresh-key-min-32-characters

# Session Secret
SESSION_SECRET=your-super-secret-session-key-min-32-characters

# Cloudinary (from cloudinary.com dashboard)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Email (Mailtrap for development)
EMAIL_HOST=smtp.mailtrap.io
EMAIL_PORT=2525
EMAIL_USER=your-mailtrap-user
EMAIL_PASS=your-mailtrap-password

# Frontend URL
CLIENT_URL=https://your-frontend-url.vercel.app
```

### 3. Generate Secrets

Generate secure secrets for JWT:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Run this 3 times for JWT_SECRET, JWT_REFRESH_SECRET, and SESSION_SECRET.

## 🗄️ Database Setup

### MongoDB Atlas (Recommended for Production)

1. Create account at https://mongodb.com/cloud/atlas
2. Create a new cluster (free tier available)
3. Create database user
4. Whitelist your IP (or use 0.0.0.0/0 for all IPs)
5. Get connection string and add to `.env`

### Local MongoDB

```bash
# Install MongoDB
# macOS
brew install mongodb-community

# Ubuntu
sudo apt-get install mongodb

# Start MongoDB
mongod
```

## ☁️ Cloudinary Setup

1. Sign up at https://cloudinary.com (free tier: 25GB storage, 25GB bandwidth/month)
2. Get credentials from dashboard
3. Add to `.env`

## 📧 Email Setup

### Development (Mailtrap - Free)

1. Sign up at https://mailtrap.io
2. Get SMTP credentials
3. Add to `.env`

### Production (Gmail - Free)

1. Enable 2-factor authentication on Gmail
2. Generate app-specific password
3. Update `.env`:

```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-specific-password
```

## 🏃 Running the Application

### Development Mode

```bash
npm run dev
```

### Production Mode

```bash
npm start
```

Server runs on `http://localhost:5000`

## 🚢 Deployment

### Deploy to Render (Recommended - Free Tier)

1. **Create Render Account**: https://render.com

2. **Create Web Service**:
   - Connect your GitHub repository
   - Select "Web Service"
   - Build Command: `npm install`
   - Start Command: `npm start`

3. **Environment Variables**:
   Add all variables from `.env` in Render dashboard:
   - Go to Environment tab
   - Add each variable
   - **Important**: Set `NODE_ENV=production`

4. **MongoDB**:
   - Use MongoDB Atlas (not local MongoDB)
   - Add Atlas connection string to `MONGODB_URI`

5. **Domain**:
   - Render provides free `.onrender.com` domain
   - Update `CLIENT_URL` in environment variables

6. **Deploy**:
   - Push to GitHub
   - Render auto-deploys

### Deploy to Railway (Alternative - Free Tier)

1. Sign up at https://railway.app
2. "New Project" → "Deploy from GitHub"
3. Select your repository
4. Add environment variables
5. Railway auto-deploys

## 📡 API Documentation

### Base URL

```
Development: http://localhost:5000/api
Production: https://your-app.onrender.com/api
```

### Authentication Endpoints

```http
POST   /api/auth/register        # Register user
POST   /api/auth/login           # Login
POST   /api/auth/logout          # Logout
GET    /api/auth/me              # Get current user
POST   /api/auth/refresh-token   # Refresh token
POST   /api/auth/forgot-password # Request password reset
PUT    /api/auth/reset-password/:token  # Reset password
PUT    /api/auth/update-password # Update password
```

### Example: Register User

```javascript
POST /api/auth/register

Headers:
{
  "Content-Type": "application/json"
}

Body:
{
  "fullName": "John Doe",
  "email": "john@example.com",
  "password": "securePassword123",
  "role": "patient"  // or "doctor"
}

Response:
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "65a1234567890abcdef",
    "fullName": "John Doe",
    "email": "john@example.com",
    "role": "patient"
  }
}
```

### Example: Login

```javascript
POST /api/auth/login

Body:
{
  "email": "john@example.com",
  "password": "securePassword123"
}
```

### Example: Protected Request

```javascript
GET /api/appointments

Headers:
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "Content-Type": "application/json"
}
```

## 🔒 Security Features

- Password hashing with bcrypt
- JWT token authentication
- HTTP-only cookies
- Rate limiting
- Helmet.js security headers
- Input validation
- CORS configuration
- File upload restrictions

## 🧪 Testing

### Test Health Endpoint

```bash
curl http://localhost:5000/api/health
```

Should return:
```json
{
  "success": true,
  "message": "Healthcare Portal API is running",
  "timestamp": "2024-01-20T10:30:00.000Z"
}
```

### Test Registration

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"fullName":"Test User","email":"test@test.com","password":"Test123!","role":"patient"}'
```

## 📱 Frontend Integration

Update your frontend `.env`:

```env
VITE_API_URL=https://your-backend.onrender.com/api
VITE_SOCKET_URL=https://your-backend.onrender.com
```

Then in your frontend code:

```javascript
// API calls
const API_URL = import.meta.env.VITE_API_URL;

const response = await fetch(`${API_URL}/auth/login`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ email, password }),
  credentials: 'include' // Important for cookies
});

// Socket.IO connection
import io from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL;
const socket = io(SOCKET_URL, {
  auth: {
    token: localStorage.getItem('token')
  }
});
```

## 🐛 Troubleshooting

### MongoDB Connection Issues

```bash
# Check if MongoDB is running
mongod --version

# Test connection string
mongo "your-connection-string"
```

### Cloudinary Upload Fails

- Verify credentials are correct
- Check file size limits
- Ensure file type is allowed

### Email Not Sending

- Verify SMTP credentials
- Check firewall/network settings
- Test with Mailtrap first

### CORS Errors

Update `CLIENT_URL` in `.env` to match your frontend URL exactly.

## 📝 Environment Variables Reference

| Variable | Description | Example |
|----------|-------------|---------|
| NODE_ENV | Environment | production |
| PORT | Server port | 5000 |
| MONGODB_URI | MongoDB connection | mongodb+srv://... |
| JWT_SECRET | JWT signing key | random-64-char-string |
| JWT_REFRESH_SECRET | Refresh token key | random-64-char-string |
| SESSION_SECRET | Session key | random-64-char-string |
| CLOUDINARY_CLOUD_NAME | Cloudinary name | your-cloud-name |
| CLOUDINARY_API_KEY | Cloudinary key | 123456789012345 |
| CLOUDINARY_API_SECRET | Cloudinary secret | abc123def456 |
| EMAIL_HOST | SMTP host | smtp.mailtrap.io |
| EMAIL_PORT | SMTP port | 2525 |
| EMAIL_USER | SMTP username | abc123 |
| EMAIL_PASS | SMTP password | xyz789 |
| CLIENT_URL | Frontend URL | https://app.vercel.app |

## 📚 Additional Resources

- [MongoDB Atlas Setup](https://www.mongodb.com/docs/atlas/getting-started/)
- [Cloudinary Documentation](https://cloudinary.com/documentation)
- [Render Deployment Guide](https://render.com/docs)
- [Socket.IO Documentation](https://socket.io/docs/)
- [Express.js Documentation](https://expressjs.com/)

## 🤝 Support

For issues and questions:
1. Check the troubleshooting section
2. Review error logs
3. Verify environment variables
4. Test endpoints individually

## 📄 License

ISC

---

**Built with ❤️ for Healthcare Portal**
