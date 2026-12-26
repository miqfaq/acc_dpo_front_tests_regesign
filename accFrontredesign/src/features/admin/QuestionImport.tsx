import { useRef, useState, type FormEvent } from 'react'
import { importQuestions } from '../../api/accreditationAdmin'
import { AuthApiError } from '../../api/accreditationAuth'

const example = JSON.stringify([{
  question_id: 'd51b7f64-7d03-47b8-b241-c41116d7f712',
  question_text: 'Что вернёт len([1, 2, 3])?',
  direction: 'Backend',
  skill: 'Язык Python',
  ability: 'Типы данных и структуры (list, dict, set, tuple)',
  difficulty: 1,
  answer_list: [
    { answer_id: '30c94c25-a0dd-49d1-9335-7b773a1cee62', answer_text: '3', is_true: true },
    { answer_id: '2c850c44-1b14-46cc-bc02-452d520eff2a', answer_text: '2', is_true: false },
  ],
}], null, 2)

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && Boolean(value.trim())
}

function isUuid(value: unknown) {
  return typeof value === 'string' && uuid.test(value)
}

function parseQuestions(source: string): unknown[] {
  let value: unknown
  try {
    value = JSON.parse(source.replace(/^\uFEFF/, ''))
  } catch {
    throw new Error('Некорректный JSON. Сверьте формат с примером.')
  }
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error('Укажите непустой JSON-массив вопросов.')
  }

  value.forEach((question: unknown, index) => {
    const prefix = `Вопрос №${index + 1}`
    if (!isObject(question) || !isUuid(question.question_id)
      || ![question.question_text, question.direction, question.skill, question.ability].every(isText)
      || (question.difficulty !== undefined && !Number.isInteger(question.difficulty))) {
      throw new Error(`${prefix} нужно сверить с примером: проверьте UUID, текст, направление, навык, тему и сложность.`)
    }
    const answers: unknown = question.answer_list
    if (!Array.isArray(answers) || !answers.length || !answers.every((answer: unknown) =>
      isObject(answer) && isUuid(answer.answer_id) && isText(answer.answer_text)
      && (answer.is_true === undefined || typeof answer.is_true === 'boolean')
    )) {
      throw new Error(`${prefix} содержит некорректный список вариантов ответа.`)
    }
  })
  return value
}

export function QuestionImport() {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<unknown[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const picker = useRef<HTMLInputElement>(null)

  function resetFeedback() {
    setPreview(null)
    setError('')
    setNotice('')
  }

  async function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!file || busy) return
    resetFeedback()
    setBusy(true)
    try {
      setPreview(parseQuestions(await file.text()))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось прочитать вопросы.')
    } finally {
      setBusy(false)
    }
  }

  async function submit() {
    if (!preview || busy) return
    setBusy(true)
    setError('')
    try {
      await importQuestions(preview)
      setNotice(`Запрос принят. Отправлено вопросов: ${preview.length}.`)
      setFile(null)
      setPreview(null)
    } catch (reason) {
      setError(reason instanceof AuthApiError && reason.status === 422
        ? 'Сервис отклонил формат. Проверьте поля и названия навыков по примеру.'
        : reason instanceof AuthApiError && [401, 403].includes(reason.status)
          ? 'Сервис аккредитации отклонил доступ. Проверьте, что вы вошли как администратор.'
          : 'Не удалось получить подтверждение импорта от сервиса аккредитации.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="site-card site-question-import" aria-labelledby="question-import-title">
      <h2 id="question-import-title">Импорт вопросов</h2>
      <form className="site-form site-admin-form" onSubmit={(event) => void review(event)}>
        <div className="site-photo__picker">
          <button className="site-button site-photo__choose" type="button" disabled={busy}
            onClick={() => picker.current?.click()}>
            {file ? 'Выбрать другой файл' : 'Выбрать JSON-файл'}
          </button>
          <input ref={picker} type="file" hidden accept=".json,application/json"
            onChange={(event) => {
              const selected = event.currentTarget.files?.[0]
              event.currentTarget.value = ''
              if (selected) { setFile(selected); resetFeedback() }
            }} />
          <small className="site-muted">{file?.name ?? 'JSON-файл со списком вопросов и вариантами ответов'}</small>
        </div>
        {preview ? <div className="site-admin-confirm">
          <p role="status">Готово к добавлению: {preview.length}.</p>
          <button className="site-button" type="button" disabled={busy} onClick={() => void submit()}>
            {busy ? 'Отправляем…' : 'Добавить вопросы'}
          </button>
        </div> : <button className="site-button" type="submit"
          disabled={busy || !file}>Проверить список</button>}
        {error && <p className="site-error" role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        <details className="site-import-example">
          <summary>Посмотреть пример JSON</summary>
          <p className="site-muted">Для новых вопросов и вариантов ответа указывайте свои UUID.</p>
          <pre>{example}</pre>
        </details>
      </form>
    </section>
  )
}
