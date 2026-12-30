import { useEffect, useState } from 'react';
import { CardsSkeleton, EmptyState, ErrorState, Modal, Segmented, Swash, TextInput } from '../asaas-ui';
import { api, type HardwareComponent } from '../lib/api';

const SCOPE_LABELS: Record<string, string> = {
  both: 'مكتبي ومحمول',
  desktop: 'مكتبي فقط',
  laptop: 'محمول فقط',
};

export default function HardwarePage() {
  const [items, setItems] = useState<HardwareComponent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scope, setScope] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<HardwareComponent | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .listComponents(scope, query)
      .then(setItems)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, query]);

  return (
    <>
      <div className="section-head">
        <div>
          <h1 className="title">
            سجل <Swash>العتاد</Swash> والمكونات
          </h1>
          <p>استعرض جميع مكونات اللابتوب والكمبيوتر المكتبي مع المخططات الفنية والواجهات المعتمدة لمحرك المحاكاة.</p>
        </div>
      </div>

      <div className="cluster" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Segmented
          label="نطاق الأجهزة"
          value={scope}
          onChange={setScope}
          options={[
            { value: 'all', label: 'الكل' },
            { value: 'desktop', label: 'مكتبي' },
            { value: 'laptop', label: 'محمول' },
          ]}
        />
        <div style={{ minWidth: '240px', flex: '1 1 260px', maxWidth: '360px' }}>
          <TextInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث: معالج، DDR5، NVMe، eDP..."
            aria-label="بحث في سجل العتاد"
          />
        </div>
      </div>

      {loading ? (
        <CardsSkeleton count={6} />
      ) : error ? (
        <ErrorState error={error} onRetry={load} />
      ) : items.length === 0 ? (
        <EmptyState title="لا توجد نتائج مطابقة">
          جرّب كلمة بحث أخرى أو غيّر نطاق الجهاز.
        </EmptyState>
      ) : (
        <div className="hw-grid">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className="glass card hw-card"
              onClick={() => setSelected(item)}
            >
              <div className="hw-thumb">
                <img src={item.image_path} alt={item.name_ar} width={800} height={600} loading="lazy" />
              </div>
              <div className="chip-row">
                <span className="meta-chip meta-chip--gold">{SCOPE_LABELS[item.device_scope] ?? item.device_scope}</span>
                <span className="meta-chip">{item.category.toUpperCase()}</span>
              </div>
              <h3>{item.name_ar}</h3>
              <div className="hw-sub">{item.name_en}</div>
              <p className="hw-desc">{item.summary_ar}</p>
            </button>
          ))}
        </div>
      )}

      {selected && (
        <Modal
          title={selected.name_ar}
          onClose={() => setSelected(null)}
        >
          <div className="modal-hero">
            <img src={selected.image_path} alt={selected.name_ar} width={800} height={600} />
          </div>
          <p className="prose" style={{ marginBlockEnd: '1rem' }}>
            {selected.summary_ar}
          </p>

          <div className="spec-block" style={{ marginBlockEnd: '0.85rem' }}>
            <h4>الواجهات والموصلات الأساسية</h4>
            <div className="chip-row">
              {selected.key_interfaces.map((iface) => (
                <span key={iface} className="meta-chip meta-chip--gold">
                  {iface}
                </span>
              ))}
            </div>
          </div>

          <div className="spec-block">
            <h4>التفاصيل الهندسية (PRJ11-2)</h4>
            {Object.entries(selected.specs).map(([k, v]) => (
              <div key={k} style={{ fontSize: '0.86rem', color: 'var(--text-2)' }}>
                <strong style={{ color: 'var(--text)' }}>{k}: </strong>
                <span>{Array.isArray(v) ? v.join(' · ') : typeof v === 'object' ? JSON.stringify(v) : String(v)}</span>
              </div>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}
