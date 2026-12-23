import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import MenuPage from './pages/MenuPage';
import TablesPage from './pages/TablesPage';
import ReservationsPage from './pages/ReservationsPage';
import ReservationDetailPage from './pages/ReservationDetailPage';
import ReservationFormPage from './pages/ReservationFormPage';
import HomePage from './pages/HomePage';
import ChefSuggestionPage from './pages/ChefSuggestionPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="app-layout">
          <Navbar />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route
                path="/reservations"
                element={
                  <ProtectedRoute>
                    <ReservationsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reservations/new"
                element={
                  <ProtectedRoute>
                    <ReservationFormPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reservations/:id"
                element={
                  <ProtectedRoute>
                    <ReservationDetailPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reservations/:id/edit"
                element={
                  <ProtectedRoute>
                    <ReservationFormPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/menu" element={<MenuPage />} />
              <Route path="/sefin-onerisi" element={<ChefSuggestionPage />} />
              <Route path="/tables" element={<TablesPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <footer className="site-footer">
            Hayat Lokantası · Tüm Hakları Saklıdır
          </footer>

        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}