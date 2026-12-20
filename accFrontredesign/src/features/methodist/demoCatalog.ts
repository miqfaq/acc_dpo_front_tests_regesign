import {
  CATALOG_PAGE_SIZE,
  type CatalogApi,
  type CatalogCourse,
  type CourseAction,
  type CourseRange,
  type CourseStatus,
  type MarkupSuggestion,
} from '../../api/dpoCatalog'

const transitions: Record<CourseStatus, Partial<Record<CourseAction, CourseStatus>>> = {
  draft: { publish: 'published', archive: 'archived' },
  published: { archive: 'archived' },
  archived: { restore: 'draft' },
}

const defaults = {
  description: '',
  price: 0,
  duration_h: null,
  language: 'ru',
  rating: null,
  level_label: null,
  direction: 'BACKEND',
}

function rangeKey(ranges: CourseRange[]): string {
  return ranges.map((r) => `${r.skill}:${r.from_level}:${r.to_level}`).sort().join(',')
}

function readDemoImport(value: unknown) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Каждый элемент файла должен описывать курс.')
  }

  const item = value as Partial<Omit<CatalogCourse, 'id' | 'status'>>

  if (
    typeof item.external_id !== 'string' || !item.external_id.trim() ||
    typeof item.title !== 'string' || !item.title.trim() ||
    typeof item.provider !== 'string' || !item.provider.trim() ||
    typeof item.url !== 'string' || !/^https?:\/\//i.test(item.url) ||
    !Array.isArray(item.ranges) || item.ranges.length === 0
  ) {
    throw new Error('В курсе нужны external_id, название, площадка, URL и диапазоны.')
  }

  const codes = new Set<string>()
  for (const range of item.ranges) {
    if (
      !range ||
      typeof range.skill !== 'string' ||
      !/^[A-Z0-9_]{2,50}$/.test(range.skill) ||
      !Number.isInteger(range.from_level) ||
      !Number.isInteger(range.to_level) ||
      range.from_level < 0 ||
      range.to_level > 100 ||
      range.from_level >= range.to_level ||
      codes.has(range.skill)
    ) {
      throw new Error('Проверьте коды навыков и диапазоны в JSON.')
    }
    codes.add(range.skill)
  }

  return {
    description: item.description ?? defaults.description,
    price: item.price ?? defaults.price,
    duration_h: item.duration_h ?? defaults.duration_h,
    language: item.language ?? defaults.language,
    rating: item.rating ?? defaults.rating,
    level_label: item.level_label ?? defaults.level_label,
    direction: item.direction ?? null,
    external_id: item.external_id,
    title: item.title,
    provider: item.provider,
    url: item.url,
    ranges: item.ranges,
  }
}

export function createDemoCatalog(): CatalogApi {
  const courses: CatalogCourse[] = [
    {
      ...defaults,
      id: 1,
      external_id: 'demo-methodist-sql',
      title: 'Интерактивный тренажёр по SQL',
      url: 'https://stepik.org/course/63054/promo',
      provider: 'Stepik',
      description: 'Практика выборок, группировки, JOIN и подзапросов.',
      duration_h: 24,
      status: 'draft',
      ranges: [{ skill: 'SQL', from_level: 0, to_level: 52 }],
    },
    {
      ...defaults,
      id: 2,
      external_id: 'demo-methodist-python',
      title: '«Поколение Python»: курс для начинающих',
      url: 'https://stepik.org/course/58852/promo',
      provider: 'Stepik',
      description: 'Основы Python: типы данных, условия, циклы и функции.',
      status: 'published',
      ranges: [{ skill: 'PYTHON', from_level: 0, to_level: 45 }],
    },
  ]
  const suggestions: MarkupSuggestion[] = []
  let nextCourseId = 3
  let nextSuggestionId = 1

  function findCourse(id: number): CatalogCourse {
    const course = courses.find((item) => item.id === id)
    if (!course) throw new Error('Курс не найден.')
    return course
  }

  return {
    async list({ status, q, offset }) {
      const matches = courses.filter(
        (course) =>
          (!status || course.status === status) &&
          course.title.toLowerCase().includes(q.toLowerCase()),
      )
      return {
        items: structuredClone(matches.slice(offset, offset + CATALOG_PAGE_SIZE)),
        total: matches.length,
        limit: CATALOG_PAGE_SIZE,
        offset,
      }
    },
    async get(id) {
      return structuredClone(findCourse(id))
    },
    async update(id, patch) {
      return structuredClone(Object.assign(findCourse(id), patch))
    },
    async importCourses(items) {
      // Проверяем весь список до внесения первого изменения.
      const incoming = items.map(readDemoImport)
      let created = 0
      let updated = 0

      for (const item of incoming) {
        const existing = courses.find((course) => course.external_id === item.external_id)
        if (existing) {
          if (
            existing.status === 'published' &&
            rangeKey(existing.ranges) !== rangeKey(item.ranges)
          ) {
            existing.status = 'draft'
          }
          Object.assign(existing, item)
          updated++
        } else {
          courses.push({ ...item, id: nextCourseId++, status: 'draft' })
          created++
        }
      }

      return { created, updated }
    },
    async changeStatus(id, action) {
      const course = findCourse(id)
      const nextStatus = transitions[course.status][action]
      if (!nextStatus) throw new Error('Такое изменение статуса недоступно.')
      if (action === 'publish' && course.ranges.length === 0) {
        throw new Error('Сначала добавьте разметку по навыкам.')
      }
      course.status = nextStatus
      return structuredClone(course)
    },
    async listSuggestions(id) {
      return structuredClone(suggestions.filter((item) => item.course_id === id))
    },
    async suggest(id) {
      const course = findCourse(id)
      const suggestion: MarkupSuggestion = {
        id: nextSuggestionId++,
        course_id: id,
        status: 'pending',
        ranges: course.external_id === 'demo-methodist-sql'
          ? [{ skill: 'SQL', from_level: 0, to_level: 40 }]
          : structuredClone(course.ranges),
        created_at: new Date().toISOString(),
      }
      suggestions.unshift(suggestion)
      return structuredClone(suggestion)
    },
    async decide(id, action) {
      const suggestion = suggestions.find((item) => item.id === id)
      if (!suggestion || suggestion.status !== 'pending') {
        throw new Error('Предложение не найдено или уже обработано.')
      }
      if (action === 'accept') {
        findCourse(suggestion.course_id).ranges = structuredClone(suggestion.ranges)
      }
      suggestion.status = action === 'accept' ? 'accepted' : 'rejected'
      return structuredClone(suggestion)
    },
  }
}