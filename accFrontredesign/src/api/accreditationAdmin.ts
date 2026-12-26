import { request } from './accreditationAuth'

export const assignableRoles = {
  user: 'Сотрудник',
  methodist: 'Методист',
  hr: 'HR',
} as const

export type AssignableRole = keyof typeof assignableRoles

export async function assignRole(uid: string, role: AssignableRole): Promise<void> {
  const query = new URLSearchParams({ uid, role })
  await request(`/admin/addRole?${query}`, { method: 'POST' })
}

export async function importQuestions(questions: unknown[]): Promise<void> {
  await request('/test_engine/addQuestion', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(questions),
  })
}
