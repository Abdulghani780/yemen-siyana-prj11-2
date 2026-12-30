import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import {
  AssistantWidget,
  Button,
  Icon,
  SiteHeader,
  Swash,
  TabBar,
  useTheme,
} from '../asaas-ui';
import { api } from '../lib/api';

const NAV_ITEMS = [
  { to: '/', label: 'المختبر', icon: 'home' as const, end: true },
  { to: '/simulator', label: 'محاكي 3D', icon: 'box' as const },
  { to: '/models', label: 'الموديلات', icon: 'laptop' as const },
  { to: '/hardware', label: 'العتاد', icon: 'cpu' as const },
  { to: '/compatibility', label: 'التوافق', icon: 'compare' as const },
  { to: '/diagnostics', label: 'الفحص', icon: 'wrench' as const },
];

export function Layout({ children }: { children: ReactNode }) {
  const [theme, toggle] = useTheme();
  const logoSrc = theme === 'light' ? '/logo-dark.png' : '/logo-light.png';

  const brand = (
    <NavLink to="/" className="brand-link">
      <img src={logoSrc} alt="شعار أساس" className="brand-logo" width={30} height={36} />
      <div className="brand-meta">
        <strong>
          يمن <Swash>صيانة</Swash>
        </strong>
        <span>PRJ11-2 · محاكي العتاد</span>
      </div>
    </NavLink>
  );

  const navLinks = NAV_ITEMS.map((item) => (
    <NavLink key={item.to} to={item.to} end={item.end} className="site-nav__link">
      <Icon name={item.icon} />
      <span>{item.label}</span>
    </NavLink>
  ));

  return (
    <>
      <SiteHeader
        brand={brand}
        nav={navLinks}
        actions={
          <Button
            variant="ghost"
            icon={theme === 'dark' ? 'sun' : 'moon'}
            label={theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن'}
            onClick={toggle}
          />
        }
      />

      <main className="container app-main">{children}</main>

      <TabBar label="التنقل الرئيسي">
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} className="tabbar__link">
            <Icon name={item.icon} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </TabBar>

      <AssistantWidget
        title="مساعد يمن صيانة"
        subtitle="فحص الأعطال وسجل العتاد PRJ11-2"
        user={{ id: 'engineer', displayName: 'مهندس الصيانة' }}
        ask={async (messages) => {
          const last = messages[messages.length - 1]?.content ?? '';
          const res = await api.assistantChat(last);
          return {
            reply: res.reply,
            sources: res.references.map((ref) => ({
              title: ref,
              url: '/diagnostics',
            })),
          };
        }}
      />
    </>
  );
}
