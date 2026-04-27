-- ============================================
-- CLINICAL EVENT CHAIN SYSTEM (CORE OF ORIGIN)
-- Temporal reasoning graph for medical decisions
-- ============================================

-- ============================================
-- CLINICAL CASES (Illness Episodes)
-- ============================================
-- A case represents one illness episode with linked events over time
CREATE TABLE clinical_cases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    origin_id VARCHAR(32) NOT NULL REFERENCES users(origin_id),
    
    -- Case Identity
    title VARCHAR(255) NOT NULL, -- e.g., "Febrile illness April 2026"
    case_type VARCHAR(50) DEFAULT 'general', -- 'general', 'chronic', 'emergency', 'follow_up'
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'resolved', 'chronic', 'referred')),
    
    -- Timeline
    start_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    end_date TIMESTAMP WITH TIME ZONE, -- NULL until resolved
    
    -- Summary (auto-generated from event chain)
    final_diagnosis TEXT,
    outcome TEXT,
    
    -- Chain integrity
    event_count INT DEFAULT 0,
    last_event_at TIMESTAMP WITH TIME ZONE,
    
    -- Access control
    primary_doctor_id UUID,
    authorized_sources UUID[], -- Array of source IDs that can add events
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_clinical_cases_user ON clinical_cases(user_id);
CREATE INDEX idx_clinical_cases_origin ON clinical_cases(origin_id);
CREATE INDEX idx_clinical_cases_status ON clinical_cases(status);
CREATE INDEX idx_clinical_cases_active ON clinical_cases(user_id, status) WHERE status = 'active';

-- ============================================
-- CLINICAL EVENTS (HEART OF ORIGIN)
-- Immutable medical reasoning chain
-- ============================================
-- Every medical update is an event, not a record update
-- Nothing is overwritten - only appended with reasoning
CREATE TABLE clinical_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID NOT NULL REFERENCES clinical_cases(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Event Classification
    event_type VARCHAR(30) NOT NULL CHECK (event_type IN (
        'observation',      -- Initial symptom/presentation
        'hypothesis',       -- Suspected diagnosis
        'test_ordered',     -- Lab/imaging requested
        'result',           -- Test/imaging result
        'revision',         -- Diagnosis updated
        'diagnosis',        -- Final/confirmed diagnosis
        'treatment',        -- Treatment plan/medication
        'referral',         -- Sent to specialist
        'follow_up',        -- Scheduled follow-up
        'note'              -- General clinical note
    )),
    
    -- Clinical Content
    clinical_note TEXT NOT NULL, -- What was observed/decided
    reasoning TEXT, -- WHY this decision was made (critical for trust)
    
    -- Status Evolution
    status_change VARCHAR(20) CHECK (status_change IN (
        'suspected',    -- Under investigation
        'confirmed',    -- Verified
        'ruled_out',    -- Disproven
        'updated',      -- Changed from previous
        'pending',      -- Awaiting results
        'completed',    -- Case/treatment finished
        'active'        -- Ongoing
    )),
    
    -- Temporal Reasoning Chain
    parent_event_id UUID REFERENCES clinical_events(id), -- Links to what triggered this
    event_sequence INT NOT NULL, -- Order in the case timeline
    event_time TIMESTAMP WITH TIME ZONE NOT NULL, -- When clinically relevant (may be past)
    
    -- Source & Verification (TRUST LAYER)
    created_by_type VARCHAR(20) NOT NULL CHECK (created_by_type IN (
        'doctor', 'patient', 'lab', 'hospital', 'system', 'nurse', 'specialist'
    )),
    source_id UUID REFERENCES sources(id), -- Hospital/Lab that created this
    verified BOOLEAN DEFAULT FALSE,
    verified_at TIMESTAMP WITH TIME ZONE,
    verified_by UUID REFERENCES users(id), -- Doctor/lab tech who verified
    
    -- Evidence linking
    evidence_id UUID, -- Links to evidence table (lab results, scans)
    
    -- Cryptographic Integrity
    event_hash VARCHAR(64) NOT NULL, -- SHA-256 of content + previous hash
    signature TEXT, -- Digital signature from source
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT valid_event_sequence CHECK (event_sequence > 0)
);

CREATE INDEX idx_clinical_events_case ON clinical_events(case_id);
CREATE INDEX idx_clinical_events_user ON clinical_events(user_id);
CREATE INDEX idx_clinical_events_type ON clinical_events(event_type);
CREATE INDEX idx_clinical_events_sequence ON clinical_events(case_id, event_sequence);
CREATE INDEX idx_clinical_events_time ON clinical_events(event_time);
CREATE INDEX idx_clinical_events_parent ON clinical_events(parent_event_id);
CREATE INDEX idx_clinical_events_verified ON clinical_events(verified) WHERE verified = TRUE;

-- ============================================
-- EVIDENCE (Labs, Scans, Reports)
-- ============================================
-- Medical evidence attached to events
CREATE TABLE evidence (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES clinical_events(id) ON DELETE CASCADE,
    case_id UUID NOT NULL REFERENCES clinical_cases(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Evidence Classification
    evidence_type VARCHAR(30) NOT NULL CHECK (evidence_type IN (
        'lab_result',       -- Blood tests, cultures
        'imaging',          -- X-ray, CT, MRI, ultrasound
        'prescription',     -- Medication orders
        'vital_signs',      -- BP, heart rate, temp
        'pathology',        -- Biopsy results
        'clinical_note',    -- Doctor's written assessment
        'patient_report',   -- Patient-reported symptoms
        'external_report'   -- Referral/consultation notes
    )),
    
    -- Content
    title VARCHAR(255) NOT NULL, -- e.g., "Blood Culture Result"
    description TEXT,
    file_url TEXT, -- Encrypted blob storage URL
    file_hash VARCHAR(64), -- Integrity check
    
    -- Structured Data (FHIR-compatible JSON)
    extracted_data JSONB, -- Parsed lab values, measurements
    fhir_resource JSONB, -- Full FHIR resource if available
    
    -- Source & Verification
    source_id UUID REFERENCES sources(id),
    source_type VARCHAR(20), -- 'hospital_lab', 'external_lab', 'imaging_center'
    performed_at TIMESTAMP WITH TIME ZONE, -- When test was done
    reported_at TIMESTAMP WITH TIME ZONE, -- When result was available
    
    -- Normal/Reference Ranges
    normal_range JSONB, -- { "min": 4.5, "max": 11.0, "unit": "x10^9/L" }
    is_abnormal BOOLEAN,
    
    -- Verification
    verified BOOLEAN DEFAULT FALSE,
    verified_by UUID REFERENCES users(id),
    verified_at TIMESTAMP WITH TIME ZONE,
    
    -- Chain integrity
    evidence_hash VARCHAR(64) NOT NULL,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_evidence_event ON evidence(event_id);
CREATE INDEX idx_evidence_case ON evidence(case_id);
CREATE INDEX idx_evidence_user ON evidence(user_id);
CREATE INDEX idx_evidence_type ON evidence(evidence_type);
CREATE INDEX idx_evidence_source ON evidence(source_id);
CREATE INDEX idx_evidence_verified ON evidence(verified, verified_at);

-- ============================================
-- SOURCES (Trust Registry)
-- ============================================
-- Hospitals, labs, clinics that create verified data
CREATE TABLE sources (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Identity
    name VARCHAR(255) NOT NULL, -- e.g., "Nairobi Hospital"
    display_name VARCHAR(255),
    type VARCHAR(30) NOT NULL CHECK (type IN (
        'hospital', 'clinic', 'lab', 'pharmacy', 'imaging_center', 
        'specialist_center', 'government', 'insurance'
    )),
    
    -- Location
    country VARCHAR(3),
    city VARCHAR(100),
    address TEXT,
    
    -- Contact
    phone VARCHAR(20),
    email VARCHAR(255),
    website VARCHAR(255),
    
    -- Trust & Verification
    trust_level INT DEFAULT 1 CHECK (trust_level BETWEEN 1 AND 5), -- 5 = highest
    verified BOOLEAN DEFAULT FALSE,
    verified_at TIMESTAMP WITH TIME ZONE,
    verified_by VARCHAR(100), -- e.g., "Kenya Medical Board"
    
    -- Cryptographic Identity
    public_key TEXT, -- For signing events
    digital_signature TEXT,
    
    -- API Integration
    api_endpoint TEXT,
    api_key_hash VARCHAR(64),
    
    -- Status
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'revoked')),
    
    -- Metadata
    license_number VARCHAR(100),
    accreditation_body VARCHAR(100),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_sources_type ON sources(type);
CREATE INDEX idx_sources_trust ON sources(trust_level, verified);
CREATE INDEX idx_sources_country ON sources(country);

-- ============================================
-- ACCESS LOGS (Legal Safety Layer)
-- ============================================
-- Every view, export, share is logged immutably
CREATE TABLE access_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Who accessed
    patient_id UUID NOT NULL REFERENCES users(id),
    accessed_by UUID, -- User ID of accessor (NULL for system)
    accessor_type VARCHAR(20) NOT NULL CHECK (accessor_type IN (
        'patient', 'doctor', 'hospital', 'family', 'insurance', 'system', 'admin'
    )),
    
    -- What was accessed
    action VARCHAR(30) NOT NULL CHECK (action IN (
        'view', 'export', 'share', 'download', 'print', 'edit', 'delete', 'verify'
    )),
    resource_type VARCHAR(30) NOT NULL CHECK (resource_type IN (
        'case', 'event', 'evidence', 'profile', 'summary', 'emergency_card'
    )),
    resource_id UUID, -- ID of case/event accessed
    
    -- Context
    case_id UUID REFERENCES clinical_cases(id),
    event_id UUID REFERENCES clinical_events(id),
    
    -- Device/Network
    ip_address INET,
    user_agent TEXT,
    device_info JSONB, -- { "os": "iOS", "browser": "Safari", "app_version": "2.1.0" }
    
    -- Consent/Authorization
    consent_type VARCHAR(20), -- 'self', 'emergency', 'shared_link', 'family'
    consent_expires_at TIMESTAMP WITH TIME ZONE,
    
    -- Chain integrity
    log_hash VARCHAR(64) NOT NULL, -- Links to previous log entry
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_access_logs_patient ON access_logs(patient_id);
CREATE INDEX idx_access_logs_accessor ON access_logs(accessed_by);
CREATE INDEX idx_access_logs_action ON access_logs(action);
CREATE INDEX idx_access_logs_time ON access_logs(created_at);
CREATE INDEX idx_access_logs_resource ON access_logs(resource_type, resource_id);

-- ============================================
-- CASE SHARES (Temporary Doctor Access)
-- ============================================
-- Patients share cases with doctors/hospitals temporarily
CREATE TABLE case_shares (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID NOT NULL REFERENCES clinical_cases(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Shared with
    shared_with_type VARCHAR(20) NOT NULL CHECK (shared_with_type IN ('doctor', 'hospital', 'clinic')),
    shared_with_id UUID, -- Source ID or user ID
    shared_with_email VARCHAR(255), -- For unregistered doctors
    
    -- Access control
    access_token VARCHAR(128) UNIQUE NOT NULL,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'expired', 'revoked')),
    
    -- Scope
    permissions JSONB DEFAULT '{"view": true, "add_events": false}'::JSONB,
    -- Can include: view, add_events, add_evidence, export
    
    -- Time limits
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    accessed_at TIMESTAMP WITH TIME ZONE,
    revoked_at TIMESTAMP WITH TIME ZONE,
    
    -- Usage
    access_count INT DEFAULT 0,
    last_accessed_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_case_shares_case ON case_shares(case_id);
CREATE INDEX idx_case_shares_patient ON case_shares(patient_id);
CREATE INDEX idx_case_shares_token ON case_shares(access_token);
CREATE INDEX idx_case_shares_status ON case_shares(status);

-- ============================================
-- TRUST SCORES (Computed Data Quality)
-- ============================================
-- Per-record trust scoring for doctor UI
CREATE TABLE trust_scores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID UNIQUE NOT NULL REFERENCES clinical_events(id) ON DELETE CASCADE,
    
    -- Scoring components (0-100)
    source_verified_score INT CHECK (source_verified_score BETWEEN 0 AND 100),
    chain_integrity_score INT CHECK (chain_integrity_score BETWEEN 0 AND 100),
    recency_score INT CHECK (recency_score BETWEEN 0 AND 100),
    evidence_attached_score INT CHECK (evidence_attached_score BETWEEN 0 AND 100),
    
    -- Overall
    overall_score INT CHECK (overall_score BETWEEN 0 AND 100),
    
    -- Classification
    trust_level VARCHAR(20) GENERATED ALWAYS AS (
        CASE 
            WHEN overall_score >= 90 THEN 'verified'
            WHEN overall_score >= 70 THEN 'trusted'
            WHEN overall_score >= 40 THEN 'needs_review'
            ELSE 'unverified'
        END
    ) STORED,
    
    -- Computed at
    computed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Factors that affected score
    factors JSONB -- ["source_not_verified", "old_data", "no_evidence"]
);

CREATE INDEX idx_trust_scores_event ON trust_scores(event_id);
CREATE INDEX idx_trust_scores_level ON trust_scores(trust_level);
CREATE INDEX idx_trust_scores_overall ON trust_scores(overall_score);

-- ============================================
-- FUNCTIONS & TRIGGERS
-- ============================================

-- Auto-update case event count and last_event_at
CREATE OR REPLACE FUNCTION update_case_event_stats()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE clinical_cases
    SET 
        event_count = (SELECT COUNT(*) FROM clinical_events WHERE case_id = NEW.case_id),
        last_event_at = NEW.created_at,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.case_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_case_stats
    AFTER INSERT ON clinical_events
    FOR EACH ROW
    EXECUTE FUNCTION update_case_event_stats();

-- Auto-update clinical_cases updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_clinical_cases_updated_at
    BEFORE UPDATE ON clinical_cases
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================

-- Clinical cases: patients see their own, doctors see shared
CREATE POLICY clinical_cases_patient_access ON clinical_cases
    FOR SELECT
    USING (
        user_id = current_setting('app.current_user_id')::UUID
        OR EXISTS (
            SELECT 1 FROM case_shares cs
            WHERE cs.case_id = clinical_cases.id
            AND cs.status = 'active'
            AND cs.expires_at > CURRENT_TIMESTAMP
            AND (
                cs.shared_with_id = current_setting('app.current_user_id')::UUID
                OR cs.shared_with_email = current_setting('app.current_user_email')::TEXT
            )
        )
    );

-- Clinical events: same access as cases
CREATE POLICY clinical_events_patient_access ON clinical_events
    FOR SELECT
    USING (
        user_id = current_setting('app.current_user_id')::UUID
        OR EXISTS (
            SELECT 1 FROM case_shares cs
            WHERE cs.case_id = clinical_events.case_id
            AND cs.status = 'active'
            AND cs.expires_at > CURRENT_TIMESTAMP
        )
    );

-- Evidence: same access as events
CREATE POLICY evidence_patient_access ON evidence
    FOR SELECT
    USING (
        user_id = current_setting('app.current_user_id')::UUID
        OR EXISTS (
            SELECT 1 FROM clinical_events ce
            JOIN case_shares cs ON ce.case_id = cs.case_id
            WHERE ce.id = evidence.event_id
            AND cs.status = 'active'
            AND cs.expires_at > CURRENT_TIMESTAMP
        )
    );

-- ============================================
-- COMMENTS
-- ============================================

COMMENT ON TABLE clinical_cases IS 'Medical illness episodes with linked event chains. Core of ORIGIN temporal reasoning.';
COMMENT ON TABLE clinical_events IS 'Immutable medical reasoning events. Append-only clinical decision timeline.';
COMMENT ON TABLE evidence IS 'Medical evidence (labs, scans, reports) linked to clinical events.';
COMMENT ON TABLE sources IS 'Verified healthcare providers that create trusted medical data.';
COMMENT ON TABLE access_logs IS 'Immutable audit trail. Every data access logged with chain hash.';
COMMENT ON TABLE case_shares IS 'Temporary secure sharing of cases with doctors/hospitals.';
COMMENT ON TABLE trust_scores IS 'Computed trust levels for doctor UI. Shows verification status at a glance.';
