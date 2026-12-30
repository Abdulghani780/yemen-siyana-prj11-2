CREATE TABLE IF NOT EXISTS hardware_components (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL,
    name_ar TEXT NOT NULL,
    name_en TEXT NOT NULL,
    device_scope TEXT NOT NULL,
    image_path TEXT NOT NULL,
    summary_ar TEXT NOT NULL,
    specs_json TEXT NOT NULL,
    key_interfaces_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS compatibility_rules (
    id TEXT PRIMARY KEY,
    rule_en TEXT NOT NULL,
    rule_ar TEXT NOT NULL,
    severity TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sample_parts (
    id TEXT PRIMARY KEY,
    part_type TEXT NOT NULL,
    name TEXT NOT NULL,
    vendor TEXT NOT NULL,
    device_scope TEXT NOT NULL,
    attributes_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS operating_systems (
    id TEXT PRIMARY KEY,
    family TEXT NOT NULL,
    versions_json TEXT NOT NULL,
    requirements_json TEXT NOT NULL,
    recovery_tools_json TEXT NOT NULL,
    driver_sources_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bios_settings (
    id TEXT PRIMARY KEY,
    setting_name TEXT NOT NULL,
    purpose_en TEXT NOT NULL,
    purpose_ar TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'normal'
);

CREATE TABLE IF NOT EXISTS boot_keys (
    id TEXT PRIMARY KEY,
    vendor TEXT NOT NULL,
    bios_key TEXT NOT NULL,
    boot_menu_key TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS diagnostic_tools (
    id TEXT PRIMARY KEY,
    category_en TEXT NOT NULL,
    category_ar TEXT NOT NULL,
    tools_json TEXT NOT NULL,
    key_attributes_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS beep_codes (
    id TEXT PRIMARY KEY,
    vendor TEXT NOT NULL,
    pattern TEXT NOT NULL,
    meaning_en TEXT NOT NULL,
    meaning_ar TEXT NOT NULL,
    severity TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sensor_permissions (
    id TEXT PRIMARY KEY,
    os_family TEXT NOT NULL,
    privilege_level TEXT NOT NULL,
    capability_en TEXT NOT NULL,
    capability_ar TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS common_faults (
    id TEXT PRIMARY KEY,
    symptom_ar TEXT NOT NULL,
    category TEXT NOT NULL,
    severity TEXT NOT NULL,
    probable_causes_json TEXT NOT NULL,
    diagnostic_steps_json TEXT NOT NULL,
    keywords_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS safety_warnings (
    id TEXT PRIMARY KEY,
    hazard_ar TEXT NOT NULL,
    risk_ar TEXT NOT NULL,
    mitigation_ar TEXT NOT NULL,
    severity TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_hardware_category ON hardware_components(category);
CREATE INDEX IF NOT EXISTS idx_parts_type ON sample_parts(part_type);
CREATE INDEX IF NOT EXISTS idx_beep_vendor ON beep_codes(vendor);
CREATE INDEX IF NOT EXISTS idx_sensor_os ON sensor_permissions(os_family, privilege_level);
