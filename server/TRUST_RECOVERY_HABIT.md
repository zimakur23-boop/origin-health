# ORIGIN: Trust + Recovery + Habit Layer

This document describes the **final missing pieces** that make ORIGIN a complete, trusted health infrastructure rather than just a "well-designed folder app."

---

## 🎯 THE THREE PILLARS

You identified that ORIGIN needed:

1. **VERIFICATION** - Doctors must trust the data enough to act on it
2. **RECOVERY** - Users must never lose access to their health history
3. **HABIT** - Users must keep returning even when healthy (dormant app prevention)

These are now fully implemented.

---

## 🔐 1. VERIFICATION SERVICE

**Purpose**: Make records trustworthy enough for clinical decision-making

**File**: `server/services/verificationService.js`

### Trust Scoring System (0-100)

| Factor | Points | What It Means |
|--------|--------|---------------|
| Source Verified | 0-40 | Hospital/clinic is verified |
| Digital Signature | 0-20 | Record is cryptographically signed |
| Source Reputation | 0-15 | Hospital's trust score (0-100) |
| Doctor Verified | 0-15 | Specific doctor confirmed the record |
| No Disputes | 0-10 | Record hasn't been disputed |

### Trust Levels

| Score | Level | Clinical Action |
|-------|-------|-----------------|
| 80+ | Highly Trusted | Clinically actionable - treat based on this |
| 60-79 | Trusted | Generally reliable - verify critical details |
| 40-59 | Moderate | Use with caution - cross-reference |
| 20-39 | Low | Treat as patient-reported only |
| 0-19 | Unverified | Do not rely on for clinical decisions |

### Verification Workflows

```
Patient requests verification
         ↓
Source (hospital) receives request
         ↓
Doctor reviews and confirms
         ↓
Digital signature added
         ↓
Trust score updated (up to +40 points)
         ↓
Record becomes "verified"
```

### API Endpoints

```
GET  /api/v1/verification/:originId/summary           # User's verification status
GET  /api/v1/records/:originId/:id/trust-score       # Single record trust score
POST /api/v1/verification/:originId/request          # Request verification
POST /api/v1/verification/batch-verify               # Batch verify records
```

### Example Response

```json
{
  "recordId": "uuid",
  "score": 87,
  "trustLevel": "highly_trusted",
  "isClinicallyTrusted": true,
  "factors": [
    { "factor": "source_verified", "points": 40, "max": 40 },
    { "factor": "signature_present", "points": 20, "max": 20 },
    { "factor": "source_reputation", "points": 14, "max": 15 },
    { "factor": "doctor_verified", "points": 15, "max": 15 },
    { "factor": "no_disputes", "points": 10, "max": 10 }
  ],
  "recommendation": "Clinically actionable. This record meets standards for medical decision-making."
}
```

### Digital Signatures

- RSA-2048 key pairs per hospital
- SHA-256 hashing
- Signature verification before record acceptance
- Tamper-evident integrity hashes

---

## 🗝️ 2. RECOVERY SERVICE

**Purpose**: Never lose access to health data, even with lost phone/forgotten passcode

**File**: `server/services/recoveryService.js`

### Multi-Path Recovery System

| Method | Use Case | Security Level |
|--------|----------|----------------|
| **Recovery Phrase** | Lost phone, remember phrase | High |
| **Family Recovery** | Emergency, trusted family member | Medium-High |
| **Hospital Recovery** | Identity verification in-person | High |
| **Biometric** | Quick recovery on same device | Medium |

### Recovery Phrase (BIP39-style)

```
Generate: 12-24 word mnemonic
Hash: SHA-256 (never store plaintext)
Usage: Hash comparison only
Security: Even server cannot recover phrase
Example: "abandon ability able about above absorb abstract..."
```

### Recovery Workflows

#### Path 1: Recovery Phrase

```
User loses phone / forgets passcode
              ↓
Go to recovery page → Enter originId
              ↓
Provide recovery phrase
              ↓
Hash verified (not plaintext)
              ↓
1-hour recovery session created
              ↓
Set new passcode → New keys generated
              ↓
Account restored
```

#### Path 2: Family Recovery

```
Family member initiates recovery
              ↓
Patient receives notification
              ↓
Patient approves (dual-control)
              ↓
Emergency access granted (2 hours)
              ↓
Limited data visible (emergency only)
```

#### Path 3: Hospital Identity Recovery

```
User visits designated hospital
              ↓
Presents government ID
              ↓
Biometric verification
              ↓
Doctor confirms identity
              ↓
Digital signature on recovery
              ↓
4-hour recovery session
              ↓
Full account restoration
```

### Security Measures

- **Attempt Limiting**: Max 5 failed recovery attempts → Account locked
- **Session Expiry**: All recovery sessions expire (1-4 hours)
- **Audit Logging**: Every recovery attempt logged
- **Dual-Control**: Family recovery requires patient approval
- **In-Person**: Hospital recovery requires physical presence

### Database Tables

| Table | Purpose |
|-------|---------|
| `recovery_config` | User's recovery options |
| `recovery_sessions` | Active recovery sessions |
| `recovery_requests` | Pending recovery approvals |
| `recovery_attempts` | Audit log of all attempts |

### API Endpoints

```
POST /api/v1/identity/:originId/recovery/setup       # Configure recovery
GET  /api/v1/identity/:originId/recovery/status      # Check recovery status
POST /api/v1/recovery/phrase/initiate                # Start phrase recovery
POST /api/v1/recovery/phrase/complete                # Complete with new passcode
POST /api/v1/recovery/family/initiate                # Family initiates
POST /api/v1/recovery/family/approve                 # Patient approves
```

---

## 🔄 3. HABIT ENGINE

**Purpose**: Keep users engaged even when healthy (prevent dormant app)

**File**: `server/services/habitService.js`

### The Dormant App Problem

Most health apps fail because:
- Used only when sick
- Opened only at hospital
- Forgotten after setup

**ORIGIN Solution**: Daily utility through medication tracking

### Medication Management

```
User adds medication
         ↓
Set dosage, frequency, times
         ↓
Daily reminders
         ↓
Track adherence
         ↓
Build streaks
         ↓
Daily app opening habit formed
```

### Features

| Feature | Description |
|---------|-------------|
| **Daily Schedule** | Today's medications with times |
| **Adherence Tracking** | Taken / Missed / Skipped |
| **Streak Counter** | Consecutive days of compliance |
| **Reminders** | Push notifications at set times |
| **History** | 30/60/90-day adherence rates |
| **Family View** | Caregivers can track dependents |

### Health Snapshots

Quarterly/annual prompts to update:
- Weight & height
- Blood pressure
- Medications
- Conditions
- Allergies

Keeps data fresh and users engaged.

### Engagement Dashboard

```json
{
  "medications": {
    "today": { "completionRate": 75, "remaining": 2 },
    "adherenceRate": 89
  },
  "snapshots": {
    "pending": [{ "type": "quarterly", "due": "2026-05-15" }]
  },
  "healthScore": {
    "score": 78,
    "level": "good",
    "factors": { "medication": 85, "verification": 70 }
  },
  "actionItems": [
    { "type": "medication", "priority": "high" },
    { "type": "snapshot", "priority": "medium" }
  ]
}
```

### Family Care Dashboard

For users managing family members:
- See dependent's medication adherence
- Know if they took their meds today
- Track pending health updates
- Emergency access when needed

### Notifications

| Type | Priority | Trigger |
|------|----------|---------|
| Medication Reminder | High | Scheduled time |
| Snapshot Due | Medium | Within 3 days of due date |
| Verification Reminder | Low | >5 unverified records |

### Database Tables

| Table | Purpose |
|-------|---------|
| `medications` | User's medications & schedules |
| `medication_adherence` | Daily adherence status |
| `medication_logs` | When medications were taken |
| `health_snapshots` | Quarterly update prompts |

### API Endpoints

```
GET  /api/v1/habits/:originId/dashboard              # Engagement dashboard
GET  /api/v1/habits/:originId/notifications          # Pending notifications
POST /api/v1/habits/:originId/medications            # Add medication
GET  /api/v1/habits/:originId/medications/today      # Today's schedule
POST /api/v1/habits/:originId/medications/:id/take   # Record taken
GET  /api/v1/habits/:originId/medications/adherence  # Adherence history
POST /api/v1/habits/:originId/snapshots              # Create snapshot prompt
POST /api/v1/habits/:originId/snapshots/:id/complete # Complete snapshot
GET  /api/v1/habits/:originId/family-dashboard       # Caregiver view
```

---

## 📊 COMPLETE SYSTEM ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                             │
│  • iOS / Android / Web App                                       │
│  • End-to-end encryption                                         │
└──────────────────────────┬──────────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────────┐
│                     API GATEWAY                                 │
│  • Authentication • Rate Limiting • SSL                         │
└──────────────────────────┬──────────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────────┐
│              ORIGIN CORE SERVICES                               │
│                                                                 │
│  ┌──────────────┬──────────────┬──────────────┐              │
│  │   Identity   │   Records    │   Hospital   │              │
│  │   Service    │   Service    │   Service    │              │
│  └──────────────┴──────────────┴──────────────┘              │
│                                                                 │
│  ┌──────────────┬──────────────┬──────────────┐              │
│  │  Access      │ Verification │   Audit      │              │
│  │  Service     │   Service    │   Service    │              │
│  └──────────────┴──────────────┴──────────────┘              │
│                                                                 │
│  ┌──────────────┬──────────────┐                              │
│  │   Recovery   │    Habit     │                              │
│  │   Service    │   Engine     │ ← NEW                        │
│  └──────────────┴──────────────┘                              │
│                                                                 │
└──────────────────────────┬──────────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────────┐
│              ENCRYPTED STORAGE LAYER                            │
│  ┌──────────────┬──────────────┬──────────────┐              │
│  │  PostgreSQL  │     S3       │    Redis     │              │
│  │  (Metadata)  │  (Documents) │  (Sessions)  │              │
│  └──────────────┴──────────────┴──────────────┘              │
│                                                                 │
│  NEW TABLES:                                                    │
│  • verification_requests                                        │
│  • recovery_config, recovery_sessions, recovery_requests      │
│  • medications, medication_adherence, medication_logs          │
│  • health_snapshots                                             │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🚀 API ENDPOINTS SUMMARY

### Identity & Core
```
POST /api/v1/identity/create
GET  /api/v1/identity/:originId
GET  /api/v1/identity/:originId/public-key
```

### Records
```
POST /api/v1/records/:originId
GET  /api/v1/records/:originId
GET  /api/v1/records/:originId/:id
POST /api/v1/records/:originId/:id/correct
POST /api/v1/records/:originId/:id/dispute
GET  /api/v1/records/:originId/integrity
```

### Family
```
GET    /api/v1/family/:originId/members
POST   /api/v1/family/:originId/members
DELETE /api/v1/family/:originId/members/:id
```

### Hospital
```
POST /api/v1/hospitals/submit
GET  /api/v1/hospitals
GET  /api/v1/hospitals/:id
```

### Verification ⭐ NEW
```
GET  /api/v1/verification/:originId/summary
GET  /api/v1/records/:originId/:id/trust-score
POST /api/v1/verification/:originId/request
POST /api/v1/verification/batch-verify
```

### Recovery ⭐ NEW
```
POST /api/v1/identity/:originId/recovery/setup
GET  /api/v1/identity/:originId/recovery/status
POST /api/v1/recovery/phrase/initiate
POST /api/v1/recovery/phrase/complete
POST /api/v1/recovery/family/initiate
POST /api/v1/recovery/family/approve
```

### Habit Engine ⭐ NEW
```
GET  /api/v1/habits/:originId/dashboard
GET  /api/v1/habits/:originId/notifications
POST /api/v1/habits/:originId/medications
GET  /api/v1/habits/:originId/medications/today
POST /api/v1/habits/:originId/medications/:id/take
GET  /api/v1/habits/:originId/medications/adherence
POST /api/v1/habits/:originId/snapshots
POST /api/v1/habits/:originId/snapshots/:id/complete
GET  /api/v1/habits/:originId/family-dashboard
```

---

## ✅ COMPLETE FEATURE CHECKLIST

### Verification
- [x] Trust scoring algorithm (0-100)
- [x] Trust levels (unverified → highly trusted)
- [x] Digital signature verification (RSA-2048)
- [x] Source verification workflow
- [x] Batch verification
- [x] Conflict detection
- [x] Verification metrics dashboard

### Recovery
- [x] Recovery phrase generation (BIP39-style)
- [x] Family recovery (dual-control)
- [x] Hospital identity recovery (in-person)
- [x] Biometric recovery option
- [x] Attempt limiting (5 max)
- [x] Session expiry (1-4 hours)
- [x] Audit logging
- [x] Recovery status monitoring

### Habit Engine
- [x] Medication management
- [x] Daily schedule view
- [x] Adherence tracking
- [x] Streak counter
- [x] Reminder system
- [x] Health snapshots (quarterly/annual)
- [x] Engagement dashboard
- [x] Family care dashboard
- [x] Notification system
- [x] Health score calculation

---

## 🎯 THE COMPLETE ORIGIN MODEL

You now have all 6 pillars:

| Pillar | Status | Purpose |
|--------|--------|---------|
| 1. **Ownership** | ✅ Complete | Patient controls data |
| 2. **Security** | ✅ Complete | Zero-knowledge encryption |
| 3. **Portability** | ✅ Complete | Works across all hospitals |
| 4. **Verification** | ✅ **NEW** | Doctors trust the data |
| 5. **Recovery** | ✅ **NEW** | Never lose access |
| 6. **Habit** | ✅ **NEW** | Users keep coming back |

---

## 🧠 THE STRATEGIC POSITIONING

### What ORIGIN Is
- ✅ Patient-controlled interoperability layer
- ✅ Medical continuity infrastructure
- ✅ Trust-verified health passport
- ✅ Family health management tool

### What ORIGIN Is NOT
- ❌ Hospital EMR replacement
- ❌ Insurance claim system
- ❌ Wellness tracking app
- ❌ Just a storage folder

### The Value Proposition

**For Patients:**
> "Your health history belongs to you, not the last hospital you visited."

**For Doctors:**
> "Verified medical records you can trust for clinical decisions."

**For Hospitals:**
> "Reduce intake friction, improve diagnosis accuracy, lower liability."

---

## 🚀 DEPLOYMENT READY

All components are built and integrated:

1. **Database Schema** - 15+ tables with RLS policies
2. **Core Services** - Identity, Records, Hospital, Access
3. **Trust Services** - Verification, Recovery, Habit
4. **API Routes** - 40+ production endpoints
5. **Security** - Zero-knowledge, chain-hashed, encrypted

**Ready for production deployment.**

---

**ORIGIN = The patient-controlled continuity layer between fragmented healthcare systems.**

Complete. Trusted. Unavoidable.
