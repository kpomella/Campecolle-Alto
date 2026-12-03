import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { GuestRulesPage } from './pages/GuestRulesPage';
import { DashboardPage } from './pages/DashboardPage';
import { PoliciesPage } from './pages/PoliciesPage';
import { InspectionsPage } from './pages/InspectionsPage';
import { TicketsPage } from './pages/TicketsPage';
import { FinesPage } from './pages/FinesPage';
import { MeetingsPage } from './pages/MeetingsPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { HelpPage } from './pages/HelpPage';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { firebaseUser, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 text-sm text-stone-500">
        Loading Campecolle Alto Portal...
      </div>
    );
  }
  if (!firebaseUser) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/guest-rules" element={<GuestRulesPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="policies" element={<PoliciesPage />} />
            <Route path="inspections" element={<InspectionsPage />} />
            <Route path="tickets" element={<TicketsPage />} />
            <Route path="fines" element={<FinesPage />} />
            <Route path="meetings" element={<MeetingsPage />} />
            <Route path="help" element={<HelpPage />} />
            <Route path="admin/users" element={<AdminUsersPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
