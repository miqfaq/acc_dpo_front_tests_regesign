import { useEffect, useState, type FormEvent } from 'react'
import { AuthApiError } from '../../api/accreditationAuth'
import {
  createAccreditation,
  findCompetency,
  getCompetencies,
  getTestQuestions,
  listAccreditations,
  makeAttemptBody,
  submitAttempt,
  type Accreditation,
  type AttemptBody,
  type Competency,
  type SelectedAnswers,
  type TestQuestion,
} from '../../api/accreditationTests'
import { AccreditationForm } from './AccreditationForm'
import {
  demoAccreditation,
  demoCompetencies,
  demoQuestions,
  demoSqlQuestions,
} from './demoAccreditation'
import '../dpo/dpo-recommendations.css'
import './accreditation.css'

type Attempt = {
  accreditation: Accreditation
  questions: TestQuestion[]
  id: string
}

type Result = {
  skillName: string
  before: number
  current: number | null
}

function messageOf(error: unknown): string {
  if (error instanceof AuthApiError && error.status === 401) {
    return 'Срок входа истёк. Обновите страницу и войдите заново.'
  }
  return error instanceof Error ? error.message : 'Не удалось выполнить запрос.'
}

async function loadAttempt(record: Accreditation, demo: boolean): Promise<Attempt> {
  const questions = demo
    ? (record.skill === 'SQL' ? demoSqlQuestions : demoQuestions)
    : await getTestQuestions(record.uid)

  if (questions.length === 0) {
    throw new Error('Сервис пока не выдал вопросы по этому навыку.')
  }

  return { accreditation: record, questions, id: crypto.randomUUID() }
}

export function AccreditationPage({ demo = false }: { demo?: boolean }) {
  const retest = new URLSearchParams(window.location.search).get('retest')?.trim().toUpperCase()
  const [records, setRecords] = useState<Accreditation[]>([])
  const [dictionary, setDictionary] = useState<Competency[]>([])
  const [attempt, setAttempt] = useState<Attempt | null>(null)
  const [selected, setSelected] = useState<SelectedAnswers>({})
  const [prepared, setPrepared] = useState<AttemptBody | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [refreshRequired, setRefreshRequired] = useState(false)

  useEffect(() => {
    let active = true
    const demoRecords = retest === 'SQL'
      ? [{ ...demoAccreditation, skill: 'SQL' }]
      : [demoAccreditation]
    const load = demo
      ? Promise.resolve<[Accreditation[], Competency[]]>([
          demoRecords,
          demoCompetencies,
        ])
      : Promise.all([listAccreditations(), getCompetencies()])

    void load
      .then(async ([items, competencies]) => {
        if (!active) return
        setRecords(items)
        setDictionary(competencies)
        if (!retest) return

        const matching = items.filter((record) => record.skill.toUpperCase() === retest)
        if (matching.length !== 1) {
          setError(matching.length === 0
            ? 'Этот навык не найден в вашей аккредитации. Выберите навык из списка.'
            : 'Нашлось несколько тестов по этому навыку. Выберите нужный из списка.')
          return
        }

        const next = await loadAttempt(matching[0], demo)
        if (active) setAttempt(next)
      })
      .catch((reason) => {
        if (active) setError(messageOf(reason))
      })
      .finally(() => {
        if (active) setBusy(false)
      })

    return () => { active = false }
  }, [demo, retest])

  function skillName(record: Accreditation) {
    return findCompetency(dictionary, record.skill, record.direction)?.name
      ?? record.skill
  }

  const availableCompetencies = dictionary.filter((item) =>
    item.direction.toUpperCase() === 'BACKEND' &&
    !records.some((record) =>
      findCompetency(dictionary, record.skill, record.direction)?.code === item.code,
    ),
  )

  async function addSkill(
    competency: Competency,
    target: number,
    selfRating: number,
  ): Promise<boolean> {
    if (busy || refreshRequired) return false

    setBusy(true)
    setError('')
    setNotice('')

    try {
      if (demo) {
        const record: Accreditation = {
          uid: crypto.randomUUID(),
          direction: competency.direction,
          skill: competency.code,
          self_rating: selfRating,
          target,
          rating: 1,
        }
        setRecords((previous) => [...previous, record])
      } else {
        await createAccreditation(competency, target, selfRating)

        const fresh = await listAccreditations()
        setRecords(fresh)

        const added = fresh.some((record) =>
          findCompetency(dictionary, record.skill, record.direction)?.code === competency.code,
        )

        if (!added) {
          throw new Error('Новый навык пока не появился в списке.')
        }
      }

      setNotice(`Навык «${competency.name}» добавлен. Можно начать тест.`)
      return true
    } catch (reason) {
      setError(messageOf(reason))
      setRefreshRequired(!demo)
      return false
    } finally {
      setBusy(false)
    }
  }

  async function refreshSkills() {
    setBusy(true)
    setError('')
    setNotice('')

    try {
      setRecords(await listAccreditations())
      setRefreshRequired(false)
    } catch (reason) {
      setError(messageOf(reason))
    } finally {
      setBusy(false)
    }
  }

  async function start(record: Accreditation) {
    setBusy(true)
    setError('')
    setNotice('')

    try {
      const next = await loadAttempt(record, demo)
      setSelected({})
      setPrepared(null)
      setResult(null)
      setAttempt(next)
    } catch (reason) {
      setError(messageOf(reason))
    } finally {
      setBusy(false)
    }
  }

  function toggleAnswer(questionId: string, answerId: string, checked: boolean) {
    setSelected((previous) => {
      const ids = previous[questionId] ?? []

      return {
        ...previous,
        [questionId]: checked
          ? [...new Set([...ids, answerId])]
          : ids.filter((id) => id !== answerId),
      }
    })
  }

  function backToList() {
    if (attempt && prepared && !window.confirm(
      'Сервис не подтвердил сдачу. Вернуться к списку и не повторять отправку?',
    )) return

    setAttempt(null)
    setPrepared(null)
    setResult(null)
    setError('')
  }

  async function finish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!attempt || busy) return

    const { accreditation, questions, id } = attempt
    const name = skillName(accreditation)
    setBusy(true)
    setError('')

    try {
      const body = prepared ?? makeAttemptBody(
        accreditation, questions, selected, dictionary, id,
      )
      setPrepared(body)

      if (!demo) await submitAttempt(accreditation.uid, body)

      // Сдача подтверждена. Даже если обновление рейтинга упадёт,
      // предложение отправить ответы повторно уже не показываем.
      setAttempt(null)
      setPrepared(null)
      setResult({ skillName: name, before: accreditation.rating, current: null })

      try {
        const fresh = demo
          ? records.map((item) =>
              item.uid === accreditation.uid ? { ...item, rating: 65 } : item,
            )
          : await listAccreditations()

        setRecords(fresh)
        const current = fresh.find((item) => item.uid === accreditation.uid)?.rating

        setResult({
          skillName: name,
          before: accreditation.rating,
          current: current ?? null,
        })
      } catch {
        setError('Тест принят, но актуальный рейтинг пока не удалось загрузить.')
      }
    } catch (reason) {
      setError(messageOf(reason))
    } finally {
      setBusy(false)
    }
  }

  const answered = attempt?.questions.filter(
    (question) => (selected[question.question_id]?.length ?? 0) > 0,
  ).length ?? 0

  return (
    <section className="dpo-page" aria-labelledby="accreditation-title">
      <div className="dpo-content">
        <div className="dpo-card accreditation-stack">
          <h1 id="accreditation-title">Аккредитация</h1>
          {demo && <p className="dpo-demo">Деморежим · пример теста и результата</p>}

          {busy && <p className="dpo-muted" role="status">Подождите…</p>}
          {error && <p className="dpo-notice dpo-notice--error" role="alert">{error}</p>}
          {notice && <p role="status">{notice}</p>}

          {result ? (
            <div className="accreditation-stack">
              <h2>Тест принят</h2>
              <h3>{result.skillName}</h3>
              <dl className="accreditation-result">
                <div><dt>Было</dt><dd>{result.before}</dd></div>
                <div><dt>Стало</dt><dd>{result.current ?? '—'}</dd></div>
              </dl>
              {result.current === null && <p className="dpo-muted" role="status">Новый рейтинг пока недоступен.</p>}

              <div className="accreditation-actions">
                <a className="dpo-button accreditation-result__link" href={demo ? '/dpo?demo=1' : '/dpo'}>
                  Перейти к подбору курсов
                </a>
                <button className="accreditation-secondary" type="button" disabled={busy} onClick={backToList}>
                  К списку навыков
                </button>
              </div>
            </div>
          ) : attempt ? (
            <form className="accreditation-stack" onSubmit={(event) => void finish(event)}>
              <h2>{skillName(attempt.accreditation)}</h2>
              <p className="dpo-muted">
                Отвечено: {answered} из {attempt.questions.length}.
                В вопросе может быть несколько подходящих вариантов.
              </p>

              {attempt.questions.map((question, index) => (
                <fieldset
                  className="accreditation-question"
                  key={question.question_id}
                  disabled={busy || prepared !== null}
                >
                  <legend>{index + 1}. {question.question_text}</legend>

                  {question.answer_list.map((answer) => (
                    <label key={answer.answer_id}>
                      <input
                        type="checkbox"
                        checked={selected[question.question_id]?.includes(answer.answer_id) ?? false}
                        onChange={(event) =>
                          toggleAnswer(question.question_id, answer.answer_id, event.target.checked)}
                      />
                      {answer.answer_text}
                    </label>
                  ))}
                </fieldset>
              ))}

              <div className="accreditation-actions">
                <button
                  className="dpo-button"
                  type="submit"
                  disabled={busy || answered !== attempt.questions.length}
                >
                  {prepared ? 'Повторить отправку' : 'Сдать тест'}
                </button>
                <button className="accreditation-secondary" type="button" disabled={busy} onClick={backToList}>
                  К списку навыков
                </button>
              </div>
            </form>
          ) : (
            <div className="accreditation-stack">
              <p className="dpo-muted">Выберите навык, по которому хотите пройти тест.</p>
              {refreshRequired ? (
                <div className="accreditation-actions">
                  <button
                    className="accreditation-secondary"
                    type="button"
                    disabled={busy}
                    onClick={() => void refreshSkills()}
                  >
                    Обновить список навыков
                  </button>
                </div>
              ) : availableCompetencies.length > 0 ? (
                <AccreditationForm
                  options={availableCompetencies}
                  disabled={busy}
                  onCreate={addSkill}
                />
              ) : null}
              {!busy && !error && records.length === 0 && (
                <p className="dpo-notice">В вашем профиле пока нет навыков для тестирования.</p>
              )}

              {records.map((record) => (
                <div className="accreditation-skill" key={record.uid}>
                  <div>
                    <h3>{skillName(record)}</h3>
                    <p className="dpo-muted">
                      Текущий рейтинг: {record.rating} · Цель: {record.target}
                    </p>
                  </div>

                  <button
                    className="dpo-button"
                    type="button"
                    disabled={busy}
                    onClick={() => void start(record)}
                  >
                    Начать тест
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
