import { Toaster } from "@/components/ui/toaster"
import { Toaster as SonnerToaster } from "sonner"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import ProtectedRoute from '@/components/ProtectedRoute';
import SacLayout from '@/components/SacLayout';
// Add page imports here
import Home from '@/pages/Home';
import GroupReporting from '@/pages/GroupReporting';
import FundManagement from '@/pages/FundManagement';
import UserAccessControl from '@/pages/UserAccessControl';
import StoreInventory from '@/pages/StoreInventory';
import SalesOpPlanning from '@/pages/SalesOpPlanning';
import DecisionReports from '@/pages/DecisionReports';
import StoreAnalytics from '@/pages/StoreAnalytics';
import DataImport from '@/pages/DataImport';
import ExecutiveDashboard from '@/pages/ExecutiveDashboard';
import ForecastVariance from '@/pages/ForecastVariance';
import WarehouseOperations from '@/pages/WarehouseOperations';
import ArticleMasterView from '@/pages/ArticleMasterView';
import FinancialSummary from '@/pages/FinancialSummary';
import SapIntegration from '@/pages/SapIntegration';
import ReportBuilder from '@/pages/ReportBuilder';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route element={<SacLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/group-reporting" element={<GroupReporting />} />
          <Route path="/fund-management" element={<FundManagement />} />
          <Route path="/user-access" element={<UserAccessControl />} />
          <Route path="/store-inventory" element={<StoreInventory />} />
          <Route path="/sales-op-planning" element={<SalesOpPlanning />} />
          <Route path="/decision-reports" element={<DecisionReports />} />
          <Route path="/store-analytics" element={<StoreAnalytics />} />
          <Route path="/data-import" element={<DataImport />} />
          <Route path="/executive-dashboard" element={<ExecutiveDashboard />} />
          <Route path="/forecast-variance" element={<ForecastVariance />} />
          <Route path="/warehouse-operations" element={<WarehouseOperations />} />
          <Route path="/article-master" element={<ArticleMasterView />} />
          <Route path="/financial-summary" element={<FinancialSummary />} />
          <Route path="/sap-integration" element={<SapIntegration />} />
          <Route path="/report-builder" element={<ReportBuilder />} />
        </Route>
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <AuthenticatedApp />
        </Router>
        <Toaster />
        <SonnerToaster richColors position="top-right" />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App