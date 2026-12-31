import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useEffect, useState, useRef } from 'react';
import { X } from 'lucide-react';
import AOS from 'aos';
import 'aos/dist/aos.css';
import { AuthProvider } from './contexts/AuthContext';
import { LanguageProvider } from './contexts/LanguageContext';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollToTop from './components/ScrollToTop';

// Public Layout & Pages
import MainLayout from './layouts/MainLayout';
import Home from './pages/Home';
import AboutUs from './pages/AboutUs';
import Ministries from './pages/Ministries';
import Fellowship from './pages/Fellowship';
import RhemaWords from './pages/RhemaWords';
import Gallery from './pages/Gallery';
import Resources from './pages/Resources';
import Contact from './pages/Contact';
import Donate from './pages/Donate';
import NotFound from './pages/NotFound';

// Admin Layout & Pages
import AdminLayout from './layouts/AdminLayout';
import Login from './pages/admin/Login';
import Dashboard from './pages/admin/Dashboard';
import AddRhema from './pages/admin/AddRhema';
import RhemaLibrary from './pages/admin/RhemaLibrary';
import Categories from './pages/admin/Categories';
import MediaLibrary from './pages/admin/MediaLibrary';
import Settings from './pages/admin/Settings';
import Events from './pages/admin/Events';
import Popups from './pages/admin/Popups';
import GalleryAdmin from './pages/admin/GalleryAdmin';
import Subscribers from './pages/admin/Subscribers';
import Playlists from './pages/admin/Playlists';
import UserManual from './pages/admin/UserManual';
import Notifications from './pages/admin/Notifications';

function App() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const bannerRef = useRef(null);

  useEffect(() => {
    AOS.init({
      duration: 800,
      once: true,
    });

    const handleOnline = () => {
      setIsOnline(true);
      setBannerDismissed(false);
    };
    const handleOffline = () => {
      setIsOnline(false);
      setBannerDismissed(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const showOfflineBanner = !isOnline && !bannerDismissed;

  // Keep fixed header offset exactly matched to the banner height on all screen sizes
  useEffect(() => {
    const root = document.documentElement;
    if (!showOfflineBanner || !bannerRef.current) {
      root.style.setProperty('--offline-banner-h', '0px');
      return;
    }

    const updateHeight = () => {
      if (bannerRef.current) {
        root.style.setProperty('--offline-banner-h', `${bannerRef.current.offsetHeight}px`);
      }
    };

    updateHeight();
    const ro = new ResizeObserver(updateHeight);
    ro.observe(bannerRef.current);
    window.addEventListener('resize', updateHeight);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateHeight);
      root.style.setProperty('--offline-banner-h', '0px');
    };
  }, [showOfflineBanner]);

  return (
    <LanguageProvider>
      <AuthProvider>
        <div
          ref={bannerRef}
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            zIndex: 1100,
            backgroundColor: '#ef4444',
            color: '#ffffff',
            padding: '0.6rem 2.75rem 0.6rem 1rem',
            fontWeight: 600,
            fontSize: 'clamp(0.8rem, 2.2vw, 0.92rem)',
            lineHeight: 1.4,
            boxShadow: '0 4px 12px rgba(0,0,0,0.18)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            transform: showOfflineBanner ? 'translateY(0)' : 'translateY(-100%)',
            opacity: showOfflineBanner ? 1 : 0,
            pointerEvents: showOfflineBanner ? 'auto' : 'none',
            transition: 'transform 0.3s ease, opacity 0.25s ease',
          }}
        >
          <span>⚠️ You have a slow or disconnected internet connection. Some features may be unavailable.</span>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Close offline message"
            style={{
              position: 'absolute',
              right: '0.65rem',
              top: '50%',
              transform: 'translateY(-50%)',
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              border: 'none',
              background: 'rgba(255,255,255,0.2)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              padding: 0,
              flexShrink: 0,
            }}
          >
            <X size={16} />
          </button>
        </div>
      <Toaster position="top-center" />
      <Router>
        <ScrollToTop />
        <Routes>
          
          {/* Public Website Routes */}
          <Route path="/" element={<MainLayout />}>
            <Route index element={<Home />} />
            <Route path="about" element={<AboutUs />} />
            <Route path="ministries" element={<Ministries />} />
            <Route path="fellowship" element={<Fellowship />} />
            <Route path="rhema" element={<RhemaWords />} />
            <Route path="gallery" element={<Gallery />} />
            <Route path="resources" element={<Resources />} />
            <Route path="contact" element={<Contact />} />
            <Route path="donate" element={<Donate />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Admin Login Route (Unprotected) */}
          <Route path="/admin/login" element={<Login />} />
          
          {/* Admin Dashboard Routes (Protected) */}
          <Route path="/admin" element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }>
            {/* Redirect /admin to /admin/dashboard */}
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="rhema/add" element={<AddRhema />} />
            <Route path="rhema/edit/:id" element={<AddRhema />} />
            <Route path="rhema/library" element={<RhemaLibrary />} />
            <Route path="categories" element={<Categories />} />
            <Route path="events" element={<Events />} />
            <Route path="popups" element={<Popups />} />
            <Route path="gallery" element={<GalleryAdmin />} />
            <Route path="subscribers" element={<Subscribers />} />
            <Route path="playlists" element={<Playlists />} />
            <Route path="media" element={<MediaLibrary />} />
            <Route path="settings" element={<Settings />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="manual" element={<UserManual />} />
          </Route>

        </Routes>
      </Router>
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
