import type { FormEvent } from 'react'
import { targetNames, type Competency } from '../../api/accreditationTests'

type Props = {
  options: Competency[]
  disabled: boolean
  onCreate: (
    competency: Competency,
    target: number,
    selfRating: number,
  ) => Promise<boolean>
}

export function AccreditationForm({ options, disabled, onCreate }: Props) {
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (disabled) return

    const form = event.currentTarget
    const values = new FormData(form)
    const competency = options.find((item) => item.code === values.get('skill'))
    if (!competency) return

    const created = await onCreate(
      competency,
      Number(values.get('target')),
      Number(values.get('selfRating')),
    )

    if (created) form.reset()
  }

  return (
    <form
      className="accreditation-stack"
      onSubmit={(event) => void handleSubmit(event)}
    >
      <fieldset className="accreditation-form" disabled={disabled}>
        <legend>Добавить навык</legend>

        <div className="accreditation-form-fields">
          <label>
            Навык
            <select name="skill" defaultValue="" required>
              <option value="" disabled>Выберите навык</option>
              {options.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Целевой уровень
            <select name="target" defaultValue="" required>
              <option value="" disabled>Выберите цель</option>
              {Object.entries(targetNames).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>

          <label>
            Самооценка (1–100)
            <input name="selfRating" type="number" min={1} max={100} step={1} required />
          </label>
        </div>

        <div className="accreditation-actions">
          <button type="submit" className="dpo-button">Добавить навык</button>
        </div>
      </fieldset>
    </form>
  )
}