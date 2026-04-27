-- ORIGIN Production Database Schema
-- PostgreSQL 14+
-- Zero-knowledge architecture - encrypted at rest

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable crypto functions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- USERS TABLE (Identity Layer)
-- ============================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    origin_id VARCHAR(32) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(20) UNIQUE,
    
    -- Cryptographic Identity (never expose private key)
    public_key TEXT NOT NULL,
    encrypted_private_key TEXT, -- Encrypted with user's device passcode
    key_version INT DEFAULT 1,
    
    -- Identity Data
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    date_of_birth DATE,
    blood_group VARCHAR(5),
    gender VARCHAR(10),
    nationality VARCHAR(3),
    
    -- Security
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'revoked', 'pending_verification')),
    two_factor_enabled BOOLEAN DEFAULT FALSE,
    last_login TIMESTAMP WITH TIME ZONE,
    
    -- Recovery
    recovery_phrase_hash VARCHAR(64), -- Hash of recovery phrase
    recovery_setup_at TIMESTAMP WITH TIME ZONE,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT valid_origin_id CHECK (origin_id ~ '^ORG-[A-Z]{2}-[0-9]{4}-[0-9]+$'),
    CONSTRAINT valid_email CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

-- Index for origin_id lookups (fast emergency access)
CREATE INDEX idx_users_origin_id ON users(origin_id);
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_created ON users(created_at DESC);

-- ============================================
-- FAMILY RELATIONSHIPS TABLE
-- ============================================
CREATE TABLE family_links (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Relationship
    owner_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    member_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Relationship type
    relationship VARCHAR(20) NOT NULL CHECK (
        relationship IN ('parent', 'child', 'spouse', 'guardian', 'sibling', 'other')
    ),
    relationship_label VARCHAR(50), -- Custom label like "primary parent"
    
    -- Permissions (JSONB for flexibility)
    permissions JSONB NOT NULL DEFAULT '{
        "view": true,
        "edit": false,
        "share": false,
        "emergency": true,
        "export": false,
        "delete": false
    }'::jsonb,
    
    -- Delegation metadata
    delegation_signature TEXT, -- Cryptographic proof of delegation
    expires_at TIMESTAMP WITH TIME ZONE,
    
    -- Status
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'pending', 'revoked', 'expired')),
    
    -- Dual-control for sensitive actions
    dual_control_required BOOLEAN DEFAULT FALSE,
    dual_control_approved_by UUID[], -- Array of approver IDs
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    revoked_at TIMESTAMP WITH TIME ZONE,
    revoked_by UUID REFERENCES users(id),
    
    -- Prevent duplicate relationships
    CONSTRAINT unique_family_relationship UNIQUE (owner_user_id, member_user_id, relationship)
);

CREATE INDEX idx_family_owner ON family_links(owner_user_id);
CREATE INDEX idx_family_member ON family_links(member_user_id);
CREATE INDEX idx_family_status ON family_links(status);

-- ============================================
-- MEDICAL RECORDS TABLE (Encrypted Events)
-- ============================================
CREATE TABLE medical_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Ownership
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Record type
    record_type VARCHAR(30) NOT NULL CHECK (
        record_type IN (
            'diagnosis', 'prescription', 'lab_result', 'vaccination', 
            'visit', 'procedure', 'allergy', 'condition', 'note',
            'imaging', 'surgery', 'birth', 'correction', 'dispute'
        )
    ),
    
    -- Encrypted content
    encrypted_data TEXT NOT NULL, -- AES-256-GCM encrypted record data
    encrypted_key TEXT NOT NULL, -- Record key encrypted with user's public key
    data_hash VARCHAR(64) NOT NULL, -- SHA-256 of decrypted content for integrity
    
    -- Ledger chain (immutability)
    sequence_number BIGINT NOT NULL,
    previous_hash VARCHAR(64),
    integrity_hash VARCHAR(64) NOT NULL, -- Chain hash
    
    -- Source attribution
    source_id UUID, -- Can be hospital, doctor, or user
    source_type VARCHAR(20) CHECK (source_type IN ('hospital', 'clinic', 'doctor', 'lab', 'patient', 'system')),
    source_signature TEXT, -- Hospital/doctor digital signature
    
    -- Status (for corrections/disputes)
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'superseded', 'disputed', 'corrected')),
    
    -- Correction/dispute metadata
    supersedes_id UUID REFERENCES medical_records(id),
    superseded_by_id UUID REFERENCES medical_records(id),
    dispute_reason TEXT,
    dispute_status VARCHAR(20) CHECK (dispute_status IN ('open', 'investigating', 'resolved')),
    
    -- Verification
    trust_score INT, -- Source trust score at time of entry
    verification_status VARCHAR(20) DEFAULT 'pending' CHECK (
        verification_status IN ('pending', 'verified', 'failed', 'disputed')
    ),
    
    -- Temporal data
    record_date DATE NOT NULL, -- When the medical event occurred
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Ensure sequence is unique per user
    CONSTRAINT unique_user_sequence UNIQUE (user_id, sequence_number)
);

-- Indexes for medical records
CREATE INDEX idx_records_user ON medical_records(user_id);
CREATE INDEX idx_records_user_date ON medical_records(user_id, record_date DESC);
CREATE INDEX idx_records_type ON medical_records(record_type);
CREATE INDEX idx_records_status ON medical_records(status);
CREATE INDEX idx_records_source ON medical_records(source_id);
CREATE INDEX idx_records_integrity ON medical_records(integrity_hash);
CREATE INDEX idx_records_sequence ON medical_records(user_id, sequence_number);

-- ============================================
-- SOURCES TABLE (Hospital/Doctor Trust Registry)
-- ============================================
CREATE TABLE sources (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Source identification
    source_type VARCHAR(20) NOT NULL CHECK (source_type IN ('hospital', 'clinic', 'doctor', 'lab', 'pharmacy')),
    source_code VARCHAR(50) UNIQUE NOT NULL, -- e.g., "HSP-KE-001"
    
    -- Identity (for hospitals)
    identity_id UUID REFERENCES users(id), -- If source is also an ORIGIN user
    
    -- Basic info
    name VARCHAR(255) NOT NULL,
    name_local VARCHAR(255), -- Local language name
    description TEXT,
    
    -- Location
    country_code VARCHAR(3) NOT NULL,
    region VARCHAR(100),
    city VARCHAR(100),
    address TEXT,
    
    -- Credentials
    license_number VARCHAR(100),
    license_expiry DATE,
    accreditation TEXT[], -- Array of accreditations
    specialties TEXT[], -- Array of specialties
    
    -- Contact
    phone VARCHAR(20),
    email VARCHAR(255),
    website VARCHAR(255),
    
    -- Cryptographic
    public_key TEXT, -- For verifying signatures
    api_key_hash VARCHAR(64), -- For API authentication
    
    -- Trust metrics
    trust_score INT DEFAULT 50 CHECK (trust_score >= 0 AND trust_score <= 100),
    base_trust_score INT DEFAULT 50,
    verification_status VARCHAR(20) DEFAULT 'pending' CHECK (
        verification_status IN ('pending', 'verified', 'suspended', 'revoked')
    ),
    verified_at TIMESTAMP WITH TIME ZONE,
    verified_by UUID REFERENCES users(id),
    
    -- Performance metrics
    total_entries INT DEFAULT 0,
    disputed_entries INT DEFAULT 0,
    corrected_entries INT DEFAULT 0,
    patient_confirmations INT DEFAULT 0,
    patient_disputes INT DEFAULT 0,
    
    -- Status
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_entry_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_sources_code ON sources(source_code);
CREATE INDEX idx_sources_country ON sources(country_code);
CREATE INDEX idx_sources_trust ON sources(trust_score DESC);
CREATE INDEX idx_sources_verification ON sources(verification_status);

-- Doctors linked to sources
CREATE TABLE source_doctors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_id UUID NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
    
    -- Doctor identity
    doctor_code VARCHAR(50) UNIQUE NOT NULL, -- e.g., "DOC-KE-001"
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    
    -- Credentials
    license_number VARCHAR(100) NOT NULL,
    license_country VARCHAR(3),
    specialty VARCHAR(100),
    
    -- Cryptographic
    public_key TEXT,
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_doctors_source ON source_doctors(source_id);
CREATE INDEX idx_doctors_license ON source_doctors(license_number);

-- ============================================
-- ACCESS LOGS TABLE (Immutable Audit)
-- ============================================
CREATE TABLE access_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Who accessed
    viewer_user_id UUID REFERENCES users(id),
    viewer_type VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (
        viewer_type IN ('user', 'family_member', 'doctor', 'hospital', 'system', 'emergency')
    ),
    
    -- What was accessed
    target_user_id UUID NOT NULL REFERENCES users(id),
    target_record_id UUID REFERENCES medical_records(id),
    
    -- Access details
    action VARCHAR(30) NOT NULL CHECK (
        action IN (
            'view_record', 'view_timeline', 'download', 'share', 'edit', 
            'create', 'delete', 'export', 'emergency_access', 'correction',
            'dispute', 'delegate', 'revoke', 'login', 'logout'
        )
    ),
    
    -- Context
    access_method VARCHAR(20) CHECK (access_method IN ('app', 'web', 'api', 'emergency_card', 'shared_link')),
    delegation_id UUID, -- If accessed via family delegation
    
    -- Security context
    ip_address INET,
    user_agent TEXT,
    device_id VARCHAR(100),
    geolocation JSONB, -- { lat, lng, accuracy }
    
    -- Chain of custody
    previous_log_hash VARCHAR(64),
    integrity_hash VARCHAR(64) NOT NULL,
    
    -- Data accessed summary (for reports)
    accessed_data_summary JSONB, -- { record_types: [], count: N }
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Expiry (GDPR - logs kept for 7 years)
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT (CURRENT_TIMESTAMP + INTERVAL '7 years')
);

-- Indexes for access logs
CREATE INDEX idx_logs_viewer ON access_logs(viewer_user_id);
CREATE INDEX idx_logs_target ON access_logs(target_user_id);
CREATE INDEX idx_logs_action ON access_logs(action);
CREATE INDEX idx_logs_created ON access_logs(created_at DESC);
CREATE INDEX idx_logs_integrity ON access_logs(integrity_hash);

-- ============================================
-- SHARED ACCESS TABLE (Temporary Permissions)
-- ============================================
CREATE TABLE shared_access (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Grantor and recipient
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    granted_to_type VARCHAR(20) NOT NULL CHECK (granted_to_type IN ('user', 'doctor', 'hospital', 'emergency_contact')),
    granted_to_id UUID, -- User ID if registered
    granted_to_email VARCHAR(255), -- For unregistered recipients
    
    -- Access level
    access_level VARCHAR(20) NOT NULL CHECK (
        access_level IN ('emergency_only', 'view_summary', 'view_full', 'view_and_download')
    ),
    
    -- Scope
    allowed_record_types TEXT[], -- NULL = all types
    excluded_record_types TEXT[], -- Mental health, etc.
    
    -- Time bounds
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE,
    
    -- Status
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'expired', 'revoked', 'used')),
    revoked_at TIMESTAMP WITH TIME ZONE,
    revoked_by UUID REFERENCES users(id),
    
    -- Access tracking
    last_accessed_at TIMESTAMP WITH TIME ZONE,
    access_count INT DEFAULT 0,
    
    -- Security
    access_token_hash VARCHAR(64) UNIQUE, -- For link-based sharing
    pin_hash VARCHAR(64), -- Optional extra protection
    
    -- Metadata
    purpose TEXT, -- Why was this shared
    created_via VARCHAR(20) CHECK (created_via IN ('app', 'emergency_card', 'api', 'hospital_request'))
);

CREATE INDEX idx_shared_user ON shared_access(user_id);
CREATE INDEX idx_shared_granted ON shared_access(granted_to_id);
CREATE INDEX idx_shared_token ON shared_access(access_token_hash);
CREATE INDEX idx_shared_expires ON shared_access(expires_at);
CREATE INDEX idx_shared_status ON shared_access(status);

-- ============================================
-- DOCUMENTS TABLE (Encrypted File Storage)
-- ============================================
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Ownership
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- File info
    file_name VARCHAR(255) NOT NULL,
    file_size BIGINT NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    
    -- Storage
    storage_provider VARCHAR(20) DEFAULT 's3' CHECK (storage_provider IN ('s3', 'gcs', 'azure', 'local')),
    storage_path VARCHAR(500) NOT NULL, -- Encrypted file location
    storage_bucket VARCHAR(100),
    
    -- Encryption
    encrypted_key TEXT NOT NULL, -- File encryption key (encrypted with user key)
    file_hash VARCHAR(64) NOT NULL, -- SHA-256 of encrypted file
    
    -- Metadata
    document_type VARCHAR(30) CHECK (
        document_type IN (
            'lab_report', 'prescription', 'imaging', 'discharge_summary',
            'referral', 'insurance', 'id_document', 'other'
        )
    ),
    description TEXT,
    
    -- OCR extracted text (encrypted)
    ocr_text_encrypted TEXT,
    ocr_confidence DECIMAL(3,2), -- 0.00 - 1.00
    
    -- Source
    source VARCHAR(20) DEFAULT 'upload' CHECK (source IN ('upload', 'hospital', 'ocr_extract')),
    linked_record_id UUID REFERENCES medical_records(id),
    
    -- Status
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'processing', 'error', 'deleted')),
    
    -- Timestamps
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    processed_at TIMESTAMP WITH TIME ZONE,
    
    -- Retention
    retention_until DATE -- GDPR deletion date
);

CREATE INDEX idx_documents_user ON documents(user_id);
CREATE INDEX idx_documents_type ON documents(document_type);
CREATE INDEX idx_documents_status ON documents(status);
CREATE INDEX idx_documents_record ON documents(linked_record_id);

-- ============================================
-- SUBSCRIPTIONS TABLE
-- ============================================
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Plan
    tier VARCHAR(20) NOT NULL CHECK (tier IN ('individual', 'family')),
    billing_cycle VARCHAR(20) DEFAULT 'monthly' CHECK (billing_cycle IN ('monthly', 'annual')),
    
    -- Payment
    payment_provider VARCHAR(20) CHECK (payment_provider IN ('stripe', 'mpesa', 'paypal')),
    provider_customer_id VARCHAR(100),
    provider_subscription_id VARCHAR(100),
    
    -- Status
    status VARCHAR(20) DEFAULT 'active' CHECK (
        status IN ('active', 'trialing', 'past_due', 'cancelled', 'paused')
    ),
    
    -- Dates
    current_period_start TIMESTAMP WITH TIME ZONE,
    current_period_end TIMESTAMP WITH TIME ZONE,
    trial_ends_at TIMESTAMP WITH TIME ZONE,
    cancelled_at TIMESTAMP WITH TIME ZONE,
    
    -- Usage limits
    storage_used_bytes BIGINT DEFAULT 0,
    storage_limit_bytes BIGINT DEFAULT 1073741824, -- 1GB for individual
    members_count INT DEFAULT 1,
    members_limit INT DEFAULT 1,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_subscriptions_user ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_status ON subscriptions(status);

-- ============================================
-- FUNCTIONS & TRIGGERS
-- ============================================

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply to all tables with updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_family_links_updated_at BEFORE UPDATE ON family_links
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sources_updated_at BEFORE UPDATE ON sources
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON subscriptions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- VIEWS
-- ============================================

-- User health summary view
CREATE VIEW user_health_summary AS
SELECT 
    u.id,
    u.origin_id,
    u.first_name,
    u.last_name,
    u.blood_group,
    COUNT(DISTINCT mr.id) FILTER (WHERE mr.status = 'active') as total_records,
    COUNT(DISTINCT d.id) FILTER (WHERE d.status = 'active') as total_documents,
    MAX(mr.record_date) as last_record_date,
    (SELECT array_agg(DISTINCT mr2.record_type) 
     FROM medical_records mr2 
     WHERE mr2.user_id = u.id AND mr2.status = 'active'
     LIMIT 5) as recent_record_types
FROM users u
LEFT JOIN medical_records mr ON u.id = mr.user_id
LEFT JOIN documents d ON u.id = d.user_id
GROUP BY u.id, u.origin_id, u.first_name, u.last_name, u.blood_group;

-- Family access permissions view
CREATE VIEW family_access_permissions AS
SELECT 
    fl.id,
    fl.owner_user_id,
    fl.member_user_id,
    u1.origin_id as owner_origin_id,
    u2.origin_id as member_origin_id,
    u1.first_name || ' ' || u1.last_name as owner_name,
    u2.first_name || ' ' || u2.last_name as member_name,
    fl.relationship,
    fl.permissions,
    fl.status,
    fl.expires_at
FROM family_links fl
JOIN users u1 ON fl.owner_user_id = u1.id
JOIN users u2 ON fl.member_user_id = u2.id;

-- ============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================

-- Enable RLS on sensitive tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE access_logs ENABLE ROW LEVEL SECURITY;

-- Note: Application-level policies are implemented in code
-- These are defense-in-depth for direct DB access

-- Users can only see their own data
CREATE POLICY user_own_data ON users
    FOR SELECT
    USING (id = current_setting('app.current_user_id')::UUID);

-- Records only visible to owner and authorized family
CREATE POLICY record_owner_access ON medical_records
    FOR ALL
    USING (
        user_id = current_setting('app.current_user_id')::UUID
        OR EXISTS (
            SELECT 1 FROM family_links fl
            WHERE fl.owner_user_id = medical_records.user_id
            AND fl.member_user_id = current_setting('app.current_user_id')::UUID
            AND fl.status = 'active'
            AND (fl.permissions->>'view')::BOOLEAN = TRUE
        )
    );

COMMENT ON TABLE users IS 'ORIGIN identity and cryptographic keys. Private keys encrypted - server cannot decrypt.';
COMMENT ON TABLE medical_records IS 'Encrypted medical events. Chain-hashed for immutability. Server never sees plaintext.';
COMMENT ON TABLE access_logs IS 'Immutable audit trail of all data access. Chain-hashed. 7-year retention.';

-- ============================================
-- VERIFICATION SYSTEM TABLES
-- ============================================

-- Verification requests from patients to sources
CREATE TABLE verification_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    record_id UUID NOT NULL REFERENCES medical_records(id),
    user_id UUID NOT NULL REFERENCES users(id),
    source_id UUID REFERENCES sources(id),
    
    request_type VARCHAR(30) NOT NULL DEFAULT 'patient_request',
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'rejected', 'expired')),
    
    requested_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE,
    
    response_data JSONB,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_verification_requests_user ON verification_requests(user_id);
CREATE INDEX idx_verification_requests_status ON verification_requests(status);

-- ============================================
-- RECOVERY SYSTEM TABLES
-- ============================================

-- Recovery configuration per user
CREATE TABLE recovery_config (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Recovery methods enabled
    recovery_phrase_hash VARCHAR(64),
    family_recovery_user_id UUID REFERENCES users(id),
    biometric_enabled BOOLEAN DEFAULT FALSE,
    hospital_recovery_id UUID REFERENCES sources(id),
    recovery_questions JSONB,
    
    -- Security tracking
    last_recovery_at TIMESTAMP WITH TIME ZONE,
    recovery_attempts INT DEFAULT 0,
    max_attempts INT DEFAULT 5,
    
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'locked', 'disabled')),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_recovery_config_user ON recovery_config(user_id);
CREATE INDEX idx_recovery_config_family ON recovery_config(family_recovery_user_id);

-- Recovery sessions (temporary access after recovery)
CREATE TABLE recovery_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id),
    recovery_method VARCHAR(30) NOT NULL, -- 'phrase', 'family', 'hospital', 'biometric'
    
    initiated_by UUID REFERENCES users(id), -- For family recovery
    source_id UUID REFERENCES sources(id), -- For hospital recovery
    
    session_token VARCHAR(128) UNIQUE NOT NULL,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'completed', 'expired', 'revoked')),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    completed_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_recovery_sessions_token ON recovery_sessions(session_token);
CREATE INDEX idx_recovery_sessions_user ON recovery_sessions(user_id);

-- Recovery requests (awaiting approval)
CREATE TABLE recovery_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id),
    requester_user_id UUID REFERENCES users(id),
    source_id UUID REFERENCES sources(id),
    
    request_type VARCHAR(30) NOT NULL, -- 'family_recovery', 'identity_recovery'
    recovery_method VARCHAR(30) NOT NULL,
    
    proof_data JSONB,
    verification_data JSONB,
    
    status VARCHAR(20) DEFAULT 'pending_approval' CHECK (status IN ('pending_approval', 'pending_verification', 'approved', 'rejected', 'completed', 'expired')),
    request_token VARCHAR(128) UNIQUE NOT NULL,
    
    requested_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    approved_at TIMESTAMP WITH TIME ZONE,
    approved_by UUID REFERENCES users(id),
    completed_at TIMESTAMP WITH TIME ZONE,
    verified_by_doctor_id UUID,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_recovery_requests_token ON recovery_requests(request_token);
CREATE INDEX idx_recovery_requests_user ON recovery_requests(user_id);

-- Recovery attempt logging
CREATE TABLE recovery_attempts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id),
    recovery_method VARCHAR(30) NOT NULL,
    attempt_status VARCHAR(20) NOT NULL, -- 'initiated', 'failed', 'success'
    failure_reason VARCHAR(100),
    attempted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    ip_address INET
);

CREATE INDEX idx_recovery_attempts_user ON recovery_attempts(user_id);
CREATE INDEX idx_recovery_attempts_time ON recovery_attempts(attempted_at);

-- ============================================
-- HABIT ENGINE TABLES
-- ============================================

-- Medications and reminders
CREATE TABLE medications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    name VARCHAR(255) NOT NULL,
    dosage VARCHAR(100),
    frequency VARCHAR(50), -- 'daily', 'twice_daily', 'weekly', etc
    times JSONB, -- Array of times: ["08:00", "20:00"]
    
    start_date DATE,
    end_date DATE,
    prescribed_by VARCHAR(255),
    purpose TEXT,
    side_effects JSONB,
    
    reminders_enabled BOOLEAN DEFAULT TRUE,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed', 'stopped')),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_medications_user ON medications(user_id);
CREATE INDEX idx_medications_status ON medications(status);

-- Medication adherence tracking
CREATE TABLE medication_adherence (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    medication_id UUID NOT NULL REFERENCES medications(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id),
    
    date DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'taken', 'missed', 'skipped')),
    log_id UUID,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(medication_id, user_id, date)
);

CREATE INDEX idx_adherence_user_date ON medication_adherence(user_id, date);
CREATE INDEX idx_adherence_status ON medication_adherence(status);

-- Medication logs (when actually taken)
CREATE TABLE medication_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    medication_id UUID NOT NULL REFERENCES medications(id),
    user_id UUID NOT NULL REFERENCES users(id),
    
    taken_at TIMESTAMP WITH TIME ZONE NOT NULL,
    notes TEXT,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_medication_logs_user ON medication_logs(user_id);
CREATE INDEX idx_medication_logs_time ON medication_logs(taken_at);

-- Health snapshots (quarterly/annual updates)
CREATE TABLE health_snapshots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    snapshot_type VARCHAR(30) NOT NULL DEFAULT 'quarterly', -- 'quarterly', 'annual', 'manual'
    sections JSONB, -- ['vitals', 'medications', 'conditions']
    
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'skipped')),
    due_date DATE,
    completed_at TIMESTAMP WITH TIME ZONE,
    
    data JSONB, -- Snapshot data
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_snapshots_user ON health_snapshots(user_id);
CREATE INDEX idx_snapshots_status ON health_snapshots(status);

COMMENT ON TABLE recovery_config IS 'Multi-path recovery configuration for each user. Never stores plaintext recovery phrase.';
COMMENT ON TABLE medications IS 'User medications and reminder schedule. Drives daily engagement.';
COMMENT ON TABLE health_snapshots IS 'Prompts for periodic health updates. Keeps data fresh and users engaged.';
