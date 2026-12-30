import { Component, lazy, type ReactNode, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Button, PageSkeleton } from './asaas-ui';
import { Layout } from './components/Layout';

const HomePage = lazy(() => import('./pages/HomePage'));
const SimulatorPage = lazy(() => import('./pages/SimulatorPage'));
const ModelsPage = lazy(() => import('./pages/ModelsPage'));
const HardwarePage = lazy(() => import('./pages/HardwarePage'));
const CompatibilityPage = lazy(() => import('./pages/CompatibilityPage'));
const SoftwarePage = lazy(() => import('./pages/SoftwarePage'));
const DiagnosticsPage = lazy(() => import('./pages/DiagnosticsPage'));

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="container app-main" style={{ textAlign: 'center' }}>
          <h2>حدث خطأ أثناء عرض الصفحة</h2>
          <Button variant="primary" onClick={() => window.location.reload()}>
            إعادة تحميل الصفحة
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <ErrorBoundary>
          <Suspense fallback={<PageSkeleton />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/simulator" element={<SimulatorPage />} />
              <Route path="/models" element={<ModelsPage />} />
              <Route path="/hardware" element={<HardwarePage />} />
              <Route path="/compatibility" element={<CompatibilityPage />} />
              <Route path="/software" element={<SoftwarePage />} />
              <Route path="/diagnostics" element={<DiagnosticsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </Layout>
    </BrowserRouter>
  );
}
