import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { readSession, signIn, type SessionProfile } from '../../api/accreditationAuth'
import { DpoRecommendationsPage } from '../dpo/DpoRecommendationsPage'
import { HrReportPage } from '../hr/HrReportPage'
import { MethodistPage } from '../methodist/MethodistPage'
import './site.css'
import { AccreditationPage } from '../accreditation/AccreditationPage'

type SessionView =
  | { status: 'loading' }
  | { status: 'guest' }
  | { status: 'ready'; profile: SessionProfile }
  | { status: 'error'; message: string }

const employeeLinks = [
  { href: '/profile', label: 'Личный кабинет' },
  { href: '/accreditation', label: 'Аккредитация' },
  { href: '/dpo', label: 'Подбор и обучение' },
]

const methodistLinks = [
  { href: '/dpo/methodist', label: 'Каталог курсов' },
]

const hrLinks = [
  { href: '/dpo/hr', label: 'Отчёт по обучению' },
]

function linksFor(role: string) {
  if (role === 'user') return employeeLinks
  if (role === 'methodist') return methodistLinks
  if (role === 'hr') return hrLinks
  return []
}

function displayValue(value: string | null | undefined): string {
  const text = value?.trim()
  if (!text || /^(none|null)$/i.test(text)) return '—'
  return text
}

function displayName(profile: SessionProfile): string {
  const parts = [profile.firstName, profile.lastName]
    .map(displayValue)
    .filter((part) => part !== '—')

  return parts.join(' ') || 'Личный кабинет'
}

function messageOf(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Не удалось связаться с сервисом входа.'
}

function SiteLayout({
  children,
  profile,
  activePath = '',
}: {
  children: ReactNode
  profile?: SessionProfile
  activePath?: string
}) {
  const links = profile ? linksFor(profile.role) : []

  return (
    <div className="site-shell">
      <header className="site-header">
        <div className="site-header__inner">
          <a className="site-brand" href="/">
            <strong>Accreditation Zone</strong>
            <span>Платформа профессионального развития</span>
          </a>

          {links.length > 0 && (
            <nav className="site-menu" aria-label="Основное меню">
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  aria-current={activePath === link.href ? 'page' : undefined}
                >
                  {link.label}
                </a>
              ))}
            </nav>
          )}

          {profile && <span className="site-user">{displayName(profile)}</span>}
        </div>
      </header>

      <main>{children}</main>
    </div>
  )
}

function LoginPage({
  onSignedIn,
}: {
  onSignedIn: (profile: SessionProfile) => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const login = String(form.get('login') ?? '').trim()
    const password = String(form.get('password') ?? '')

    setBusy(true)
    setError('')

    try {
      onSignedIn(await signIn(login, password))
    } catch (reason) {
      setError(messageOf(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="site-content site-content--login">
      <div className="site-card">
        <h1>Вход</h1>
        <p className="site-muted">Войдите, чтобы открыть свой рабочий раздел.</p>

        <form className="site-form" onSubmit={(event) => void submit(event)}>
          <label>
            Почта
            <input name="login" type="email" autoComplete="username" required disabled={busy} />
          </label>

          <label>
            Пароль
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
              disabled={busy}
            />
          </label>

          {error && <p className="site-error" role="alert">{error}</p>}

          <button className="site-button" type="submit" disabled={busy}>
            {busy ? 'Входим…' : 'Войти'}
          </button>
        </form>
      </div>
    </section>
  )
}

function ProfilePage({ profile }: { profile: SessionProfile }) {
  const fields = [
    ['Имя', profile.firstName],
    ['Фамилия', profile.lastName],
    ['Отчество', profile.midName],
    ['Подразделение', profile.department],
    ['Должность', profile.position],
    ['Направление', profile.area],
    ['Целевая роль', profile.target_role],
  ] as const

  return (
    <section className="site-content">
      <div className="site-card">
        <h1>Мой профиль</h1>
        <p className="site-muted">Персональные данные и сведения о работе.</p>

        <div className="site-profile-name">{displayName(profile)}</div>

        <dl className="site-profile-grid">
          {fields.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{displayValue(value)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

export function SiteApp({ path }: { path: string }) {
  const [session, setSession] = useState<SessionView>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true

    void readSession()
      .then((profile) => {
        if (!active) return
        setSession(profile ? { status: 'ready', profile } : { status: 'guest' })
      })
      .catch((error) => {
        if (active) setSession({ status: 'error', message: messageOf(error) })
      })

    return () => { active = false }
  }, [attempt])

  if (session.status === 'loading') {
    return (
      <SiteLayout>
        <p className="site-content" role="status">Проверяем вход…</p>
      </SiteLayout>
    )
  }

  if (session.status === 'error') {
    return (
      <SiteLayout>
        <section className="site-content">
          <div className="site-card">
            <h1>Не удалось открыть сайт</h1>
            <p className="site-error" role="alert">{session.message}</p>
            <button
              className="site-button"
              type="button"
              onClick={() => {
                setSession({ status: 'loading' })
                setAttempt((value) => value + 1)
              }}
            >
              Повторить
            </button>
          </div>
        </section>
      </SiteLayout>
    )
  }

  if (session.status === 'guest') {
    return (
      <SiteLayout>
        <LoginPage
          onSignedIn={(profile) => {
            const home = linksFor(profile.role)[0]?.href
            if (home) window.location.replace(home)
            else setSession({ status: 'ready', profile })
          }}
        />
      </SiteLayout>
    )
  }

  const { profile } = session
  const links = linksFor(profile.role)
  const activePath = path === '/' ? links[0]?.href : path

  let page: ReactNode

  if (!links.some((link) => link.href === activePath)) {
    page = (
      <section className="site-content">
        <div className="site-card">
          <h1>Раздел недоступен</h1>
          <p className="site-muted">У вашей роли нет доступа к этой странице.</p>
          {links[0] && <a className="site-link" href={links[0].href}>В рабочий раздел</a>}
        </div>
      </section>
    )
  } else if (activePath === '/profile') {
    page = <ProfilePage profile={profile} />
  } else if (activePath === '/accreditation') {
    page = <AccreditationPage />
  } else if (activePath === '/dpo') {
    page = <DpoRecommendationsPage />
  } else if (activePath === '/dpo/methodist') {
    page = <MethodistPage />
  } else {
    page = <HrReportPage />
  }

  return (
    <SiteLayout profile={profile} activePath={activePath}>
      {page}
    </SiteLayout>
  )
}
