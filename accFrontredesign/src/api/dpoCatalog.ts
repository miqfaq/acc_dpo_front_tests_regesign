import { requestDpo } from './dpo'

export type CourseStatus = 'draft' | 'published' | 'archived'
export type CourseAction = 'publish' | 'archive' | 'restore'

export type CourseRange = {
  skill: string
  from_level: number
  to_level: number
}

export type CourseListItem = {
  id: number
  external_id: string
  title: string
  provider: string
  direction: string | null
  level_label: string | null
  price: number
  status: CourseStatus
  skills_count: number
}

export type CourseDetail = Omit<CourseListItem, 'skills_count'> & {
  url: string
  description: string
  duration_h: number | null
  language: string
  rating: number | null
  ranges: CourseRange[]
}

export type CoursePatch = Partial<Omit<CourseDetail, 'id' | 'external_id' | 'status'>>

export type CourseFilters = {
  status?: CourseStatus
  direction?: string
  q?: string
  limit?: number
  offset?: number
}

export type CourseList = {
  items: CourseListItem[]
  total: number
  limit: number
  offset: number
}

export type ImportResult = {
  created: number
  updated: number
}

export type MarkupSuggestion = {
  id: number
  course_id: number
  status: 'pending' | 'accepted' | 'rejected'
  ranges: CourseRange[]
  created_at: string
}

const COURSES_PATH = '/admin/courses'
const SUGGESTIONS_PATH = '/admin/suggestions'

export function listCourses(filters: CourseFilters = {}): Promise<CourseList> {
  const params = new URLSearchParams()

  if (filters.status) params.set('status', filters.status)
  if (filters.direction?.trim()) params.set('direction', filters.direction.trim())
  if (filters.q?.trim()) params.set('q', filters.q.trim())
  if (filters.limit !== undefined) params.set('limit', String(filters.limit))
  if (filters.offset !== undefined) params.set('offset', String(filters.offset))

  const query = params.toString()
  const path = query ? `${COURSES_PATH}?${query}` : COURSES_PATH
  return requestDpo<CourseList>(path, { method: 'GET' })
}

export function getCourse(courseId: number): Promise<CourseDetail> {
  return requestDpo<CourseDetail>(`${COURSES_PATH}/${courseId}`, { method: 'GET' })
}

export function importCourses(items: unknown[]): Promise<ImportResult> {
  return requestDpo<ImportResult>(`${COURSES_PATH}/import`, {
    method: 'POST',
    body: items,
  })
}

export function updateCourse(
  courseId: number,
  changes: CoursePatch,
): Promise<CourseDetail> {
  return requestDpo<CourseDetail>(`${COURSES_PATH}/${courseId}`, {
    method: 'PATCH',
    body: changes,
  })
}

export function changeCourseStatus(
  courseId: number,
  action: CourseAction,
): Promise<CourseDetail> {
  return requestDpo<CourseDetail>(`${COURSES_PATH}/${courseId}/${action}`, {
    method: 'POST',
    body: {},
  })
}

export function listSuggestions(courseId: number): Promise<MarkupSuggestion[]> {
  return requestDpo<MarkupSuggestion[]>(`${COURSES_PATH}/${courseId}/suggestions`, {
    method: 'GET',
  })
}

export function suggestMarkup(courseId: number): Promise<MarkupSuggestion> {
  return requestDpo<MarkupSuggestion>(`${COURSES_PATH}/${courseId}/suggest-markup`, {
    method: 'POST',
    body: {},
  })
}

export function acceptSuggestion(
  suggestionId: number,
  ranges?: CourseRange[],
): Promise<MarkupSuggestion> {
  return requestDpo<MarkupSuggestion>(`${SUGGESTIONS_PATH}/${suggestionId}/accept`, {
    method: 'POST',
    body: ranges === undefined ? {} : { ranges },
  })
}

export function rejectSuggestion(suggestionId: number): Promise<MarkupSuggestion> {
  return requestDpo<MarkupSuggestion>(`${SUGGESTIONS_PATH}/${suggestionId}/reject`, {
    method: 'POST',
    body: {},
  })
}

export const CATALOG_PAGE_SIZE = 10

export type CatalogCourse = CourseDetail

export type CatalogQuery = {
  status: CourseStatus | ''
  q: string
  offset: number
}

export type CatalogPage = Omit<CourseList, 'items'> & {
  items: Omit<CourseListItem, 'skills_count'>[]
}

export type CatalogApi = {
  list: (query: CatalogQuery) => Promise<CatalogPage>
  get: (id: number) => Promise<CatalogCourse>
  update: (id: number, patch: CoursePatch) => Promise<CatalogCourse>
  importCourses: (items: unknown[]) => Promise<ImportResult>
  changeStatus: (id: number, action: CourseAction) => Promise<CatalogCourse>
  listSuggestions: (id: number) => Promise<MarkupSuggestion[]>
  suggest: (id: number) => Promise<MarkupSuggestion>
  decide: (id: number, action: 'accept' | 'reject') => Promise<MarkupSuggestion>
}

export const catalogApi: CatalogApi = {
  list: ({ status, q, offset }) =>
    listCourses({ status: status || undefined, q, offset, limit: CATALOG_PAGE_SIZE }),
  get: getCourse,
  update: updateCourse,
  importCourses,
  changeStatus: changeCourseStatus,
  listSuggestions,
  suggest: suggestMarkup,
  decide: (id, action) =>
    action === 'accept' ? acceptSuggestion(id) : rejectSuggestion(id),
}
