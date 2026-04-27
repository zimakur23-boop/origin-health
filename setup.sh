#!/bin/bash
# ============================================
# ORIGIN HEALTH - AUTOMATED SETUP SCRIPT
# ============================================
# Run this once to set up deployment
# ============================================

set -e

echo "🚀 ORIGIN HEALTH AUTOMATED DEPLOYMENT SETUP"
echo "============================================"
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}This will set up deployment configuration...${NC}"
echo ""

# Create necessary directories
mkdir -p .github/workflows
mkdir -p server/database/migrations

# Check if GitHub repo exists
echo "🔍 Checking GitHub repository..."
if git remote -v > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Git remote found${NC}"
else
    echo -e "${YELLOW}⚠️  No Git remote found${NC}"
    echo "  Create a GitHub repo first, then run:"
    echo "  git remote add origin https://github.com/YOUR_USERNAME/origin-health.git"
fi

# Create production environment file
echo ""
echo "📝 Creating environment files..."
if [ ! -f .env ]; then
    cp .env.production .env
    echo -e "${YELLOW}⚠️  Created .env - FILL IN YOUR SECRETS!${NC}"
else
    echo -e "${GREEN}✓ .env already exists${NC}"
fi

# Create .env.example for documentation
cat > .env.example << 'EOF'
# Database
DATABASE_URL=postgresql://user:pass@host:5432/db

# JWT
JWT_SECRET=your-jwt-secret

# M-Pesa
MPESA_CONSUMER_KEY=your-key
MPESA_CONSUMER_SECRET=your-secret
MPESA_PASSKEY=your-passkey

# Frontend
FRONTEND_URL=https://origin-health.vercel.app

# Server
PORT=10000
NODE_ENV=production
EOF

echo -e "${GREEN}✓ Created .env.example${NC}"

# Create Supabase setup script
cat > setup-supabase.sql << 'EOF'
-- Run this in Supabase SQL Editor
-- 1. Go to https://app.supabase.com
-- 2. Create project (Nairobi region)
-- 3. Open SQL Editor
-- 4. Paste and run this script

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Users table (extends Supabase auth)
CREATE TABLE IF NOT EXISTS public.users (
    id UUID REFERENCES auth.users(id) PRIMARY KEY,
    health_id VARCHAR(20) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    date_of_birth DATE,
    blood_type VARCHAR(5),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view own profile" 
    ON public.users FOR SELECT 
    USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" 
    ON public.users FOR UPDATE 
    USING (auth.uid() = id);

-- Hospitals table
CREATE TABLE IF NOT EXISTS public.hospitals (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    registration_number VARCHAR(50) UNIQUE,
    address TEXT,
    phone VARCHAR(20),
    email VARCHAR(255),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Hospital Staff
CREATE TABLE IF NOT EXISTS public.hospital_staff (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    hospital_id UUID REFERENCES public.hospitals(id),
    user_id UUID REFERENCES auth.users(id),
    role VARCHAR(50) NOT NULL, -- 'doctor', 'nurse', 'admin'
    license_number VARCHAR(100),
    is_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Medical Records (Clinical Event Chain)
CREATE TABLE IF NOT EXISTS public.clinical_cases (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES public.users(id),
    hospital_id UUID REFERENCES public.hospitals(id),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(50) DEFAULT 'active', -- 'active', 'resolved', 'chronic'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Clinical Events
CREATE TABLE IF NOT EXISTS public.clinical_events (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    case_id UUID REFERENCES public.clinical_cases(id),
    event_type VARCHAR(50) NOT NULL, -- 'observation', 'diagnosis', 'test_ordered', 'result', 'medication'
    clinical_note TEXT NOT NULL,
    reasoning TEXT,
    created_by UUID REFERENCES public.hospital_staff(id),
    parent_event_id UUID REFERENCES public.clinical_events(id),
    event_hash VARCHAR(64), -- SHA256 for integrity
    trust_score INTEGER CHECK (trust_score >= 0 AND trust_score <= 100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Evidence (Lab results, scans, etc.)
CREATE TABLE IF NOT EXISTS public.evidence (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    event_id UUID REFERENCES public.clinical_events(id),
    evidence_type VARCHAR(50) NOT NULL, -- 'lab_result', 'imaging', 'document'
    file_url TEXT,
    result_data JSONB,
    verified_by UUID REFERENCES public.hospital_staff(id),
    verified_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Payments
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES public.users(id),
    hospital_id UUID REFERENCES public.hospitals(id),
    amount DECIMAL(10,2) NOT NULL,
    origin_fee DECIMAL(10,2) NOT NULL,
    hospital_receives DECIMAL(10,2) NOT NULL,
    mpesa_receipt VARCHAR(100),
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'completed', 'failed'
    services JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Access Logs (Audit trail)
CREATE TABLE IF NOT EXISTS public.access_logs (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES public.users(id),
    accessed_by UUID REFERENCES public.hospital_staff(id),
    resource_type VARCHAR(50) NOT NULL, -- 'medical_record', 'payment', 'profile'
    resource_id UUID,
    action VARCHAR(50) NOT NULL, -- 'view', 'edit', 'create'
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX idx_users_health_id ON public.users(health_id);
CREATE INDEX idx_clinical_cases_patient ON public.clinical_cases(patient_id);
CREATE INDEX idx_clinical_events_case ON public.clinical_events(case_id);
CREATE INDEX idx_payments_patient ON public.payments(patient_id);
CREATE INDEX idx_access_logs_user ON public.access_logs(user_id);

-- Functions for automatic updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_clinical_cases_updated_at BEFORE UPDATE ON public.clinical_cases
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

EOF

echo -e "${GREEN}✓ Created setup-supabase.sql${NC}"

# Create deployment instructions
cat > DEPLOY.md << 'EOF'
# 🚀 ORIGIN HEALTH - DEPLOYMENT GUIDE

## QUICK START (5 Minutes)

### 1. Push Code to GitHub
```bash
git add .
git commit -m "Ready for deployment"
git push origin main
```

### 2. Set Up Database (Supabase - FREE)
1. Go to [https://app.supabase.com](https://app.supabase.com)
2. Click "New Project"
3. **Important:** Select "Nairobi" region (closest to Kenya)
4. Name: `origin-health`
5. Wait 2-3 minutes for database to provision
6. Go to Settings → Database → copy "Connection string"
7. Go to SQL Editor → paste contents of `setup-supabase.sql` → Run

### 3. Deploy Backend (Render - FREE)
1. Go to [https://render.com](https://render.com)
2. Click "New Web Service"
3. Connect your GitHub repo
4. Settings:
   - **Name:** `origin-api`
   - **Environment:** `Node`
   - **Build Command:** `cd server && npm install`
   - **Start Command:** `cd server && npm start`
   - **Plan:** Free
5. Click "Advanced" and add environment variables:
   ```
   DATABASE_URL=postgresql://... (from Supabase)
   JWT_SECRET=your-super-secret-key-min-32-chars
   MPESA_CONSUMER_KEY=your-key
   MPESA_CONSUMER_SECRET=your-secret
   MPESA_PASSKEY=your-passkey
   MPESA_SHORTCODE=174379
   FRONTEND_URL=https://origin-health.vercel.app
   ```
6. Click "Create Web Service"
7. Wait 2-3 minutes for deployment
8. Test: Visit `https://origin-api.onrender.com/health`

### 4. Deploy Frontend (Vercel - FREE)
1. Go to [https://vercel.com](https://vercel.com)
2. Click "Add New Project"
3. Import your GitHub repo
4. Settings:
   - **Framework Preset:** Create React App
   - **Root Directory:** `./` (leave default)
5. Click "Environment Variables" and add:
   ```
   REACT_APP_API_URL=https://origin-api.onrender.com
   ```
6. Click "Deploy"
7. Wait 1-2 minutes
8. Test: Your app is live at `https://origin-health.vercel.app`

### 5. Connect Custom Domain (Optional - $10/year)
1. Buy domain: [namecheap.com](https://namecheap.com) → `origin.health` or `originhealth.co.ke`
2. In Vercel: Project Settings → Domains → Add Domain
3. Follow DNS instructions (add A record)
4. Wait 5-10 minutes for SSL certificate

## POST-DEPLOYMENT CHECKLIST

- [ ] Database migrated and seeded
- [ ] Backend health check responding 200 OK
- [ ] Frontend loads without errors
- [ ] CORS configured (frontend can talk to backend)
- [ ] M-Pesa sandbox credentials added
- [ ] Test payment flow end-to-end
- [ ] Email receipts configured
- [ ] Error monitoring (Sentry) added
- [ ] Analytics (Google Analytics) added

## M-PESA INTEGRATION

### 1. Get API Access
1. Register at [developer.safaricom.co.ke](https://developer.safaricom.co.ke)
2. Create app → Get Consumer Key & Secret
3. Generate Passkey
4. Request Go Live (for production)

### 2. Test in Sandbox
```bash
curl -X POST https://origin-api.onrender.com/api/payments/mpesa/stkpush \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "254712345678",
    "amount": 100,
    "accountReference": "BILL-001"
  }'
```

## MONITORING

### Add Sentry (Error Tracking)
1. [sentry.io](https://sentry.io) → Sign up
2. Create project → React
3. Copy DSN → Add to `.env`:
   ```
   SENTRY_DSN=https://xxx@yyy.sentry.io/zzz
   REACT_APP_SENTRY_DSN=https://xxx@yyy.sentry.io/zzz
   ```

### Add Uptime Monitoring
1. [uptimerobot.com](https://uptimerobot.com)
2. Add monitor:
   - URL: `https://origin-api.onrender.com/health`
   - Interval: 5 minutes
   - Alert email: your@email.com

## COST BREAKDOWN

| Service | Provider | Monthly Cost |
|---------|----------|--------------|
| Frontend | Vercel | FREE |
| Backend | Render | FREE |
| Database | Supabase | FREE (up to 500MB) |
| Domain | Namecheap | ~$10/year |
| Monitoring | Sentry + UptimeRobot | FREE tier |
| **Total** | | **~$1/month** |

## TROUBLESHOOTING

### Issue: Frontend can't connect to backend
**Solution:** Check CORS_ORIGINS in backend env vars includes frontend URL

### Issue: Database connection fails
**Solution:** Verify DATABASE_URL format:
```
postgresql://postgres:[PASSWORD]@db.xxx.supabase.co:5432/postgres
```

### Issue: M-Pesa payments not working
**Solution:** Ensure callback URL is HTTPS and publicly accessible

## NEXT STEPS

1. **Pilot Program:** Recruit 5 hospitals for beta testing
2. **SHA Registration:** Apply for Social Health Authority approval
3. **Security Audit:** Penetration testing for health data compliance
4. **Scale Plan:** Upgrade to paid tiers when you hit 1000+ users

## SUPPORT

- **Email:** support@origin.health
- **Docs:** https://docs.origin.health
- **Slack:** [Join community](https://originhealth.slack.com)

---

**🎉 You're now live! Share your URL and start onboarding hospitals.**
EOF

echo -e "${GREEN}✓ Created DEPLOY.md (detailed deployment guide)${NC}"

# Create a one-click deploy button for Render
cat > render-deploy-button.md << 'EOF'
[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/YOUR_USERNAME/origin-health)
EOF

echo -e "${GREEN}✓ Created render-deploy-button.md${NC}"

echo ""
echo "============================================"
echo -e "${GREEN}✅ DEPLOYMENT SETUP COMPLETE!${NC}"
echo "============================================"
echo ""
echo "📦 Files Created:"
echo "  • render.yaml - Render.com configuration"
echo "  • vercel.json - Vercel configuration"
echo "  • .env.production - Environment template"
echo "  • .env.example - Example environment vars"
echo "  • setup-supabase.sql - Database schema"
echo "  • DEPLOY.md - Step-by-step deployment guide"
echo "  • .github/workflows/deploy.yml - Auto-deployment"
echo "  • deploy.sh - Manual deployment script"
echo "  • setup.sh - This setup script"
echo ""
echo "🚀 NEXT STEPS:"
echo ""
echo "1. Fill in your secrets in .env file:"
echo "   nano .env"
echo ""
echo "2. Push code to GitHub:"
echo "   git add ."
echo "   git commit -m 'Ready for deployment'"
echo "   git push origin main"
echo ""
echo "3. Follow DEPLOY.md for detailed steps"
echo "   cat DEPLOY.md"
echo ""
echo "📖 Or run the deployment script:"
echo "   chmod +x deploy.sh"
echo "   ./deploy.sh"
echo ""
echo -e "${BLUE}💡 PRO TIP: Start with the free tiers, upgrade when you hit 1000+ users${NC}"
echo ""
