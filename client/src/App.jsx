import { LoadingSkeleton } from './components/KDHSkeleton';

import React, { Suspense, lazy, useEffect } from 'react';
import {
  BrowserRouter,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';

// Homepage components
import Header from './components/Header';
import Hero from './components/Hero';
import About from './components/About';
import Skills from './components/Skills';
import Experience from './components/Experience';
import Projects from './components/Projects';
import Reviews from './components/Reviews';
import Contact from './components/Contact';
import Footer from './components/Footer';
import SiteMeta from './components/SiteMeta';
import VisitorActivity from './components/VisitorActivity';

import PreviousSectionButton from './components/PreviousSectionButton';


// Admin route protection
const ProtectedAdmin = lazy(() => import('./pages/Admin/ProtectedAdmin'));

// Lazy-loaded public pages
const AllProjects = lazy(() =>
  import('./pages/AllProjects/AllProjects')
);

const ProjectOverview = lazy(() =>
  import('./pages/ProjectOverview/ProjectOverview')
);

const RequestProject = lazy(() =>
  import('./pages/RequestProject/RequestProject')
);

const Services = lazy(() =>
  import('./pages/RequestProject/Services')
);

const Privacy = lazy(() =>
  import('./pages/Legal/Privacy')
);

const Terms = lazy(() =>
  import('./pages/Legal/Terms')
);

const NotFound = lazy(() =>
  import('./pages/NotFound')
);

const AdminForgotPassword = lazy(() => import('./pages/Admin/AdminPassword').then(m => ({default:m.AdminForgotPassword})));
const AdminResetPassword = lazy(() => import('./pages/Admin/AdminPassword').then(m => ({default:m.AdminResetPassword})));
const ClientAuth = lazy(() => import('./pages/Client/ClientAuth').then(m => ({default:m.ClientAuth})));
const ClientAccount = lazy(() => import('./pages/Client/ClientAuth').then(m => ({default:m.ClientAccount})));
const ClientWorkspace = lazy(() => import('./pages/Client/ClientWorkspace'));
const ClientReset = lazy(() => import('./pages/Client/ClientAuth').then(m => ({default:m.ClientReset})));
const AdminSEO = lazy(() => import('./pages/Admin/AdminSEO'));
const AdminActivity = lazy(() => import('./pages/Admin/AdminActivity'));
const AdminOverview = lazy(() => import('./pages/Admin/AdminOverview'));
const AdminSecurity = lazy(() => import('./pages/Admin/AdminSecurity'));
// Lazy-loaded admin pages
const AdminLogin = lazy(() =>
  import('./pages/Admin/AdminLogin')
);

const AdminDashboard = lazy(() =>
  import('./pages/Admin/AdminDashboard')
);

const AdminMessages = lazy(() =>
  import('./pages/Admin/AdminMessages')
);

const AdminSkills = lazy(() =>
  import('./pages/Admin/AdminSkills')
);

const AdminAbout = lazy(() =>
  import('./pages/Admin/AdminAbout')
);

const AdminExperience = lazy(() =>
  import('./pages/Admin/AdminExperience')
);

const AdminReviews = lazy(() =>
  import('./pages/Admin/AdminReviews')
);

const AdminMedia = lazy(() =>
  import('./pages/Admin/AdminMedia')
);

const AdminEnquiries = lazy(() =>
  import('./pages/Admin/AdminEnquiries')
);

// Homepage
function HomePage() {
  return (
    <main id="main-content">
      <Hero />

      {/* Featured work appears early for recruiters and clients */}
      <Projects />

      <About />
      <Skills />
      <Experience />
      <Reviews />
      <Contact />
    </main>
  );
}

// Handle homepage section navigation and page changes
function ScrollToHash() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      });
      return;
    }

    const timeout = window.setTimeout(() => {
      try {
        const id = decodeURIComponent(hash.substring(1));
        const target = document.getElementById(id);

        if (!target) return;

        // Account for the fixed 72px header
        const headerOffset = 88;

        const position =
          target.getBoundingClientRect().top +
          window.scrollY -
          headerOffset;

        window.scrollTo({
          top: Math.max(0, position),
          behavior: 'smooth',
        });
      } catch {
        // Ignore malformed URL fragments
      }
    }, 150);

    return () => window.clearTimeout(timeout);
  }, [pathname, hash]);

  return null;
}

function AppContent() {
  const { pathname } = useLocation();

  const isAdminPage =
    pathname === '/admin' ||
    pathname.startsWith('/admin/');

  return (
    <div className="min-h-screen bg-[#FFFCF2] dark:bg-[#111111]">
      <ScrollToHash />

      <SiteMeta />
      {!isAdminPage && !pathname.startsWith('/client/') && <VisitorActivity />}

      {!isAdminPage && <Header />}

      <Suspense
        fallback={
          <main className="container-custom section-padding">
            <LoadingSkeleton label="Loading page" />
          </main>
        }
      >
        <Routes>
          {/* Public pages */}
          <Route path="/" element={<HomePage />} />

          <Route
            path="/projects"
            element={<AllProjects />}
          />

          <Route
            path="/project-overview/:slug"
            element={<ProjectOverview />}
          />

          <Route
            path="/services"
            element={<Services />}
          />

          <Route
            path="/request-project"
            element={<RequestProject />}
          />

          <Route
            path="/privacy"
            element={<Privacy />}
          />

          <Route
            path="/terms"
            element={<Terms />}
          />

          <Route path="/client/login" element={<ClientAuth key="login" mode="login" />} />
          <Route path="/client/register" element={<ClientAuth key="register" mode="register" />} />
          <Route path="/client/forgot-password" element={<ClientAuth key="forgot" mode="forgot" />} />
          <Route path="/client/reset-password" element={<ClientReset />} />
          <Route path="/client/account" element={<ClientAccount />} />
          <Route path="/client/workspace" element={<ClientWorkspace />} />
          {/* Admin authentication */}
          <Route
            path="/admin/login"
            element={<AdminLogin />}
          />

          <Route path="/admin/forgot-password" element={<AdminForgotPassword />} />
          <Route path="/admin/reset-password" element={<AdminResetPassword />} />
          {/* Protected admin pages */}
          <Route
            path="/admin"
            element={
              <ProtectedAdmin>
                <AdminOverview />
              </ProtectedAdmin>
            }
          />

          <Route
            path="/admin/messages"
            element={
              <ProtectedAdmin>
                <AdminMessages />
              </ProtectedAdmin>
            }
          />

          <Route
            path="/admin/skills"
            element={
              <ProtectedAdmin>
                <AdminSkills />
              </ProtectedAdmin>
            }
          />

          <Route
            path="/admin/about"
            element={
              <ProtectedAdmin>
                <AdminAbout />
              </ProtectedAdmin>
            }
          />

          <Route
            path="/admin/experience"
            element={
              <ProtectedAdmin>
                <AdminExperience />
              </ProtectedAdmin>
            }
          />

          <Route
            path="/admin/reviews"
            element={
              <ProtectedAdmin>
                <AdminReviews />
              </ProtectedAdmin>
            }
          />

          <Route
            path="/admin/media"
            element={
              <ProtectedAdmin>
                <AdminMedia />
              </ProtectedAdmin>
            }
          />

          <Route
            path="/admin/enquiries"
            element={
              <ProtectedAdmin>
                <AdminEnquiries />
              </ProtectedAdmin>
            }
          />

          <Route path="/admin/projects" element={<ProtectedAdmin><AdminDashboard /></ProtectedAdmin>} />
          <Route path="/admin/security" element={<ProtectedAdmin><AdminSecurity /></ProtectedAdmin>} />
          <Route path="/admin/activity" element={<ProtectedAdmin><AdminActivity /></ProtectedAdmin>} />
          <Route path="/admin/clients" element={<ProtectedAdmin><ClientWorkspace admin /></ProtectedAdmin>} />
          <Route path="/admin/seo" element={<ProtectedAdmin><AdminSEO /></ProtectedAdmin>} />
          {/* Catch unknown URLs */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>


{!isAdminPage && <Footer />}
{!isAdminPage && <PreviousSectionButton />}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
