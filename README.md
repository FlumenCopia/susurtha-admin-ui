# Susrutha Hospital Admin CMS Panel

Enterprise CMS Admin Panel for SUSRUTHA Ayurvedhik Hospital built with Next.js 14, TailwindCSS, Lucide Icons, and NextAuth.

---

## 🛠️ Local Development

```bash
# Install dependencies
npm install

# Create environment configuration (.env.local)
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1/admin
NEXT_PUBLIC_APP_NAME=Susrutha Hospital Admin CMS

# Start Dev Server (on Port 3001)
npx next dev -p 3001
```

---

## 🚀 VPS Production Deployment Commands

### 👑 All-In-One Master Deployment Command (Pull + Build + Clear Cache + Restart All)
```bash
(cd /home/susrutha/htdocs/susrutha.flumenx.in/backend && git pull && npm run build) && (cd /home/susrutha/htdocs/susrutha.flumenx.in/admin && git pull && rm -rf .next && npm run build) && (cd /home/susrutha/htdocs/susrutha.flumenx.in/frontend && git pull && ([ -d "frontend" ] && cd frontend || true) && rm -rf .next && npm run build) && pm2 restart all --update-env && (systemctl reload nginx 2>/dev/null || service nginx reload 2>/dev/null || true)
```

---

### 📦 Individual Single Project Commands

#### 1. Admin Panel Only (`admin`)
```bash
cd /home/susrutha/htdocs/susrutha.flumenx.in/admin && git pull && rm -rf .next && npm run build && pm2 restart susrutha-admin
```

#### 2. Backend API Only (`backend`)
```bash
cd /home/susrutha/htdocs/susrutha.flumenx.in/backend && git pull && npm run build && pm2 restart susrutha-backend
```

#### 3. Web Frontend Only (`frontend`)
```bash
cd /home/susrutha/htdocs/susrutha.flumenx.in/frontend && git pull && ([ -d "frontend" ] && cd frontend || true) && rm -rf .next && npm run build && pm2 restart susrutha-frontend
```
