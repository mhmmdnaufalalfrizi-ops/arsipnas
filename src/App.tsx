import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import AppLayout from './layouts/AppLayout';
import Landing from './pages/Landing';
import VerifyPage from './pages/Verify';
import { ForgotPasswordPage, LoginPage, RegisterPage } from './pages/AuthPages';
import DashboardPage from './features/dashboard/DashboardPage';
import CompaniesPage from './features/companies/CompaniesPage';
import DocumentCreatorPage from './features/documents/DocumentCreatorPage';
import DocumentsListPage from './features/documents/DocumentsListPage';
import DocumentDetailPage from './features/documents/DocumentDetailPage';
import ApprovalsPage from './features/approvals/ApprovalsPage';
import { Spinner } from './components/ui';

function Protected({ children }: { children: JSX.Element }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner label="Memuat sesi…" />;
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/verify/:code" element={<VerifyPage />} />
      <Route path="/app" element={<Protected><AppLayout /></Protected>}>
        <Route index element={<DashboardPage />} />
        <Route path="companies" element={<CompaniesPage />} />
        <Route path="documents" element={<DocumentsListPage />} />
        <Route path="documents/new" element={<DocumentCreatorPage />} />
        <Route path="documents/:id" element={<DocumentDetailPage />} />
        <Route path="documents/:id/edit" element={<DocumentCreatorPage />} />
        <Route path="approvals" element={<ApprovalsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
