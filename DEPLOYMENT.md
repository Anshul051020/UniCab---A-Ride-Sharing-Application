# 🚀 Deployment Guide - UniRide

## Overview
- **Backend**: Deploy to Render
- **Rider App**: Deploy to Vercel
- **Driver App**: Deploy to Vercel
- **Database**: MongoDB Atlas (recommended for production)

---

## 1️⃣ MongoDB Atlas Setup

1. Go to https://www.mongodb.com/cloud/atlas
2. Create a free account
3. Create a new cluster (M0 Free tier)
4. Click "Connect" → "Connect your application"
5. Copy the connection string
6. Replace `<password>` with your database password
7. Update `MONGO_URI` in your deployment configs

---

## 2️⃣ Backend Deployment (Render)

### Step 1: Prepare for Deployment
```bash
cd server
# Ensure package.json has start script
# "start": "node index.js"
```

### Step 2: Deploy to Render
1. Go to https://render.com
2. Sign up / Sign in
3. Click "New +" → "Web Service"
4. Connect your GitHub repository
5. Configure:
   - **Root Directory**: `server`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Environment**: Node

### Step 3: Add Environment Variables
In Render dashboard, add these:
```
PORT=5000
MONGO_URI=<your-mongodb-atlas-uri>
JWT_SECRET=uniride_production_secret_2024
GEMINI_API_KEY=AIzaSyAqMeEYnG7MER37YOPa3VP9rC0NSwAGdWY
INSTAMOJO_API_KEY=b8b454a91bff6347b265a3d9d70f6267
INSTAMOJO_AUTH_TOKEN=a96e022e0cfb93ca612f4628827941b1
CLIENT_URL_RIDER=https://your-rider-app.vercel.app
CLIENT_URL_DRIVER=https://your-driver-app.vercel.app
MAPBOX_TOKEN=pk.eyJ1IjoibWFycmlhbnNodWwiLCJhIjoiY204engxbjkwMGdkZjJqcG5pMjN1d2Z4MCJ9.EiL8f-TjC6ho92bTCKShtw
```

### Step 4: Deploy
- Click "Create Web Service"
- Wait for deployment (5-10 minutes)
- Copy your backend URL: `https://your-app.onrender.com`

---

## 3️⃣ Rider App Deployment (Vercel)

### Step 1: Install Vercel CLI (Optional)
```bash
npm install -g vercel
```

### Step 2: Deploy via Dashboard
1. Go to https://vercel.com
2. Sign up / Sign in
3. Click "Add New" → "Project"
4. Import your repository
5. Configure:
   - **Root Directory**: `client-rider`
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`

### Step 3: Add Environment Variables
```
VITE_API_URL=https://your-backend.onrender.com
VITE_MAPBOX_TOKEN=pk.eyJ1IjoibWFycmlhbnNodWwiLCJhIjoiY204engxbjkwMGdkZjJqcG5pMjN1d2Z4MCJ9.EiL8f-TjC6ho92bTCKShtw
```

### Step 4: Deploy
- Click "Deploy"
- Copy your URL: `https://your-rider-app.vercel.app`

---

## 4️⃣ Driver App Deployment (Vercel)

Same process as Rider App but:
- **Root Directory**: `client-driver`
- Different URL: `https://your-driver-app.vercel.app`

---

## 5️⃣ Update Backend URLs

After deploying frontends, update backend environment variables in Render:
```
CLIENT_URL_RIDER=https://your-rider-app.vercel.app
CLIENT_URL_DRIVER=https://your-driver-app.vercel.app
```

Click "Manual Deploy" → "Deploy latest commit"

---

## 6️⃣ Testing Production

1. Open rider app URL in browser
2. Create account and login
3. Open driver app URL in another browser/incognito
4. Login as driver
5. Test ride booking flow

---

## 🔍 Troubleshooting

### Socket.IO Connection Issues
- Check CORS settings in backend
- Ensure `CLIENT_URL_*` variables are correct
- Use browser DevTools → Network tab to debug

### Database Connection Errors
- Verify MongoDB Atlas IP whitelist (allow all: 0.0.0.0/0)
- Check connection string format
- Ensure database user has read/write permissions

### Payment Link Not Working
- Verify Instamojo credentials
- Check redirect URLs match your Vercel URLs
- Test in Instamojo dashboard

### Map Not Loading
- Verify Mapbox token is correct
- Check browser console for errors
- Ensure token is set in environment variables

---

## 📱 PWA Installation

### Mobile Installation
1. Open app in Chrome/Safari
2. Click browser menu (⋮ or share icon)
3. Select "Add to Home Screen"
4. App installs like native app!

### Desktop Installation
1. Open app in Chrome
2. Click install icon in address bar
3. Click "Install"

---

## 🔒 Production Checklist

- [ ] MongoDB Atlas configured and connected
- [ ] All environment variables set correctly
- [ ] CORS origins configured for production URLs
- [ ] Instamojo in production mode (when ready)
- [ ] SSL certificates active (automatic on Vercel/Render)
- [ ] Error logging configured (optional: Sentry)
- [ ] Rate limiting enabled (optional)
- [ ] Database backups configured

---

## 📊 Monitoring

### Render Dashboard
- View logs
- Monitor performance
- Check uptime

### Vercel Dashboard
- View deployment logs
- Monitor bandwidth
- Check build status

### MongoDB Atlas
- Monitor database performance
- View connection stats
- Set up alerts

---

## 💰 Costs

### Free Tier Limits
- **Render**: 750 hours/month (free tier)
- **Vercel**: Unlimited deployments (hobby plan)
- **MongoDB Atlas**: 512MB storage (M0 free tier)

### When You Outgrow Free Tier
- **Render**: $7/month (Starter plan)
- **Vercel**: $20/month (Pro plan)
- **MongoDB Atlas**: $9/month (M10 plan)

---

## 🎓 Tips for University Project

1. **Demo Day**: Have backup recordings in case of connectivity issues
2. **Documentation**: Take screenshots of each deployment step
3. **Presentation**: Show architecture diagram with all components
4. **Testing**: Prepare test accounts (rider + driver)
5. **Backup**: Keep local version running just in case

---

## 📞 Support Resources

- **Render**: https://render.com/docs
- **Vercel**: https://vercel.com/docs
- **MongoDB Atlas**: https://docs.atlas.mongodb.com
- **Mapbox**: https://docs.mapbox.com
- **Gemini AI**: https://ai.google.dev/docs

---

Made with ❤️ for your university project!
