import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminLayout from "./components/AdminLayout";
import LandingPage from "./pages/LandingPage";
import HomePage from "./pages/HomePage";
import NeedsPage from "./pages/NeedsPage";
import NeedDetailPage from "./pages/NeedDetailPage";
import PledgePage from "./pages/PledgePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import AccountPage from "./pages/AccountPage";
import AccountDeletedPage from "./pages/AccountDeletedPage";
import PrivacyPage from "./pages/PrivacyPage";
import TermsPage from "./pages/TermsPage";
import NotFoundPage from "./pages/NotFoundPage";
import MyPledgesPage from "./pages/MyPledgesPage";
import PledgeDetailPage from "./pages/PledgeDetailPage";
import VolunteerApplyPage from "./pages/VolunteerApplyPage";
import ShiftsPage from "./pages/ShiftsPage";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import AdminPledgesPage from "./pages/admin/AdminPledgesPage";
import AdminNeedsPage from "./pages/admin/AdminNeedsPage";
import AdminInventoryPage from "./pages/admin/AdminInventoryPage";
import AdminVolunteersPage from "./pages/admin/AdminVolunteersPage";
import AdminShiftsPage from "./pages/admin/AdminShiftsPage";
import AdminUsersPage from "./pages/admin/AdminUsersPage";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { PledgeProvider, usePledge } from "./context/PledgeContext";

function RootEntry() {
  const { user, loading, isAdmin } = useAuth();
  if (loading) return <p className="p-8">Loading...</p>;
  if (!user) return <LandingPage />;
  if (isAdmin) return <Navigate to="/admin" replace />;
  return <HomePage />;
}

function AppLayout() {
  const { pledgeCount } = usePledge();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar pledgeCount={pledgeCount} />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<RootEntry />} />
          <Route path="/needs" element={<ProtectedRoute><NeedsPage /></ProtectedRoute>} />
          <Route path="/needs/:id" element={<ProtectedRoute><NeedDetailPage /></ProtectedRoute>} />
          <Route path="/pledge" element={<ProtectedRoute><PledgePage /></ProtectedRoute>} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/account-deleted" element={<AccountDeletedPage />} />
          <Route path="/shifts" element={<ProtectedRoute><ShiftsPage /></ProtectedRoute>} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />

          <Route path="/account" element={<ProtectedRoute><AccountPage /></ProtectedRoute>} />
          <Route path="/my/pledges" element={<ProtectedRoute><MyPledgesPage /></ProtectedRoute>} />
          <Route path="/my/pledges/:id" element={<ProtectedRoute><PledgeDetailPage /></ProtectedRoute>} />
          <Route path="/volunteer/apply" element={<ProtectedRoute><VolunteerApplyPage /></ProtectedRoute>} />

          <Route path="/admin" element={<ProtectedRoute role="admin"><AdminLayout /></ProtectedRoute>}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="pledges" element={<AdminPledgesPage />} />
            <Route path="needs" element={<AdminNeedsPage />} />
            <Route path="inventory" element={<AdminInventoryPage />} />
            <Route path="volunteers" element={<AdminVolunteersPage />} />
            <Route path="shifts" element={<AdminShiftsPage />} />
            <Route path="users" element={<AdminUsersPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </div>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <PledgeProvider>
          <AppLayout />
        </PledgeProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}