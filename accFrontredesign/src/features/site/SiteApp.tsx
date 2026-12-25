import { useEffect, useState, type ComponentProps, type FormEvent, type ReactNode } from 'react'
import { readSession, register, signIn, signOut, type SessionProfile } from '../../api/accreditationAuth'
import { DpoRecommendationsPage } from '../dpo/DpoRecommendationsPage'
import { HrReportPage } from '../hr/HrReportPage'
import { MethodistPage } from '../methodist/MethodistPage'
import './site.css'
import { AccreditationPage } from '../accreditation/AccreditationPage'
import { ProfileAvatar, ProfilePhoto } from './ProfilePhoto'
import { EmployeeSummary } from './EmployeeSummary'
import { SiteBrand } from './SiteBrand'
import { SiteIcon } from './SiteIcon'
import { AdminRolesPage } from '../admin/AdminRolesPage'
import { saveProfileDetails, type ProfileDetails } from '../../api/accreditationAuth'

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

const navigationIcons = new Map<string, ComponentProps<typeof SiteIcon>['name']>([
  ['/accreditation', 'accreditation'],
  ['/profile', 'profile'],
  ['/admin', 'roles'],
  ['/dpo', 'learning'],
  ['/dpo/methodist', 'catalog'],
  ['/dpo/hr', 'report'],
] as const)

const roleNames: Record<string, string> = {
  user: 'Сотрудник',
  methodist: 'Методист',
  hr: 'HR',
  admin: 'Администратор',
}

function linksFor(role: string) {
  if (role === 'user') return employeeLinks
  if (role === 'methodist') return [...methodistLinks, { href: '/profile', label: 'Личный кабинет' }]
  if (role === 'hr') return [...hrLinks, { href: '/profile', label: 'Личный кабинет' }]
  if (role === 'admin') return [
    { href: '/admin', label: 'Управление ролями' },
    ...methodistLinks,
    ...hrLinks,
    { href: '/profile', label: 'Личный кабинет' },
  ]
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

function ProfileMenu({ profile }: { profile: SessionProfile }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const name = displayName(profile)

  async function logout() {
    setBusy(true)
    setError('')
    try {
      await signOut()
      window.location.replace('/')
    } catch (reason) {
      setError(messageOf(reason))
      setBusy(false)
    }
  }

  return (
    <details
      className="site-account"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !event.currentTarget.open) return
        event.currentTarget.open = false
        event.currentTarget.querySelector('summary')?.focus()
      }}
    >
      <summary className="site-account__toggle" aria-label={`Меню профиля: ${name}`}>
        <ProfileAvatar name={name} photo={profile.photo} />
        <span className="site-account__name">{name}</span>
      </summary>
      <div className="site-account__panel">
        <div className="site-account__identity">
          <strong>{name}</strong>
          <span>{roleNames[profile.role] ?? profile.role}</span>
        </div>
        <a className="site-account__action" href="/profile"><SiteIcon name="profile" />Личный кабинет</a>
        <button className="site-account__action" type="button" disabled={busy} onClick={() => void logout()}>
          <SiteIcon name="logout" />
          {busy ? 'Выходим…' : 'Выйти'}
        </button>
        {error && <p className="site-error" role="alert">{error}</p>}
      </div>
    </details>
  )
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
  const navigation = links.length > 0 && (
    <nav className="site-menu" aria-label="Основное меню">
      {links.map((link) => {
        const icon = navigationIcons.get(link.href)
        return (
          <a key={link.href} href={link.href} aria-current={activePath === link.href ? 'page' : undefined}>
            {icon && <SiteIcon name={icon} />}
            {link.label}
          </a>
        )
      })}
    </nav>
  )

  return (
    <div className="site-shell">
      <header className="site-header">
        <div className="site-header__inner">
          <SiteBrand />

          {navigation && <>
            <div className="site-nav-desktop">{navigation}</div>
            <details className="site-nav-mobile">
              <summary>Разделы</summary>
              {navigation}
            </details>
          </>}

          {profile && <ProfileMenu profile={profile} />}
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
  const [registration, setRegistration] = useState(false)
  const [notice, setNotice] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const element = event.currentTarget
    const form = new FormData(element)
    const login = String(form.get('login') ?? '').trim()
    const password = String(form.get('password') ?? '')
    setNotice('')
    if (registration && password !== form.get('passwordConfirmation')) {
      setError('Пароли не совпадают.')
      return
    }

    setBusy(true)
    setError('')

    try {
      if (registration) {
        await register(login, password)
        element.reset()
        setRegistration(false)
        setNotice('Аккаунт создан. Войдите с этой почтой и паролем.')
      } else {
        onSignedIn(await signIn(login, password))
      }
    } catch (reason) {
      setError(messageOf(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="site-content site-content--login">
      <div className="site-card">
        <h1>{registration ? 'Регистрация' : 'Вход'}</h1>
        <p className="site-muted">
          {registration ? 'Укажите почту и придумайте пароль.' : 'Войдите, чтобы открыть свой рабочий раздел.'}
        </p>
        {notice && <p role="status">{notice}</p>}

        <form key={String(registration)} className="site-form" onSubmit={(event) => void submit(event)}>
          <label>
            Почта
            <input name="login" type="email" autoComplete="username" required disabled={busy} />
          </label>

          <label>
            Пароль
            <input
              name="password"
              type="password"
              autoComplete={registration ? 'new-password' : 'current-password'}
              required
              disabled={busy}
            />
          </label>
          {registration && (
            <label>
              Повторите пароль
              <input name="passwordConfirmation" type="password" autoComplete="new-password" required disabled={busy} />
            </label>
          )}

          {error && <p className="site-error" role="alert">{error}</p>}

          <button className="site-button" type="submit" disabled={busy}>
            {registration
              ? (busy ? 'Создаём аккаунт…' : 'Создать аккаунт')
              : (busy ? 'Входим…' : 'Войти')}
          </button>
        </form>
        <button
          className="site-form-toggle"
          type="button"
          disabled={busy}
          onClick={() => {
            setRegistration(!registration)
            setNotice('')
            setError('')
          }}
        >
          {registration ? 'Вернуться ко входу' : 'Зарегистрироваться'}
        </button>
      </div>
    </section>
  )
}

function ProfilePage({ profile, onPhotoSaved }: {
  profile: SessionProfile
  onPhotoSaved: (profile: SessionProfile) => void
}) {
  const isEmployee = profile.role === 'user'
  const isAdmin = profile.role === 'admin'
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ error: boolean; text: string }>()
  const editableFields = [
    ['lastName', 'Фамилия'],
    ['firstName', 'Имя'],
    ['midName', 'Отчество'],
  ] as const
  const workInputs = [
    ['department', 'Подразделение'],
    ['position', 'Должность'],
  ] as const
  const employeeFields = [
    ['area', 'Направление'],
    ['target_role', 'Целевая должность'],
  ] as const
  const inputs = [
    ...editableFields,
    ...(isAdmin ? [] : workInputs),
    ...(isEmployee ? employeeFields : []),
  ]

  async function saveDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const form = new FormData(event.currentTarget)
    const changes: ProfileDetails = {}
    for (const [key] of inputs) changes[key] = String(form.get(key) ?? '').trim()
    if (!changes.firstName || !changes.lastName) {
      setFeedback({ error: true, text: 'Укажите имя и фамилию.' })
      return
    }
    setSaving(true)
    setFeedback(undefined)
    try {
      onPhotoSaved(await saveProfileDetails(profile, changes))
      setEditing(false)
      setFeedback({ error: false, text: 'Профиль сохранён.' })
    } catch (error) {
      setFeedback({ error: true, text: messageOf(error) })
    } finally {
      setSaving(false)
    }
  }
  const personalFields = [
    ['Имя', profile.firstName],
    ['Фамилия', profile.lastName],
    ['Отчество', profile.midName],
  ] as const
  const workFields = [
    ['Подразделение', profile.department],
    ['Должность', profile.position],
  ] as const
  const developmentFields = [
    ['Направление', profile.area],
    ['Целевая роль', profile.target_role],
  ] as const
  const fields = isEmployee
    ? [...personalFields, ...workFields, ...developmentFields]
    : [
        ...personalFields,
        ['Роль в системе', roleNames[profile.role] ?? profile.role] as const,
        ...(isAdmin ? [] : workFields.filter(([, value]) => displayValue(value) !== '—')),
      ]

  return (
    <section className="site-content site-content--profile">
      <div className="site-card">
        <h1>Мой профиль</h1>
        <p className="site-muted">Персональные данные и сведения о работе.</p>

        <ProfilePhoto name={displayName(profile)} profile={profile} onSaved={onPhotoSaved} />

        {editing ? (
          <form className="site-form site-admin-form" onSubmit={(event) => void saveDetails(event)}>
            {inputs.map(([key, label]) => (
              <label key={key}>
                {label}
                <input name={key} defaultValue={displayValue(profile[key]) === '—' ? '' : profile[key] ?? ''}
                  required={key === 'firstName' || key === 'lastName'} disabled={saving} />
              </label>
            ))}
            <div className="site-admin-actions">
              <button className="site-button" disabled={saving} type="submit">{saving ? 'Сохраняем…' : 'Сохранить профиль'}</button>
              <button className="site-button site-photo__choose" disabled={saving} type="button"
                onClick={() => { setEditing(false); setFeedback(undefined) }}>Отмена</button>
            </div>
          </form>
        ) : <><dl className="site-profile-grid">
          {fields.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{displayValue(value)}</dd>
            </div>
          ))}
        </dl>
        <div className="site-form">
          <button className="site-button site-photo__choose" type="button"
            onClick={() => { setEditing(true); setFeedback(undefined) }}>
            {displayValue(profile.firstName) === '—' || displayValue(profile.lastName) === '—'
              ? 'Заполнить профиль' : 'Редактировать профиль'}
          </button>
        </div></>}
        {feedback && <p className={feedback.error ? 'site-error' : undefined}
          role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
      </div>
      {isEmployee && <EmployeeSummary key={profile.uid} />}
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

  if (activePath !== '/profile' && !links.some((link) => link.href === activePath)) {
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
    page = (
      <ProfilePage
        profile={profile}
        onPhotoSaved={(saved) => {
          setSession((current) => current.status === 'ready' && current.profile.uid === saved.uid
            ? { status: 'ready', profile: saved }
            : current)
        }}
      />
    )
  } else if (activePath === '/accreditation') {
    page = <AccreditationPage />
  } else if (activePath === '/dpo') {
    page = <DpoRecommendationsPage />
  } else if (activePath === '/dpo/methodist') {
    page = <MethodistPage />
  } else if (activePath === '/admin') {
    page = <AdminRolesPage adminUid={profile.uid} />
  } else {
    page = <HrReportPage />
  }

  return (
    <SiteLayout profile={profile} activePath={activePath}>
      {page}
    </SiteLayout>
  )
}
