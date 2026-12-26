import { useState, type FormEvent } from 'react'
import { assignRole, assignableRoles, type AssignableRole } from '../../api/accreditationAdmin'
import { AuthApiError } from '../../api/accreditationAuth'
import { QuestionImport } from './QuestionImport'

const uuidPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i

export function AdminRolesPage({ adminUid }: { adminUid: string }) {
  const [uid, setUid] = useState('')
  const [role, setRole] = useState<AssignableRole | ''>('')
  const [pending, setPending] = useState<{ uid: string; role: AssignableRole } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [accepted, setAccepted] = useState(false)

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAccepted(false)
    setError('')
    const target = uid.trim()
    if (!uuidPattern.test(target)) {
      setError('Введите UUID пользователя целиком.')
      return
    }
    if (target.toLowerCase() === adminUid.toLowerCase()) {
      setError('Сменить роль собственного аккаунта здесь нельзя.')
      return
    }
    if (role) setPending({ uid: target, role })
  }

  async function confirm() {
    if (!pending || busy) return
    setBusy(true)
    setError('')
    try {
      await assignRole(pending.uid, pending.role)
      setAccepted(true)
      setPending(null)
    } catch (reason) {
      if (reason instanceof AuthApiError && reason.status === 401) {
        setError('Сессия истекла. Войдите снова и повторите запрос.')
      } else if (reason instanceof AuthApiError && reason.status === 403) {
        setError('Изменение роли доступно администратору.')
      } else {
        setError('Не удалось отправить запрос. Попробуйте ещё раз.')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="site-content">
      <div className="site-card">
        <h1>Управление ролями</h1>
        <p className="site-muted">Укажите UUID пользователя и выберите роль, которая заменит текущую.</p>
        <form className="site-form site-admin-form" onSubmit={review}>
          <label>
            UUID пользователя
            <input value={uid} required disabled={pending !== null} spellCheck={false}
              onChange={(event) => { setUid(event.target.value); setAccepted(false); setError('') }} />
          </label>
          <label>
            Новая роль
            <select value={role} required disabled={pending !== null}
              onChange={(event) => { setRole(event.target.value as AssignableRole | ''); setAccepted(false); setError('') }}>
              <option value="">Выберите роль</option>
              {Object.entries(assignableRoles).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          {pending ? (
            <div className="site-admin-confirm">
              <p>Назначить роль <strong>{assignableRoles[pending.role]}</strong> пользователю <strong>{pending.uid}</strong>?</p>
              <div className="site-admin-actions">
                <button className="site-button" type="button" disabled={busy} onClick={() => void confirm()}>
                  {busy ? 'Отправляем…' : 'Подтвердить'}
                </button>
                <button className="site-button site-photo__choose" type="button" disabled={busy}
                  onClick={() => { setPending(null); setError('') }}>Отмена</button>
              </div>
            </div>
          ) : <button className="site-button" type="submit">Изменить роль</button>}
          {error && <p className="site-error" role="alert">{error}</p>}
          {accepted && <p role="status"><strong>Запрос принят.</strong> Чтобы обновить доступ, пользователю нужно войти заново.</p>}
        </form>
      </div>
      <QuestionImport />
    </section>
  )
}
