export interface HealthSummary {
  status: string;
  project: string;
  counts: {
    hardware_components: number;
    compatibility_rules: number;
    faults: number;
    beep_codes: number;
    device_models?: number;
  };
}

export interface DeviceModel {
  id: string;
  brand: string;
  series: string;
  model_name: string;
  device_type: 'laptop' | 'desktop' | 'workstation' | 'aio';
  segment: string;
  release_year: number;
  cpu_options: string;
  ram_type: string;
  ram_slots: string;
  max_ram_gb: number;
  upgradeable_ram: boolean;
  storage_slots: string;
  gpu_options: string;
  display_panel: string;
  battery_wh: string;
  charger_spec: string;
  ports_summary: string;
  bios_key: string;
  boot_key: string;
  disassembly_difficulty: 'easy' | 'medium' | 'hard' | 'very_hard';
  common_issues: string[];
  service_notes: string;
  official_catalog_url?: string;
  support_drivers_url?: string;
}

export interface BrandSummary {
  brand: string;
  count: number;
}

export interface HardwareComponent {
  id: string;
  category: string;
  name_ar: string;
  name_en: string;
  device_scope: 'desktop' | 'laptop' | 'both';
  image_path: string;
  summary_ar: string;
  specs: Record<string, unknown>;
  key_interfaces: string[];
}

export interface CompatibilityRule {
  id: string;
  rule_en: string;
  rule_ar: string;
  severity: 'critical' | 'high' | 'medium';
}

export interface SamplePart {
  id: string;
  part_type: string;
  name: string;
  vendor: string;
  device_scope: string;
  attributes: Record<string, unknown>;
}

export interface CompatibilityCheckPayload {
  cpu_id?: string | null;
  motherboard_id?: string | null;
  ram_id?: string | null;
  storage_id?: string | null;
  gpu_id?: string | null;
  psu_id?: string | null;
  case_id?: string | null;
  laptop_oem_voltage?: number | null;
  laptop_charger_voltage?: number | null;
  laptop_oem_watts?: number | null;
  laptop_charger_watts?: number | null;
  laptop_panel_pins?: number | null;
  replacement_panel_pins?: number | null;
}

export interface CompatibilityFinding {
  rule_id: string;
  status: 'pass' | 'fail' | 'warn';
  severity: string;
  message_ar: string;
}

export interface CompatibilityCheckResult {
  compatible: boolean;
  recommended_psu_watts: number | null;
  findings: CompatibilityFinding[];
}

export interface OperatingSystemRecord {
  id: string;
  family: string;
  versions: string[];
  requirements: string[];
  recovery_tools: string[];
  driver_sources: string[];
}

export interface BiosSetting {
  id: string;
  setting_name: string;
  purpose_en: string;
  purpose_ar: string;
  severity: string;
}

export interface BootKey {
  id: string;
  vendor: string;
  bios_key: string;
  boot_menu_key: string;
}

export interface SoftwareOverview {
  operating_systems: OperatingSystemRecord[];
  bios_settings: BiosSetting[];
  boot_keys: BootKey[];
  boot_sequence: string[];
}

export interface DiagnosticTool {
  id: string;
  category_en: string;
  category_ar: string;
  tools: string[];
  key_attributes: string[];
}

export interface BeepCode {
  id: string;
  vendor: string;
  pattern: string;
  meaning_en: string;
  meaning_ar: string;
  severity: string;
}

export interface SensorPermission {
  id: string;
  os_family: string;
  privilege_level: 'standard' | 'admin';
  capability_en: string;
  capability_ar: string;
}

export interface FaultRecord {
  id: string;
  symptom_ar: string;
  category: string;
  severity: string;
  probable_causes: string[];
  diagnostic_steps: string[];
}

export interface SafetyWarning {
  id: string;
  hazard_ar: string;
  risk_ar: string;
  mitigation_ar: string;
  severity: string;
}

export interface DiagnosticsOverview {
  tools: DiagnosticTool[];
  beep_codes: BeepCode[];
  sensor_permissions: SensorPermission[];
  faults: FaultRecord[];
  safety_warnings: SafetyWarning[];
}

export interface SymptomMatchResult {
  query: string;
  matches: FaultRecord[];
  safety_note: string;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  if (!res.ok) {
    let msg = `خطأ في الاتصال (${res.status})`;
    try {
      const body = (await res.json()) as { message?: string };
      if (body.message) msg = body.message;
    } catch {
      // keep default error
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

export const api = {
  health: () => request<HealthSummary>('/api/health'),
  listComponents: (scope?: string, q?: string) => {
    const params = new URLSearchParams();
    if (scope && scope !== 'all') params.set('scope', scope);
    if (q?.trim()) params.set('q', q.trim());
    const qs = params.toString();
    return request<HardwareComponent[]>(`/api/hardware/components${qs ? `?${qs}` : ''}`);
  },
  listRules: () => request<CompatibilityRule[]>('/api/hardware/rules'),
  listParts: () => request<SamplePart[]>('/api/hardware/parts'),
  checkCompatibility: (payload: CompatibilityCheckPayload) =>
    request<CompatibilityCheckResult>('/api/hardware/check-compatibility', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  softwareOverview: () => request<SoftwareOverview>('/api/software/overview'),
  diagnosticsOverview: () => request<DiagnosticsOverview>('/api/diagnostics/overview'),
  diagnoseSymptom: (query: string) =>
    request<SymptomMatchResult>('/api/diagnostics/diagnose', {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),
  assistantChat: (message: string) =>
    request<{ reply: string; mode: string; references: string[] }>('/api/assistant/chat', {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
  listBrands: () => request<BrandSummary[]>('/api/hardware/brands'),
  listModels: (filters?: { brand?: string; device_type?: string; q?: string; upgradeable_ram?: boolean }) => {
    const params = new URLSearchParams();
    if (filters?.brand && filters.brand !== 'all') params.set('brand', filters.brand);
    if (filters?.device_type && filters.device_type !== 'all') params.set('device_type', filters.device_type);
    if (filters?.q?.trim()) params.set('q', filters.q.trim());
    if (filters?.upgradeable_ram !== undefined) params.set('upgradeable_ram', String(filters.upgradeable_ram));
    const qs = params.toString();
    return request<DeviceModel[]>(`/api/hardware/models${qs ? `?${qs}` : ''}`);
  },
};
