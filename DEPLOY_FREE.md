# 🚀 FREE DEPLOYMENT GUIDE
## ORIGIN Health - $0 Launch Strategy

---

## 💰 TOTAL COST: $0.00

| Service | Provider | Free Tier Limits |
|---------|----------|------------------|
| **Frontend** | Netlify | 100GB bandwidth, 300 build mins/mo |
| **Backend** | Render | 512MB RAM, sleeps after 15min idle |
| **Database** | Supabase | 500MB storage, 2GB bandwidth |
| **Domain** | Netlify | Free subdomain + SSL |
| **Total** | - | **$0/month** |

---

## 🎯 QUICK START (15 Minutes)

### Step 1: Deploy Frontend to Netlify (5 min)

**Option A: GitHub + Netlify (Easiest)**

1. **Push to GitHub** (if not already done)
   ```bash
   git push origin main
   ```

2. **Go to netlify.com**
   - Sign up with GitHub
   - Click "Add new site" → "Import an existing project"
   - Select your GitHub repo
   - Build settings:
     - Build command: `npm run build`
     - Publish directory: `build`
   - Click "Deploy site"

3. **Get your URL**
   - Something like: `https://origin-health-xyz.netlify.app`
   - Save this URL - you'll need it

**Option B: Drag & Drop (Fastest)**

1. Build locally first:
   ```bash
   npm install
   npm run build
   ```

2. Go to **netlify.com/drop**

3. Drag your `build` folder to the browser

4. Done! Site live instantly

---

### Step 2: Create FREE Database on Supabase (5 min)

**Why Supabase?**
- ✅ 500MB storage (enough for 1,000+ patients)
- ✅ PostgreSQL 14+ (DHA compliant)
- ✅ Kenya region available (Cape Town - closest)
- ✅ Row Level Security built-in
- ✅ API auto-generated

**Setup:**

1. Go to **supabase.com**
2. Sign up with GitHub
3. Click "New project"
4. Name: `origin-health`
5. Region: **South Africa (North)** ← Closest to Kenya
6. Click "Create new project"
7. Wait 2-3 minutes for provisioning

**Get Connection String:**

1. Go to Settings → Database
2. Find "Connection string" (URI tab)
3. Copy the string:
   ```
   postgresql://postgres:password@db.xxxxx.supabase.co:5432/postgres
   ```
4. **SAVE THIS** - you'll need it in Step 3

**Run Migrations:**

1. In Supabase dashboard, go to SQL Editor
2. Copy contents of `server/database/migrations/001_initial_schema.sql`
3. Paste into SQL Editor
4. Click "Run"
5. Done! Database ready

---

### Step 3: Deploy Backend to Render (5 min)

**Why Render?**
- ✅ FREE tier (512MB RAM, 0.1 CPU)
- ✅ Auto-deploy from GitHub
- ✅ FREE SSL
- ⚠️ **Sleeps after 15 min idle** (cold start ~30 sec)

**Setup:**

1. Go to **render.com**
2. Sign up with GitHub
3. Click "New +" → "Web Service"
4. Connect your GitHub repo
5. Settings:
   - Name: `origin-api`
   - Environment: `Node`
   - Region: **Frankfurt (EU)** ← Best from Kenya
   - Branch: `main`
   - Build Command: `cd server && npm install`
   - Start Command: `cd server && npm start`
6. Click "Create Web Service"

**Add Environment Variables:**

Click "Environment" tab, add these:

```
NODE_ENV=production
PORT=10000
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@db.YOUR_PROJECT.supabase.co:5432/postgres
SUPABASE_DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@db.YOUR_PROJECT.supabase.co:5432/postgres
JWT_SECRET=your-super-secret-jwt-key-change-this
ENCRYPTION_KEY=your-32-char-encryption-key-here
FRONTEND_URL=https://origin-health-xyz.netlify.app
MPESA_ENV=sandbox
MPESA_CONSUMER_KEY=your_safaricom_key
MPESA_CONSUMER_SECRET=your_safaricom_secret
MPESA_PASSKEY=your_passkey
MPESA_SHORTCODE=174379
```

**Important:**
- Replace `YOUR_PASSWORD` and `YOUR_PROJECT` with actual Supabase values
- Replace `origin-health-xyz` with your actual Netlify URL
- Generate random strings for `JWT_SECRET` and `ENCRYPTION_KEY`

7. Click "Save Changes"
8. Wait for deployment (2-3 minutes)
9. Get your API URL: `https://origin-api.onrender.com`

---

## ✅ VERIFICATION CHECKLIST

### Test Your Deployment:

**1. Frontend Working?**
```
Open: https://origin-health-xyz.netlify.app
→ Should see ORIGIN Health landing page
```

**2. Backend Working?**
```
Open: https://origin-api.onrender.com/health
→ Should see: {"status":"ok","timestamp":"..."}
```

**3. Database Connected?**
```
Open: https://origin-api.onrender.com/api/v1/lab/status
→ Should return API stats (might be 401, that's OK - means auth working)
```

---

## 🔧 TROUBLESHOOTING

### Problem: "Build failed" on Netlify

**Fix:**
```bash
# Add to netlify.toml (root of project)
[build]
  command = "npm run build"
  publish = "build"

[build.environment]
  NODE_VERSION = "18"
  NPM_VERSION = "9"
```

### Problem: "Cannot connect to database" on Render

**Fix:**
1. Check `DATABASE_URL` format:
   ```
   postgresql://postgres:[PASSWORD]@db.[PROJECT].supabase.co:5432/postgres
   ```
2. In Supabase → Database → Connection Pooling
   - Use the "Connection pooling" string instead (better for serverless)

### Problem: "CORS error" in browser

**Fix:**
1. In `server/index.js`, update CORS:
   ```javascript
   app.use(cors({
     origin: ['https://origin-health-xyz.netlify.app', 'http://localhost:3000'],
     credentials: true
   }));
   ```

### Problem: Render "sleeps" too much (slow response)

**Solutions:**
1. **UptimeRobot** (FREE ping service):
   - Sign up: uptimerobot.com
   - Add monitor: `https://origin-api.onrender.com/health`
   - Ping every 5 minutes
   - This keeps Render awake!

2. **Cron-job.org** (Alternative):
   - Set up HTTP ping every 10 minutes
   - Keeps instance warm

---

## 🆓 FREE TIER LIMITS & REALITY CHECK

### Netlify Free:
- ✅ 100GB bandwidth/month (enough for ~10,000 visits)
- ✅ 300 build minutes/month (enough for 100+ deploys)
- ✅ Unlimited sites
- ✅ Free SSL (HTTPS)
- ✅ Custom domains (just buy domain ~KES 1,500/year)

### Render Free:
- ✅ 512MB RAM (enough for Node.js + API)
- ✅ 0.1 CPU (slower but functional)
- ⚠️ **Sleeps after 15 min idle** (use UptimeRobot to ping)
- ✅ 100GB bandwidth/month
- ✅ Free PostgreSQL (but use Supabase instead - better)

### Supabase Free:
- ✅ 500MB database (enough for 1,000+ patients)
- ✅ 2GB bandwidth (enough for 10,000+ API calls)
- ✅ 50,000 requests/day (plenty for pilot)
- ✅ Unlimited API calls (soft limit)
- ⚠️ Pauses after 7 days inactivity (just log in to unpause)

---

## 📊 SCALING PATH (When You Grow)

### When you hit 1,000 patients:

**Current (FREE):**
- Netlify: $0
- Render: $0
- Supabase: $0
- **Total: $0**

**Upgrade to PAID ($19/month):**
- Netlify Pro: $19 (more bandwidth, team features)
- Render: Still $0 (OK for this scale)
- Supabase: Still $0 (500MB plenty)
- **Total: $19/month (~KES 2,500)**

### When you hit 10,000 patients:

**Upgrade ($45/month):**
- Netlify Pro: $19
- Render Starter: $7 (512MB → 1GB RAM, no sleep)
- Supabase Pro: $25 (8GB storage, 100GB bandwidth)
- **Total: $51/month (~KES 6,800)**

### When you hit 100,000 patients:

**Scale ($200/month):**
- Netlify Business: $99
- Railway: $50 (better than Render at scale)
- Supabase Pro + Read Replicas: $75
- **Total: $224/month (~KES 30,000)**

---

## 🎯 PRODUCTION CHECKLIST (Before Going Live)

### Security (CRITICAL):
- [ ] Change default JWT_SECRET (random 64+ chars)
- [ ] Change ENCRYPTION_KEY (random 32+ chars)
- [ ] Enable Supabase RLS policies (already in schema)
- [ ] Add API rate limiting (already in code)
- [ ] Set MPESA to sandbox mode (until production ready)
- [ ] Add CORS restrictions (only allow your Netlify URL)

### Monitoring (FREE tools):
- [ ] Sign up: sentry.io (FREE tier - error tracking)
- [ ] Sign up: logrocket.com (FREE tier - session replay)
- [ ] Set up: UptimeRobot (FREE - keep Render awake)
- [ ] Add to `server/index.js`:
   ```javascript
   // Health check endpoint
   app.get('/health', (req, res) => {
     res.json({ 
       status: 'ok', 
       timestamp: new Date().toISOString(),
       uptime: process.uptime()
     });
   });
   ```

### SEO/Analytics (FREE):
- [ ] Add Google Analytics 4 (FREE)
- [ ] Submit sitemap to Google Search Console (FREE)
- [ ] Create robots.txt in `public/robots.txt`:
   ```
   User-agent: *
   Allow: /
   Sitemap: https://origin-health-xyz.netlify.app/sitemap.xml
   ```

---

## 🚀 ONE-COMMAND DEPLOY (Advanced)

If you have CLI tools installed:

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Deploy frontend
netlify deploy --prod --dir=build

# Install Render CLI (if available)
# Or just use Git push - auto deploys

# Done!
```

---

## 🎉 YOU'RE LIVE! NEXT STEPS

### Immediate (Tonight):
1. Test all endpoints with Postman/Insomnia
2. Verify WhatsApp integration (Meta dashboard)
3. Check M-Pesa sandbox callbacks working

### This Week:
1. Send lab outreach emails (from templates)
2. Apply for ODPC registration (KES 4,000 - only paid thing)
3. Set up UptimeRobot to keep Render awake
4. Add Sentry for error tracking (FREE)

### Next Week:
1. Onboard first lab partner
2. Test end-to-end flow (lab → API → WhatsApp → patient)
3. Get first patient UPI created
4. Celebrate your first FREE production deployment! 🎊

---

## 📞 NEED HELP?

**Free Support Options:**
1. **Netlify Forums:** community.netlify.com
2. **Render Discord:** render.com/discord
3. **Supabase Discord:** discord.gg/supabase
4. **Stack Overflow:** Tag with `netlify`, `render`, `supabase`

**Emergency?**
- Check Render logs: Dashboard → Logs
- Check Supabase logs: Dashboard → Logs
- Check browser console: F12 → Console
- Check Network tab: F12 → Network

---

## 💡 PRO TIPS

1. **GitHub Student Pack:** If you're a student, get $100+ in credits:
   - education.github.com/pack
   - Includes: DigitalOcean, Heroku, Namecheap, etc.

2. **MongoDB Atlas:** Alternative to Supabase (also FREE tier)
   - But PostgreSQL is DHA-mandated for health data

3. **Cloudflare:** Add FREE CDN + DDoS protection:
   - Sign up, add your Netlify domain
   - Faster global load times

4. **GitHub Actions:** FREE CI/CD (2000 minutes/month):
   - Auto-deploy on git push
   - Run tests before deployment
   - Auto-run database migrations

5. **Let's Encrypt:** FREE SSL (Netlify/Render handle this automatically)

---

## ✅ DEPLOYMENT CHECKLIST

Copy this and check off as you go:

```
FRONTEND (Netlify):
□ Sign up for Netlify
□ Connect GitHub repo
□ Deploy site
□ Get custom domain (optional)
□ Test: https://your-site.netlify.app

DATABASE (Supabase):
□ Sign up for Supabase
□ Create project (South Africa region)
□ Run migrations (SQL Editor)
□ Copy connection string
□ Test: Connection successful

BACKEND (Render):
□ Sign up for Render
□ Create Web Service
□ Add all environment variables
□ Deploy
□ Test: /health endpoint returns OK
□ Set up UptimeRobot (keeps it awake)

INTEGRATION:
□ Update FRONTEND_URL in Render env vars
□ Update CORS origins in server code
□ Test API calls from frontend
□ Verify database connections
□ Check WhatsApp webhooks

MONITORING:
□ Sign up Sentry (error tracking)
□ Sign up UptimeRobot (ping service)
□ Add health check endpoint
□ Test error alerts

DONE! 🎉
```

---

**Total Time to Deploy:** ~15 minutes  
**Total Cost:** $0.00  
**Monthly Cost:** $0.00  
**DHA Compliance:** ✅ Ready

**You're now running a production-grade health data platform for FREE.**

Go dominate! 🚀
