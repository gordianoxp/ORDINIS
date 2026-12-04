import { describe, expect, it } from 'vitest'
import { addDays } from '@/lib/dates'
import { checkInProblem, computeStats, dayState, isRequired, milestonesReached, scheduleFor, type Schedule } from './streakLogic'

const DAILY = (from: string): Schedule => ({ effective_from: from, frequency: 'daily', weekdays: [] })
const DAYS = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))
const TODAY = '2026-11-20' // sexta

describe('sequência diária', () => {
  it('conta dias consecutivos até hoje', () => {
    const s = computeStats({ start: '2026-11-15', today: TODAY, schedules: [DAILY('2026-11-15')], checkins: DAYS('2026-11-15', 6), goalDays: null })
    expect(s).toMatchObject({ current: 6, best: 6, totalDone: 6, percent: 100, doneToday: true })
  })
  it('hoje pendente não interrompe a sequência', () => {
    const s = computeStats({ start: '2026-11-15', today: TODAY, schedules: [DAILY('2026-11-15')], checkins: DAYS('2026-11-15', 5), goalDays: null })
    expect(s.current).toBe(5)
    expect(s.doneToday).toBe(false)
  })
  it('faltar a um dia previsto interrompe, mas a maior sequência continua salva', () => {
    // feitos 15,16,17 (3 dias), faltou 18, feitos 19,20
    const s = computeStats({ start: '2026-11-15', today: TODAY, schedules: [DAILY('2026-11-15')], checkins: ['2026-11-15', '2026-11-16', '2026-11-17', '2026-11-19', '2026-11-20'], goalDays: null })
    expect(s.current).toBe(2)
    expect(s.best).toBe(3)
    expect(s.totalDone).toBe(5)
    expect(s.percent).toBe(83) // 5 de 6 dias previstos
  })
  it('sequência interrompida e hoje pendente: atual = 0, maior preservada', () => {
    const s = computeStats({ start: '2026-11-10', today: TODAY, schedules: [DAILY('2026-11-10')], checkins: DAYS('2026-11-10', 4), goalDays: null })
    expect(s.current).toBe(0)
    expect(s.best).toBe(4)
  })
  it('registro retroativo recalcula corretamente', () => {
    const base = { start: '2026-11-15', today: TODAY, schedules: [DAILY('2026-11-15')], goalDays: null }
    const gap = ['2026-11-15', '2026-11-16', '2026-11-18', '2026-11-19', '2026-11-20']
    expect(computeStats({ ...base, checkins: gap }).current).toBe(3)
    expect(computeStats({ ...base, checkins: [...gap, '2026-11-17'] }).current).toBe(6)
  })
  it('ignora registros fora do período (antes do início ou no futuro)', () => {
    const s = computeStats({ start: '2026-11-15', today: TODAY, schedules: [DAILY('2026-11-15')], checkins: ['2026-11-01', '2026-11-30', '2026-11-20'], goalDays: null })
    expect(s.totalDone).toBe(1)
  })
  it('início no futuro não gera estatísticas', () => {
    const s = computeStats({ start: '2026-12-01', today: TODAY, schedules: [DAILY('2026-12-01')], checkins: [], goalDays: null })
    expect(s).toMatchObject({ current: 0, best: 0, totalDone: 0, percent: null, todayRequired: false })
  })
})

describe('dias específicos', () => {
  const MON_WED_FRI: Schedule = { effective_from: '2026-11-01', frequency: 'weekdays', weekdays: [1, 3, 5] }
  it('dias fora da frequência não interrompem', () => {
    // seg 16, qua 18, sex 20 feitos; ter 17 e qui 19 não fazem parte
    const s = computeStats({ start: '2026-11-16', today: TODAY, schedules: [MON_WED_FRI], checkins: ['2026-11-16', '2026-11-18', '2026-11-20'], goalDays: null })
    expect(s.current).toBe(3)
    expect(s.percent).toBe(100)
  })
  it('faltar a um dia previsto interrompe', () => {
    const s = computeStats({ start: '2026-11-16', today: TODAY, schedules: [MON_WED_FRI], checkins: ['2026-11-16', '2026-11-20'], goalDays: null })
    expect(s.current).toBe(1)
    expect(s.best).toBe(1)
  })
  it('registro em dia de descanso conta no total, sem alterar a sequência', () => {
    const s = computeStats({ start: '2026-11-16', today: TODAY, schedules: [MON_WED_FRI], checkins: ['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-20'], goalDays: null })
    expect(s.totalDone).toBe(4)
    expect(s.current).toBe(3)
  })
  it('estado dos dias no calendário', () => {
    const ctx = { today: TODAY, start: '2026-11-16', schedules: [MON_WED_FRI], done: new Set(['2026-11-16']) }
    expect(dayState('2026-11-15', ctx)).toBe('before')
    expect(dayState('2026-11-16', ctx)).toBe('done')
    expect(dayState('2026-11-17', ctx)).toBe('rest')
    expect(dayState('2026-11-18', ctx)).toBe('missed')
    expect(dayState('2026-11-20', ctx)).toBe('pending')
    expect(dayState('2026-11-21', ctx)).toBe('future')
  })
})

describe('mudança de frequência preserva o passado', () => {
  const schedules: Schedule[] = [
    DAILY('2026-11-10'),
    { effective_from: '2026-11-18', frequency: 'weekdays', weekdays: [1, 3, 5] },
  ]
  it('vigência por data', () => {
    expect(scheduleFor('2026-11-17', schedules)?.frequency).toBe('daily')
    expect(scheduleFor('2026-11-18', schedules)?.frequency).toBe('weekdays')
    expect(scheduleFor('2026-11-01', schedules)?.frequency).toBe('daily')
    expect(isRequired('2026-11-19', schedules)).toBe(false) // quinta, já na nova frequência
    expect(isRequired('2026-11-14', schedules)).toBe(true) // sábado, ainda diária
  })
  it('o passado diário continua exigindo todos os dias', () => {
    // 10..17 feitos todos os dias; 18 (qua) feito; 19 (qui) fora; 20 (sex) feito
    const checkins = [...DAYS('2026-11-10', 9), '2026-11-20']
    const s = computeStats({ start: '2026-11-10', today: TODAY, schedules, checkins, goalDays: null })
    expect(s.current).toBe(10)
    expect(s.percent).toBe(100)
  })
  it('um dia perdido antes da vigência continua contando como falha', () => {
    // faltou o dia 15 (ainda diária): zera; depois 16–18 e 20 (19 é descanso na nova frequência)
    const checkins = ['2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14', '2026-11-16', '2026-11-17', '2026-11-18', '2026-11-20']
    const s = computeStats({ start: '2026-11-10', today: TODAY, schedules, checkins, goalDays: null })
    expect(s.best).toBe(5)
    expect(s.current).toBe(4)
  })
})

describe('meta, conquistas e validações', () => {
  it('progresso da meta usa o total de dias concluídos', () => {
    const s = computeStats({ start: '2026-11-15', today: TODAY, schedules: [DAILY('2026-11-15')], checkins: DAYS('2026-11-15', 3), goalDays: 30 })
    expect(s.goalProgress).toBe(10)
  })
  it('marcos alcançados e próximo marco', () => {
    const start = '2026-10-01'
    const s = computeStats({ start, today: TODAY, schedules: [DAILY(start)], checkins: DAYS(start, 51), goalDays: null })
    expect(s.current).toBe(51)
    expect(s.achieved).toEqual([7, 15, 30, 50])
    expect(s.nextMilestone).toBe(100)
  })
  it('marcos atingidos ao passar de uma sequência para outra', () => {
    expect(milestonesReached(6, 7)).toEqual([7])
    expect(milestonesReached(6, 31)).toEqual([7, 15, 30])
    expect(milestonesReached(7, 8)).toEqual([])
  })
  it('validação de registro', () => {
    expect(checkInProblem('2026-11-01', TODAY, '2026-11-10')).not.toBeNull()
    expect(checkInProblem('2026-11-21', TODAY, '2026-11-10')).not.toBeNull()
    expect(checkInProblem('2026-11-15', TODAY, '2026-11-10')).toBeNull()
  })
})
