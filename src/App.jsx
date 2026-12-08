import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { lazy, Suspense, useEffect, useRef } from 'react'
import AudioPlayerRoot from './components/AudioPlayerRoot.jsx'
import Footer from './components/Footer.jsx'
import Navbar from './components/Navbar.jsx'
import { AudioPlayerProvider } from './components/providers/AudioPlayerProvider.jsx'
import { LanguageProvider } from './components/providers/LanguageProvider.jsx'
import { ADMIN_AWAY_STORAGE_KEY, ADMIN_AWAY_TIMEOUT_MS } from './lib/adminSessionTimeout.js'

const Home = lazy(() => import('../app/page.jsx'))
const AnnouncementPopup = lazy(() => import('./components/AnnouncementPopup.jsx'))
const About = lazy(() => import('../app/about/page.jsx'))
const Contact = lazy(() => import('../app/contact/page.jsx'))
const Admin = lazy(() => import('../app/admin/page.jsx'))
const Announcements = lazy(() => import('../app/announcements/page.jsx'))
const Devotionals = lazy(() => import('../app/devotionals/page.jsx'))
const DevotionalPage = lazy(() => import('../app/devotionals/[slug]/page.jsx'))
const Events = lazy(() => import('../app/events/page.jsx'))
const DynamicEventPage = lazy(() => import('../app/events/[slug]/page.jsx'))
const HeartRoom = lazy(() => import('../app/events/heart-room/page.jsx'))
const Manual = lazy(() => import('../app/events/manual/page.jsx'))
const NationTakers = lazy(() => import('../app/events/nation-takers-webinar/page.jsx'))
const Rooted = lazy(() => import('../app/events/rooted/page.jsx'))
const Salvation = lazy(() => import('../app/events/understanding-salvation/page.jsx'))
const Unlearning = lazy(() => import('../app/events/unlearning-conference/page.jsx'))
const Give = lazy(() => import('../app/give/page.jsx'))
const MapPage = lazy(() => import('../app/map/page.jsx'))
const Ministries = lazy(() => import('../app/ministries/page.jsx'))
const NewBelievers = lazy(() => import('../app/new-believers/page.jsx'))
const PrayerRequests = lazy(() => import('../app/prayer-requests/page.jsx'))
const QuickLinks = lazy(() => import('../app/quick-links/page.jsx'))
const Sermons = lazy(() => import('../app/sermons/page.jsx'))
const Testimonies = lazy(() => import('../app/testimonies/page.jsx'))
const NotFound = lazy(() => import('../app/not-found.jsx'))

function RoutePage({ component: Component }) {
  return (
    <Suspense fallback={<p className="px-6 py-24 text-center">Loading page…</p>}>
      <Component />
    </Suspense>
  )
}

function AppRoutes() {
  const { pathname, hash } = useLocation()
  const previousPathname = useRef(pathname)
  const adminLogoutTimer = useRef(null)

  useEffect(() => {
    const titles = {
      '/': 'Home',
      '/about': 'About Us',
      '/announcements': 'Announcements',
      '/contact': 'Contact',
      '/admin': 'Admin workspace',
      '/staff': 'Admin workspace',
      '/devotionals': 'Devotionals',
      '/events': 'Events',
      '/events/heart-room': 'The Heart Room',
      '/events/manual': 'The Manual',
      '/events/nation-takers-webinar': 'Nation Takers Career Webinar',
      '/events/rooted': 'Find Us',
      '/events/understanding-salvation': 'Understanding Salvation',
      '/events/unlearning-conference': 'The Unlearning Conference',
      '/give': 'Give',
      '/map': 'Find Us',
      '/media': 'Watch & Listen',
      '/ministries': 'Ministries',
      '/new-believers': 'New Believers',
      '/prayer-requests': 'Prayer Requests',
      '/quick-links': 'Quick Links',
      '/sermons': 'Sermons',
      '/testimonies': 'Testimonies',
      '/live': 'Watch & Listen',
    }

    const title = titles[pathname] || (pathname.startsWith('/devotionals/') ? 'Devotional' : pathname.startsWith('/events/') ? 'Event' : 'Page Not Found')
    document.title = `${title} | Jubilee Christian Centre Church`
  }, [pathname])

  useEffect(() => {
    const previousPath = previousPathname.current

    if (pathname === '/admin' || pathname === '/staff') {
      if (adminLogoutTimer.current !== null) {
        window.clearTimeout(adminLogoutTimer.current)
        adminLogoutTimer.current = null
      }

      const awaySince = window.sessionStorage.getItem(ADMIN_AWAY_STORAGE_KEY)
      if (awaySince) {
        const awayDuration = Date.now() - Number(awaySince)
        if (!Number.isFinite(awayDuration) || awayDuration < ADMIN_AWAY_TIMEOUT_MS) {
          window.sessionStorage.removeItem(ADMIN_AWAY_STORAGE_KEY)
        }
      }
    } else if (previousPath === '/admin' || previousPath === '/staff') {
      const awaySince = Date.now()
      const awayMarker = String(awaySince)
      window.sessionStorage.setItem(ADMIN_AWAY_STORAGE_KEY, awayMarker)
      adminLogoutTimer.current = window.setTimeout(async () => {
        if (window.sessionStorage.getItem(ADMIN_AWAY_STORAGE_KEY) !== awayMarker) return

        try {
          const { supabase } = await import('./lib/supabase.js')
          if (!supabase) return

          const { error } = await supabase.auth.signOut()
          if (error) console.error('Unable to expire the admin session:', error)
        } catch (error) {
          console.error('Unable to expire the admin session:', error)
        }
      }, ADMIN_AWAY_TIMEOUT_MS)
    }

    previousPathname.current = pathname
  }, [pathname])

  return (
    <Routes>
      <Route path="/" element={<RoutePage component={Home} />} />
      <Route path="/about" element={<RoutePage component={About} />} />
      <Route path="/announcements" element={<RoutePage component={Announcements} />} />
      <Route path="/contact" element={<RoutePage key={hash} component={Contact} />} />
      <Route path="/admin" element={<RoutePage key="admin" component={Admin} />} />
      <Route path="/staff" element={<Navigate to="/admin" replace />} />
      <Route path="/devotionals" element={<RoutePage component={Devotionals} />} />
      <Route path="/devotionals/:slug" element={<RoutePage component={DevotionalPage} />} />
      <Route path="/events" element={<RoutePage component={Events} />} />
      <Route path="/events/:slug" element={<RoutePage component={DynamicEventPage} />} />
      <Route path="/events/heart-room" element={<RoutePage component={HeartRoom} />} />
      <Route path="/events/manual" element={<RoutePage component={Manual} />} />
      <Route path="/events/nation-takers-webinar" element={<RoutePage component={NationTakers} />} />
      <Route path="/events/rooted" element={<RoutePage component={Rooted} />} />
      <Route path="/events/understanding-salvation" element={<RoutePage component={Salvation} />} />
      <Route path="/events/unlearning-conference" element={<RoutePage component={Unlearning} />} />
      <Route path="/give" element={<RoutePage component={Give} />} />
      <Route path="/map" element={<RoutePage component={MapPage} />} />
      <Route path="/media" element={<RoutePage component={Sermons} />} />
      <Route path="/ministries" element={<RoutePage component={Ministries} />} />
      <Route path="/new-believers" element={<RoutePage component={NewBelievers} />} />
      <Route path="/prayer-requests" element={<RoutePage component={PrayerRequests} />} />
      <Route path="/quick-links" element={<RoutePage component={QuickLinks} />} />
      <Route path="/sermons" element={<Navigate to="/media#messages" replace />} />
      <Route path="/testimonies" element={<RoutePage component={Testimonies} />} />
      <Route path="/live" element={<Navigate to="/media#live" replace />} />
      <Route path="*" element={<RoutePage component={NotFound} />} />
    </Routes>
  )
}

function AppShell() {
  const { pathname } = useLocation()
  const isWorkspaceRoute = pathname === '/admin' || pathname === '/staff'

  return (
    <>
      {!isWorkspaceRoute && <Navbar />}
      {!isWorkspaceRoute && (
        <Suspense fallback={null}>
          <AnnouncementPopup />
        </Suspense>
      )}
      <main className={isWorkspaceRoute ? '' : 'pt-16 md:pt-20'}>
        <AppRoutes />
      </main>
      {!isWorkspaceRoute && <AudioPlayerRoot />}
      {!isWorkspaceRoute && <Footer />}
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <AudioPlayerProvider>
          <AppShell />
        </AudioPlayerProvider>
      </LanguageProvider>
    </BrowserRouter>
  )
}