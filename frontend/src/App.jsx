import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminLayout from "./components/AdminLayout";
import HomePage from "./pages/HomePage";
import NeedsPage from "./pages/NeedsPage";
import NeedDetailPage from "./pages/NeedDetailPage";
import PledgePage from "./pages/PledgePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import VerifyEmailPage from "./pages/VerifyEmailPage";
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
import AdminEmailsPage from "./pages/admin/AdminEmailsPage";
import { AuthProvider } from "./context/AuthContext";
import { PledgeProvider, usePledge } from "./context/PledgeContext";

function AppLayout() {
  const { pledgeCount } = usePledge();

  return (
    <>
      <Navbar pledgeCount={pledgeCount} />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/needs" element={<NeedsPage />} />
        <Route path="/needs/:id" element={<NeedDetailPage />} />
        <Route path="/pledge" element={<PledgePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/account-deleted" element={<AccountDeletedPage />} />
        <Route path="/shifts" element={<ShiftsPage />} />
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
          <Route path="emails" element={<AdminEmailsPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <Footer />
    </>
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