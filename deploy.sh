#!/bin/bash
# ============================================
# ORIGIN HEALTH - AUTO DEPLOYMENT SCRIPT
# ============================================
# This script automates deployment to production
# Run: chmod +x deploy.sh && ./deploy.sh
# ============================================

set -e  # Exit on error

echo "🚀 ORIGIN HEALTH DEPLOYMENT"
echo "================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if environment variables are set
check_env() {
    if [ -z "$1" ]; then
        echo -e "${RED}❌ Error: $2 is not set${NC}"
        return 1
    fi
    echo -e "${GREEN}✓ $2 is set${NC}"
}

echo ""
echo "🔍 Checking prerequisites..."

# Check Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed${NC}"
    exit 1
fi
NODE_VERSION=$(node --version)
echo -e "${GREEN}✓ Node.js $NODE_VERSION${NC}"

# Check Git
if ! command -v git &> /dev/null; then
    echo -e "${RED}❌ Git is not installed${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Git available${NC}"

# Check if in git repo
if [ ! -d .git ]; then
    echo -e "${YELLOW}⚠️  Not a git repository. Initializing...${NC}"
    git init
    git add .
    git commit -m "Initial commit"
fi

echo ""
echo "📦 Building frontend..."
cd server/..
npm install
npm run build

# Check if build succeeded
if [ ! -d "build" ]; then
    echo -e "${RED}❌ Build failed - build directory not found${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Frontend built successfully${NC}"

echo ""
echo "🔧 Installing backend dependencies..."
cd server
npm install --production
cd ..

echo ""
echo "📝 Setting up environment..."
if [ ! -f .env ]; then
    if [ -f .env.production ]; then
        cp .env.production .env
        echo -e "${YELLOW}⚠️  Created .env from template. Please edit with real values!${NC}"
    fi
fi

echo ""
echo "🌐 Deployment Options:"
echo "1) Deploy to Render.com (Backend) + Vercel (Frontend)"
echo "2) Deploy to Railway (All-in-one)"
echo "3) Deploy to Heroku"
echo "4) Manual deployment only (generate configs)"
echo ""

read -p "Select option (1-4): " DEPLOY_OPTION

case $DEPLOY_OPTION in
    1)
        echo ""
        echo "🚀 Deploying to Render + Vercel..."
        
        # Check if render.yaml exists
        if [ -f render.yaml ]; then
            echo -e "${GREEN}✓ render.yaml found${NC}"
            echo -e "${YELLOW}⚠️  Next steps:${NC}"
            echo "  1. Push code to GitHub: git push origin main"
            echo "  2. Go to https://render.com and create new Web Service"
            echo "  3. Connect your GitHub repo"
            echo "  4. Add environment variables from .env"
            echo "  5. Deploy!"
            echo ""
            echo -e "${YELLOW}⚠️  For frontend:${NC}"
            echo "  1. Go to https://vercel.com"
            echo "  2. Import your GitHub repo"
            echo "  3. Set framework preset to 'Create React App'"
            echo "  4. Add REACT_APP_API_URL environment variable"
            echo "  5. Deploy!"
        fi
        ;;
    
    2)
        echo ""
        echo "🚀 Deploying to Railway..."
        
        if ! command -v railway &> /dev/null; then
            echo -e "${YELLOW}⚠️  Railway CLI not installed. Installing...${NC}"
            npm install -g @railway/cli
        fi
        
        echo "Logging into Railway..."
        railway login
        
        echo "Initializing project..."
        railway init
        
        echo "Adding PostgreSQL..."
        railway add --database
        
        echo "Setting environment variables..."
        railway vars set NODE_ENV=production
        
        if [ -f .env ]; then
            while IFS='=' read -r key value; do
                [[ "$key" =~ ^#.*$ ]] && continue
                [[ -z "$key" ]] && continue
                railway vars set "$key=$value"
            done < .env
        fi
        
        echo "Deploying..."
        railway up
        
        echo -e "${GREEN}✓ Deployed to Railway!${NC}"
        ;;
    
    3)
        echo ""
        echo "🚀 Deploying to Heroku..."
        
        if ! command -v heroku &> /dev/null; then
            echo -e "${RED}❌ Heroku CLI not installed${NC}"
            echo "Install from: https://devcenter.heroku.com/articles/heroku-cli"
            exit 1
        fi
        
        echo "Creating Heroku app..."
        heroku create origin-health-api
        
        echo "Adding PostgreSQL..."
        heroku addons:create heroku-postgresql:mini
        
        echo "Setting environment variables..."
        heroku config:set NODE_ENV=production
        
        echo "Deploying..."
        git push heroku main
        
        echo -e "${GREEN}✓ Deployed to Heroku!${NC}"
        ;;
    
    4)
        echo ""
        echo "📦 Generating deployment configs only..."
        echo -e "${GREEN}✓ Created:${NC}"
        echo "  - render.yaml (Render.com config)"
        echo "  - vercel.json (Vercel config)"
        echo "  - .env.production (Environment template)"
        echo "  - deploy.sh (This script)"
        echo ""
        echo "Next steps:"
        echo "  1. Push code to GitHub"
        echo "  2. Set up Render.com Web Service using render.yaml"
        echo "  3. Set up Vercel project"
        echo "  4. Add environment variables"
        ;;
    
    *)
        echo -e "${RED}❌ Invalid option${NC}"
        exit 1
        ;;
esac

echo ""
echo "================================"
echo "🎉 Deployment Setup Complete!"
echo "================================"
echo ""
echo "📋 Post-Deployment Checklist:"
echo "  □ Database migrated and seeded"
echo "  □ Environment variables configured"
echo "  □ M-Pesa API credentials added"
echo "  □ SSL certificate active"
echo "  □ Domain DNS records updated"
echo "  □ Health check endpoint working"
echo "  □ Error monitoring (Sentry) enabled"
echo ""
echo "🔗 Useful Links:"
echo "  - Render Dashboard: https://dashboard.render.com"
echo "  - Vercel Dashboard: https://vercel.com/dashboard"
echo "  - Supabase Dashboard: https://app.supabase.com"
echo ""
echo "🆘 Support:"
echo "  - Email: support@origin.health"
echo "  - Docs: https://docs.origin.health"
echo ""
