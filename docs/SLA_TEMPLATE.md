# ORIGIN Health Identity
## Service Level Agreement (SLA) Template
### For Lab/Clinic Pilot Partnerships - 2026 Edition

---

**Document Version:** 1.0  
**Effective Date:** [DATE]  
**Jurisdiction:** Republic of Kenya  
**Governing Law:** Digital Health Act (2023), Data Protection Act (2019)

---

## 1. PARTIES

**Service Provider:**  
ORIGIN Health Technologies Ltd  
[Business Registration Number]  
[Physical Address]  
[Email: legal@origin.health]  
[Phone: +254 XXX XXX XXX]

**Client:**  
[Lab/Clinic/Hospital Name]  
[Business Registration Number]  
[Physical Address]  
[Email]  
[Phone]

---

## 2. DEFINITIONS

- **"DHA"** - Digital Health Agency of Kenya
- **"ODPC"** - Office of the Data Protection Commissioner
- **"UPI"** - Unique Patient Identifier (National Health ID)
- **"FHIR"** - Fast Healthcare Interoperability Resources (HL7 Standard)
- **"Ke-NHDD"** - Kenya National Health Data Dictionary
- **"O-Pin"** - Multi-factor authentication PIN
- **"Service"** - ORIGIN Health Identity middleware and API
- **"Data Subject"** - Patient whose health data is processed

---

## 3. SCOPE OF SERVICES

### 3.1 Core Services
ORIGIN shall provide:

1. **Data Ingestion API** - FHIR R4 compliant endpoint for lab/clinic data
2. **Patient Notification** - Automated WhatsApp alerts for ready results
3. **Verification Service** - Digital identity verification with UPI
4. **Audit Logging** - Immutable chain of all data access events
5. **Consent Management** - Granular, time-bound consent workflow
6. **Compliance Reporting** - DHA and ODPC audit-ready documentation

### 3.2 Service Exclusions
- ORIGIN does not provide clinical decision support
- ORIGIN does not store clinical images (DICOM)
- ORIGIN does not replace the Client's existing Hospital Management System (HMS)

---

## 4. SERVICE LEVEL COMMITMENTS

### 4.1 Availability

| Metric | Target | Measurement |
|--------|--------|-------------|
| **Uptime** | 99.5% | Monthly basis, excluding scheduled maintenance |
| **API Response Time** | < 500ms | 95th percentile |
| **Webhook Delivery** | < 5 seconds | End-to-end latency |
| **Scheduled Maintenance** | < 4 hours/month | Advance notice: 72 hours |

### 4.2 Exclusions from Uptime Calculation
- Kenya Power (KPLC) outages
- Safaricom network failures
- Client's internet connectivity issues
- DHA/IHIS scheduled maintenance
- Force majeure events

### 4.3 Incident Response

| Severity | Definition | Response Time | Resolution Target |
|----------|------------|---------------|-------------------|
| **Critical** | Data breach, system down, PHI exposure | 30 minutes | 2 hours |
| **High** | Service degraded, payment failures | 1 hour | 4 hours |
| **Medium** | Feature issues, non-critical bugs | 4 hours | 24 hours |
| **Low** | Cosmetic issues, documentation | 24 hours | 72 hours |

---

## 5. DATA PROTECTION & COMPLIANCE

### 5.1 Data Sovereignty
**Clause 9.1 (2026 DHA Requirement):**
> "All health data processed by ORIGIN shall be hosted on DHA-certified local infrastructure (e.g., Azure Kenya or Safaricom Cloud). No clinical data shall leave the East African Community (EAC) borders except for disaster recovery purposes with explicit DHA approval."

### 5.2 Compliance Responsibility
**Clause 10.4:**
> "ORIGIN assumes responsibility for mapping all Provider data to HL7 FHIR standards and Ke-NHDD terminologies. ORIGIN is responsible for DHA compliance reporting and ODPC audit preparedness."

### 5.3 Data Residency
- Primary hosting: Kenya (Nairobi/Mombasa region)
- Backup/DR: East African Community member state only
- Encryption: AES-256 at rest, TLS 1.3 in transit

### 5.4 20-Year Retention
Per Digital Health Act (2023):
- Hot storage (active): PostgreSQL, 2 years
- Warm storage: Compressed FHIR bundles, 5 years
- Cold storage: Glacier/archive, 13+ years

---

## 6. SECURITY & ACCESS CONTROL

### 6.1 Multi-Factor Authentication
- O-Pin: 4-digit PIN with Argon2 hashing
- Device binding: Verified WhatsApp Phone ID
- Session duration: 4 hours (hospital visit standard)
- Lockout: 3 failed attempts = 1-hour lockout

### 6.2 Audit Trail
- Immutable hash-linked chain (SHA-256)
- Every access logged with timestamp, actor, action
- ODPC audit-ready exports
- Real-time anomaly detection

### 6.3 Breach Notification
Per Section 35, Digital Health Act:
- ODPC notification: Within 24 hours
- Client notification: Within 4 hours
- Patient notification: Within 24 hours via WhatsApp/SMS

---

## 7. INTEGRATION SPECIFICATIONS

### 7.1 API Endpoint
```
POST https://api.origin.health/v1/ingest/observation
Authentication: Bearer Token + Lab API Key
Format: FHIR R4 JSON
```

### 7.2 Required Data Fields
- Patient UPI (National Health ID)
- Test LOINC code (or local code with mapping)
- Result value with UCUM units
- Test date/time
- Lab identifier

### 7.3 Response Times
- Acknowledgment: < 1 second
- Validation complete: < 5 seconds
- Patient notification: < 30 seconds (WhatsApp)

### 7.4 Legacy Support
- HL7v2 message conversion (additional fee: KES 5,000/month)
- CSV/Excel upload (web portal)
- PDF result OCR processing (additional fee: KES 10/result)

---

## 8. FEES & PAYMENT

### 8.1 Service Fees

**Pilot Phase (First 90 Days):**
- Setup fee: Waived
- Monthly platform fee: Waived
- Per-transaction fee: KES 5 per result delivered
- Minimum commitment: 100 results/month

**Post-Pilot Pricing:**
- Small clinic (< 100 patients/month): KES 5,000/month
- Medium clinic (100-500 patients/month): KES 15,000/month
- Large hospital (500+ patients/month): KES 35,000/month
- Per-result overage: KES 5

### 8.2 Payment Terms
- Currency: Kenyan Shillings (KES)
- Method: M-Pesa Paybill or Bank Transfer
- Invoicing: Monthly, due within 15 days
- Late payment: 1.5% monthly interest

### 8.3 Additional Services
- Custom FHIR mapping: KES 50,000 one-time
- DHA compliance audit support: KES 25,000/event
- Staff training: KES 5,000/session

---

## 9. LIABILITY & INDEMNIFICATION

### 9.1 Limitation of Liability
**Clause 12.1:**
> "ORIGIN's liability is capped at the total fees paid by Client in the 12 months preceding the incident. ORIGIN is not liable for clinical decisions made using data provided through the Service."

### 9.2 Indemnification
Client agrees to indemnify ORIGIN against:
- False or misleading patient data provided by Client
- Unauthorized access due to Client's security failures
- Clinical errors based on data misinterpretation

### 9.3 Force Majeure
Events beyond reasonable control:
- Kenya Power blackouts
- National internet outages
- Government-ordered system shutdowns
- Natural disasters
- Pandemic/epidemic restrictions

### 9.4 Paper Fallback
**Clause 10.4:**
> "In the event of an ORIGIN system outage exceeding 2 hours, Client must revert to manual/PDF delivery. ORIGIN is not liable for delays caused by national internet or power outages."

---

## 10. TERM & TERMINATION

### 10.1 Initial Term
Pilot period: 90 days from service commencement

### 10.2 Renewal
Automatic monthly renewal unless terminated with 30 days written notice

### 10.3 Termination for Cause
- Material breach of data protection obligations
- Failure to pay fees within 60 days
- Loss of DHA certification
- ODPC enforcement action

### 10.4 Data Return/Destruction
Upon termination:
- Client data returned in FHIR format within 30 days
- Destruction certificate provided
- Audit logs retained per 20-year mandate (anonymized)

---

## 11. SERVICE CREDITS

If ORIGIN fails to meet availability commitments:

| Downtime | Service Credit |
|----------|----------------|
| < 99.5% but ≥ 99% | 5% monthly fee |
| < 99% but ≥ 95% | 15% monthly fee |
| < 95% | 50% monthly fee + right to terminate |

Maximum credit: 100% of monthly fee

---

## 12. SUPPORT & ESCALATION

### 12.1 Support Channels
- WhatsApp Business: +254 XXX XXX XXX (Primary)
- Email: support@origin.health
- Emergency hotline: +254 XXX XXX XXX (24/7 for Critical issues)

### 12.2 Escalation Path
1. **Level 1:** WhatsApp chatbot (automated)
2. **Level 2:** Human support agent (business hours)
3. **Level 3:** Technical team (4 hours response)
4. **Level 4:** Founder/CTO (Critical issues only)

### 12.3 Documentation
- API documentation: docs.origin.health
- Integration guide: Provided during onboarding
- Video tutorials: Available in English & Swahili

---

## 13. CONFIDENTIALITY

### 13.1 PHI Protection
Both parties agree to:
- Protect all Protected Health Information (PHI)
- Limit access to authorized personnel only
- Implement technical safeguards per DHA guidelines

### 13.2 Publicity
- ORIGIN may use Client's name as a reference (with permission)
- Client may not disclose pricing without consent
- Joint press releases require mutual approval

---

## 14. DISPUTE RESOLUTION

### 14.1 Negotiation
Good faith negotiation for 30 days before escalation

### 14.2 Mediation
If negotiation fails, mediation under Kenya Mediation Rules

### 14.3 Arbitration
Final resolution by single arbitrator under KIARB rules
- Venue: Nairobi
- Language: English
- Cost split equally

---

## 15. GENERAL PROVISIONS

### 15.1 Entire Agreement
This SLA supersedes all prior agreements

### 15.2 Amendments
Written amendments signed by both parties

### 15.3 Severability
Invalid provisions severed, remainder continues

### 15.4 Waiver
No waiver unless in writing

### 15.5 Assignment
No assignment without consent (except corporate restructuring)

### 15.6 Notices
Email sufficient; legal notices to registered addresses

---

## SIGNATURES

**For ORIGIN Health Technologies Ltd:**

Signature: _________________________

Name: _________________________

Title: _________________________

Date: _________________________

---

**For [Client Name]:**

Signature: _________________________

Name: _________________________

Title: _________________________

Date: _________________________

---

## SCHEDULE A: DHA COMPLIANCE CHECKLIST

- [ ] ODPC registration confirmed
- [ ] DHA Sandbox application submitted
- [ ] FHIR R4 endpoint tested
- [ ] UPI validation implemented
- [ ] Consent workflow tested
- [ ] Audit chain verified
- [ ] Data residency confirmed (Kenya)
- [ ] Breach response plan documented
- [ ] Staff training completed
- [ ] Go-live approval from both parties

---

## SCHEDULE B: TECHNICAL SPECIFICATIONS

### API Endpoint Details
```
Production: https://api.origin.health/v1
Sandbox: https://sandbox.origin.health/v1
Authentication: OAuth 2.0 + API Key
Rate Limit: 100 requests/minute
Timeout: 30 seconds
Retry Policy: 3 attempts with exponential backoff
```

### Required Client Setup
1. Static IP address (for whitelist)
2. FHIR R4 compatible HMS (or legacy converter)
3. WhatsApp Business number (for notifications)
4. M-Pesa Paybill (for payments)
5. Technical contact person

### Data Format Example
```json
{
  "resourceType": "Observation",
  "status": "final",
  "code": {
    "coding": [{
      "system": "http://loinc.org",
      "code": "26464-8",
      "display": "Leukocytes"
    }]
  },
  "subject": {
    "identifier": {
      "system": "https://health.go.ke/upi",
      "value": "UPI-2026-XXX-001"
    }
  },
  "valueQuantity": {
    "value": 7.5,
    "unit": "10*3/uL",
    "code": "10*3/uL"
  }
}
```

---

**Document Control:**
- Version: 1.0
- Last Updated: April 2026
- Next Review: July 2026
- Owner: ORIGIN Legal Team

*This document is confidential and proprietary to ORIGIN Health Technologies Ltd.*
