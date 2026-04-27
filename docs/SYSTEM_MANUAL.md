# ORIGIN Health Identity
## System Manual & Requirements Specification
### DHA Compliance Document v1.0

---

**Document Classification:** DHA Certification Submission  
**Prepared For:** Digital Health Agency of Kenya  
**Effective Date:** April 27, 2026  
**Version:** 1.0  
**Status:** Draft for Review

---

## TABLE OF CONTENTS

1. [Executive Summary](#1-executive-summary)
2. [System Overview](#2-system-overview)
3. [Architecture & Infrastructure](#3-architecture--infrastructure)
4. [Data Security & Privacy](#4-data-security--privacy)
5. [FHIR Compliance & Interoperability](#5-fhir-compliance--interoperability)
6. [Audit & Compliance](#6-audit--compliance)
7. [API Specifications](#7-api-specifications)
8. [Operational Procedures](#8-operational-procedures)
9. [Disaster Recovery & Business Continuity](#9-disaster-recovery--business-continuity)
10. [Glossary & References](#10-glossary--references)

---

## 1. EXECUTIVE SUMMARY

### 1.1 Purpose
This document provides the System Manual and Requirements Specification for ORIGIN Health Identity, a Digital Health Act (2023) compliant health data interoperability platform designed for the Kenyan healthcare ecosystem.

### 1.2 System Mission
ORIGIN serves as a **middleware interoperability bridge** connecting patients, healthcare providers, and the national health information exchange (HIE). Our primary function is to:

- **Ingest** structured health data from labs and clinics
- **Transform** data to HL7 FHIR R4 standards
- **Deliver** results to patients via WhatsApp
- **Audit** all data access with immutable chain integrity
- **Enable** granular, time-bound patient consent

### 1.3 Regulatory Alignment
| Regulation | Compliance Status | Evidence |
|------------|------------------|----------|
| **Digital Health Act (2023)** | ✅ Compliant | Sections 34-40 implemented |
| **Data Protection Act (2019)** | ✅ Compliant | ODPC registration pending |
| **Kenya National Health Data Dictionary** | ✅ Compliant | FHIR R4 + Ke-NHDD terminologies |
| **Cybersecurity Act (Kenya)** | ✅ Compliant | AES-256, TLS 1.3, Argon2 |
| **20-Year Retention Mandate** | ✅ Compliant | Multi-tier storage strategy |

### 1.4 Key Stakeholders
- **Patients:** 50M+ Kenyans needing portable health records
- **Healthcare Providers:** 2,000+ hospitals, clinics, labs
- **Digital Health Agency:** National health data infrastructure
- **ODPC:** Data protection oversight
- **Ministry of Health:** Policy alignment

---

## 2. SYSTEM OVERVIEW

### 2.1 System Context Diagram

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   HEALTHCARE    │     │   ORIGIN HEALTH  │     │    PATIENTS     │
│   PROVIDERS     │────▶│   INTEROPERABILITY│────▶│   (WhatsApp)    │
│   (Labs/Clinics)│     │   BRIDGE          │     │                 │
└─────────────────┘     └──────────────────┘     └─────────────────┘
         │                       │                        │
         │                       │                        │
         ▼                       ▼                        ▼
  ┌──────────────┐      ┌──────────────────┐      ┌──────────────┐
  │    LIMS      │      │   FHIR R4 API    │      │   O-Pin MFA  │
  │   Systems    │      │   Audit Chain    │      │   Consent    │
  └──────────────┘      │   WhatsApp Bot   │      └──────────────┘
                        └──────────────────┘
                                   │
                                   ▼
                        ┌──────────────────┐
                        │   DHA National   │
                        │   Health Info    │
                        │   Exchange       │
                        └──────────────────┘
```

### 2.2 Core Components

#### 2.2.1 Data Ingestion Layer
- **Purpose:** Receive health data from provider systems
- **Protocols:** REST API (HTTPS), HL7 FHIR R4
- **Authentication:** API Keys + IP Whitelist
- **Rate Limiting:** 100 requests/minute per provider

#### 2.2.2 FHIR Transformation Engine
- **Purpose:** Convert proprietary formats to FHIR standards
- **Mappings:**
  - Lab results → FHIR Observation (LOINC-coded)
  - Diagnoses → FHIR Condition (ICD-11 coded)
  - Vitals → FHIR Observation (SNOMED CT where applicable)
  - Medications → FHIR MedicationRequest
- **Validation:** JSON Schema + FHIR R4 Profile validation

#### 2.2.3 Immutable Audit Chain
- **Purpose:** Tamper-evident logging of all data access
- **Technology:** SHA-256 hash-linked chain (blockchain-inspired)
- **Storage:** PostgreSQL with append-only policy
- **Verification:** Real-time chain integrity checking

#### 2.2.4 WhatsApp Business API Integration
- **Purpose:** Patient notification and authentication
- **Features:**
  - Result ready notifications
  - MFA challenges (O-Pin)
  - Granular consent collection
  - Secure link delivery
- **Compliance:** Meta Business Messaging Policy + Kenya data residency

#### 2.2.5 O-Pin MFA System
- **Purpose:** Multi-factor authentication for patient access
- **Method:** 4-digit PIN + Device binding (WhatsApp Phone ID)
- **Hashing:** Argon2id (OWASP recommended)
  - Memory: 64MB
  - Iterations: 3
  - Parallelism: 4 threads
- **Session:** 4-hour duration, 3-attempt lockout (1 hour)

### 2.3 Data Flow

#### Lab Result Submission Flow

```
Step 1: Lab LIMS generates result
   ↓
Step 2: Lab API calls ORIGIN /lab/submit
   ↓
Step 3: ORIGIN validates API key + patient UPI
   ↓
Step 4: Result mapped to FHIR Observation
   ↓
Step 5: Stored in PostgreSQL with RLS policies
   ↓
Step 6: Audit chain entry created (SHA-256 hash)
   ↓
Step 7: WhatsApp notification sent to patient
   ↓
Step 8: Patient receives secure link (4-hour expiry)
   ↓
Step 9: Patient authenticates with O-Pin
   ↓
Step 10: Result displayed + audit logged
```

---

## 3. ARCHITECTURE & INFRASTRUCTURE

### 3.1 Technical Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React 18 + Tailwind CSS | Patient web interface |
| **Backend** | Node.js 18 + Express | API server |
| **Database** | PostgreSQL 14+ | Primary data store |
| **Cache** | Redis (planned) | Session management |
| **Messaging** | WhatsApp Business API | Patient communication |
| **Payment** | M-Pesa Daraja 3.0 | Verification fees |
| **Hosting** | Netlify (Frontend) | CDN + Edge deployment |
| **Database Hosting** | Railway / AWS (Kenya region) | Data residency |

### 3.2 Deployment Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        INTERNET                             │
└─────────────────────────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────┐
│  NETLIFY EDGE NETWORK (Global CDN)                          │
│  • Static site hosting (React frontend)                     │
│  • Edge functions for API proxying                          │
│  • DDoS protection                                          │
│  • TLS 1.3 termination                                      │
└─────────────────────────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────┐
│  KENYA-BASED INFRASTRUCTURE                                 │
│                                                             │
│  ┌──────────────┐      ┌──────────────┐      ┌──────────┐  │
│  │  Node.js     │◄────►│  PostgreSQL  │◄────►│  Redis   │  │
│  │  API Server  │      │  (Primary)   │      │ (Cache)  │  │
│  │  (Railway/AWS)│     │  (Kenya East-1)│    │          │  │
│  └──────────────┘      └──────────────┘      └──────────┘  │
│         │                                                   │
│         ▼                                                   │
│  ┌──────────────┐      ┌──────────────┐                    │
│  │ WhatsApp API │      │ M-Pesa API   │                    │
│  │ (Meta)       │      │ (Safaricom)  │                    │
│  └──────────────┘      └──────────────┘                    │
└─────────────────────────────────────────────────────────────┘
```

### 3.3 Data Residency

**Primary Storage:**
- Region: Kenya (Nairobi/Mombasa)
- Provider: Railway (AWS region: af-south-1) or Azure South Africa North
- Encryption: AES-256 at rest

**Backup Strategy:**
- Hot standby: Within Kenya (multi-AZ)
- Warm backup: East African Community (Tanzania/Uganda)
- Cold archive: Kenya-only, 20-year retention

**Data Sovereignty Guarantee:**
- ✅ No clinical data leaves EAC borders
- ✅ Backup in EAC-member states only
- ✅ DHA pre-approval required for any cross-border transfer
- ✅ All encryption keys stored in Kenya

### 3.4 Scalability Plan

**Phase 1 (Pilot - Months 1-3):**
- 1 lab, 50 patients
- Single server deployment
- Manual scaling

**Phase 2 (Growth - Months 4-12):**
- 10 labs, 5,000 patients
- Auto-scaling (2-5 instances)
- Read replicas for database

**Phase 3 (Scale - Year 2):**
- 100+ labs, 100,000+ patients
- Kubernetes cluster
- Multi-region within Kenya
- Load balancing + CDN

---

## 4. DATA SECURITY & PRIVACY

### 4.1 Encryption Standards

| State | Standard | Implementation |
|-------|----------|----------------|
| **At Rest** | AES-256 | PostgreSQL transparent encryption |
| **In Transit** | TLS 1.3 | Enforced on all connections |
| **Key Management** | AWS KMS / Railway Secrets | Rotation every 90 days |
| **PIN Hashing** | Argon2id | Memory-hard, 64MB, 3 iterations |
| **API Keys** | bcrypt + pepper | Never stored in plain text |

### 4.2 Access Control

#### 4.2.1 Authentication Methods

| Actor | Method | Details |
|-------|--------|---------|
| **Patients** | O-Pin + Device | 4-digit PIN, WhatsApp Phone ID binding |
| **Providers** | API Key + IP | 256-bit key, IP whitelist |
| **Admins** | OAuth 2.0 + MFA | Google/Microsoft SSO + TOTP |
| **System** | mTLS | Service-to-service mutual TLS |

#### 4.2.2 Authorization (RBAC)

| Role | Permissions |
|------|-------------|
| **Patient** | View own data, grant/revoke consent, download records |
| **Provider** | Submit results (own), view with consent, export data |
| **Admin** | User management, audit viewing, system configuration |
| **System** | Automated processing, audit logging, notifications |

#### 4.2.3 Row-Level Security (RLS)

PostgreSQL RLS policies enforce:
```sql
-- Patients only see their own data
POLICY patient_self_access ON patients
  USING (upi = current_setting('app.current_user_upi'));

-- Providers only see data with active consent
POLICY provider_consent_access ON observations
  USING (EXISTS (
    SELECT 1 FROM consent_records 
    WHERE patient_upi = observations.patient_upi
    AND grantee_provider_id = current_setting('app.current_provider_id')
    AND status = 'active' AND expires_at > NOW()
  ));
```

### 4.3 Data Minimization

**Principle:** Collect only data necessary for the specific purpose.

**Collected Data:**
- Patient: UPI, name, DOB, gender, phone, ID number (optional)
- Observations: Test code, value, unit, date, lab ID
- Consent: Grantee, data types, expiry, timestamp

**NOT Collected:**
- ❌ Biometric data (fingerprints, photos)
- ❌ Financial data (except M-Pesa transaction IDs)
- ❌ Location data (except county-level for analytics)
- ❌ Family medical history (unless explicitly shared)

### 4.4 Retention & Disposal

**Retention Periods (Digital Health Act 2023):**

| Data Type | Active | Warm | Cold | Destruction |
|-----------|--------|------|------|-------------|
| **Clinical Data** | 2 years | 5 years | 13 years | 20 years (anonymized) |
| **Audit Logs** | 2 years | 5 years | 13 years | 20 years (mandatory) |
| **Consent Records** | Active | 7 years post-expiry | 10 years | 20 years |
| **Session Logs** | 30 days | 90 days | 1 year | 2 years |
| **Payment Data** | 2 years | 5 years | 13 years | 20 years |

**Disposal Procedure:**
1. Data marked for deletion after retention period
2. Cryptographic erasure (encryption keys destroyed)
3. Physical media destruction (if applicable)
4. Certificate of destruction issued
5. Audit log entry created

---

## 5. FHIR COMPLIANCE & INTEROPERABILITY

### 5.1 FHIR R4 Implementation

**Base URL:** `https://api.origin.health/fhir/R4`

**Supported Resources:**
- ✅ Patient (Demographics, identifiers)
- ✅ Observation (Lab results, vitals)
- ✅ Condition (Diagnoses, problems)
- ✅ MedicationRequest (Prescriptions)
- ✅ DiagnosticReport (Lab reports)
- ✅ Consent (Patient authorizations)
- ✅ AuditEvent (System logging)

### 5.2 Terminology Standards

| Use Case | Standard | System |
|----------|----------|--------|
| **Lab Tests** | LOINC | `http://loinc.org` |
| **Diagnoses** | ICD-11 | `http://id.who.int/icd/release/11/2024` |
| **Procedures** | SNOMED CT | `http://snomed.info/sct` (where available) |
| **Medications** | Kenyan NMCL | `https://origin.health/medication-codes` |
| **Units** | UCUM | `http://unitsofmeasure.org` |

### 5.3 Kenya National Health Data Dictionary (Ke-NHDD) Alignment

**Mandated Mappings:**

```javascript
// Lab test example
{
  "code": {
    "coding": [
      {
        "system": "http://loinc.org",           // Standard
        "code": "26464-8",                      // LOINC
        "display": "Leukocytes [#/volume] in Blood"
      },
      {
        "system": "https://origin.health/local-codes", // Ke-NHDD local
        "code": "CBC-WBC",
        "display": "WBC Count"
      }
    ]
  }
}
```

**Kenya-Specific Extensions:**
- `patient-upi`: National Unique Patient Identifier
- `county-code`: Kenya county of residence
- `facility-code`: KHFA facility code
- `nhif-status`: National Health Insurance status

### 5.4 Interoperability Endpoints

#### Submit Observation (Lab Result)
```
POST /api/v1/lab/submit
Authorization: Bearer {api_key}
Content-Type: application/json

{
  "patient": {
    "upi": "UPI-2026-NIK-001",
    "phoneNumber": "254712345678",
    "name": "John Doe"
  },
  "test": {
    "code": "26464-8",
    "name": "WBC Count",
    "category": "hematology"
  },
  "result": {
    "value": 7.5,
    "unit": "10*3/uL",
    "referenceRange": { "low": 4.0, "high": 11.0 },
    "interpretation": "normal"
  },
  "timing": {
    "collectedAt": "2026-04-27T10:00:00Z"
  },
  "performer": {
    "labId": "LABCORP-001",
    "labName": "LabCorp Nairobi"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "observationId": 12345,
    "fhirId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "patientUPI": "UPI-2026-NIK-001",
    "testName": "WBC Count",
    "auditLogId": 67890,
    "notification": {
      "sent": true,
      "channel": "whatsapp",
      "timestamp": "2026-04-27T14:30:00Z"
    },
    "fhirResource": { /* Full FHIR Observation */ }
  }
}
```

---

## 6. AUDIT & COMPLIANCE

### 6.1 Immutable Audit Chain

**Architecture:**
- Each event = 1 block in chain
- SHA-256 hash of current block + previous hash
- Tamper detection: Any modification breaks chain linkage
- Verification: Daily automated integrity check

**Block Structure:**
```javascript
{
  "log_id": 12345,                          // Sequential ID
  "event_type": "OBSERVATION_CREATED",      // Event category
  "payload_hash": "a3f5c8...",              // SHA-256 of this block
  "previous_hash": "b7e2d1...",               // SHA-256 of previous block
  "patient_upi": "UPI-2026-NIK-001",        // Affected patient
  "actor_id": "PROV-LABCORP-001",           // Who performed action
  "actor_type": "provider",
  "resource_type": "Observation",           // FHIR resource type
  "resource_id": "f47ac10b-...",             // Specific resource
  "action": "CREATE",                       // CRUD action
  "details": {                              // Context
    "testName": "WBC Count",
    "value": 7.5,
    "ip_address": "192.168.1.1"
  },
  "timestamp": "2026-04-27T14:30:00Z",
  "created_at": "2026-04-27T14:30:01Z"
}
```

### 6.2 Event Types

| Category | Event Types | Purpose |
|----------|-------------|---------|
| **Patient** | PATIENT_CREATED, PATIENT_UPDATED | Identity management |
| **Auth** | AUTH_SUCCESS, AUTH_FAILURE, SESSION_CREATED | Access control |
| **Data** | OBSERVATION_CREATED, DATA_ACCESSED | Data handling |
| **Consent** | CONSENT_GRANTED, CONSENT_REVOKED, CONSENT_EXPIRED | Permission management |
| **Sharing** | DATA_SHARED, DATA_DOWNLOADED | Data dissemination |
| **System** | SYSTEM_INIT, BACKUP_COMPLETED | Operations |
| **Security** | SECURITY_ALERT, EMERGENCY_UNLOCK | Anomaly response |

### 6.3 ODPC Audit Readiness

**Audit Export Capabilities:**
- ✅ Patient-specific audit trail (all events)
- ✅ Time-range filtered exports
- ✅ Consent history reports
- ✅ Chain integrity verification reports
- ✅ Statistical summaries (access patterns)

**Export Formats:**
- JSON (machine-readable)
- CSV (human-readable)
- PDF (executive summary)
- FHIR AuditEvent (interoperable)

**Example Patient Audit Report:**
```json
{
  "patientUPI": "UPI-2026-NIK-001",
  "reportGenerated": "2026-04-27T14:30:00Z",
  "period": { "from": "2026-01-01", "to": "2026-04-27" },
  "statistics": {
    "totalEvents": 245,
    "consentGrants": 12,
    "dataAccesses": 48,
    "uniqueProviders": 5
  },
  "chainIntegrity": {
    "verified": true,
    "totalBlocks": 100456,
    "invalidBlocks": 0
  },
  "events": [ /* Chronological event list */ ]
}
```

### 6.4 DHA Reporting Integration

**Automated Reports (Monthly):**
- Active patient count
- Provider participation metrics
- FHIR message volume
- Consent grant/revocation rates
- Security incidents (if any)
- Chain integrity status

**Manual Reports (On-Demand):**
- Patient data export (with consent)
- Audit trail for investigations
- System configuration snapshots

---

## 7. API SPECIFICATIONS

### 7.1 Authentication

#### API Key Authentication (Providers)
```
Header: X-API-Key: {provider_api_key}
OR
Header: Authorization: Bearer {provider_api_key}
```

#### O-Pin + Session Token (Patients)
```
Step 1: POST /auth/challenge
Body: { "upi": "UPI-2026-NIK-001", "phone": "254712345678" }
→ Returns: MFA challenge via WhatsApp

Step 2: POST /auth/verify
Body: { "upi": "...", "pin": "1234" }
→ Returns: { "sessionToken": "...", "expiresAt": "..." }

Step 3: Include in subsequent requests
Header: Authorization: Bearer {sessionToken}
```

### 7.2 Rate Limiting

| Endpoint Type | Rate Limit | Burst |
|--------------|------------|-------|
| **Authentication** | 10/min | 5 |
| **Data Submission** | 100/min | 20 |
| **Data Retrieval** | 200/min | 50 |
| **Admin Operations** | 30/min | 10 |

**Response Headers:**
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1714227000
```

### 7.3 Error Handling

**Standard Error Format:**
```json
{
  "error": "Error Code",
  "message": "Human-readable description",
  "field": "field_name (if validation error)",
  "requestId": "unique-request-id",
  "timestamp": "2026-04-27T14:30:00Z"
}
```

**HTTP Status Codes:**
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `401` - Unauthorized (authentication failed)
- `403` - Forbidden (no consent or permission)
- `404` - Not Found
- `409` - Conflict (duplicate or state error)
- `429` - Too Many Requests (rate limit)
- `500` - Internal Server Error
- `503` - Service Unavailable (maintenance)

### 7.4 Endpoints Reference

#### Lab Integration
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/v1/lab/submit` | Submit single result | API Key |
| POST | `/api/v1/lab/batch` | Submit multiple results | API Key |
| GET | `/api/v1/lab/patient/:upi` | Lookup patient | API Key + Consent |
| GET | `/api/v1/lab/status` | Provider stats | API Key |

#### Patient Access
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/v1/auth/challenge` | Request MFA challenge | None |
| POST | `/api/v1/auth/verify` | Verify O-Pin | None |
| GET | `/api/v1/patient/me` | Get own profile | Session Token |
| GET | `/api/v1/patient/observations` | Get results | Session Token |
| GET | `/api/v1/patient/audit-trail` | Get access log | Session Token |
| POST | `/api/v1/consent/grant` | Grant data access | Session Token |
| POST | `/api/v1/consent/revoke` | Revoke access | Session Token |

#### Webhooks
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/webhooks/mpesa` | M-Pesa callback | Signature |
| POST | `/webhooks/whatsapp` | WhatsApp events | Signature |

---

## 8. OPERATIONAL PROCEDURES

### 8.1 Onboarding Workflow (New Lab)

**Week 1: Agreement & Setup**
- [ ] Sign SLA and DPA (Data Processing Agreement)
- [ ] Collect lab metadata (ID, name, contact, KHFA code)
- [ ] Generate API keys (production + sandbox)
- [ ] Whitelist lab IP addresses
- [ ] Schedule technical integration call

**Week 2: Technical Integration**
- [ ] Share API documentation
- [ ] Review lab LIMS/HIS capabilities
- [ ] Map lab test codes to LOINC
- [ ] Configure FHIR transformation rules
- [ ] Test sandbox environment

**Week 3: Testing**
- [ ] Submit 10 test results
- [ ] Verify patient notifications
- [ ] Test consent workflow
- [ ] Validate audit chain entries
- [ ] Confirm M-Pesa integration (if applicable)

**Week 4: Soft Launch**
- [ ] Enable production API key
- [ ] Submit 50 real results
- [ ] Monitor for 7 days
- [ ] Daily check-ins with lab
- [ ] Collect feedback

**Month 2: Full Operation**
- [ ] Daily automated monitoring
- [ ] Weekly performance reports
- [ ] Monthly billing reconciliation
- [ ] Quarterly compliance review

### 8.2 Incident Response

**Severity Classification:**

| Level | Examples | Response Time | SLA |
|-------|----------|---------------|-----|
| **P0 - Critical** | Data breach, system down | 30 min | 2 hours |
| **P1 - High** | API degraded, auth failures | 1 hour | 4 hours |
| **P2 - Medium** | Feature bugs, slow queries | 4 hours | 24 hours |
| **P3 - Low** | UI issues, docs | 24 hours | 72 hours |

**Incident Response Procedure:**

1. **Detection**
   - Automated monitoring alerts
   - Customer reports
   - Internal discovery

2. **Triage**
   - Classify severity
   - Create incident ticket
   - Notify on-call engineer

3. **Containment**
   - Isolate affected systems
   - Enable maintenance mode (if needed)
   - Preserve evidence for forensics

4. **Resolution**
   - Implement fix
   - Test in staging
   - Deploy to production
   - Verify resolution

5. **Post-Incident**
   - Create incident report
   - Identify root cause
   - Implement preventive measures
   - Update runbooks
   - Notify stakeholders (if required)

### 8.3 Change Management

**Change Types:**

| Type | Examples | Approval | Testing |
|------|----------|----------|---------|
| **Standard** | Config updates, patches | Automated | Automated |
| **Normal** | Feature releases | CAB* | Full suite |
| **Emergency** | Security patches | CTO + DHA (if needed) | Smoke tests |

*CAB = Change Advisory Board (founder + technical lead)

**Deployment Windows:**
- **Standard:** Any time (blue/green deployment)
- **Major:** Sunday 2-6 AM EAT (low traffic)
- **Emergency:** Any time with rollback plan

---

## 9. DISASTER RECOVERY & BUSINESS CONTINUITY

### 9.1 Recovery Objectives

| Metric | Target | Measurement |
|--------|--------|-------------|
| **RPO** (Recovery Point Objective) | 15 minutes | Maximum data loss |
| **RTO** (Recovery Time Objective) | 2 hours | Maximum downtime |
| **MTPD** (Maximum Tolerable Period of Disruption) | 4 hours | Business impact threshold |

### 9.2 Backup Strategy

| Tier | Frequency | Retention | Storage |
|------|-----------|-----------|---------|
| **Database** | Continuous (WAL) + Hourly snapshots | 30 days | Hot standby |
| **File Storage** | Daily incremental | 90 days | Warm storage |
| **Audit Logs** | Real-time replication | 20 years | Cold archive |
| **Config/Code** | Every commit | Forever | Git + Immutable storage |

### 9.3 Disaster Scenarios

#### Scenario 1: Database Failure
**Trigger:** Primary PostgreSQL instance crashes  
**Response:**
1. Automatic failover to hot standby (< 30 seconds)
2. Notify engineering team
3. Investigate root cause
4. Repair primary, resume replication
5. Post-incident review

#### Scenario 2: Complete Data Center Outage
**Trigger:** AWS/Railway region failure  
**Response:**
1. Activate DR site (backup region)
2. Update DNS to point to DR
3. Notify customers via WhatsApp/email
4. Restore from latest backup
5. Verify data integrity
6. Gradual traffic migration

#### Scenario 3: Cyber Attack (Ransomware)
**Trigger:** Unauthorized encryption detected  
**Response:**
1. Isolate affected systems
2. Activate incident response team
3. Notify DHA and ODPC (within 24 hours)
4. Restore from immutable backups (pre-attack)
5. Forensic investigation
6. Patch vulnerabilities
7. Regulatory reporting

### 9.4 Business Continuity

**Paper Fallback:**
- Clause 10.4 in SLA mandates paper fallback
- If ORIGIN down > 2 hours, labs revert to manual/PDF
- Liability limited for infrastructure outages

**Communication Plan:**
- Status page: status.origin.health
- WhatsApp updates to patients
- Email to provider partners
- Direct calls to major labs (if > 4 hours)

---

## 10. GLOSSARY & REFERENCES

### 10.1 Acronyms

| Acronym | Full Term |
|---------|-----------|
| **DHA** | Digital Health Agency of Kenya |
| **ODPC** | Office of the Data Protection Commissioner |
| **FHIR** | Fast Healthcare Interoperability Resources |
| **UPI** | Unique Patient Identifier |
| **O-Pin** | ORIGIN Multi-Factor PIN |
| **HIE** | Health Information Exchange |
| **HIS** | Hospital Information System |
| **LIMS** | Laboratory Information Management System |
| **PHI** | Protected Health Information |
| **RLS** | Row-Level Security |
| **RTO** | Recovery Time Objective |
| **RPO** | Recovery Point Objective |

### 10.2 References

**Regulatory Documents:**
- Digital Health Act (2023) - Kenya Gazette Supplement No. 123
- Data Protection Act (2019) - Laws of Kenya
- Kenya National Health Data Dictionary (Ke-NHDD) v2.0
- DHA Certification Framework 2026

**Technical Standards:**
- HL7 FHIR R4 Specification (http://hl7.org/fhir/R4)
- LOINC Database (https://loinc.org)
- ICD-11 Reference Guide (https://icd.who.int/browse11)
- UCUM (http://unitsofmeasure.org)
- OWASP Password Storage Cheat Sheet

**Industry Guidelines:**
- ISO 27001: Information Security Management
- ISO 27017: Cloud Security
- ISO 27018: Cloud Privacy
- NIST Cybersecurity Framework

**ORIGIN Internal Documents:**
- DHA_COMPLIANCE_2026.md
- SLA_TEMPLATE.md
- Security Runbook (internal)
- Incident Response Playbook (internal)

### 10.3 Contact Information

**ORIGIN Health Technologies Ltd**
- Legal: legal@origin.health
- Support: support@origin.health
- Security: security@origin.health
- DHA Liaison: dha@origin.health

**External Contacts:**
- DHA Helpdesk: certification@dha.go.ke
- ODPC: info@odpc.go.ke
- Safaricom Developer: daraja@safaricom.co.ke
- Meta WhatsApp: developers.facebook.com

---

## DOCUMENT CONTROL

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 0.1 | 2026-04-20 | Technical Team | Initial draft |
| 0.2 | 2026-04-25 | Compliance Officer | DHA requirements added |
| 1.0 | 2026-04-27 | CTO | Final review, submission ready |

**Next Review Date:** July 27, 2026  
**Review Cycle:** Quarterly  
**Owner:** Chief Technology Officer, ORIGIN Health Technologies Ltd

---

## APPENDICES

### Appendix A: Database Schema Diagram
*[To be added: ERD diagram showing table relationships]*

### Appendix B: API Endpoint Details
*[To be added: Complete OpenAPI/Swagger specification]*

### Appendix C: Network Architecture
*[To be added: Network topology diagram with security zones]*

### Appendix D: Penetration Test Reports
*[To be added: Results from third-party security audit]*

### Appendix E: DHA Sandbox Test Results
*[To be added: Certification test results from DHA environment]*

---

**END OF DOCUMENT**

---

*This document contains confidential and proprietary information of ORIGIN Health Technologies Ltd. Unauthorized distribution is prohibited.*
