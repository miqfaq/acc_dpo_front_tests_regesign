import { useEffect, useRef, useState, type FormEvent } from 'react'
import { DpoApiError } from '../../api/dpo'
import {
  catalogApi,
  type CatalogApi,
  type CatalogCourse,
  type CatalogPage,
  type CatalogQuery,
  type CourseAction,
  type CoursePatch,
  type CourseStatus,
  type MarkupSuggestion,
} from '../../api/dpoCatalog'
import { CourseEditor } from './CourseEditor'
import { createDemoCatalog } from './demoCatalog'
import '../dpo/dpo-recommendations.css'
import './methodist.css'
import { SiteBrand } from '../site/SiteBrand'

const initialQuery: CatalogQuery = { status: '', q: '', offset: 0 }

const courseStatuses: Record<CourseStatus, string> = {
  draft: 'Черновик',
  published: 'Опубликован',
  archived: 'В архиве',
}

const suggestionStatuses: Record<MarkupSuggestion['status'], string> = {
  pending: 'Ждёт проверки',
  accepted: 'Принято',
  rejected: 'Отклонено',
}

function errorMessage(error: unknown): string {
  if (error instanceof DpoApiError) {
    if (error.status === 401) return 'Войдите в систему под аккаунтом методиста.'
    if (error.status === 403) return 'Кабинет доступен методисту и администратору.'
    if (error.status === 422) return 'ДПО отклонил данные. Проверьте поля и диапазоны.'
  }

  return error instanceof Error ? error.message : 'Не удалось выполнить действие.'
}

type Props = {
  demo?: boolean
  standalone?: boolean
}

export function MethodistPage({ demo = false, standalone = false }: Props) {
  const [api] = useState<CatalogApi>(() => (demo ? createDemoCatalog() : catalogApi))
  const [query, setQuery] = useState(initialQuery)
  const [page, setPage] = useState<CatalogPage | null>(null)
  const [course, setCourse] = useState<CatalogCourse | null>(null)
  const [showMobileEditor, setShowMobileEditor] = useState(false)
  const [editorRevision, setEditorRevision] = useState(0)
  const [suggestions, setSuggestions] = useState<MarkupSuggestion[]>([])
  const [file, setFile] = useState<File | null>(null)
  const [importPreview, setImportPreview] = useState<unknown[] | null>(null)
  const importInput = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true

    void api.list(initialQuery)
      .then((result) => {
        if (active) setPage(result)
      })
      .catch((reason) => {
        if (active) setError(errorMessage(reason))
      })
      .finally(() => {
        if (active) setBusy(false)
      })

    return () => { active = false }
  }, [api])

  async function run(task: () => Promise<void>) {
    setBusy(true)
    setError('')
    setNotice('')

    try {
      await task()
    } catch (reason) {
      setError(errorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  async function loadPage(nextQuery: CatalogQuery) {
    const result = await api.list(nextQuery)
    setPage(result)
    setQuery(nextQuery)
  }

  function showCourse(next: CatalogCourse) {
    setCourse(next)
    setEditorRevision((revision) => revision + 1)
  }

  async function loadCourse(id: number) {
    const [details, items] = await Promise.all([api.get(id), api.listSuggestions(id)])
    showCourse(details)
    setSuggestions(items)
    setShowMobileEditor(true)
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)

    void run(() => loadPage({
      status: String(values.get('status') ?? '') as CatalogQuery['status'],
      q: String(values.get('q') ?? '').trim(),
      offset: 0,
    }))
  }

  function reviewImport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const selectedFile = file
    if (!selectedFile || busy) return

    void run(async () => {
      const contents = await selectedFile.text()
      let parsed: unknown

      try {
        parsed = JSON.parse(contents.replace(/^\uFEFF/, ''))
      } catch {
        throw new Error('Не удалось прочитать JSON. Проверьте формат файла.')
      }

      if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error('В файле должен быть непустой список курсов.')
      }

      const invalidIndex = parsed.findIndex((item: unknown) => {
        if (typeof item !== 'object' || item === null || Array.isArray(item)) return true
        const course = item as Record<string, unknown>
        return ![course.external_id, course.title, course.url, course.provider].every(
          (value) => typeof value === 'string' && value.trim(),
        ) || !Array.isArray(course.ranges) || !course.ranges.length
      })
      if (invalidIndex >= 0) {
        throw new Error(`Проверьте курс №${invalidIndex + 1}: нужны ID, название, ссылка, площадка и диапазоны навыков.`)
      }
      setImportPreview(parsed)
    })
  }

  function submitImport() {
    if (!importPreview || busy) return

    void run(async () => {
      const result = await api.importCourses(importPreview)
      setImportPreview(null)
      setFile(null)
      setCourse(null)
      setSuggestions([])
      await loadPage({ ...initialQuery, status: 'draft' })
      setNotice(`Создано курсов: ${result.created}. Обновлено: ${result.updated}.`)
    })
  }

  function saveCourse(patch: CoursePatch) {
    if (!course) return
    const id = course.id

    void run(async () => {
      showCourse(await api.update(id, patch))
      await loadPage({ ...query, offset: 0 })
      setNotice('Карточка сохранена.')
    })
  }

  function changeStatus(action: CourseAction) {
    if (!course) return
    const id = course.id

    void run(async () => {
      const updated = await api.changeStatus(id, action)
      showCourse(updated)
      await loadPage({ ...query, offset: 0 })
      setNotice(`Статус курса: ${courseStatuses[updated.status]}.`)
    })
  }

  function requestSuggestion() {
    if (!course) return
    const id = course.id

    void run(async () => {
      const suggestion = await api.suggest(id)
      setSuggestions((previous) => [suggestion, ...previous])
      setNotice('Предложение готово. Сохранённая разметка пока не изменилась.')
    })
  }

  function decide(suggestion: MarkupSuggestion, action: 'accept' | 'reject') {
    void run(async () => {
      const updated = await api.decide(suggestion.id, action)
      setSuggestions((previous) =>
        previous.map((item) => item.id === updated.id ? updated : item),
      )

      if (action === 'accept') {
        showCourse(await api.get(updated.course_id))
        await loadPage({ ...query, offset: 0 })
        setNotice('Предложение принято. Разметка курса обновлена.')
      } else {
        setNotice('Предложение отклонено. Разметка курса сохранена.')
      }
    })
  }

  return (
    <section
      className={standalone ? 'dpo-page dpo-page--standalone' : 'dpo-page'}
      aria-labelledby="methodist-title"
    >
      {standalone && (
        <header className="dpo-header">
          <div className="dpo-header__inner">
            <SiteBrand />
          </div>
        </header>
      )}

      <div className="dpo-content dpo-content--wide">
        <div className="dpo-card methodist-stack">
          <div>
            <h1 id="methodist-title">Каталог курсов</h1>
            {demo && <p className="dpo-demo">Деморежим · изменения не сохраняются в ДПО</p>}
          </div>

          <h2>Импорт курсов</h2>
          <form className="methodist-actions methodist-import" onSubmit={reviewImport}>
            <div className="site-photo__picker">
              <button className="site-button site-photo__choose" type="button"
                disabled={busy} onClick={() => importInput.current?.click()}>
                {file ? 'Выбрать другой файл' : 'Выбрать JSON-файл'}
              </button>
              <input
                ref={importInput}
                hidden
                type="file"
                accept=".json,application/json"
                onChange={(event) => {
                  const selected = event.currentTarget.files?.[0]
                  if (selected) {
                    setFile(selected)
                    setImportPreview(null)
                    setError('')
                    setNotice('')
                  }
                  event.currentTarget.value = ''
                }}
                disabled={busy}
              />
              <small className="methodist-import-filename" role="status">{file?.name ?? 'JSON-файл со списком курсов'}</small>
            </div>
            {importPreview ? (
              <div className="site-admin-confirm">
                <p role="status">Готово к добавлению: {importPreview.length}.</p>
                <button className="dpo-button" type="button" disabled={busy} onClick={submitImport}>
                  Импортировать курсы
                </button>
              </div>
            ) : (
              <button className="dpo-button" type="submit" disabled={busy || !file}>Проверить список</button>
            )}
          </form>
          <details className="site-import-example">
            <summary>Посмотреть пример JSON</summary>
            <pre>{JSON.stringify([{
              external_id: 'example-sql',
              title: 'Основы SQL',
              url: 'https://example.com/sql',
              provider: 'Учебная платформа',
              direction: 'BACKEND',
              ranges: [{ skill: 'SQL', from_level: 0, to_level: 40 }],
            }], null, 2)}</pre>
          </details>
        </div>

        {busy && <p className="dpo-muted" role="status">Выполняем запрос…</p>}
        {notice && <p className="dpo-card" role="status">{notice}</p>}
        {error && <p className="dpo-notice dpo-notice--error" role="alert">{error}</p>}

        <div className={course && showMobileEditor ? 'methodist-layout methodist-layout--editing' : 'methodist-layout'}>
          <section className="dpo-card methodist-stack methodist-list" aria-label="Список курсов">
            <h2>Список курсов</h2>

            <form
              key={JSON.stringify([query.status, query.q])}
              className="methodist-stack"
              onSubmit={applyFilters}
            >
              <label>
                Поиск по названию
                <input name="q" type="search" defaultValue={query.q} disabled={busy} />
              </label>

              <label>
                Статус
                <select name="status" defaultValue={query.status} disabled={busy}>
                  <option value="">Все</option>
                  <option value="draft">Черновики</option>
                  <option value="published">Опубликованные</option>
                  <option value="archived">В архиве</option>
                </select>
              </label>

              <button className="methodist-secondary" type="submit" disabled={busy}>
                Применить фильтры
              </button>
            </form>

            {page && (
              <>
                <p className="dpo-muted">Найдено: {page.total}</p>
                {page.items.length === 0 && <p>Курсы не найдены.</p>}

                {page.items.map((item) => (
                  <button
                    className="methodist-course-item"
                    key={item.id}
                    type="button"
                    aria-pressed={course?.id === item.id}
                    disabled={busy}
                    onClick={() => void run(() => loadCourse(item.id))}
                  >
                    <strong>{item.title}</strong>
                    <span>{item.provider} · {courseStatuses[item.status]}</span>
                  </button>
                ))}

                {page.total > page.limit && (
                  <div className="methodist-actions">
                    <button
                      className="methodist-secondary"
                      type="button"
                      disabled={busy || page.offset === 0}
                      onClick={() => void run(() => loadPage({
                        ...query,
                        offset: Math.max(0, page.offset - page.limit),
                      }))}
                    >
                      Назад
                    </button>
                    <button
                      className="methodist-secondary"
                      type="button"
                      disabled={busy || page.offset + page.limit >= page.total}
                      onClick={() => void run(() => loadPage({
                        ...query,
                        offset: page.offset + page.limit,
                      }))}
                    >
                      Дальше
                    </button>
                  </div>
                )}
              </>
            )}
          </section>

          {course ? (
            <div className="methodist-stack methodist-editor">
              <section className="dpo-card methodist-stack" aria-label="Карточка курса">
                <button type="button" className="methodist-secondary methodist-mobile-back"
                  onClick={() => setShowMobileEditor(false)}>К списку курсов</button>
                <div className="methodist-actions">
                  <h2>{course.title}</h2>
                  <span className="dpo-badge">{courseStatuses[course.status]}</span>
                </div>

                <p className="dpo-muted">№ {course.id} · {course.external_id}</p>

                <CourseEditor
                  key={`${course.id}:${editorRevision}`}
                  course={course}
                  busy={busy}
                  onSave={saveCourse}
                />

                <p className="dpo-muted">
                  При смене статуса используется сохранённая карточка.
                </p>

                <div className="methodist-actions">
                  {course.status === 'draft' && (
                    <button
                      className="dpo-button"
                      type="button"
                      disabled={busy || course.ranges.length === 0}
                      onClick={() => changeStatus('publish')}
                    >
                      Опубликовать
                    </button>
                  )}

                  {course.status !== 'archived' ? (
                    <button
                      className="methodist-secondary"
                      type="button"
                      disabled={busy}
                      onClick={() => changeStatus('archive')}
                    >
                      В архив
                    </button>
                  ) : (
                    <button
                      className="methodist-secondary"
                      type="button"
                      disabled={busy}
                      onClick={() => changeStatus('restore')}
                    >
                      Вернуть в черновик
                    </button>
                  )}
                </div>
              </section>

              <section className="dpo-card methodist-stack" aria-label="Предложения разметки">
                <h2>Предложения разметки</h2>

                <div>
                  <button
                    className="dpo-button"
                    type="button"
                    disabled={busy || course.status === 'archived'}
                    onClick={requestSuggestion}
                  >
                    Предложить разметку
                  </button>
                </div>

                {suggestions.length === 0 && <p className="dpo-muted">Предложений пока нет.</p>}

                {suggestions.map((suggestion) => (
                  <article className="methodist-suggestion" key={suggestion.id}>
                    <strong>№ {suggestion.id} · {suggestionStatuses[suggestion.status]}</strong>
                    <ul>
                      {suggestion.ranges.map((range) => (
                        <li key={range.skill}>
                          {range.skill}: {range.from_level} → {range.to_level}
                        </li>
                      ))}
                    </ul>

                    {suggestion.status === 'pending' && (
                      <div className="methodist-actions">
                        <button
                          className="dpo-button"
                          type="button"
                          disabled={busy || course.status === 'archived'}
                          onClick={() => decide(suggestion, 'accept')}
                        >
                          Принять
                        </button>
                        <button
                          className="methodist-secondary"
                          type="button"
                          disabled={busy}
                          onClick={() => decide(suggestion, 'reject')}
                        >
                          Отклонить
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </section>
            </div>
          ) : (
            <p className="dpo-card methodist-editor">Выберите курс в списке, чтобы открыть карточку.</p>
          )}
        </div>
      </div>
    </section>
  )
}
