import { useRef, useState } from 'react'
import { saveProfilePhoto, type SessionProfile } from '../../api/accreditationAuth'

const imageTypes = ['image/jpeg', 'image/png', 'image/webp']
const maxPhotoBytes = 1024 * 1024
const dataImage = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/

export function ProfileAvatar({
  name, photo, large = false,
}: {
  name: string
  photo?: string | null
  large?: boolean
}) {
  const [failedPhoto, setFailedPhoto] = useState<string>()
  const initials = name.split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase()

  return (
    <span className={large ? 'site-avatar site-avatar--large' : 'site-avatar'} aria-hidden="true">
      {photo && photo !== failedPhoto && dataImage.test(photo)
        ? <img src={photo} alt="" onError={() => setFailedPhoto(photo)} />
        : initials}
    </span>
  )
}

async function readPhoto(file: File): Promise<string> {
  if (!imageTypes.includes(file.type) || file.size > maxPhotoBytes || !file.size) {
    throw new Error('Выберите фото JPEG, PNG или WebP размером до 1 МБ.')
  }
  const photo = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Не удалось прочитать файл.'))
    reader.readAsDataURL(file)
  })
  const image = new Image()
  image.src = photo
  try {
    await image.decode()
  } catch {
    throw new Error('Не удалось открыть изображение. Выберите другое фото.')
  }
  return photo
}

export function ProfilePhoto({
  name, profile, onSaved,
}: {
  name: string
  profile: SessionProfile
  onSaved: (profile: SessionProfile) => void
}) {
  const [preview, setPreview] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  async function choose(file: File) {
    setBusy(true)
    setPreview(undefined)
    setError('')
    setNotice('')
    try {
      setPreview(await readPhoto(file))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось открыть фото.')
    } finally {
      setBusy(false)
    }
  }

  async function save() {
    if (!preview || busy) return
    setBusy(true)
    setError('')
    try {
      onSaved(await saveProfilePhoto(preview))
      setPreview(undefined)
      setNotice('Фото сохранено.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось сохранить фото.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="site-photo">
      <ProfileAvatar name={name} photo={preview ?? profile.photo} large />
      <div className="site-photo__controls">
        <strong>{name}</strong>
        <div className="site-photo__picker">
          <div className="site-photo__buttons">
          <button className="site-button site-photo__choose" type="button" disabled={busy}
            style={{ visibility: preview ? 'hidden' : 'visible' }}
            onClick={() => fileInput.current?.click()}>
            {profile.photo && dataImage.test(profile.photo) ? 'Сменить фото' : 'Загрузить фото'}
          </button>
          <input ref={fileInput} hidden type="file" accept={imageTypes.join(',')} disabled={busy} onChange={(event) => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            if (file) void choose(file)
          }} />
        <div className="site-photo__actions" style={{ visibility: preview ? 'visible' : 'hidden' }}>
          <button className="site-button" type="button" disabled={busy} onClick={() => void save()}>
            Сохранить фото
          </button>
          <button className="site-form-toggle" type="button" disabled={busy} onClick={() => {
            setPreview(undefined)
            setError('')
          }}>Отменить</button>
        </div>
          </div>
          <small className="site-muted">JPEG, PNG или WebP · до 1 МБ</small>
        </div>
        {(notice || error) && <div className="site-photo__feedback">
          {notice && <p role="status">{notice}</p>}
          {error && <p className="site-error" role="alert">{error}</p>}
          <button className="site-form-toggle" type="button" onClick={() => {
            setNotice('')
            setError('')
          }}>Закрыть</button>
        </div>}
      </div>
    </div>
  )
}
