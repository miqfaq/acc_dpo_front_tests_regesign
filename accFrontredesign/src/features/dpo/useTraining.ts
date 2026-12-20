import { useState } from 'react'
import {
  createEnrollment,
  DpoApiError,
  listEnrollments,
  updateEnrollmentStatus,
} from '../../api/dpo'
import type {
  Enrollment,
  EnrollmentNextStatus,
  EnrollmentRequest,
} from '../../api/dpo.types'

export function useTraining(demo: boolean) {
  const [records, setRecords] = useState<Enrollment[]>([])
  const [loaded, setLoaded] = useState(demo)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)

    try {
      await action()
    } catch (reason) {
      setError(
        reason instanceof DpoApiError
          ? reason.message
          : 'Не удалось выполнить действие. Попробуйте ещё раз.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function refresh() {
    if (demo) return

    await run(async () => {
      setRecords(await listEnrollments())
      setLoaded(true)
    })
  }

  async function enroll(body: EnrollmentRequest) {
    if (records.some((record) => record.course_id === body.course_id)) {
      return
    }

    await run(async () => {
      const record: Enrollment = demo
        ? {
            ...body,
            id: body.course_id,
            status: 'enrolled',
            created_at: new Date().toISOString(),
            started_at: null,
            completed_at: null,
          }
        : await createEnrollment(body)

      setRecords((previous) => [record, ...previous])
    })
  }

  async function changeStatus(
    record: Enrollment,
    nextStatus: EnrollmentNextStatus,
  ) {
    await run(async () => {
      const now = new Date().toISOString()
      const updated: Enrollment = demo
        ? {
            ...record,
            status: nextStatus,
            started_at:
              nextStatus === 'in_progress' ? now : record.started_at,
            completed_at:
              nextStatus === 'completed' ? now : record.completed_at,
          }
        : await updateEnrollmentStatus(record.id, nextStatus)

      setRecords((previous) =>
        previous.map((item) => (item.id === updated.id ? updated : item)),
      )
    })
  }

  return { records, loaded, busy, error, refresh, enroll, changeStatus }
}