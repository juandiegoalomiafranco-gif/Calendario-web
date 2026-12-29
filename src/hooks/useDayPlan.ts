import { useCallback, useMemo } from 'react'
import { createCollection, newId } from '../lib/cloudStore'

/** Algo que se decidió hacer un día. */
export interface DayPlanItem {
  id: string
  date: string
  title: string
  /** "15:30". Sin hora = para ese día, en cualquier momento. */
  start?: string
  durationMin: number
  done: boolean
  /** El pendiente del que salió: al tachar uno se tacha el otro. */
  taskId?: string
  notes?: string
}

interface DayPlanRow {
  id: string
  date: string
  title: string
  start_time: string | null
  duration_min: number | null
  done: boolean | null
  task_id: string | null
  notes: string | null
}

const store = createCollection<DayPlanItem, DayPlanRow>({
  key: 'mivida:day-plan:v1',
  table: 'day_plan_items',
  rowToItem: (r) => ({
    id: r.id,
    date: r.date,
    title: r.title,
    start: r.start_time ?? undefined,
    durationMin: r.duration_min ?? 30,
    done: r.done ?? false,
    taskId: r.task_id ?? undefined,
    notes: r.notes ?? undefined,
  }),
  itemToRow: (i, userId) => ({
    id: i.id,
    user_id: userId,
    date: i.date,
    title: i.title,
    start_time: i.start ?? null,
    duration_min: i.durationMin,
    done: i.done,
    task_id: i.taskId ?? null,
    notes: i.notes ?? null,
  }),
})

/** El plan de un día, más lo que quedó sin hacer en los días de antes. */
export function useDayPlan(date: string) {
  const all = store.useAll()
  const items = useMemo(() => all.filter((i) => i.date === date), [all, date])

  const addItem = useCallback((item: Omit<DayPlanItem, 'id' | 'done'>) => {
    store.upsert({ ...item, id: newId(), done: false })
  }, [])
  const updateItem = useCallback((item: DayPlanItem) => store.upsert(item), [])
  const removeItem = useCallback((id: string) => store.remove(id), [])

  return { all, items, addItem, updateItem, removeItem }
}
