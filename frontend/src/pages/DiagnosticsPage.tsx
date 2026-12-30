import { type FormEvent, useEffect, useState } from 'react';
import { Button, Card, ErrorState, Icon, PageSkeleton, Segmented, Swash, TextInput } from '../asaas-ui';
import { api, type DiagnosticsOverview, type FaultRecord } from '../lib/api';

export default function DiagnosticsPage() {
  const [data, setData] = useState<DiagnosticsOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [beepVendor, setBeepVendor] = useState('all');
  const [sensorPriv, setSensorPriv] = useState('all');

  const [symptom, setSymptom] = useState('');
  const [matched, setMatched] = useState<FaultRecord[] | null>(null);
  const [matching, setMatching] = useState(false);

  const load = () => {
    setError(null);
    api
      .diagnosticsOverview()
      .then(setData)
      .catch((err: Error) => setError(err.message));
  };

  useEffect(load, []);

  const handleDiagnose = async (e: FormEvent) => {
    e.preventDefault();
    if (symptom.trim().length < 2) return;
    setMatching(true);
    try {
      const res = await api.diagnoseSymptom(symptom);
      setMatched(res.matches);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setMatching(false);
    }
  };

  if (error && !data) return <ErrorState error={error} onRetry={load} />;
  if (!data) return <PageSkeleton />;

  const visibleBeeps = data.beep_codes.filter((b) => beepVendor === 'all' || b.vendor === beepVendor);
  const visibleSensors = data.sensor_permissions.filter(
    (s) => sensorPriv === 'all' || s.privilege_level === sensorPriv,
  );
  const visibleFaults = matched ?? data.faults;

  return (
    <>
      <div className="section-head">
        <div>
          <h1 className="title">
            الفحص و<Swash>الأعطال</Swash> والسلامة
          </h1>
          <p>ابحث عن عرض العطل، راجع رموز POST/Beep، وحصر صلاحيات الوكيل المحلي، والتزم بتحذيرات السلامة.</p>
        </div>
      </div>

      {/* Mandatory Safety Warnings */}
      <div className="safety-grid">
        {data.safety_warnings.map((w) => (
          <div key={w.id} className="safety-card">
            <h4>
              <Icon name="alert" />
              <span>{w.id}: {w.hazard_ar}</span>
            </h4>
            <p><strong>الخطر:</strong> {w.risk_ar}</p>
            <p><strong>الإجراء الإلزامي:</strong> {w.mitigation_ar}</p>
          </div>
        ))}
      </div>

      {/* Symptom Matcher */}
      <Card>
        <form onSubmit={(e) => void handleDiagnose(e)} className="cluster" style={{ alignItems: 'center' }}>
          <div style={{ flex: '1 1 260px', minWidth: 0 }}>
            <TextInput
              value={symptom}
              onChange={(e) => setSymptom(e.target.value)}
              placeholder="اكتب عرض العطل: شاشة سوداء، سخونة، لا يشحن، شاشة زرقاء..."
              aria-label="وصف عرض العطل"
            />
          </div>
          <Button variant="primary" type="submit" loading={matching}>
            <Icon name="search" />
            <span>طابق العطل</span>
          </Button>
          {matched && (
            <Button
              variant="ghost"
              type="button"
              onClick={() => {
                setMatched(null);
                setSymptom('');
              }}
            >
              عرض الكل
            </Button>
          )}
        </form>
      </Card>

      {/* Faults Registry */}
      <div className="hw-grid">
        {visibleFaults.length === 0 ? (
          <Card>
            <p style={{ margin: 0 }}>لم يُعثر على عطل مطابق. جرّب كلمات أبسط أو اضغط «عرض الكل».</p>
          </Card>
        ) : (
          visibleFaults.map((f) => (
            <Card key={f.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <div className="chip-row">
                <span className="meta-chip meta-chip--gold">{f.id}</span>
                <span className={`meta-chip ${f.severity === 'critical' ? 'meta-chip--err' : 'meta-chip--warn'}`}>
                  {f.severity === 'critical' ? 'حرج' : f.severity === 'high' ? 'مرتفع' : 'متوسط'}
                </span>
              </div>
              <h3 style={{ margin: 0, fontSize: '1rem' }}>{f.symptom_ar}</h3>
              <div className="spec-block">
                <h4>الأسباب المحتملة</h4>
                <ul style={{ margin: 0, paddingInlineStart: '1.1rem', color: 'var(--text-2)', fontSize: '0.84rem' }}>
                  {f.probable_causes.map((c) => <li key={c}>{c}</li>)}
                </ul>
              </div>
              <div className="spec-block">
                <h4>خطوات الفحص</h4>
                <ul style={{ margin: 0, paddingInlineStart: '1.1rem', color: 'var(--text-2)', fontSize: '0.84rem' }}>
                  {f.diagnostic_steps.map((s) => <li key={s}>{s}</li>)}
                </ul>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Beep / POST Codes */}
      <Card style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <div className="section-head" style={{ alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>رموز الإنذار الصوتي والضوئي (POST / Beep)</h3>
          <Segmented
            label="الشركة المصنعة لرموز الإنذار"
            value={beepVendor}
            onChange={setBeepVendor}
            options={[
              { value: 'all', label: 'الكل' },
              { value: 'Dell', label: 'Dell' },
              { value: 'HP', label: 'HP' },
              { value: 'AMI', label: 'AMI' },
              { value: 'Lenovo', label: 'Lenovo' },
            ]}
          />
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>الشركة</th>
                <th>النمط</th>
                <th>الدلالة</th>
              </tr>
            </thead>
            <tbody>
              {visibleBeeps.map((b) => (
                <tr key={b.id}>
                  <td><strong>{b.vendor}</strong></td>
                  <td><span className="meta-chip meta-chip--gold" dir="ltr">{b.pattern}</span></td>
                  <td>{b.meaning_ar}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Remote Agent Sensor Permissions */}
      <Card style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <div className="section-head" style={{ alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>خريطة صلاحيات القراءة الآلية للوكيل المحلي (Remote Agent)</h3>
          <Segmented
            label="مستوى الصلاحية"
            value={sensorPriv}
            onChange={setSensorPriv}
            options={[
              { value: 'all', label: 'الكل' },
              { value: 'standard', label: 'بدون مدير' },
              { value: 'admin', label: 'Admin / Root' },
            ]}
          />
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>النظام</th>
                <th>مستوى الصلاحية</th>
                <th>البيانات / الحساسات</th>
              </tr>
            </thead>
            <tbody>
              {visibleSensors.map((s) => (
                <tr key={s.id}>
                  <td><strong>{s.os_family}</strong></td>
                  <td>
                    <span className={`meta-chip ${s.privilege_level === 'admin' ? 'meta-chip--warn' : 'meta-chip--ok'}`}>
                      {s.privilege_level === 'admin' ? 'Admin / Root' : 'مستخدم عادي'}
                    </span>
                  </td>
                  <td>{s.capability_ar}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
