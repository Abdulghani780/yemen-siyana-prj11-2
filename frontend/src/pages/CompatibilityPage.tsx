import { useEffect, useMemo, useState } from 'react';
import { Button, Card, ErrorState, Field, Icon, Select, Swash, TextInput } from '../asaas-ui';
import {
  api,
  type CompatibilityCheckResult,
  type CompatibilityRule,
  type SamplePart,
} from '../lib/api';

export default function CompatibilityPage() {
  const [parts, setParts] = useState<SamplePart[]>([]);
  const [rules, setRules] = useState<CompatibilityRule[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<CompatibilityCheckResult | null>(null);

  const [cpuId, setCpuId] = useState('cpu-i5-13600k');
  const [mbId, setMbId] = useState('mb-b760-d4');
  const [ramId, setRamId] = useState('ram-d4-dimm');
  const [storageId, setStorageId] = useState('ssd-nvme-2280');
  const [gpuId, setGpuId] = useState('gpu-rtx-4060');
  const [psuId, setPsuId] = useState('psu-650w');
  const [caseId, setCaseId] = useState('case-matx');

  const [oemV, setOemV] = useState('19.5');
  const [chgV, setChgV] = useState('19.5');
  const [oemW, setOemW] = useState('65');
  const [chgW, setChgW] = useState('90');
  const [origPins, setOrigPins] = useState('30');
  const [repPins, setRepPins] = useState('30');

  useEffect(() => {
    Promise.all([api.listParts(), api.listRules()])
      .then(([p, r]) => {
        setParts(p);
        setRules(r);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  const byType = useMemo(() => {
    const map: Record<string, SamplePart[]> = {};
    for (const p of parts) {
      map[p.part_type] = map[p.part_type] ? [...map[p.part_type], p] : [p];
    }
    return map;
  }, [parts]);

  const runCheck = async () => {
    setChecking(true);
    setError(null);
    try {
      const res = await api.checkCompatibility({
        cpu_id: cpuId || null,
        motherboard_id: mbId || null,
        ram_id: ramId || null,
        storage_id: storageId || null,
        gpu_id: gpuId || null,
        psu_id: psuId || null,
        case_id: caseId || null,
        laptop_oem_voltage: Number(oemV) || null,
        laptop_charger_voltage: Number(chgV) || null,
        laptop_oem_watts: Number(oemW) || null,
        laptop_charger_watts: Number(chgW) || null,
        laptop_panel_pins: Number(origPins) || null,
        replacement_panel_pins: Number(repPins) || null,
      });
      setResult(res);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (parts.length > 0 && !result) {
      void runCheck();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parts.length]);

  if (error && parts.length === 0) {
    return <ErrorState error={error} onRetry={() => window.location.reload()} />;
  }

  return (
    <>
      <div className="section-head">
        <div>
          <h1 className="title">
            محرك <Swash>التوافق</Swash> (CMP-01 .. CMP-08)
          </h1>
          <p>تحقق برمجياً من تطابق مكونات التجميعة المكتبية وبدائل شواحن وشاشات اللابتوب قبل التركيب.</p>
        </div>
      </div>

      <div className="compat-grid">
        <Card style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <h3 style={{ margin: 0 }}>مكونات التجميعة المكتبية</h3>
          <div className="form-grid">
            <Field label="المعالج (CPU)">
              {(id) => (
                <Select id={id} value={cpuId} onChange={(e) => setCpuId(e.target.value)}>
                  {(byType.cpu ?? []).map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="اللوحة الأم (Motherboard)">
              {(id) => (
                <Select id={id} value={mbId} onChange={(e) => setMbId(e.target.value)}>
                  {(byType.motherboard ?? []).map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="الذاكرة العشوائية (RAM)">
              {(id) => (
                <Select id={id} value={ramId} onChange={(e) => setRamId(e.target.value)}>
                  {(byType.ram ?? []).map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="وحدة التخزين (M.2)">
              {(id) => (
                <Select id={id} value={storageId} onChange={(e) => setStorageId(e.target.value)}>
                  {(byType.storage ?? []).map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="كرت الشاشة (GPU)">
              {(id) => (
                <Select id={id} value={gpuId} onChange={(e) => setGpuId(e.target.value)}>
                  {(byType.gpu ?? []).map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="مزود الطاقة (PSU)">
              {(id) => (
                <Select id={id} value={psuId} onChange={(e) => setPsuId(e.target.value)}>
                  {(byType.psu ?? []).map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="هيكل الجهاز (Case)">
              {(id) => (
                <Select id={id} value={caseId} onChange={(e) => setCaseId(e.target.value)}>
                  {(byType.pc_case ?? []).map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </Select>
              )}
            </Field>
          </div>

          <h3 style={{ margin: '0.5rem 0 0' }}>فحص بدائل اللابتوب (شاحن + شاشة eDP)</h3>
          <div className="form-grid">
            <Field label="جهد الشاحن الأصلي (V)">
              {(id) => <TextInput id={id} type="number" step="0.5" value={oemV} onChange={(e) => setOemV(e.target.value)} />}
            </Field>
            <Field label="جهد الشاحن البديل (V)">
              {(id) => <TextInput id={id} type="number" step="0.5" value={chgV} onChange={(e) => setChgV(e.target.value)} />}
            </Field>
            <Field label="قدرة الأصلي (W)">
              {(id) => <TextInput id={id} type="number" value={oemW} onChange={(e) => setOemW(e.target.value)} />}
            </Field>
            <Field label="قدرة البديل (W)">
              {(id) => <TextInput id={id} type="number" value={chgW} onChange={(e) => setChgW(e.target.value)} />}
            </Field>
            <Field label="كابل الشاشة الأصلية">
              {(id) => (
                <Select id={id} value={origPins} onChange={(e) => setOrigPins(e.target.value)}>
                  <option value="30">eDP 30-pin</option>
                  <option value="40">eDP 40-pin</option>
                </Select>
              )}
            </Field>
            <Field label="كابل الشاشة البديلة">
              {(id) => (
                <Select id={id} value={repPins} onChange={(e) => setRepPins(e.target.value)}>
                  <option value="30">eDP 30-pin</option>
                  <option value="40">eDP 40-pin</option>
                </Select>
              )}
            </Field>
          </div>

          <Button variant="primary" loading={checking} onClick={() => void runCheck()}>
            <Icon name="shieldCheck" />
            <span>تشغيل فحص التوافق</span>
          </Button>
        </Card>

        <Card style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="section-head" style={{ alignItems: 'center' }}>
            <h3 style={{ margin: 0 }}>نتيجة التحقق</h3>
            {result && (
              <span className={`meta-chip ${result.compatible ? 'meta-chip--ok' : 'meta-chip--err'}`}>
                <Icon name={result.compatible ? 'checkCircle' : 'xCircle'} />
                <span>{result.compatible ? 'متوافق بالكامل' : 'توجد تعارضات حرجة'}</span>
              </span>
            )}
          </div>

          {result?.recommended_psu_watts ? (
            <div className="spec-block">
              <h4>القدرة الموصى بها لمزود الطاقة (PL2 + GPU + 100W)</h4>
              <strong className="num" style={{ fontSize: '1.35rem' }}>
                {result.recommended_psu_watts} W
              </strong>
            </div>
          ) : null}

          {error && <p className="meta-chip meta-chip--err">{error}</p>}

          <div className="finding-list">
            {(result?.findings ?? []).map((f) => (
              <div key={f.rule_id} className="finding-item" data-status={f.status}>
                <Icon name={f.status === 'pass' ? 'checkCircle' : 'xCircle'} />
                <div style={{ minWidth: 0 }}>
                  <strong style={{ fontSize: '0.84rem' }}>{f.rule_id}</strong>
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-2)', marginTop: '0.15rem' }}>
                    {f.message_ar}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <h3 style={{ marginTop: 0 }}>دليل قواعد التوافق المعتمدة ({rules.length})</h3>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>الرمز</th>
                <th>القاعدة الهندسية</th>
                <th>الأهمية</th>
              </tr>
            </thead>
            <tbody>
              {rules.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.id}</strong></td>
                  <td>{r.rule_ar}</td>
                  <td>
                    <span className={`meta-chip ${r.severity === 'critical' ? 'meta-chip--err' : 'meta-chip--warn'}`}>
                      {r.severity === 'critical' ? 'حرج' : 'مرتفع'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
