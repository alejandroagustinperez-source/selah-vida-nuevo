import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/AppLayout';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Problem from './components/Problem';
import Solution from './components/Solution';
import Verse from './components/Verse';
import HowItWorks from './components/HowItWorks';
import Pricing from './components/Pricing';
import FinalCta from './components/FinalCta';
import Footer from './components/Footer';
import Divider from './components/Divider';
import Login from './pages/Login';
import Register from './pages/Register';
import Chat from './pages/Chat';
import Music from './pages/Music';
import Games from './pages/Games';
import Canvas from './pages/Canvas';
import Prayer from './pages/Prayer';
import Admin from './pages/Admin';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';
import Terminos from './pages/Terminos';
import Contact from './pages/Contact';
import Blog from './pages/Blog';
import BlogArticle from './pages/BlogArticle';
import Kids from './pages/Kids';
import KidsStory from './pages/KidsStory';
import AdminKids from './pages/AdminKids';
import AuthCallback from './pages/AuthCallback';
import RafaelWidget from './components/RafaelWidget';
import ScrollToTop from './components/ScrollToTop';

function HomePage() {
  useEffect(() => {
    const target = sessionStorage.getItem('scrollTo');
    if (target) {
      sessionStorage.removeItem('scrollTo');
      setTimeout(() => {
        const el = document.getElementById(target);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 300);
    }
  }, []);

  return (
    <div className="font-body bg-sv-cream text-sv-ink">
      <Navbar />
      <main>
        <Hero />
        <Problem />
        <HowItWorks />
        <Solution />
        <Verse />
        <Pricing />
        <FinalCta />
      </main>
      <Footer />
      <Privado><RafaelWidget /></Privado>
    </div>
  );
}

// Clarity no guarda los textos de lo que va adentro (conversaciones, oraciones, datos de usuarios).
function Privado({ children }) {
  return <div data-clarity-mask="true" style={{ display: 'contents' }}>{children}</div>;
}

function ProtectedLayout({ children }) {
  return (
    <Privado>
      <ProtectedRoute>
        <AppLayout>{children}</AppLayout>
      </ProtectedRoute>
    </Privado>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthProvider>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<Privado><Navbar /><Login /></Privado>} />
          <Route path="/register" element={<Privado><Navbar /><Register /></Privado>} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/chat" element={<ProtectedLayout><Chat /></ProtectedLayout>} />
          <Route path="/music" element={<ProtectedLayout><Music /></ProtectedLayout>} />
          <Route path="/games" element={<ProtectedLayout><Games /></ProtectedLayout>} />
          <Route path="/canvas" element={<ProtectedLayout><Canvas /></ProtectedLayout>} />
          <Route path="/prayer" element={<ProtectedLayout><Prayer /></ProtectedLayout>} />
          <Route path="/admin" element={<ProtectedLayout><Admin /></ProtectedLayout>} />
          <Route path="/admin/ninos" element={<ProtectedLayout><AdminKids /></ProtectedLayout>} />
          <Route path="/ninos" element={<><Navbar /><Kids /><Divider /><Footer /></>} />
          <Route path="/ninos/:slug" element={<><Navbar /><KidsStory /><Footer /></>} />
          <Route path="/privacy" element={<><Navbar /><Privacy /></>} />
          <Route path="/terms" element={<><Navbar /><Terms /></>} />
          <Route path="/terminos" element={<><Navbar /><Terminos /></>} />
          <Route path="/contacto" element={<><Navbar /><Contact /><Divider /><Footer /></>} />
          <Route path="/blog" element={<><Navbar /><Blog /><Footer /></>} />
          <Route path="/blog/:slug" element={<><Navbar /><BlogArticle /><Footer /></>} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
