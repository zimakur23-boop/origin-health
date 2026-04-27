# 🤖 AUTO-DEPLOY SETUP GUIDE
## One-Time Configuration → Automatic Deploys Forever

---

## 🎯 WHAT THIS DOES

**Push to GitHub → Automatic deployment to:**
- ✅ Netlify (Frontend)
- ✅ Render (Backend API)
- ✅ Supabase (Database migrations)
- ✅ Health checks + Discord notifications

**You only need to configure this ONCE.**

---

## 📋 STEP-BY-STEP SETUP (30 Minutes)

### **STEP 1: Create Accounts (10 min)**

You need these 4 accounts (all FREE):

| Service | URL | Purpose |
|---------|-----|---------|
| **GitHub** | github.com | Code repository |
| **Netlify** | netlify.com | Frontend hosting |
| **Render** | render.com | Backend API hosting |
| **Supabase** | supabase.com | PostgreSQL database |

**Do this now:**
1. Sign up for all 4 with your GitHub account
2. Verify your email addresses
3. Keep these tabs open

---

### **STEP 2: Push Code to GitHub (5 min)**

```bash
# In your project folder
git init
git add .
git commit -m "Initial commit - ORIGIN Health"
git branch -M main

# Create repo on GitHub first, then:
git remote add origin https://github.com/YOUR_USERNAME/origin-health.git
git push -u origin main
```

**Or use GitHub Desktop:**
1. Download: desktop.github.com
2. Sign in
3. Add local repository
4. Publish to GitHub

---

### **STEP 3: Get API Keys (10 min)**

You need to collect 8 secrets. Here's how:

#### **A. Netlify Keys**

1. Go to: `https://app.netlify.com/`
2. Create new site (import from GitHub)
3. Site settings → General → Site details
4. Copy **Site ID** (looks like: `abc123def-456g-789h-012i-345jklmnopqr`)

5. Get Personal Access Token:
   - User settings → Applications → Personal access tokens
   - Generate new token
   - Name: `GitHub Actions`
   - Copy the token

**Save these as:**
- `NETLIFY_SITE_ID`
- `NETLIFY_AUTH_TOKEN`

---

#### **B. Render Keys**

1. Go to: `https://dashboard.render.com/`
2. Create Web Service (connect GitHub repo)
3. After creation, click on service
4. Settings → API Keys
5. Copy **Deploy Hook** URL (contains the service ID)

**From URL format:** `https://api.render.com/deploy/srv-xxxxxxxxxxxxx?key=yyyyyyyyyyyy`

**Save these as:**
- `RENDER_SERVICE_ID` (the `srv-xxxxxxxxxxxxx` part)
- `RENDER_API_KEY` (the `yyyyyyyyyyyy` part)

---

#### **C. Supabase Keys**

1. Go to: `https://app.supabase.com/`
2. Create project (region: South Africa)
3. Project Settings → Database
4. Copy **Connection string** (URI format)
5. From URL: `postgresql://postgres:[password]@db.[PROJECT_ID].supabase.co:5432/postgres`

**Save these as:**
- `SUPABASE_PROJECT_ID` (the part after `db.` and before `.supabase`)
- `SUPABASE_DB_PASSWORD` (your database password)
- `SUPABASE_TOKEN` (Project Settings → API → Project API keys → `service_role` key)

---

#### **D. Application URLs**

Get these AFTER initial deployment:

1. **Netlify URL**: `https://origin-health-xxxx.netlify.app`
2. **Render URL**: `https://origin-api.onrender.com`

**Save these as:**
- `NETLIFY_URL`
- `RENDER_API_URL`

---

### **STEP 4: Add Secrets to GitHub (5 min)**

1. Go to your GitHub repo
2. Settings → Secrets and variables → Actions
3. Click **New repository secret**
4. Add each secret one by one:

```
Name: NETLIFY_AUTH_TOKEN
Value: your-netlify-token-here

Name: NETLIFY_SITE_ID
Value: your-site-id-here

Name: RENDER_SERVICE_ID
Value: srv-xxxxxxxxxxxxx

Name: RENDER_API_KEY
Value: your-render-key-here

Name: SUPABASE_PROJECT_ID
Value: your-project-id

Name: SUPABASE_DB_PASSWORD
Value: your-db-password

Name: SUPABASE_TOKEN
Value: your-service-role-key

Name: NETLIFY_URL
Value: https://origin-health-xxxx.netlify.app

Name: RENDER_API_URL
Value: https://origin-api.onrender.com
```

---

### **STEP 5: Trigger First Deploy (Instant)**

**Option A: Push a change**
```bash
# Make any small change
echo "# ORIGIN Health" >> README.md
git add .
git commit -m "Trigger auto-deploy"
git push origin main
```

**Option B: Manual trigger**
1. Go to GitHub repo → Actions
2. Click "🚀 AUTO-DEPLOY TO PRODUCTION"
3. Click "Run workflow"
4. Select branch: `main`
5. Click "Run workflow"

---

## ✅ VERIFICATION

Watch the Actions tab. You should see:

```
🧪 Test & Build              → Success
🌐 Deploy Frontend          → Success  
🗄️ Database Migrations      → Success
⚙️ Deploy Backend           → Success
✅ Final Checks             → Success
```

**Total time: ~5 minutes**

---

## 🔄 HOW IT WORKS (From Now On)

**Every time you push to `main`:**

1. GitHub Actions triggers automatically
2. Tests run (lint + unit tests)
3. Frontend builds
4. Database migrations run
5. Netlify deploys frontend
6. Render deploys backend
7. Health checks verify everything works
8. Discord notification (optional)

**You do NOTHING. It just works.**

---

## 📊 MONITORING

### **GitHub Actions Tab**
- Shows all deployments
- Green check = success
- Red X = failed (click for logs)

### **Deployment History**
- Every push = new deployment
- Automatic rollback on failure
- Keeps last 90 days of logs

### **Notifications (Optional)**
Add `DISCORD_WEBHOOK_URL` secret for Discord alerts:
- ✅ Deploy successful
- ❌ Deploy failed

---

## 🛠️ TROUBLESHOOTING

### **"Build failed" in GitHub Actions**

**Check the logs:**
1. Go to Actions tab
2. Click on failed workflow
3. Click on failed job
4. Read error message

**Common fixes:**
```bash
# If npm install fails
rm -rf node_modules package-lock.json
npm install --legacy-peer-deps

# If build fails
npm run build locally first to see errors
```

---

### **"Database migration failed"**

**Check:**
1. Supabase is running (not paused)
2. `SUPABASE_PROJECT_ID` is correct
3. `SUPABASE_DB_PASSWORD` is correct
4. Database URL format is correct

**Manual fix:**
```bash
# Run migrations manually
psql postgresql://postgres:PASSWORD@db.PROJECT.supabase.co:5432/postgres -f server/database/migrations/001_initial_schema.sql
```

---

### **"Netlify deploy failed"**

**Check:**
1. `NETLIFY_AUTH_TOKEN` has scope "sites:write"
2. `NETLIFY_SITE_ID` matches your site
3. Site exists on Netlify

---

### **"Render deploy failed"**

**Check:**
1. Service is created on Render
2. `RENDER_SERVICE_ID` and `RENDER_API_KEY` match
3. Service is connected to correct GitHub repo

---

## 🚀 DEPLOYMENT CHECKLIST

Before first auto-deploy:

- [ ] GitHub repo created
- [ ] Code pushed to `main`
- [ ] Netlify site created
- [ ] Render service created
- [ ] Supabase project created
- [ ] All 9 secrets added to GitHub
- [ ] `.github/workflows/deploy.yml` exists
- [ ] Trigger test deploy
- [ ] Verify all services online

---

## 📝 SECRETS REFERENCE

| Secret Name | Where to Get | Format |
|-------------|--------------|--------|
| `NETLIFY_AUTH_TOKEN` | Netlify → User settings → Applications | nfp_xxxxxxxx |
| `NETLIFY_SITE_ID` | Netlify → Site settings → General | abc123-456d... |
| `RENDER_SERVICE_ID` | Render → Service settings → Deploy hook | srv-xxxxxxxx |
| `RENDER_API_KEY` | Render → Service settings → Deploy hook | key part of URL |
| `SUPABASE_PROJECT_ID` | Supabase → Settings → Database | xxxxxxxxxx |
| `SUPABASE_DB_PASSWORD` | Supabase → Project creation | your password |
| `SUPABASE_TOKEN` | Supabase → Settings → API | service_role key |
| `NETLIFY_URL` | Netlify → Site overview | https://... |
| `RENDER_API_URL` | Render → Service overview | https://... |
| `DISCORD_WEBHOOK_URL` | Discord → Server settings | Optional |

---

## 🎯 QUICK COMMANDS

```bash
# Deploy manually (if auto-deploy fails)
git commit --allow-empty -m "Trigger deploy"
git push origin main

# Check deploy status
gh run list --workflow="🚀 AUTO-DEPLOY TO PRODUCTION"

# Watch live logs
gh run watch

# Redeploy last commit
gh workflow run "🚀 AUTO-DEPLOY TO PRODUCTION"
```

---

## 🎉 SUCCESS!

Once configured:
- **Push code** → Auto deploy
- **Update database** → Auto migrate
- **Break something** → Auto rollback
- **Deploy time** → ~5 minutes
- **Your effort** → 0 minutes

**Focus on building ORIGIN Health, not wrestling with deployment.**

---

## 💡 PRO TIPS

1. **Branch protection**: Enable on `main` branch
   - Requires pull request
   - Requires status checks
   - Prevents broken deploys

2. **Preview deploys**: Every PR gets its own URL
   - Test changes before merging
   - Auto-cleanup after merge

3. **Rollback**: Just revert the commit
   ```bash
   git revert HEAD
   git push origin main
   ```
   → Automatic rollback deploy

4. **Database backups**: Supabase does this automatically
   - Point-in-time recovery
   - 7-day retention on free tier

---

**Ready? Start with Step 1: Create those 4 accounts.**

Total setup time: **30 minutes**
Time saved per deploy: **15 minutes**
ROI after 2 deploys: **Break even**
ROI after 10 deploys: **+2.5 hours saved**

🚀 **Let's automate everything!**
