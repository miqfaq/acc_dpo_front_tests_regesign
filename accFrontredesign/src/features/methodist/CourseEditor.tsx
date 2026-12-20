import { useRef, useState, type FormEvent } from 'react'
import type { CatalogCourse, CoursePatch, CourseRange } from '../../api/dpoCatalog'

type RangeDraft = {
  key: number
  skill: string
  from: string
  to: string
}

type Props = {
  course: CatalogCourse
  busy: boolean
  onSave: (patch: CoursePatch) => void
}

export function CourseEditor({ course, busy, onSave }: Props) {
  const [ranges, setRanges] = useState<RangeDraft[]>(() =>
    course.ranges.map((range, key) => ({
      key,
      skill: range.skill,
      from: String(range.from_level),
      to: String(range.to_level),
    })),
  )
  const nextKey = useRef(course.ranges.length)
  const [error, setError] = useState('')
  const locked = busy || course.status === 'archived'

  function changeRange(key: number, field: 'skill' | 'from' | 'to', value: string) {
    setRanges((previous) =>
      previous.map((range) => range.key === key ? { ...range, [field]: value } : range),
    )
  }

  function addRange() {
    const key = nextKey.current++
    setRanges((previous) => [...previous, { key, skill: '', from: '', to: '' }])
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    const values = new FormData(event.currentTarget)
    const text = (name: string) => String(values.get(name) ?? '').trim()
    const optionalNumber = (name: string) =>
      text(name) === '' ? null : Number(text(name))

    if (!text('title') || !text('provider') || !text('url')) {
      setError('Заполните название, площадку и ссылку.')
      return
    }

    if (!/^https?:\/\//i.test(text('url'))) {
      setError('Ссылка должна начинаться с http:// или https://.')
      return
    }

    if (ranges.length === 0) {
      setError('Добавьте хотя бы один диапазон.')
      return
    }

    const codes = new Set<string>()
    const checkedRanges: CourseRange[] = []

    for (const range of ranges) {
      const skill = range.skill.trim().toUpperCase()
      const from = Number(range.from)
      const to = Number(range.to)

      if (
        !/^[A-Z0-9_]{2,50}$/.test(skill) ||
        !range.from.trim() ||
        !range.to.trim() ||
        !Number.isInteger(from) ||
        !Number.isInteger(to) ||
        from < 0 ||
        to > 100 ||
        from >= to ||
        codes.has(skill)
      ) {
        setError('Укажите разные коды навыков и целые диапазоны от 0 до 100, где «от» меньше «до».')
        return
      }

      codes.add(skill)
      checkedRanges.push({ skill, from_level: from, to_level: to })
    }

    onSave({
      title: text('title'),
      provider: text('provider'),
      url: text('url'),
      description: text('description'),
      price: Number(text('price')),
      duration_h: optionalNumber('duration_h'),
      language: text('language'),
      rating: optionalNumber('rating'),
      level_label: text('level_label') || null,
      direction: text('direction').toUpperCase() || null,
      ranges: checkedRanges,
    })
  }

  return (
    <form className="methodist-stack" onSubmit={save}>
      {course.status === 'archived' && (
        <p className="dpo-muted">Чтобы отредактировать курс, верните его из архива.</p>
      )}

      <fieldset className="methodist-fields" disabled={locked}>
        <label className="methodist-wide">
          Название
          <input name="title" defaultValue={course.title} maxLength={300} required />
        </label>

        <label>
          Площадка
          <input name="provider" defaultValue={course.provider} maxLength={100} required />
        </label>

        <label>
          Ссылка
          <input name="url" type="url" defaultValue={course.url} required />
        </label>

        <label className="methodist-wide">
          Описание
          <textarea name="description" defaultValue={course.description} rows={4} />
        </label>

        <label>
          Цена, ₽
          <input name="price" type="number" min="0" step="any" defaultValue={course.price} required />
        </label>

        <label>
          Длительность, ч
          <input name="duration_h" type="number" min="0.01" step="any" defaultValue={course.duration_h ?? ''} />
        </label>

        <label>
          Язык
          <input name="language" defaultValue={course.language} minLength={2} maxLength={10} required />
        </label>

        <label>
          Рейтинг площадки
          <input name="rating" type="number" min="0" max="5" step="any" defaultValue={course.rating ?? ''} />
        </label>

        <label>
          Уровень по данным площадки
          <input name="level_label" defaultValue={course.level_label ?? ''} maxLength={30} />
        </label>

        <label>
          Направление
          <input name="direction" defaultValue={course.direction ?? ''} pattern="[A-Za-z0-9_]{2,50}" />
        </label>
      </fieldset>

      <fieldset className="methodist-stack" disabled={locked}>
        <legend>Диапазоны навыков</legend>

        {ranges.map((range, index) => (
          <div className="methodist-range" key={range.key}>
            <label>
              Навык {index + 1}
              <input
                value={range.skill}
                placeholder="SQL"
                onChange={(event) => changeRange(range.key, 'skill', event.target.value)}
                required
              />
            </label>

            <label>
              От
              <input
                type="number" min="0" max="100" step="1"
                value={range.from}
                onChange={(event) => changeRange(range.key, 'from', event.target.value)}
                required
              />
            </label>

            <label>
              До
              <input
                type="number" min="0" max="100" step="1"
                value={range.to}
                onChange={(event) => changeRange(range.key, 'to', event.target.value)}
                required
              />
            </label>

            <button
              className="methodist-secondary"
              type="button"
              disabled={ranges.length === 1}
              onClick={() => setRanges((previous) => previous.filter((item) => item.key !== range.key))}
            >
              Убрать
            </button>
          </div>
        ))}

        <button className="methodist-secondary" type="button" onClick={addRange}>
          Добавить навык
        </button>
      </fieldset>

      {error && (
        <p className="dpo-notice dpo-notice--error" role="alert">{error}</p>
      )}

      <div>
        <button className="dpo-button" type="submit" disabled={locked}>
          Сохранить карточку
        </button>
      </div>
    </form>
  )
}
