--
-- ORIGIN Health Database Schema
-- DHA 2026 Compliant - Immutable Audit Chain
-- PostgreSQL 14+ Required
--

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =====================================================
-- 1. AUDIT CHAIN (Immutable Tamper-Evident Logging)
-- =====================================================

CREATE TABLE audit_chain (
    log_id SERIAL PRIMARY KEY,
    event_type VARCHAR(50) NOT NULL,
    payload_hash VARCHAR(64) NOT NULL,      -- SHA-256 of this block
    previous_hash VARCHAR(64) NOT NULL,     -- SHA-256 of previous block
    patient_upi VARCHAR(50) NOT NULL,
    actor_id VARCHAR(50) NOT NULL,          -- Who performed the action
    actor_type VARCHAR(20) DEFAULT 'system', -- patient, provider, system, admin
    resource_type VARCHAR(50),              -- FHIR resource type
    resource_id VARCHAR(100),               -- Specific resource ID
    action VARCHAR(50),                     -- CREATE, READ, UPDATE, DELETE, SHARE
    details JSONB,                          -- Flexible metadata
    ip_address INET,                        -- For security tracking
    user_agent TEXT,                        -- Device/browser info
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for audit queries
CREATE INDEX idx_audit_patient ON audit_chain(patient_upi);
CREATE INDEX idx_audit_timestamp ON audit_chain(timestamp DESC);
CREATE INDEX idx_audit_event_type ON audit_chain(event_type);
CREATE INDEX idx_audit_actor ON audit_chain(actor_id);
CREATE INDEX idx_audit_resource ON audit_chain(resource_type, resource_id);
CREATE INDEX idx_audit_chain ON audit_chain(log_id, previous_hash, payload_hash);

-- GIN index for JSONB queries
CREATE INDEX idx_audit_details ON audit_chain USING GIN(details);

-- Partial index for consent events (frequently queried)
CREATE INDEX idx_audit_consent ON audit_chain(event_type) 
WHERE event_type IN ('CONSENT_GRANTED', 'CONSENT_REVOKED', 'CONSENT_EXPIRED', 'CONSENT_DENIED');

COMMENT ON TABLE audit_chain IS 'Immutable audit log with cryptographic chain hashing. Do not modify records directly - always append.';

-- =====================================================
-- 2. PATIENTS (Core Identity)
-- =====================================================

CREATE TABLE patients (
    id SERIAL PRIMARY KEY,
    upi VARCHAR(50) UNIQUE NOT NULL,      -- National UPI (UPI-2026-XXX-001)
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    middle_name VARCHAR(100),
    date_of_birth DATE NOT NULL,
    gender VARCHAR(20) CHECK (gender IN ('male', 'female', 'other', 'unknown')),
    phone_number VARCHAR(20) UNIQUE NOT NULL,
    email VARCHAR(255),
    
    -- MFA Security
    pin_hash VARCHAR(255),                -- Argon2 hash of 4-digit PIN
    pin_changed_at TIMESTAMPTZ,
    pin_attempts INTEGER DEFAULT 0,
    pin_locked_until TIMESTAMPTZ,
    
    -- Identity Verification
    id_number VARCHAR(20),                  -- National ID/passport
    id_type VARCHAR(20) DEFAULT 'national_id',
    id_verified BOOLEAN DEFAULT FALSE,
    id_verified_at TIMESTAMPTZ,
    
    -- Address (Kenya-specific)
    county VARCHAR(50),
    sub_county VARCHAR(50),
    ward VARCHAR(50),
    village VARCHAR(100),
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    is_active BOOLEAN DEFAULT TRUE,
    
    -- DHA Compliance
    dha_registered BOOLEAN DEFAULT FALSE,
    dha_registration_date TIMESTAMPTZ,
    data_retention_until DATE              -- 20 years from creation
);

CREATE INDEX idx_patients_upi ON patients(upi);
CREATE INDEX idx_patients_phone ON patients(phone_number);
CREATE INDEX idx_patients_active ON patients(is_active) WHERE is_active = TRUE;

COMMENT ON TABLE patients IS 'Patient identity with MFA and DHA compliance tracking';

-- =====================================================
-- 3. MFA SESSIONS (Active Authentication Sessions)
-- =====================================================

CREATE TABLE mfa_sessions (
    session_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_upi VARCHAR(50) NOT NULL REFERENCES patients(upi) ON DELETE CASCADE,
    device_id VARCHAR(255) NOT NULL,        -- Phone number, device UUID, etc.
    device_type VARCHAR(20) DEFAULT 'whatsapp', -- whatsapp, web, mobile, api
    device_name VARCHAR(100),
    
    session_token VARCHAR(255) NOT NULL,    -- Cryptographic session token
    expires_at TIMESTAMPTZ NOT NULL,
    
    -- Session metadata
    ip_address INET,
    user_agent TEXT,
    location JSONB,                         -- Geo data if available
    
    -- Status
    revoked BOOLEAN DEFAULT FALSE,
    revoked_at TIMESTAMPTZ,
    revoke_reason VARCHAR(100),
    
    -- Activity tracking
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_activity TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT valid_expiry CHECK (expires_at > created_at)
);

CREATE INDEX idx_sessions_patient ON mfa_sessions(patient_upi);
CREATE INDEX idx_sessions_token ON mfa_sessions(session_token);
CREATE INDEX idx_sessions_active ON mfa_sessions(expires_at, revoked) 
WHERE expires_at > NOW() AND revoked = FALSE;

COMMENT ON TABLE mfa_sessions IS 'Active authentication sessions with device binding';

-- =====================================================
-- 4. HEALTHCARE PROVIDERS (Hospitals, Labs, Clinics)
-- =====================================================

CREATE TABLE providers (
    id SERIAL PRIMARY KEY,
    provider_id VARCHAR(50) UNIQUE NOT NULL,  -- PROV-[TYPE]-XXX-001
    name VARCHAR(200) NOT NULL,
    type VARCHAR(50) NOT NULL,                -- hospital, lab, clinic, pharmacy
    
    -- DHA Registration
    dha_license_number VARCHAR(100),
    dha_license_expiry DATE,
    odpc_registration VARCHAR(100),
    
    -- Contact
    email VARCHAR(255),
    phone VARCHAR(20),
    address TEXT,
    county VARCHAR(50),
    
    -- API Access
    api_key_hash VARCHAR(255),              -- For authentication
    api_enabled BOOLEAN DEFAULT FALSE,
    rate_limit INTEGER DEFAULT 100,         -- Requests per minute
    
    -- Trust Score (computed)
    trust_score INTEGER DEFAULT 50 CHECK (trust_score >= 0 AND trust_score <= 100),
    trust_score_updated_at TIMESTAMPTZ,
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    verified BOOLEAN DEFAULT FALSE,
    verified_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_providers_type ON providers(type);
CREATE INDEX idx_providers_active ON providers(is_active, verified) WHERE is_active = TRUE AND verified = TRUE;

COMMENT ON TABLE providers IS 'Healthcare facilities integrated with ORIGIN';

-- =====================================================
-- 5. FHIR OBSERVATIONS (Lab Results, Vitals)
-- =====================================================

CREATE TABLE fhir_observations (
    id SERIAL PRIMARY KEY,
    fhir_id UUID UNIQUE DEFAULT uuid_generate_v4(),
    
    -- Patient reference
    patient_upi VARCHAR(50) NOT NULL REFERENCES patients(upi),
    
    -- Provider reference
    provider_id VARCHAR(50) REFERENCES providers(provider_id),
    
    -- FHIR Standard Fields
    status VARCHAR(20) DEFAULT 'final',
    category VARCHAR(50) DEFAULT 'laboratory',
    
    -- Coding (LOINC for labs, SNOMED for others)
    code_system VARCHAR(100) DEFAULT 'http://loinc.org',
    code VARCHAR(50) NOT NULL,
    code_display VARCHAR(255),
    
    -- Value
    value_numeric DECIMAL(15, 6),
    value_string TEXT,
    value_boolean BOOLEAN,
    unit VARCHAR(50),                       -- UCUM units
    unit_system VARCHAR(100) DEFAULT 'http://unitsofmeasure.org',
    
    -- Reference ranges
    reference_low DECIMAL(15, 6),
    reference_high DECIMAL(15, 6),
    reference_text VARCHAR(255),
    
    -- Interpretation (normal, abnormal, critical, etc.)
    interpretation VARCHAR(50),
    
    -- Timing
    effective_date TIMESTAMPTZ NOT NULL,    -- When observation was made
    issued_date TIMESTAMPTZ DEFAULT NOW(),  -- When result was issued
    
    -- Method and performer
    method VARCHAR(100),
    performer_name VARCHAR(200),
    performer_id VARCHAR(100),
    
    -- Notes
    note TEXT,
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    fhir_json JSONB,                        -- Full FHIR resource as JSON
    
    -- Data retention
    retention_until DATE
);

CREATE INDEX idx_observations_patient ON fhir_observations(patient_upi);
CREATE INDEX idx_observations_effective ON fhir_observations(effective_date DESC);
CREATE INDEX idx_observations_code ON fhir_observations(code);
CREATE INDEX idx_observations_provider ON fhir_observations(provider_id);
CREATE INDEX idx_observations_fhir ON fhir_observations USING GIN(fhir_json);

COMMENT ON TABLE fhir_observations IS 'HL7 FHIR R4 Observation resources (lab results, vitals)';

-- =====================================================
-- 6. CONSENT RECORDS (Granular, Time-Bound)
-- =====================================================

CREATE TABLE consent_records (
    id SERIAL PRIMARY KEY,
    consent_id UUID UNIQUE DEFAULT uuid_generate_v4(),
    
    -- Who
    patient_upi VARCHAR(50) NOT NULL REFERENCES patients(upi),
    grantee_provider_id VARCHAR(50) REFERENCES providers(provider_id),
    grantee_name VARCHAR(200),              -- For non-registered providers
    
    -- What
    data_types JSONB NOT NULL,              -- ['observations', 'conditions', 'medications']
    resource_ids JSONB,                     -- Specific resources if selective
    
    -- Scope
    purpose VARCHAR(200) NOT NULL,          -- "treatment", "insurance_claim", "research"
    purpose_description TEXT,
    
    -- Time bounds
    granted_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    
    -- Status
    status VARCHAR(20) DEFAULT 'active',    -- active, expired, revoked
    
    -- How (channel)
    granted_via VARCHAR(50) DEFAULT 'whatsapp', -- whatsapp, web, sms, voice
    granted_from_ip INET,
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    audit_log_id INTEGER REFERENCES audit_chain(log_id)
);

CREATE INDEX idx_consent_patient ON consent_records(patient_upi);
CREATE INDEX idx_consent_grantee ON consent_records(grantee_provider_id);
CREATE INDEX idx_consent_active ON consent_records(patient_upi, status, expires_at) 
WHERE status = 'active' AND expires_at > NOW();
CREATE INDEX idx_consent_data_types ON consent_records USING GIN(data_types);

COMMENT ON TABLE consent_records IS 'Patient consent for data sharing with time limits';

-- =====================================================
-- 7. DATA ACCESS LOGS (Detailed Access Tracking)
-- =====================================================

CREATE TABLE data_access_logs (
    id SERIAL PRIMARY KEY,
    
    -- Who accessed
    actor_id VARCHAR(50) NOT NULL,
    actor_type VARCHAR(20) NOT NULL,        -- patient, provider, system, admin
    
    -- What was accessed
    patient_upi VARCHAR(50) NOT NULL,
    resource_type VARCHAR(50) NOT NULL,
    resource_id VARCHAR(100),
    
    -- How
    access_type VARCHAR(50) NOT NULL,       -- view, download, share, api_call
    consent_id UUID REFERENCES consent_records(consent_id),
    
    -- Context
    ip_address INET,
    user_agent TEXT,
    session_id UUID REFERENCES mfa_sessions(session_id),
    
    -- Result
    access_granted BOOLEAN NOT NULL,
    denial_reason VARCHAR(200),             -- If access was denied
    
    -- Audit link
    audit_log_id INTEGER REFERENCES audit_chain(log_id),
    
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_access_logs_patient ON data_access_logs(patient_upi);
CREATE INDEX idx_access_logs_actor ON data_access_logs(actor_id);
CREATE INDEX idx_access_logs_timestamp ON data_access_logs(timestamp DESC);
CREATE INDEX idx_access_logs_consent ON data_access_logs(consent_id);

COMMENT ON TABLE data_access_logs IS 'Detailed record of every data access attempt';

-- =====================================================
-- 8. M-PESA TRANSACTIONS
-- =====================================================

CREATE TABLE mpesa_transactions (
    id SERIAL PRIMARY KEY,
    
    -- M-Pesa identifiers
    checkout_request_id VARCHAR(100) UNIQUE NOT NULL,
    merchant_request_id VARCHAR(100),
    mpesa_receipt_number VARCHAR(100),
    
    -- Transaction details
    patient_upi VARCHAR(50) REFERENCES patients(upi),
    phone_number VARCHAR(20) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    account_reference VARCHAR(100),         -- e.g., "VERIFICATION-001"
    transaction_description VARCHAR(255),
    
    -- Status
    status VARCHAR(20) DEFAULT 'pending',   -- pending, completed, failed, cancelled
    result_code INTEGER,
    result_description VARCHAR(500),
    
    -- Callback tracking
    callback_received_at TIMESTAMPTZ,
    callback_payload JSONB,
    signature_verified BOOLEAN DEFAULT FALSE,
    
    -- Security
    ip_address INET,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    
    audit_log_id INTEGER REFERENCES audit_chain(log_id)
);

CREATE INDEX idx_mpesa_checkout ON mpesa_transactions(checkout_request_id);
CREATE INDEX idx_mpesa_patient ON mpesa_transactions(patient_upi);
CREATE INDEX idx_mpesa_status ON mpesa_transactions(status);
CREATE INDEX idx_mpesa_created ON mpesa_transactions(created_at DESC);

COMMENT ON TABLE mpesa_transactions IS 'M-Pesa Daraja 3.0 payment records';

-- =====================================================
-- 9. WHATSAPP SESSIONS
-- =====================================================

CREATE TABLE whatsapp_sessions (
    id SERIAL PRIMARY KEY,
    phone_number VARCHAR(20) UNIQUE NOT NULL,
    upi VARCHAR(50) REFERENCES patients(upi),
    
    -- Session state
    session_data JSONB DEFAULT '{}',
    last_interaction TIMESTAMPTZ DEFAULT NOW(),
    
    -- Conversation tracking
    conversation_state VARCHAR(50) DEFAULT 'main_menu', -- main_menu, awaiting_pin, consent_flow, etc.
    pending_action VARCHAR(100),
    context_data JSONB,
    
    -- Opt-in
    opt_in BOOLEAN DEFAULT FALSE,
    opt_in_at TIMESTAMPTZ,
    opt_in_ip INET,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_whatsapp_phone ON whatsapp_sessions(phone_number);
CREATE INDEX idx_whatsapp_upi ON whatsapp_sessions(upi);
CREATE INDEX idx_whatsapp_interaction ON whatsapp_sessions(last_interaction DESC);

COMMENT ON TABLE whatsapp_sessions IS 'WhatsApp Business API conversation state management';

-- =====================================================
-- 10. PATIENT SECURITY (Failed Attempts, Lockouts)
-- =====================================================

CREATE TABLE patient_security (
    id SERIAL PRIMARY KEY,
    patient_upi VARCHAR(50) UNIQUE NOT NULL REFERENCES patients(upi),
    
    -- PIN security
    failed_attempts INTEGER DEFAULT 0,
    last_failed_attempt TIMESTAMPTZ,
    locked_until TIMESTAMPTZ,
    
    -- Device tracking
    known_devices JSONB DEFAULT '[]',
    suspicious_activity JSONB DEFAULT '[]',
    
    -- 2FA backup
    backup_codes_hash JSONB,              -- Hashed backup codes
    backup_codes_used JSONB DEFAULT '[]',
    
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_security_patient ON patient_security(patient_upi);
CREATE INDEX idx_security_locked ON patient_security(locked_until) WHERE locked_until > NOW();

COMMENT ON TABLE patient_security IS 'Security state and access control for patients';

-- =====================================================
-- FUNCTIONS AND TRIGGERS
-- =====================================================

-- Update timestamps automatically
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply to tables with updated_at
CREATE TRIGGER update_patients_updated_at BEFORE UPDATE ON patients
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_providers_updated_at BEFORE UPDATE ON providers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_fhir_observations_updated_at BEFORE UPDATE ON fhir_observations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_whatsapp_sessions_updated_at BEFORE UPDATE ON whatsapp_sessions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================

-- Enable RLS on sensitive tables
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE fhir_observations ENABLE ROW LEVEL SECURITY;
ALTER TABLE mfa_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_access_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE mpesa_transactions ENABLE ROW LEVEL SECURITY;

-- Patients can only see their own data
CREATE POLICY patient_self_access ON patients
    FOR ALL
    USING (upi = current_setting('app.current_user_upi', TRUE));

-- Observations: Patient sees own, Provider sees with consent
CREATE POLICY patient_observations ON fhir_observations
    FOR SELECT
    USING (
        patient_upi = current_setting('app.current_user_upi', TRUE)
        OR EXISTS (
            SELECT 1 FROM consent_records 
            WHERE consent_records.patient_upi = fhir_observations.patient_upi
            AND consent_records.grantee_provider_id = current_setting('app.current_provider_id', TRUE)
            AND consent_records.status = 'active'
            AND consent_records.expires_at > NOW()
        )
    );

-- =====================================================
-- SEED DATA
-- =====================================================

-- Insert a test provider (for development)
INSERT INTO providers (provider_id, name, type, email, county, api_enabled, verified)
VALUES (
    'PROV-ORIGIN-001',
    'ORIGIN Health Test Lab',
    'lab',
    'test@origin.health',
    'Nairobi',
    TRUE,
    TRUE
)
ON CONFLICT (provider_id) DO NOTHING;

-- Insert Genesis audit log (for chain integrity)
INSERT INTO audit_chain (
    event_type, 
    payload_hash, 
    previous_hash, 
    patient_upi, 
    actor_id, 
    details
) VALUES (
    'SYSTEM_INIT',
    '0000000000000000000000000000000000000000000000000000000000000000',
    '0000000000000000000000000000000000000000000000000000000000000000',
    'SYSTEM',
    'SYSTEM',
    '{"message": "ORIGIN Health database initialized", "version": "1.0"}'
)
ON CONFLICT DO NOTHING;

-- =====================================================
-- COMMENTS AND DOCUMENTATION
-- =====================================================

COMMENT ON DATABASE origin_health IS 'ORIGIN Health Identity - DHA 2026 Compliant Database';

-- Add version tracking
CREATE TABLE schema_version (
    version INTEGER PRIMARY KEY,
    applied_at TIMESTAMPTZ DEFAULT NOW(),
    description TEXT
);

INSERT INTO schema_version (version, description) 
VALUES (1, 'Initial schema - DHA 2026 compliance foundation');

-- =====================================================
-- END OF MIGRATION
-- =====================================================
