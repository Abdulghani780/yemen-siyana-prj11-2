import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button, Card, Icon, Segmented, Select, Swash } from '../asaas-ui';
import {
  type SimulatorDevice,
  type SimulatorFault,
  SimulatorScene,
} from '../components/SimulatorScene';
import { api, type DeviceModel, type HardwareComponent } from '../lib/api';

const FAULT_NOTES: Record<SimulatorFault, string> = {
  none: 'التشغيل طبيعي: جميع المراوح والمؤشرات تعمل ضمن الحدود الآمنة.',
  overheat: 'عطل FLT-04 (السخونة المفرطة): المراوح بالسرعة القصوى وتوهّج تحذيري على المعالج والتبريد.',
  ram: 'عطل FLT-06 (عطل الذاكرة): وميض تحذيري على منافذ RAM (مثل رمز HP: 3 Long / 2 Short).',
  psu: 'عطل FLT-01 (انقطاع الطاقة / PSU): توقّف المراوح والشاشة والإضاءة — افحص مزود الطاقة أو البطارية.',
};

const SHORT_LABEL: Record<string, string> = {
  cpu: 'المعالج',
  motherboard: 'اللوحة الأم',
  ram: 'الذاكرة RAM',
  storage: 'التخزين',
  gpu: 'كرت الشاشة',
  psu: 'مزود الطاقة',
  cooling: 'التبريد',
  display_keyboard: 'الشاشة',
  battery: 'البطارية',
};

export default function SimulatorPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [device, setDevice] = useState<SimulatorDevice>('desktop');
  const [explode, setExplode] = useState(0.32);
  const [powered, setPowered] = useState(true);
  const [xray, setXray] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [isolatePart, setIsolatePart] = useState(false);
  const [fault, setFault] = useState<SimulatorFault>('none');

  const [components, setComponents] = useState<HardwareComponent[]>([]);
  const [models, setModels] = useState<DeviceModel[]>([]);
  const [selectedId, setSelectedId] = useState<string>('gpu');
  const [selectedModelId, setSelectedModelId] = useState<string>(searchParams.get('model') ?? '');

  useEffect(() => {
    api.listComponents().then(setComponents).catch(() => {});
    api.listModels().then((list) => {
      setModels(list);
      const qModel = searchParams.get('model');
      if (qModel) {
        const found = list.find((m) => m.id === qModel);
        if (found) {
          setSelectedModelId(found.id);
          setDevice(found.device_type === 'laptop' ? 'laptop' : 'desktop');
          setSelectedId(found.device_type === 'laptop' ? 'cpu' : 'gpu');
        }
      } else if (list.length > 0 && !selectedModelId) {
        setSelectedModelId(list[0].id);
      }
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelect = useCallback((pid: string) => {
    setSelectedId(pid);
  }, []);

  const activeModel = useMemo(
    () => models.find((m) => m.id === selectedModelId) ?? null,
    [models, selectedModelId],
  );

  const groupedModels = useMemo(() => {
    const groups: Record<string, DeviceModel[]> = {};
    for (const m of models) {
      groups[m.brand] = groups[m.brand] ? [...groups[m.brand], m] : [m];
    }
    return Object.entries(groups);
  }, [models]);

  const handleModelChange = (id: string) => {
    setSelectedModelId(id);
    setSearchParams(id ? { model: id } : {});
    const found = models.find((m) => m.id === id);
    if (found) {
      setDevice(found.device_type === 'laptop' ? 'laptop' : 'desktop');
      setIsolatePart(false);
    }
  };

  const activeComponent = components.find((c) => c.id === selectedId) ?? components[0] ?? null;

  return (
    <>
      <div className="section-head">
        <div>
          <h1 className="title">
            المحاكي الهندسي <Swash>ثلاثي الأبعاد</Swash>
          </h1>
          <p>
            اختر أي موديل من الـ <span className="num">{models.length || 60}</span> موديلاً، بدّل بين استعراض الجهاز الكامل أو فحص كل قطعة منفردة 3D، وافتح الكتالوج الرسمي مباشرة.
          </p>
        </div>
        <Segmented
          label="نوع الجهاز"
          value={device}
          onChange={(v) => {
            setDevice(v as SimulatorDevice);
            setSelectedId(v === 'desktop' ? 'gpu' : 'cpu');
          }}
          options={[
            { value: 'desktop', label: 'كمبيوتر مكتبي' },
            { value: 'laptop', label: 'لابتوب' },
          ]}
        />
      </div>

      {/* Model Selector Bar tied to all 60 real models across 23 brands */}
      <Card style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'center', padding: '0.9rem 1.1rem' }}>
        <div style={{ flex: '1 1 280px', minWidth: 0 }}>
          <Select
            value={selectedModelId}
            onChange={(e) => handleModelChange(e.target.value)}
            aria-label="اختيار الموديل للمحاكاة ثلاثية الأبعاد"
          >
            {groupedModels.map(([brand, list]) => (
              <optgroup key={brand} label={brand}>
                {list.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.model_name} ({m.release_year})
                  </option>
                ))}
              </optgroup>
            ))}
          </Select>
        </div>

        <div className="chip-row">
          <Button
            size="sm"
            variant={isolatePart ? 'primary' : 'glass'}
            icon="expand"
            onClick={() => setIsolatePart((v) => !v)}
          >
            {isolatePart ? 'العودة للجهاز الكامل' : 'عزل القطعة منفردة 3D'}
          </Button>
          {activeModel?.official_catalog_url && (
            <a href={activeModel.official_catalog_url} target="_blank" rel="noreferrer">
              <Button size="sm" variant="glass" icon="externalLink">الكتالوج الرسمي</Button>
            </a>
          )}
          {activeModel?.support_drivers_url && (
            <a href={activeModel.support_drivers_url} target="_blank" rel="noreferrer">
              <Button size="sm" variant="glass" icon="download">التعريفات</Button>
            </a>
          )}
          <Link to="/models">
            <Button size="sm" variant="ghost" icon="laptop">كل الموديلات</Button>
          </Link>
        </div>
      </Card>

      <div className="sim-layout">
        {/* 3D Viewport & Controls */}
        <Card style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', padding: '1rem' }}>
          <SimulatorScene
            device={device}
            explode={explode}
            powered={powered}
            xray={xray}
            autoRotate={autoRotate}
            fault={fault}
            selectedId={selectedId}
            isolatePart={isolatePart}
            onSelectPart={handleSelect}
          />

          <div className="sim-toolbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flex: '1 1 220px' }}>
              <strong style={{ fontSize: '0.84rem', whiteSpace: 'nowrap' }}>
                التفكيك (<span className="num">{Math.round(explode * 100)}%</span>)
              </strong>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={explode}
                disabled={isolatePart}
                onChange={(e) => setExplode(Number(e.target.value))}
                style={{ flex: 1, accentColor: 'var(--accent)' }}
                aria-label="نسبة التفكيك ثلاثي الأبعاد"
              />
            </div>

            <div className="chip-row">
              <Button
                size="sm"
                variant={powered ? 'primary' : 'glass'}
                icon="bolt"
                onClick={() => setPowered((p) => !p)}
              >
                {powered ? 'إيقاف' : 'تشغيل'}
              </Button>
              <Button
                size="sm"
                variant={xray ? 'primary' : 'glass'}
                icon="eye"
                onClick={() => setXray((x) => !x)}
              >
                شفافية
              </Button>
              <Button
                size="sm"
                variant={autoRotate ? 'primary' : 'glass'}
                icon="refresh"
                onClick={() => setAutoRotate((a) => !a)}
              >
                دوران
              </Button>
            </div>
          </div>

          <div className="spec-block">
            <div className="cluster" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 style={{ margin: 0 }}>محاكاة الأعطال الحية (PHASE 09)</h4>
              <div className="chip-row">
                {(
                  [
                    ['none', 'طبيعي'],
                    ['overheat', 'سخونة مفرطة'],
                    ['ram', 'عطل RAM'],
                    ['psu', 'انقطاع الطاقة'],
                  ] as const
                ).map(([key, label]) => (
                  <Button
                    key={key}
                    size="sm"
                    variant={fault === key ? (key === 'none' ? 'primary' : 'danger') : 'glass'}
                    onClick={() => setFault(key)}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </div>
            <p
              style={{
                margin: '0.45rem 0 0',
                fontSize: '0.84rem',
                color: fault === 'none' ? 'var(--text-2)' : 'var(--unpaid)',
              }}
            >
              {FAULT_NOTES[fault]}
            </p>
          </div>
        </Card>

        {/* Live Inspector Panel */}
        <Card style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', padding: '1.1rem' }}>
          <div className="section-head" style={{ alignItems: 'center' }}>
            <h3 style={{ margin: 0 }}>فاحص القطعة المحددة</h3>
            <span className="meta-chip meta-chip--gold">
              {isolatePart ? 'معزولة 3D' : 'تفاعلي 3D'}
            </span>
          </div>

          <div className="sim-parts-grid">
            {components.map((c) => (
              <Button
                key={c.id}
                size="sm"
                variant={selectedId === c.id ? 'primary' : 'glass'}
                onClick={() => setSelectedId(c.id)}
              >
                {SHORT_LABEL[c.id] ?? c.name_ar.split(' ')[0]}
              </Button>
            ))}
          </div>

          {activeComponent ? (
            <>
              <div className="modal-hero" style={{ marginBlockEnd: 0, aspectRatio: '4 / 3' }}>
                <img
                  src={activeComponent.image_path}
                  alt={activeComponent.name_ar}
                  width={800}
                  height={600}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>

              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{activeComponent.name_ar}</h3>
                <div className="hw-sub" dir="ltr" style={{ textAlign: 'start', marginTop: '0.15rem' }}>
                  {activeComponent.name_en}
                </div>
              </div>

              <div className="spec-block">
                <h4>الواجهات والموصلات</h4>
                <div className="chip-row">
                  {activeComponent.key_interfaces.map((iface) => (
                    <span key={iface} className="meta-chip meta-chip--gold" dir="ltr">
                      {iface}
                    </span>
                  ))}
                </div>
              </div>

              <div className="spec-block">
                <h4>مواصفات المحاكاة والتشخيص</h4>
                {Object.entries(activeComponent.specs).map(([k, v]) => (
                  <div key={k} className="spec-row">
                    <strong dir="ltr">{k}</strong>
                    <span dir="ltr">
                      {Array.isArray(v) ? v.join(' · ') : typeof v === 'object' ? JSON.stringify(v) : String(v)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="prose">
              <Icon name="cpu" /> انقر على أي قطعة في النموذج ثلاثي الأبعاد لعرض بياناتها.
            </p>
          )}
        </Card>
      </div>

      {/* Loaded Model Technical Sheet */}
      {activeModel && (
        <Card style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div className="section-head" style={{ alignItems: 'center' }}>
            <div>
              <h3 style={{ margin: 0 }}>{activeModel.model_name}</h3>
              <p style={{ margin: '0.15rem 0 0', fontSize: '0.86rem' }}>
                {activeModel.brand} · {activeModel.series} · {activeModel.release_year}
              </p>
            </div>
            <div className="chip-row">
              {activeModel.official_catalog_url && (
                <a href={activeModel.official_catalog_url} target="_blank" rel="noreferrer">
                  <Button size="sm" variant="primary" icon="externalLink">فتح الكتالوج الرسمي</Button>
                </a>
              )}
              {activeModel.support_drivers_url && (
                <a href={activeModel.support_drivers_url} target="_blank" rel="noreferrer">
                  <Button size="sm" variant="glass" icon="download">التعريفات والدعم</Button>
                </a>
              )}
            </div>
          </div>

          <div className="form-grid">
            <div className="spec-block">
              <h4>المعالج (CPU)</h4>
              <span dir="ltr" style={{ fontSize: '0.85rem', textAlign: 'start' }}>{activeModel.cpu_options}</span>
            </div>
            <div className="spec-block">
              <h4>كرت الشاشة (GPU)</h4>
              <span dir="ltr" style={{ fontSize: '0.85rem', textAlign: 'start' }}>{activeModel.gpu_options}</span>
            </div>
            <div className="spec-block">
              <h4>الذاكرة (RAM)</h4>
              <span dir="ltr" style={{ fontSize: '0.85rem', textAlign: 'start' }}>{activeModel.ram_type} — {activeModel.ram_slots}</span>
            </div>
            <div className="spec-block">
              <h4>التخزين (Storage)</h4>
              <span dir="ltr" style={{ fontSize: '0.85rem', textAlign: 'start' }}>{activeModel.storage_slots}</span>
            </div>
            <div className="spec-block">
              <h4>الشاشة والبطارية والشاحن</h4>
              <span dir="ltr" style={{ fontSize: '0.85rem', textAlign: 'start' }}>
                {activeModel.display_panel} · {activeModel.battery_wh} · {activeModel.charger_spec}
              </span>
            </div>
            <div className="spec-block">
              <h4>BIOS / Boot & ملاحظات الفني</h4>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-2)' }}>
                <strong dir="ltr">BIOS: {activeModel.bios_key} | Boot: {activeModel.boot_key}</strong> — {activeModel.service_notes}
              </span>
            </div>
          </div>
        </Card>
      )}
    </>
  );
}
