import { AccreditationPage } from './features/accreditation/AccreditationPage'
import { DpoRecommendationsPage } from './features/dpo/DpoRecommendationsPage'
import { HrReportPage } from './features/hr/HrReportPage'
import { MethodistPage } from './features/methodist/MethodistPage'
import { SiteApp } from './features/site/SiteApp'

export default function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  const demo =
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search).get('demo') === '1'

  if (demo) {
    if (path === '/accreditation') return <AccreditationPage demo />
    if (path === '/dpo') return <DpoRecommendationsPage demo standalone />
    if (path === '/dpo/methodist') return <MethodistPage demo standalone />
    if (path === '/dpo/hr') return <HrReportPage demo standalone />
  }

  return <SiteApp path={path} />
}
