# ORIGIN Health - DHA Compliance Framework 2026
## Digital Health Act (2023) Operationalization Guide

---

## Executive Summary

As of April 2026, the Digital Health Agency (DHA) is actively enforcing the Digital Health Act (2023). ORIGIN must operate as a **"Compliant Infrastructure Partner"** rather than a "creative startup."

**Key Regulatory Bodies:**
- **DHA** (Digital Health Agency): Technical interoperability & certification
- **ODPC** (Office of Data Protection Commissioner): Data privacy & consent
- **SHA** (Social Health Authority): Insurance integration
- **MoH** (Ministry of Health): Policy alignment

---

## 1. Legal Foundation (Immediate Action Required)

### 1.1 ODPC Registration
**Status:** MANDATORY before first pilot
**Deadline:** Before any patient data handling

**Requirements:**
```
Entity Type: Data Controller + Data Processor (dual registration)
Fee: KES 4,000 (Micro/Small entity rate)
Portal: odpc.go.ke
Timeline: 5-7 business days
```

**Documents Required:**
- Business registration certificate (or sole proprietorship)
- KRA PIN
- Data Protection Impact Assessment (DPIA)
- Privacy Policy (Section 2.3 compliant)
- Technical & Organizational Measures (TOM) document

**ORIGIN Registration Details:**
- **Controller:** Decides how patient data is used
- **Processor:** Handles data on behalf of clinics/labs
- **DPO:** Designated Data Protection Officer (founder initially)

### 1.2 DHA Certification
**Status:** MANDATORY for facility integration
**Portal:** certification.dha.go.ke

**Certification Pillars (4):**
1. **Functionality** - Core features work
2. **Reporting** - Audit trails & analytics
3. **Security/Privacy** - Encryption, access control
4. **Interoperability** - FHIR R4 compliance

**Innovation Fee:** KES 10,000 (early-stage/startups)
**Timeline:** 30-60 days after application

### 1.3 Business Entity Setup
**Required for:** Safaricom Daraja production credentials

**Options:**
- Sole Proprietorship (fastest, ~1 week)
- Limited Company (better for investors, ~4-6 weeks)

**Immediate Need:**
- KRA PIN for business
- Business Administrator Form (M-Pesa)
- Bank account in business name

---

## 2. Technical Architecture (FHIR-Native)

### 2.1 Data Standard: HL7 FHIR R4
**Mandated by:** DHA Interoperability Standards Framework
**Purpose:** Universal language for health data exchange

**ORIGIN FHIR Resources:**
```
Patient:         Demographics + National UPI
Observation:     Lab results, vitals
Encounter:       Hospital visits
Condition:       Diagnoses
Consent:         Patient permissions
AuditEvent:      Access logs
```

### 2.2 Terminology Standards (Ke-NHDD)
**Kenya National Health Data Dictionary**

| Data Type | Standard | Example |
|-----------|----------|---------|
| Diagnoses | ICD-11 | 1F40 (Malaria) |
| Lab Tests | LOINC | 26464-8 (Leukocytes) |
| Clinical Terms | SNOMED CT | 386661006 (Fever) |
| Patient ID | National UPI | UPI-2026-XXX-001 |

**Implementation:**
- Map all incoming lab data to LOINC codes
- Use ICD-11 for all diagnoses
- Store both human-readable + coded values

### 2.3 Consent Management (ODPC Compliant)
**Legal Basis:** Section 37 of Digital Health Act (Informed Written Consent)

**Granular Consent Requirements:**
- Express (explicit action required)
- Informed (clear explanation)
- Granular (specific data points)
- Time-bound (expiry dates)
- Revocable (patient can withdraw)

**ORIGIN Consent Flow:**
```
1. Provider requests access → System checks consent
2. If no consent → WhatsApp notification to patient
3. Patient receives granular options:
   [ ] Identity only
   [ ] Specific result (e.g., "CBC Test")
   [ ] Full medical history
4. Patient selects duration:
   • One-time view
   • 24 hours
   • 7 days
   • Indefinite (until revoked)
5. Consent logged in immutable audit chain
6. Provider granted access with expiry
```

### 2.4 Immutable Audit Chain
**Purpose:** Tamper-evident logging for ODPC audits
**Technology:** Hash-linked chain (SHA-256)

**Chain Structure:**
```python
Block N:
  - event_type: "CONSENT_GRANTED"
  - patient_id: "UPI-2026-NIK-001"
  - provider_id: "PROV-PENDO-001"
  - action_details: {"shared": ["Observation/123"]}
  - timestamp: "2026-04-27T14:30:00Z"
  - previous_hash: "abc123..."
  - payload_hash: "def456..."  # SHA-256 of above
```

**Security Properties:**
- Delete any block → Chain breaks (detectable)
- Modify any data → Hash changes (detectable)
- Daily anchoring to public ledger (optional but recommended)

---

## 3. Data Residency & Sovereignty

### 3.1 Geographic Requirements
**Law:** Data Protection Act (2019) + Digital Health Act (2023)
**Requirement:** Health data must remain within Kenya/East Africa

**Approved Regions:**
- Kenya (preferred)
- East African Community (EAC)
- South Africa (acceptable)
- Middle East (UAE) - acceptable for DR

**Prohibited:**
- EU (GDPR complexity)
- US (CLOUD Act risks)
- China (data sovereignty concerns)

### 3.2 ORIGIN Infrastructure
**Primary:** Railway/AWS/Azure - Africa (Cape Town) or Kenya region
**Backup:** Multi-AZ within same region
**Disaster Recovery:** Cross-region to UAE (if allowed by DHA)

### 3.3 20-Year Retention Mandate
**Digital Health Act Requirement:** Health records must be retained for 20 years

**ORIGIN Strategy:**
- Hot storage (active records): PostgreSQL
- Warm storage (2-7 years): Compressed FHIR bundles
- Cold storage (7+ years): Glacier/archive with encryption
- All encrypted with patient-controlled keys

---

## 4. Security Standards (2026 Edition)

### 4.1 Encryption Requirements
**At Rest:** AES-256
**In Transit:** TLS 1.3 (minimum 1.2)
**Field-Level:** Sensitive fields encrypted in database

### 4.2 Multi-Factor Authentication (MFA)
**DHA Requirement:** Health data access requires MFA

**ORIGIN "O-Pin" + Device Binding:**
```
Factor 1: Something You Know (4-digit O-Pin)
Factor 2: Something You Have (Verified WhatsApp Phone ID)
Factor 3: Somewhere You Are (IP geolocation - optional)
```

**Session Management:**
- Valid for 4 hours (hospital visit duration)
- Auto-renew with activity
- Invalidated on logout or expiry

### 4.3 Anti-Brute Force
**DHA Mandate:** Account lockout after failed attempts

**ORIGIN Implementation:**
- 3 failed O-Pin attempts → 1-hour lockout
- 5 failed attempts → Require manual unlock via email/SMS
- All failures logged in audit chain

### 4.4 Breach Notification
**Legal Requirement:** Notify ODPC within 24 hours

**ORIGIN Protocol:**
1. Automated detection (anomaly monitoring)
2. Immediate ODPC notification
3. Patient notification via WhatsApp/SMS
4. Public disclosure (if required)
5. Remediation steps

---

## 5. M-Pesa Daraja 3.0 Integration (2026)

### 5.1 Sandbox vs Production
**Current:** Sandbox (testing)
**Goal:** Production (live payments)

### 5.2 Production Requirements
**Business Entity:** Registered company/KRA PIN
**M-Pesa Channel:** Paybill or Till Number
**Forms:** Business Administrator Form (signed, stamped)
**Approval:** 1-3 weeks after submission

### 5.3 2026 Security Enhancements
**X-Mpesa-Signature:** All callbacks must be cryptographically verified

**Verification Flow:**
```python
1. Receive callback from Safaricom
2. Extract X-Mpesa-Signature from header
3. Verify using M-Pesa Public Key
4. If invalid → Reject + Log security event
5. If valid → Process payment + Log success
```

### 5.4 ORIGIN Payment Model
**B2C (Patient):**
- Verification fee: KES 50-100
- Premium features: KES 250/month
- Stk Push triggered via WhatsApp

**B2B (Lab/Clinic):**
- Per-transaction fee: KES 5-10
- Monthly SaaS: KES 5,000-35,000
- Invoice + M-Pesa Paybill

---

## 6. Service Level Agreement (SLA) Template

### 6.1 Availability
**Target:** 99.5% uptime
**Measurement:** Monthly basis
**Exclusions:** Kenya Power outages, Safaricom downtime, DHA maintenance

### 6.2 Incident Response
**Critical (data breach):** 2 hours
**High (system down):** 4 hours
**Medium (feature issue):** 12 hours
**Low (cosmetic):** 48 hours

### 6.3 Data Sovereignty Clause
```
"All health data processed by ORIGIN shall be hosted on 
DHA-certified local infrastructure. No clinical data shall 
leave the East African Community (EAC) borders except for 
disaster recovery purposes with explicit DHA approval."
```

### 6.4 Compliance Responsibility
```
"ORIGIN assumes responsibility for mapping all Provider data 
to HL7 FHIR standards and Ke-NHDD terminologies. ORIGIN is 
responsible for DHA compliance reporting and ODPC audit 
preparedness."
```

### 6.5 Limitation of Liability
```
"ORIGIN's liability is capped at the total fees paid by 
Provider in the 12 months preceding the incident. ORIGIN is 
not liable for clinical decisions made using data provided 
through the system."
```

### 6.6 Paper Fallback
```
"In the event of an ORIGIN system outage exceeding 2 hours, 
Provider must revert to manual/PDF delivery. ORIGIN is not 
liable for delays caused by national internet or power outages."
```

---

## 7. Go-Live Checklist (90-Day Timeline)

### Week 1-2: Legal Foundation
- [ ] Register with ODPC (KES 4,000)
- [ ] Draft DPIA document
- [ ] Register business entity (if not done)
- [ ] Appoint Data Protection Officer
- [ ] Draft Privacy Policy (Ke-compliant)

### Week 3-4: DHA Preparation
- [ ] Download DHA Certification Framework
- [ ] Map current data model to FHIR
- [ ] Apply for DHA Sandbox
- [ ] Document TOM (Technical & Organizational Measures)
- [ ] Create System Manual structure

### Week 5-8: Technical Build
- [ ] Implement FHIR Observation resource
- [ ] Build hash-linked audit chain
- [ ] Integrate LOINC/ICD-11 mapping
- [ ] Build WhatsApp bot (Interakt/AiSensy)
- [ ] Implement O-Pin MFA
- [ ] Set up Railway/AWS (Kenya region)

### Week 9-12: Pilot Preparation
- [ ] Identify pilot lab (1 regional chain)
- [ ] Draft SLA with compliance clauses
- [ ] Build lab ingestion API
- [ ] Test end-to-end flow
- [ ] Apply for Safaricom Daraja production

### Week 13: Soft Launch
- [ ] 50 beta patients
- [ ] 1 pilot lab
- [ ] Daily monitoring
- [ ] Weekly DHA compliance checks

---

## 8. Common Pitfalls to Avoid

### ❌ The "Trash" Mistakes

**1. Plain Text Storage**
```
❌ Storing lab results in plain text
✅ Field-level encryption with patient-controlled keys
```

**2. Custom Data Format**
```
❌ Using "Malaria" string in database
✅ Using ICD-11 code 1F40 with display text
```

**3. Simple Database Log**
```
❌ Regular SQL table called "logs"
✅ Hash-linked immutable audit chain
```

**4. Missing DHA Certification**
```
❌ Launching without DHA approval
✅ Sandbox testing → Certification → Production
```

**5. Weak O-Pin Storage**
```
❌ Storing PIN in plaintext or MD5
✅ Argon2 hashing with high cost factor
```

**6. No Consent Granularity**
```
❌ "I agree to all terms" checkbox
✅ Granular consent per data point + time-bound
```

---

## 9. Resources & Links

### Official Portals
- **ODPC:** odpc.go.ke
- **DHA Certification:** certification.dha.go.ke
- **DHA Sandbox:** sandbox.dha.go.ke
- **Safaricom Daraja:** developer.safaricom.co.ke
- **KRA:** kra.go.ke

### Documentation
- **Digital Health Act (2023):** Official Gazette
- **Data Protection Act (2019):** ODPC website
- **HL7 FHIR R4:** hl7.org/fhir/R4
- **Ke-NHDD:** health.go.ke/terminologies
- **LOINC:** loinc.org
- **ICD-11:** icd.who.int

### Tools
- **WhatsApp Business API:** business.whatsapp.com/products/business-platform
- **Interakt:** interakt.shop (WhatsApp bot builder)
- **Railway:** railway.app (hosting)
- **Argon2:** argon2-cffi (Python) or argon2 (Node.js)

---

## 10. Advisor Summary

**The 2026 Reality:**
- DHA is no longer optional - it's the gatekeeper
- ODPC is actively enforcing - fines are real
- Data must be FHIR-native from day one
- WhatsApp is the OS - build for it
- Labs are the entry point - start there

**Your Competitive Advantage:**
You aren't building an app. You're building **infrastructure** that makes DHA compliance easy for terrified private clinics.

**Immediate Next Steps:**
1. Register with ODPC (tonight)
2. Download DHA Certification Framework
3. Identify one lab for pilot
4. Draft one-page SLA
5. Apply for Daraja production

**Timeline to Live:** 90 days (if you move fast)

---

*ORIGIN Health Identity - Compliant Infrastructure for Kenya's Digital Health Future*
