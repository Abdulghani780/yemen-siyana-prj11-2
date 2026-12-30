import { useEffect, useState } from 'react';
import { Card, ErrorState, PageSkeleton, Swash } from '../asaas-ui';
import { api, type SoftwareOverview } from '../lib/api';

export default function SoftwarePage() {
  const [data, setData] = useState<SoftwareOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setError(null);
    api
      .softwareOverview()
      .then(setData)
      .catch((err: Error) => setError(err.message));
  };

  useEffect(load, []);

  if (error) return <ErrorState error={error} onRetry={load} />;
  if (!data) return <PageSkeleton />;

  return (
    <>
      <div className="section-head">
        <div>
          <h1 className="title">
            البرمجيات و<Swash>الإقلاع</Swash> وBIOS
          </h1>
          <p>أنظمة التشغيل، أدوات الاستعادة، إعدادات UEFI/BIOS الحرجة، ومفاتيح الإقلاع للشركات الكبرى.</p>
        </div>
      </div>

      <div className="hw-grid">
        {data.operating_systems.map((os) => (
          <Card key={os.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <h3 style={{ margin: 0 }}>{os.family}</h3>
            <div className="spec-block">
              <h4>الإصدارات المدعومة</h4>
              <div className="chip-row">
                {os.versions.map((v) => (
                  <span key={v} className="meta-chip meta-chip--gold">{v}</span>
                ))}
              </div>
            </div>
            <div className="spec-block">
              <h4>أدوات الاستعادة</h4>
              <ul style={{ margin: 0, paddingInlineStart: '1.1rem', color: 'var(--text-2)', fontSize: '0.86rem' }}>
                {os.recovery_tools.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
            <div className="spec-block">
              <h4>مصادر التعريفات الرسمية</h4>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-2)' }}>
                {os.driver_sources.join(' · ')}
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card>
        <h3 style={{ marginTop: 0 }}>تسلسل الإقلاع القياسي (Boot Sequence)</h3>
        <ol className="boot-steps">
          {data.boot_sequence.map((step) => (
            <li key={step}>
              <span style={{ fontSize: '0.9rem' }}>{step}</span>
            </li>
          ))}
        </ol>
      </Card>

      <div className="compat-grid">
        <Card>
          <h3 style={{ marginTop: 0 }}>إعدادات BIOS / UEFI الحرجة</h3>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>الإعداد</th>
                  <th>الأهمية والأثر</th>
                </tr>
              </thead>
              <tbody>
                {data.bios_settings.map((b) => (
                  <tr key={b.id}>
                    <td><strong>{b.setting_name}</strong></td>
                    <td style={{ color: 'var(--text-2)' }}>{b.purpose_ar}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <h3 style={{ marginTop: 0 }}>مفاتيح BIOS وقائمة الإقلاع</h3>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>الشركة</th>
                  <th>مفتاح BIOS</th>
                  <th>Boot Menu</th>
                </tr>
              </thead>
              <tbody>
                {data.boot_keys.map((k) => (
                  <tr key={k.id}>
                    <td><strong>{k.vendor}</strong></td>
                    <td><span className="meta-chip meta-chip--gold">{k.bios_key}</span></td>
                    <td><span className="meta-chip">{k.boot_menu_key}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  );
}
