CREATE TABLE IF NOT EXISTS device_models (
    id TEXT PRIMARY KEY,
    brand TEXT NOT NULL,
    series TEXT NOT NULL,
    model_name TEXT NOT NULL,
    device_type TEXT NOT NULL,       -- laptop | desktop | workstation | aio
    segment TEXT NOT NULL,           -- business | ultrabook | gaming | creator | consumer | server
    release_year INTEGER NOT NULL,
    cpu_options TEXT NOT NULL,
    ram_type TEXT NOT NULL,
    ram_slots TEXT NOT NULL,
    max_ram_gb INTEGER NOT NULL,
    upgradeable_ram INTEGER NOT NULL, -- 1 yes, 0 soldered
    storage_slots TEXT NOT NULL,
    gpu_options TEXT NOT NULL,
    display_panel TEXT NOT NULL,
    battery_wh TEXT NOT NULL,
    charger_spec TEXT NOT NULL,
    ports_summary TEXT NOT NULL,
    bios_key TEXT NOT NULL,
    boot_key TEXT NOT NULL,
    disassembly_difficulty TEXT NOT NULL, -- easy | medium | hard | very_hard
    common_issues_json TEXT NOT NULL,
    service_notes TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_models_brand ON device_models(brand);
CREATE INDEX IF NOT EXISTS idx_models_type ON device_models(device_type);
