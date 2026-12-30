import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Button,
  CardsSkeleton,
  EmptyState,
  ErrorState,
  Icon,
  Modal,
  Segmented,
  Swash,
  TextInput,
} from '../asaas-ui';
import { api, type BrandSummary, type DeviceModel } from '../lib/api';

const DIFF_META: Record<string, { label: string; cls: string }> = {
  easy: { label: 'فك سهل', cls: 'meta-chip--ok' },
  medium: { label: 'فك متوسط', cls: 'meta-chip--gold' },
  hard: { label: 'فك صعب', cls: 'meta-chip--warn' },
  very_hard: { label: 'حرج جداً', cls: 'meta-chip--err' },
};

const TYPE_LABELS: Record<string, string> = {
  laptop: 'لابتوب',
  desktop: 'كمبيوتر مكتبي',
  workstation: 'محطة عمل',
  aio: 'الكل في واحد (AIO)',
};

export default function ModelsPage() {
  const [brands, setBrands] = useState<BrandSummary[]>([]);
  const [models, setModels] = useState<DeviceModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [brand, setBrand] = useState('all');
  const [deviceType, setDeviceType] = useState('all');
  const [ramFilter, setRamFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<DeviceModel | null>(null);

  useEffect(() => {
    api.listBrands().then(setBrands).catch(() => {});
  }, []);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .listModels({
        brand,
        device_type: deviceType,
        q: query,
        upgradeable_ram: ramFilter === 'all' ? undefined : ramFilter === 'yes',
      })
      .then(setModels)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brand, deviceType, ramFilter, query]);

  return (
    <>
      <div className="section-head">
        <div>
          <h1 className="title">
            دليل <Swash>الموديلات</Swash> التفصيلي
          </h1>
          <p>
            قاعدة بيانات فنية مفصلة لأشهر أجهزة Dell وHP وLenovo وApple وASUS وAcer وMSI وSurface وHuawei وSamsung والتجميعات المكتبية.
          </p>
        </div>
        <div className="cluster" style={{ alignItems: 'center' }}>
          <span className="meta-chip meta-chip--gold">
            <span className="num">{models.length}</span> موديل مطابق · <span className="num">{brands.length}</span> شركة
          </span>
          <a href="/api/hardware/export/json" download>
            <Button size="sm" variant="glass" icon="download">JSON</Button>
          </a>
          <a href="/api/hardware/export/csv" download>
            <Button size="sm" variant="glass" icon="download">CSV</Button>
          </a>
        </div>
      </div>

      {/* Brand filter bar */}
      <div className="chip-row">
        <Button
          size="sm"
          variant={brand === 'all' ? 'primary' : 'glass'}
          onClick={() => setBrand('all')}
        >
          جميع الشركات
        </Button>
        {brands.map((b) => (
          <Button
            key={b.brand}
            size="sm"
            variant={brand === b.brand ? 'primary' : 'glass'}
            onClick={() => setBrand(b.brand)}
          >
            {b.brand} (<span className="num">{b.count}</span>)
          </Button>
        ))}
      </div>

      {/* Search + type + RAM upgrade filters */}
      <div className="cluster" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ minWidth: '240px', flex: '1 1 280px', maxWidth: '400px' }}>
          <TextInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث بالاسم، المعالج، الكرت، أو الملاحظة..."
            aria-label="بحث في دليل الموديلات"
          />
        </div>
        <Segmented
          label="نوع الجهاز"
          value={deviceType}
          onChange={setDeviceType}
          options={[
            { value: 'all', label: 'الكل' },
            { value: 'laptop', label: 'لابتوب' },
            { value: 'workstation', label: 'محطة عمل' },
            { value: 'desktop', label: 'مكتبي' },
          ]}
        />
        <Segmented
          label="ترقية الذاكرة"
          value={ramFilter}
          onChange={setRamFilter}
          options={[
            { value: 'all', label: 'الكل' },
            { value: 'yes', label: 'قابلة للترقية' },
            { value: 'no', label: 'ملحومة' },
          ]}
        />
      </div>

      {loading ? (
        <CardsSkeleton count={6} />
      ) : error ? (
        <ErrorState error={error} onRetry={load} />
      ) : models.length === 0 ? (
        <EmptyState title="لا توجد موديلات مطابقة">
          جرّب تغيير الشركة أو كلمة البحث.
        </EmptyState>
      ) : (
        <div className="hw-grid">
          {models.map((m) => {
            const diff = DIFF_META[m.disassembly_difficulty] ?? DIFF_META.medium;
            return (
              <button
                key={m.id}
                type="button"
                className="glass card hw-card"
                onClick={() => setSelected(m)}
              >
                <div className="chip-row">
                  <span className="meta-chip meta-chip--gold">{m.brand}</span>
                  <span className="meta-chip">{TYPE_LABELS[m.device_type] ?? m.device_type}</span>
                  <span className={`meta-chip ${diff.cls}`}>{diff.label}</span>
                </div>
                <h3>{m.model_name}</h3>
                <div className="hw-sub" dir="ltr" style={{ textAlign: 'start' }}>
                  {m.series} · {m.release_year}
                </div>
                <div className="hw-desc" style={{ fontSize: '0.83rem' }}>
                  <div><strong>المعالج:</strong> {m.cpu_options}</div>
                  <div><strong>الذاكرة:</strong> {m.ram_type} ({m.upgradeable_ram ? 'قابلة للترقية' : 'ملحومة'})</div>
                  <div><strong>الشاحن:</strong> {m.charger_spec}</div>
                </div>
                <div className="chip-row" style={{ marginTop: 'auto' }}>
                  <span className={`meta-chip ${m.upgradeable_ram ? 'meta-chip--ok' : 'meta-chip--warn'}`}>
                    {m.upgradeable_ram ? `RAM حتى ${m.max_ram_gb}GB` : 'RAM ملحومة'}
                  </span>
                  <span className="meta-chip" dir="ltr">BIOS: {m.bios_key}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {selected && (
        <Modal
          wide
          title={selected.model_name}
          onClose={() => setSelected(null)}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div className="chip-row">
              <span className="meta-chip meta-chip--gold">{selected.brand} · {selected.series}</span>
              <span className="meta-chip">{TYPE_LABELS[selected.device_type] ?? selected.device_type}</span>
              <span className={`meta-chip ${(DIFF_META[selected.disassembly_difficulty] ?? DIFF_META.medium).cls}`}>
                {(DIFF_META[selected.disassembly_difficulty] ?? DIFF_META.medium).label}
              </span>
              <span className={`meta-chip ${selected.upgradeable_ram ? 'meta-chip--ok' : 'meta-chip--warn'}`}>
                {selected.upgradeable_ram ? `RAM قابلة للترقية حتى ${selected.max_ram_gb}GB` : 'RAM ملحومة (غير قابلة للترقية)'}
              </span>
            </div>

            <div className="form-grid">
              <div className="spec-block">
                <h4>المعالج (CPU Options)</h4>
                <span dir="ltr" style={{ fontSize: '0.86rem', textAlign: 'start' }}>{selected.cpu_options}</span>
              </div>
              <div className="spec-block">
                <h4>كرت الشاشة (GPU Options)</h4>
                <span dir="ltr" style={{ fontSize: '0.86rem', textAlign: 'start' }}>{selected.gpu_options}</span>
              </div>
              <div className="spec-block">
                <h4>الذاكرة (RAM & Slots)</h4>
                <span dir="ltr" style={{ fontSize: '0.86rem', textAlign: 'start' }}>{selected.ram_type} — {selected.ram_slots}</span>
              </div>
              <div className="spec-block">
                <h4>التخزين (Storage Slots)</h4>
                <span dir="ltr" style={{ fontSize: '0.86rem', textAlign: 'start' }}>{selected.storage_slots}</span>
              </div>
              <div className="spec-block">
                <h4>الشاشة وكابل eDP</h4>
                <span dir="ltr" style={{ fontSize: '0.86rem', textAlign: 'start' }}>{selected.display_panel}</span>
              </div>
              <div className="spec-block">
                <h4>البطارية والشاحن</h4>
                <span dir="ltr" style={{ fontSize: '0.86rem', textAlign: 'start' }}>{selected.battery_wh} · {selected.charger_spec}</span>
              </div>
              <div className="spec-block">
                <h4>المنافذ الخارجية</h4>
                <span dir="ltr" style={{ fontSize: '0.86rem', textAlign: 'start' }}>{selected.ports_summary}</span>
              </div>
              <div className="spec-block">
                <h4>مفاتيح BIOS / الإقلاع</h4>
                <span className="meta-chip meta-chip--gold" dir="ltr" style={{ width: 'fit-content' }}>
                  BIOS: {selected.bios_key} | Boot: {selected.boot_key}
                </span>
              </div>
            </div>

            <div className="spec-block">
              <h4>
                <Icon name="alert" /> الأعطال الشائعة الخاصة بهذا الموديل
              </h4>
              <ul style={{ margin: 0, paddingInlineStart: '1.1rem', color: 'var(--text-2)', fontSize: '0.88rem' }}>
                {selected.common_issues.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            </div>

            <div className="spec-block" style={{ borderColor: 'var(--accent)' }}>
              <h4>ملاحظات الفني المعتمدة للصيانة والفتح</h4>
              <p className="prose" style={{ margin: 0, fontSize: '0.9rem' }}>
                {selected.service_notes}
              </p>
            </div>

            <div className="cluster" style={{ justifyContent: 'flex-start' }}>
              <Link to={`/simulator?model=${encodeURIComponent(selected.id)}`}>
                <Button variant="primary" icon="box">
                  محاكاة 3D لهذا الموديل
                </Button>
              </Link>
              {selected.official_catalog_url && (
                <a href={selected.official_catalog_url} target="_blank" rel="noreferrer">
                  <Button variant="glass" icon="externalLink">
                    الكتالوج الرسمي ({selected.brand})
                  </Button>
                </a>
              )}
              {selected.support_drivers_url && (
                <a href={selected.support_drivers_url} target="_blank" rel="noreferrer">
                  <Button variant="ghost" icon="download">
                    التعريفات والدعم
                  </Button>
                </a>
              )}
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
