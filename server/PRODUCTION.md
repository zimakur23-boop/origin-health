# ORIGIN Production Infrastructure

This document describes the production-grade infrastructure for the ORIGIN health identity system.

## 🏛️ Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                    CLIENT LAYER                         │
│  • iOS / Android / Web App                              │
│  • End-to-end encryption on device                     │
└────────────────────────┬────────────────────────────────┘
                         │ HTTPS/TLS 1.3
┌────────────────────────▼────────────────────────────────┐
│               API GATEWAY LAYER                         │
│  • Authentication & Rate Limiting                     │
│  • SSL Termination                                      │
│  • DDoS Protection                                      │
└────────────────────────┬────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────┐
│           ORIGIN CORE SERVICES (Node.js)              │
│  ┌──────────────┬──────────────┬──────────────┐        │
│  │   Identity   │   Records    │   Hospital   │        │
│  │   Service    │   Service    │   Service    │        │
│  └──────────────┴──────────────┴──────────────┘        │
│  ┌──────────────┬──────────────┬──────────────┐        │
│  │   Access     │ Verification │    Audit     │        │
│  │   Service    │   Service    │   Service    │        │
│  └──────────────┴──────────────┴──────────────┘        │
└────────────────────────┬────────────────────────────────┘
                         │ Encrypted Connections
┌────────────────────────▼────────────────────────────────┐
│         ENCRYPTED STORAGE LAYER                       │
│  ┌──────────────┬──────────────┬──────────────┐        │
│  │  PostgreSQL  │     S3       │    Redis     │        │
│  │  (Metadata)  │  (Documents) │  (Sessions)  │        │
│  └──────────────┴──────────────┴──────────────┘        │
└─────────────────────────────────────────────────────────┘
```

## 📁 Project Structure

```
server/
├── index.js                      # Main entry point
├── package.json                  # Dependencies
├── .env.example                  # Environment template
├── PRODUCTION.md                 # This file
│
├── database/
│   ├── schema.sql               # PostgreSQL schema
│   └── connection.js            # Database pool
│
├── routes/
│   ├── api.js                   # Production API v1
│   ├── origin.js                # Core ORIGIN routes
│   ├── payments.js              # Payment orchestration
│   ├── subscriptions.js         # Billing/subscriptions
│   ├── hospitals.js             # Hospital integration
│   ├── audit.js                 # Audit logging
│   └── webhooks.js              # Payment webhooks
│
├── services/
│   ├── userService.js           # Identity management
│   ├── recordService.js         # Medical records
│   ├── hospitalService.js       # Hospital operations
│   ├── accessService.js         # Access control
│   ├── encryptionService.js     # Cryptographic operations
│   └── keyManagementService.js  # Key hierarchy
│
├── utils/
│   ├── immutableLedger.js       # Blockchain-style records
│   ├── trustSystem.js           # Source trust scoring
│   ├── cryptoIdentity.js        # Ed25519 identity
│   ├── abusePrevention.js       # Safety controls
│   └── logger.js                # Winston logging
│
└── middleware/
    └── errorHandler.js          # Error handling
```

## 🔐 Encryption Model

### Key Hierarchy

```
User Master Key (UMK)
    ├─ Generated on device (devicePasscode)
    └─ Never leaves device

RSA Key Pair
    ├─ Public Key: Stored on server (for encrypting record keys)
    └─ Private Key: Encrypted with UMK, stored on server

Record Key (per medical record)
    ├─ Random 256-bit key
    ├─ Encrypts the record data
    └─ Encrypted with user's Public Key

Data Flow:
    Record Data → Record Key → Encrypted Record
    Record Key → Public Key → Encrypted Key

Decryption Flow:
    Encrypted Private Key → UMK → Private Key
    Encrypted Record Key → Private Key → Record Key
    Encrypted Record → Record Key → Plaintext
```

### Security Guarantees

1. **Zero-Knowledge**: Server cannot decrypt user data
2. **Client-Side Encryption**: All encryption happens on user's device
3. **Key Ownership**: User owns all keys - server is only storage
4. **Tamper Evidence**: All records chain-hashed (blockchain-style)

## 🗄️ Database Schema

### Core Tables

#### `users` - Identity & Keys
- `origin_id`: ORG-KE-2026-000001 (unique identifier)
- `public_key`: RSA public key for encryption
- `encrypted_private_key`: Private key encrypted with user's passcode
- Recovery phrase for key recovery

#### `medical_records` - Encrypted Events
- `encrypted_data`: AES-256-GCM encrypted medical data
- `encrypted_key`: Record key encrypted with user's public key
- `data_hash`: SHA-256 of plaintext (integrity check)
- `sequence_number`: Ledger position
- `previous_hash`: Chain link
- `integrity_hash`: Tamper detection
- `source_id`: Who created the record
- `signature`: Hospital digital signature

#### `sources` - Trust Registry
- Hospital/doctor registration
- Trust scores (0-100)
- Verification status
- Public keys for signature verification
- Performance metrics

#### `family_links` - Delegation
- Parent-child relationships
- Permission levels (view/edit/share)
- Delegation signatures
- Expiry and revocation

#### `access_logs` - Immutable Audit
- Every read/write logged
- Chain-hashed (tamper-evident)
- 7-year retention (GDPR)
- Geolocation & device info

## 🚀 Deployment Guide

### Prerequisites

- Node.js 16+
- PostgreSQL 14+
- Redis (for sessions/cache)
- Object storage (S3/GCS/Azure)

### Environment Variables

```bash
# Server
NODE_ENV=production
PORT=3001
FRONTEND_URL=https://origin.health

# Database
DB_HOST=your-db-host
DB_PORT=5432
DB_NAME=origin_db
DB_USER=origin_api
DB_PASSWORD=secure-password
DB_SSL=true

# Security
JWT_SECRET=256-bit-random-secret
ENCRYPTION_KEY=32-byte-key-for-server-encryption

# Payments
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
MPESA_CONSUMER_KEY=...
MPESA_CONSUMER_SECRET=...

# Object Storage
S3_BUCKET=origin-documents
S3_REGION=us-east-1
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...

# Redis (sessions)
REDIS_URL=redis://localhost:6379
```

### Setup Steps

1. **Database Setup**
```bash
# Create database
createdb origin_db

# Run schema
psql origin_db < database/schema.sql

# Verify
psql origin_db -c "\dt"
```

2. **Install Dependencies**
```bash
cd server
npm install
```

3. **Environment**
```bash
cp .env.example .env
# Edit .env with production values
```

4. **Start Server**
```bash
# Production
npm start

# With PM2
pm2 start index.js --name origin-api
```

## 🔌 API Endpoints

### Identity
```
POST   /api/v1/identity/create          # Create ORIGIN ID
GET    /api/v1/identity/:originId        # Get identity info
GET    /api/v1/identity/:originId/public-key  # Get encryption key
```

### Medical Records
```
POST   /api/v1/records/:originId         # Create record (signed)
GET    /api/v1/records/:originId         # List records
GET    /api/v1/records/:originId/:id     # Get specific record
POST   /api/v1/records/:originId/:id/correct   # Add correction
POST   /api/v1/records/:originId/:id/dispute   # Dispute record
GET    /api/v1/records/:originId/integrity    # Verify ledger
GET    /api/v1/records/:originId/conflicts    # Detect conflicts
```

### Family
```
GET    /api/v1/family/:originId/members        # List family
POST   /api/v1/family/:originId/members        # Add member
DELETE /api/v1/family/:originId/members/:id    # Revoke access
```

### Hospital
```
POST   /api/v1/hospitals/submit          # Submit record (API key)
GET    /api/v1/hospitals                 # List hospitals
GET    /api/v1/hospitals/:id             # Hospital details
POST   /api/v1/hospitals/register        # Register hospital
```

### Emergency
```
GET    /api/v1/emergency/:originId       # Emergency access
```

## 🏥 Hospital Integration

### Write-Once Model

Hospitals never "log in" - they only send signed data:

```javascript
// Hospital sends
{
  "origin_id": "ORG-KE-2026-0001",
  "record_type": "diagnosis",
  "payload": {
    "condition": "Malaria",
    "severity": "moderate",
    "icd10": "B50"
  },
  "signature": "rsa_signature_here",
  "doctor_id": "DOC-KE-001"
}

// ORIGIN does:
// 1. Verify hospital API key
// 2. Verify digital signature
// 3. Check trust score
// 4. Encrypt for patient
// 5. Add to ledger with hash
// 6. Notify patient
```

### Trust Scoring

- **Verified Hospital**: 95+ (requires license verification)
- **Registered Clinic**: 80 (basic registration)
- **Accredited Lab**: 85
- **Patient Self-Report**: 50

Score adjustments:
- Patient confirms record: +2
- Patient disputes: -5
- Record corrected: -3
- Violation detected: -30

## 🛡️ Security Features

### Tamper Detection
- Every record has SHA-256 integrity hash
- Records chain-linked (blockchain-style)
- Any modification breaks the chain
- `/integrity` endpoint verifies all records

### Dual-Control Actions
- Delete record: Requires 2+ family members
- Change ownership: Requires current + new + admin
- Remove adult member: Requires member consent
- Export all data: Requires 2FA + time delay

### Age-Based Privacy
```
0-12:   Full parent control, child unaware
12-18:  Dual visibility (child sees own)
18+:    Full ownership transfer to adult
        Parent becomes emergency contact only
```

### Safe Escape Mode
- Instant lock to self-only
- Revoke all family access
- 24-hour cooldown
- Video verification required

## 📊 Database Migrations

### Initial Migration
```bash
# Create migration
cd server
npx knex migrate:make initial_schema

# Run migrations
npx knex migrate:latest

# Rollback if needed
npx knex migrate:rollback
```

### Schema Updates
```sql
-- Add new column example
ALTER TABLE medical_records 
ADD COLUMN verification_notes TEXT;
```

## 🔧 Operations

### Monitoring
```bash
# Health check
curl https://api.origin.health/api/health

# Database status
psql origin_db -c "SELECT count(*) FROM users;"

# Log monitoring
tail -f logs/combined.log
```

### Backup Strategy
- **Database**: Daily snapshots + WAL archiving
- **Documents**: Cross-region S3 replication
- **Keys**: HSM backup (never export plaintext)

### Disaster Recovery
```bash
# Restore database
pg_restore -d origin_db backup.sql

# Verify integrity
psql origin_db -c "SELECT * FROM users LIMIT 1;"
```

## 🧪 Testing

### Local Testing
```bash
# Unit tests
npm test

# Integration tests
npm run test:integration

# Load testing
npm run test:load
```

### API Testing
```bash
# Create identity
curl -X POST http://localhost:3001/api/v1/identity/create \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Test",
    "lastName": "User",
    "bloodGroup": "O+",
    "devicePasscode": "secure-passcode-123"
  }'

# Get records
curl http://localhost:3001/api/v1/records/ORG-KE-2026-XXXXXX
```

## 📚 Compliance

### GDPR
- Right to erasure: Delete user data (except audit logs)
- Data portability: `/export` endpoint
- Consent tracking: Logged in access_logs
- Retention: 7-year medical, 7-year audit

### HIPAA (US)
- Business Associate Agreements with hospitals
- Encryption at rest and in transit
- Access controls and audit trails
- Breach notification procedures

### Kenya Data Protection Act
- Data processing agreements
- Consent management
- Cross-border transfer safeguards

## 📞 Support

For production issues:
1. Check `/api/health`
2. Review logs in CloudWatch/Datadog
3. Contact on-call engineer

---

**ORIGIN**: The continuity layer of human medical truth.
