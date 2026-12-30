import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, Icon, Stat, StatsSkeleton, Swash } from '../asaas-ui';
import { api, type HealthSummary } from '../lib/api';

export default function HomePage() {
  const [health, setHealth] = useState<HealthSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .health()
      .then(setHealth)
      .catch((err: Error) => setError(err.message));
  }, []);

  return (
    <>
      <Card className="hero-card">
        <div className="hero-copy">
          <span className="hero-eyebrow">
            <Icon name="sparkle" />
            <span>PRJ11-2 · YEMEN SIYANA</span>
          </span>
          <h1 className="display">
            مختبر عتاد اللابتوب و<Swash>الكمبيوتر</Swash>
          </h1>
          <p className="prose">
            منصة هندسية متكاملة لدعم مرحلتي المحاكاة (PHASE 07) والتشخيص (PHASE 09) والوكيل المحلي (Remote Agent):
            سجل عتاد مصوّر، محرك فحص توافق لحظي، مرجع أنظمة التشغيل وBIOS/UEFI، وخريطة الأعطال ورموز POST وتحذيرات السلامة.
          </p>
          <div className="cluster">
            <Link to="/simulator">
              <Button variant="primary">
                <Icon name="box" />
                <span>افتح المحاكي 3D الآن</span>
              </Button>
            </Link>
            <Link to="/models">
              <Button variant="glass">
                <Icon name="laptop" />
                <span>دليل الموديلات (23 شركة)</span>
              </Button>
            </Link>
            <Link to="/compatibility">
              <Button variant="ghost">
                <Icon name="compare" />
                <span>فحص التوافق</span>
              </Button>
            </Link>
          </div>
        </div>
        <div className="hero-media">
          <img
            src="/images/hero-pc-cutaway.svg"
            alt="مخطط مقطعي تفكيكي للكمبيوتر المكتبي واللابتوب ومكوناتهما الداخلية"
            width={1200}
            height={675}
          />
        </div>
      </Card>

      {error ? (
        <Card>
          <p className="meta-chip meta-chip--err">تعذّر الاتصال بالخادم: {error}</p>
        </Card>
      ) : !health ? (
        <StatsSkeleton count={4} />
      ) : (
        <div className="grid grid--stats">
          <Stat label="موديلات اللابتوب والمكتبي" amount={health.counts.device_models ?? 0} unit={null} icon="laptop" />
          <Stat label="فئات العتاد المصوّرة" amount={health.counts.hardware_components} unit={null} icon="cpu" />
          <Stat label="قواعد محرك التوافق" amount={health.counts.compatibility_rules} unit={null} icon="compare" />
          <Stat label="أعطال شائعة موثقة" amount={health.counts.faults} unit={null} icon="wrench" />
        </div>
      )}

      <div className="hw-grid">
        <Link to="/hardware" style={{ textDecoration: 'none', color: 'inherit' }}>
          <Card className="hw-card">
            <h3>
              <Icon name="layers" /> سجل العتاد الكامل
            </h3>
            <p className="hw-desc">
              المعالج والمقابس، اللوحة الأم والشرائح، الذاكرة DDR3–DDR5، التخزين NVMe/SATA، كرت الشاشة، مزود الطاقة، التبريد، الشاشة eDP، والبطارية.
            </p>
          </Card>
        </Link>

        <Link to="/compatibility" style={{ textDecoration: 'none', color: 'inherit' }}>
          <Card className="hw-card">
            <h3>
              <Icon name="shieldCheck" /> محرك التوافق (CMP-01..08)
            </h3>
            <p className="hw-desc">
              اختبر توافق المعالج مع اللوحة، جيل الرام، بروتوكول وطول M.2، قدرة PSU، مقاس الهيكل، شاحن اللابتوب، وكابل شاشة eDP.
            </p>
          </Card>
        </Link>

        <Link to="/software" style={{ textDecoration: 'none', color: 'inherit' }}>
          <Card className="hw-card">
            <h3>
              <Icon name="laptop" /> البرمجيات وBIOS والإقلاع
            </h3>
            <p className="hw-desc">
              Windows وLinux وmacOS، أدوات الاستعادة، الإعدادات الحرجة (AHCI/RAID، Secure Boot، TPM 2.0)، ومفاتيح الإقلاع للشركات الكبرى.
            </p>
          </Card>
        </Link>

        <Link to="/diagnostics" style={{ textDecoration: 'none', color: 'inherit' }}>
          <Card className="hw-card">
            <h3>
              <Icon name="shield" /> الفحص والأعطال والسلامة
            </h3>
            <p className="hw-desc">
              ابحث عن عرض العطل، تصفح رموز Dell وHP وAMI وLenovo، وميّز حساسات الوكيل المحلي بين المستخدم العادي وصلاحيات Admin/Root.
            </p>
          </Card>
        </Link>
      </div>
    </>
  );
}
