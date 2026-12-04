/**
 * Calendário litúrgico — Rito Romano, forma de 1962 (Missal de São João XXIII).
 *
 * O que é CALCULADO aqui (regras determinísticas): Páscoa (computus gregoriano), tempos
 * litúrgicos, domingos e suas classes, Cinzas, Semana Santa, Ascensão, Pentecostes,
 * Santíssima Trindade, Corpus Christi, Sagrado Coração, Cristo Rei, Têmporas e feriais.
 *
 * O que vem do BANCO (public.sp_liturgical_feasts): as festas FIXAS do santoral.
 *
 * O que é SIMPLIFICADO (e sinalizado ao usuário com `check = true` ou com observações):
 * ocorrência e translação completas das Rubricas de 1960 (por exemplo, a transferência de
 * São José ou da Anunciação quando caem na Semana Santa) e comemorações de ferias. Quando
 * uma festa fixa é impedida por uma celebração de maior precedência, ela é listada como
 * "impedida" e o usuário é orientado a consultar um Ordo. Nada aqui usa o calendário
 * reformado posterior ao Concílio Vaticano II.
 */
import { addDays, diffDays, weekday, type ISODate } from '../../../lib/dates'

export type LiturgicalColor = 'white' | 'red' | 'green' | 'violet' | 'black' | 'rose'
export type LiturgicalRank = 'I' | 'II' | 'III' | 'IV' | 'commemoration'
export type LiturgicalSeason =
  | 'advent'
  | 'christmas'
  | 'epiphany'
  | 'septuagesima'
  | 'lent'
  | 'passiontide'
  | 'easter'
  | 'pentecost'

export const SEASON_LABEL: Record<LiturgicalSeason, string> = {
  advent: 'Advento',
  christmas: 'Tempo do Natal',
  epiphany: 'Tempo depois da Epifania',
  septuagesima: 'Tempo da Septuagésima',
  lent: 'Quaresma',
  passiontide: 'Tempo da Paixão',
  easter: 'Tempo Pascal',
  pentecost: 'Tempo depois de Pentecostes',
}

export const COLOR_LABEL: Record<LiturgicalColor, string> = {
  white: 'Branco',
  red: 'Vermelho',
  green: 'Verde',
  violet: 'Roxo',
  black: 'Preto',
  rose: 'Rosa',
}

export const RANK_LABEL: Record<LiturgicalRank, string> = {
  I: 'I classe',
  II: 'II classe',
  III: 'III classe',
  IV: 'IV classe',
  commemoration: 'Comemoração',
}

const RANK_ORDER: Record<LiturgicalRank, number> = { I: 1, II: 2, III: 3, IV: 4, commemoration: 5 }

/** Festa fixa (uma linha de sp_liturgical_feasts). */
export type FixedFeast = {
  month: number
  day: number
  name: string
  rank: LiturgicalRank
  color: LiturgicalColor
  note?: string
}

export type LiturgicalDay = {
  date: ISODate
  season: LiturgicalSeason
  seasonLabel: string
  /** Celebração principal do dia. */
  title: string
  rank: LiturgicalRank
  color: LiturgicalColor
  /** 'sunday' | 'feast' (santoral ou festa do Senhor) | 'feria' | 'solemn' (dias maiores do ano). */
  kind: 'sunday' | 'feast' | 'feria' | 'solemn'
  /** Outras celebrações do dia (comemoradas ou impedidas). */
  commemorations: string[]
  notes: string[]
  /** Informação que deve ser conferida em um Ordo/Missal. */
  check: boolean
}

// ---------------------------------------------------------------- Datas base

const pad = (n: number) => String(n).padStart(2, '0')
export const isoOf = (y: number, m: number, d: number): ISODate => `${y}-${pad(m)}-${pad(d)}`

/** Páscoa (calendário gregoriano) — algoritmo de Meeus/Jones/Butcher. */
export function easterDate(year: number): ISODate {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return isoOf(year, month, day)
}

/** 1º Domingo do Advento: o quarto domingo antes do Natal (entre 27/nov e 3/dez). */
export function adventStart(year: number): ISODate {
  const christmas = isoOf(year, 12, 25)
  const wd = weekday(christmas)
  return addDays(christmas, -((wd === 0 ? 7 : wd) + 21))
}

/** Último domingo de outubro (Cristo Rei, 1925; mantido em 1962). */
export function christTheKing(year: number): ISODate {
  const oct31 = isoOf(year, 10, 31)
  return addDays(oct31, -weekday(oct31))
}

export type YearDates = {
  year: number
  easter: ISODate
  septuagesima: ISODate
  ashWednesday: ISODate
  lent1: ISODate
  passion: ISODate
  palm: ISODate
  ascension: ISODate
  pentecost: ISODate
  trinity: ISODate
  corpusChristi: ISODate
  sacredHeart: ISODate
  advent: ISODate
  kingOfChrist: ISODate
}

export function yearDates(year: number): YearDates {
  const easter = easterDate(year)
  const pentecost = addDays(easter, 49)
  return {
    year,
    easter,
    septuagesima: addDays(easter, -63),
    ashWednesday: addDays(easter, -46),
    lent1: addDays(easter, -42),
    passion: addDays(easter, -14),
    palm: addDays(easter, -7),
    ascension: addDays(easter, 39),
    pentecost,
    trinity: addDays(pentecost, 7),
    corpusChristi: addDays(pentecost, 11),
    sacredHeart: addDays(pentecost, 19),
    advent: adventStart(year),
    kingOfChrist: christTheKing(year),
  }
}

const WEEKDAY_NAME = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'] as const
const dayName = (date: ISODate) => WEEKDAY_NAME[weekday(date)]!
const isSunday = (date: ISODate) => weekday(date) === 0

type Temporal = Omit<LiturgicalDay, 'date' | 'seasonLabel' | 'commemorations'> & { commemorations?: string[] }

const t = (
  season: LiturgicalSeason,
  title: string,
  rank: LiturgicalRank,
  color: LiturgicalColor,
  kind: LiturgicalDay['kind'],
  extra: { notes?: string[]; check?: boolean; commemorations?: string[] } = {},
): Temporal => ({ season, title, rank, color, kind, notes: extra.notes ?? [], check: extra.check ?? false, commemorations: extra.commemorations })

// ------------------------------------------------------- Ciclo temporal

/** Ciclo temporal (tempos, domingos e feriais) de um dia, sem o santoral. */
export function temporalDay(date: ISODate): Temporal {
  const year = Number(date.slice(0, 4))
  const m = Number(date.slice(5, 7))
  const d = Number(date.slice(8, 10))
  const wd = weekday(date)
  const cur = yearDates(year)
  const name = dayName(date)

  // ---- Advento (do 1º domingo até 24/dez)
  if (date >= cur.advent && date <= isoOf(year, 12, 24)) {
    const week = Math.floor(diffDays(date, cur.advent) / 7) + 1
    if (date === isoOf(year, 12, 24)) return t('advent', 'Vigília da Natividade do Senhor', 'I', 'violet', 'solemn')
    if (wd === 0) {
      const gaudete = week === 3
      return t('advent', `${week}º Domingo do Advento${gaudete ? ' (Gaudete)' : ''}`, 'I', gaudete ? 'rose' : 'violet', 'sunday')
    }
    const ember = emberInfo(date, cur)
    if (ember) return ember
    if (m === 12 && d >= 17) return t('advent', `${name} — feria maior do Advento`, 'II', 'violet', 'feria')
    return t('advent', `${name} da ${week}ª semana do Advento`, 'III', 'violet', 'feria')
  }

  // ---- Natal e Epifania (25/dez a 5/jan)
  if ((m === 12 && d >= 25) || (m === 1 && d <= 5)) {
    if (m === 12 && d === 25) return t('christmas', 'Natividade de Nosso Senhor Jesus Cristo', 'I', 'white', 'solemn')
    if (wd === 0) {
      if (m === 12) return t('christmas', 'Domingo dentro da Oitava do Natal', 'II', 'white', 'sunday')
      return t('christmas', 'Santíssimo Nome de Jesus', 'II', 'white', 'sunday')
    }
    if (m === 1 && d === 2) {
      // Santíssimo Nome de Jesus em 2/jan quando não há domingo entre 2 e 5/jan
      const hasSunday = [2, 3, 4, 5].some((day) => isSunday(isoOf(year, 1, day)))
      if (!hasSunday) return t('christmas', 'Santíssimo Nome de Jesus', 'II', 'white', 'feast')
    }
    if (m === 12) return t('christmas', 'Dia dentro da Oitava do Natal', 'III', 'white', 'feria', { check: true })
    return t('christmas', 'Dia depois da Circuncisão', 'IV', 'white', 'feria', { check: true })
  }

  // ---- Após a Epifania, até a véspera da Septuagésima (do ano corrente)
  if (date >= isoOf(year, 1, 6) && date < cur.septuagesima) {
    if (m === 1 && d === 6) return t('epiphany', 'Epifania do Senhor', 'I', 'white', 'solemn')
    if (wd === 0) {
      const first = firstSundayAfter(isoOf(year, 1, 6))
      if (date === first) return t('epiphany', 'Sagrada Família de Jesus, Maria e José', 'II', 'white', 'sunday')
      const n = Math.floor(diffDays(date, first) / 7) + 2
      return t('epiphany', `${n}º Domingo depois da Epifania`, 'II', 'green', 'sunday')
    }
    return t('epiphany', `${name} depois da Epifania`, 'IV', 'green', 'feria')
  }

  // ---- Septuagésima (até a terça-feira antes das Cinzas)
  if (date >= cur.septuagesima && date < cur.ashWednesday) {
    if (wd === 0) {
      const names = ['Domingo da Septuagésima', 'Domingo da Sexagésima', 'Domingo da Quinquagésima']
      return t('septuagesima', names[diffDays(date, cur.septuagesima) / 7]!, 'II', 'violet', 'sunday')
    }
    return t('septuagesima', `${name} da semana da Septuagésima`, 'IV', 'violet', 'feria')
  }

  // ---- Quaresma e Tempo da Paixão
  if (date >= cur.ashWednesday && date < cur.easter) {
    const holy = diffDays(date, cur.palm)
    if (date === cur.ashWednesday) return t('lent', 'Quarta-feira de Cinzas', 'I', 'violet', 'solemn')
    if (holy >= 0) {
      // Semana Santa (Domingo de Ramos a Sábado Santo)
      if (holy === 0) return t('passiontide', 'Domingo de Ramos', 'I', 'violet', 'sunday', { notes: ['A bênção e a procissão dos ramos usam o vermelho.'] })
      if (holy === 4) return t('passiontide', 'Quinta-feira Santa — Ceia do Senhor', 'I', 'white', 'solemn')
      if (holy === 5) return t('passiontide', 'Sexta-feira da Paixão e Morte do Senhor', 'I', 'black', 'solemn')
      if (holy === 6) return t('passiontide', 'Sábado Santo', 'I', 'violet', 'solemn', { notes: ['A Vigília Pascal, celebrada à noite, usa o branco.'] })
      return t('passiontide', `${name} Santa`, 'I', 'violet', 'solemn')
    }
    if (date >= cur.passion) {
      if (wd === 0) return t('passiontide', 'Domingo da Paixão', 'I', 'violet', 'sunday')
      const ember = emberInfo(date, cur)
      if (ember) return ember
      return t('passiontide', `${name} da semana da Paixão`, 'III', 'violet', 'feria')
    }
    if (wd === 0) {
      const n = Math.floor(diffDays(date, cur.lent1) / 7) + 1
      const laetare = n === 4
      return t('lent', `${n}º Domingo da Quaresma${laetare ? ' (Laetare)' : ''}`, 'I', laetare ? 'rose' : 'violet', 'sunday')
    }
    const ember = emberInfo(date, cur)
    if (ember) return ember
    if (date < cur.lent1) return t('lent', `${name} depois das Cinzas`, 'III', 'violet', 'feria')
    const week = Math.floor(diffDays(date, cur.lent1) / 7) + 1
    return t('lent', `${name} da ${week}ª semana da Quaresma`, 'III', 'violet', 'feria')
  }

  // ---- Tempo Pascal (Páscoa até a véspera de Pentecostes) e oitava de Pentecostes
  if (date >= cur.easter && date <= addDays(cur.pentecost, 6)) {
    const since = diffDays(date, cur.easter)
    if (since === 0) return t('easter', 'Domingo da Páscoa — Ressurreição do Senhor', 'I', 'white', 'sunday')
    if (since < 7) return t('easter', `${name} na Oitava da Páscoa`, 'I', 'white', 'solemn', { check: true })
    if (since === 7) return t('easter', 'Domingo in Albis (Domingo depois da Páscoa)', 'I', 'white', 'sunday')
    if (date === cur.ascension) return t('easter', 'Ascensão do Senhor', 'I', 'white', 'solemn')
    if (date === addDays(cur.pentecost, -1)) return t('easter', 'Vigília de Pentecostes', 'I', 'red', 'solemn', { check: true })
    if (date === cur.pentecost) return t('pentecost', 'Domingo de Pentecostes', 'I', 'red', 'sunday')
    if (date > cur.pentecost) {
      const ember = emberInfo(date, cur)
      if (ember) return ember
      return t('pentecost', `${name} na Oitava de Pentecostes`, 'I', 'red', 'solemn', { check: true })
    }
    if (wd === 0) {
      const n = since / 7
      const label = date > cur.ascension ? 'Domingo depois da Ascensão' : `${n}º Domingo depois da Páscoa`
      return t('easter', label, 'II', 'white', 'sunday')
    }
    return t('easter', `${name} da ${Math.floor(since / 7) + 1}ª semana do Tempo Pascal`, 'IV', 'white', 'feria')
  }

  // ---- Tempo depois de Pentecostes (até a véspera do Advento)
  if (date > addDays(cur.pentecost, 6) && date < cur.advent) {
    if (date === cur.trinity) return t('pentecost', 'Santíssima Trindade', 'I', 'white', 'sunday')
    if (date === cur.corpusChristi) return t('pentecost', 'Santíssimo Corpo de Cristo (Corpus Christi)', 'I', 'white', 'solemn')
    if (date === cur.sacredHeart) return t('pentecost', 'Sagrado Coração de Jesus', 'I', 'white', 'solemn')
    if (wd === 0) {
      if (date === cur.kingOfChrist) return t('pentecost', 'Nosso Senhor Jesus Cristo Rei', 'I', 'white', 'sunday')
      return pentecostSunday(date, cur)
    }
    const ember = emberInfo(date, cur)
    if (ember) return ember
    const sunday = addDays(date, -wd)
    return t('pentecost', `${name}, depois do ${shortSunday(sunday, cur)}`, 'IV', 'green', 'feria')
  }

  // Todas as datas do ano são cobertas acima; este retorno é apenas uma salvaguarda.
  return t('pentecost', name, 'IV', 'green', 'feria', { check: true })
}

function firstSundayAfter(date: ISODate): ISODate {
  const wd = weekday(date)
  return addDays(date, wd === 0 ? 7 : 7 - wd)
}

function pentecostSunday(date: ISODate, cur: YearDates): Temporal {
  const lastSunday = addDays(cur.advent, -7)
  const n = diffDays(date, cur.pentecost) / 7
  if (date === lastSunday) return t('pentecost', 'Último Domingo depois de Pentecostes (24º)', 'II', 'green', 'sunday')
  if (n >= 24) {
    return t('pentecost', 'Domingo depois da Epifania (formulário retomado)', 'II', 'green', 'sunday', {
      notes: ['Quando há mais de 24 domingos depois de Pentecostes, retomam-se aqui os domingos da Epifania não celebrados.'],
      check: true,
    })
  }
  return t('pentecost', `${n}º Domingo depois de Pentecostes`, 'II', 'green', 'sunday')
}

function shortSunday(sunday: ISODate, cur: YearDates): string {
  const n = diffDays(sunday, cur.pentecost) / 7
  if (sunday === cur.trinity) return 'Domingo da Santíssima Trindade'
  if (sunday === addDays(cur.advent, -7)) return 'último Domingo depois de Pentecostes'
  if (n >= 24) return 'Domingo anterior'
  return `${n}º Domingo depois de Pentecostes`
}

/** Têmporas (quarta, sexta e sábado de cada estação). Classe II. */
function emberInfo(date: ISODate, cur: YearDates): Temporal | null {
  const wd = weekday(date)
  if (wd !== 3 && wd !== 5 && wd !== 6) return null
  const dayLabel = wd === 3 ? 'Quarta-feira' : wd === 5 ? 'Sexta-feira' : 'Sábado'
  const at = (base: ISODate) => [addDays(base, 3), addDays(base, 5), addDays(base, 6)]
  const year = cur.year
  const advent3 = addDays(cur.advent, 14)
  const sept1 = isoOf(year, 9, 1)
  const thirdSundaySept = addDays(sept1, ((7 - weekday(sept1)) % 7) + 14)

  if (at(cur.lent1).includes(date)) return t('lent', `${dayLabel} das Têmporas da Quaresma`, 'II', 'violet', 'feria')
  if (at(cur.pentecost).includes(date)) return t('pentecost', `${dayLabel} das Têmporas de Pentecostes`, 'II', 'red', 'feria')
  if (at(thirdSundaySept).includes(date)) {
    return t('pentecost', `${dayLabel} das Têmporas de Setembro`, 'II', 'violet', 'feria', { check: true })
  }
  if (at(advent3).includes(date)) return t('advent', `${dayLabel} das Têmporas do Advento`, 'II', 'violet', 'feria')
  return null
}

// ------------------------------------------------------ Combinação com o santoral

/** Festas do Senhor e privilegiadas que prevalecem sobre domingos de II classe. */
const OVER_SUNDAY = /(Purificação|Transfiguração|Exaltação da Santa Cruz|Circuncisão|Epifania|Natividade de Nosso Senhor|Anunciação do Senhor|Preciosíssimo Sangue)/
const OVER_ADVENT_SUNDAY = /Imaculada Conceição/

const rankNum = (rank: LiturgicalRank) => RANK_ORDER[rank]

/**
 * Dia litúrgico completo: ciclo temporal + santoral fixo.
 * `feasts` deve conter SOMENTE festas do calendário de 1962.
 */
export function liturgicalDay(date: ISODate, feasts: readonly FixedFeast[]): LiturgicalDay {
  const temporal = temporalDay(date)
  const m = Number(date.slice(5, 7))
  const d = Number(date.slice(8, 10))
  const fixed = feasts.filter((f) => f.month === m && f.day === d)

  const base: LiturgicalDay = {
    date,
    seasonLabel: SEASON_LABEL[temporal.season],
    ...temporal,
    commemorations: [...(temporal.commemorations ?? [])],
  }
  if (fixed.length === 0) return base

  const best = [...fixed].sort((a, b) => rankNum(a.rank) - rankNum(b.rank))[0]!
  const others = fixed.filter((f) => f !== best).map((f) => f.name)

  const temporalWins = (() => {
    const tn = rankNum(temporal.rank)
    const fn = rankNum(best.rank)
    if (fn < tn) {
      return false
    }
    if (fn === tn) {
      if (temporal.kind === 'sunday' && temporal.season === 'advent' && OVER_ADVENT_SUNDAY.test(best.name)) return false
      if (temporal.kind === 'sunday' && fn === 2 && OVER_SUNDAY.test(best.name)) return false
      // festa de III classe (ou inferior) prevalece sobre feria de mesma classe
      if (temporal.kind === 'feria' && fn >= 3) return false
      return true
    }
    return true
  })()

  if (temporalWins) {
    const impeded = rankNum(best.rank) <= 2
    return {
      ...base,
      commemorations: [...base.commemorations, ...(impeded ? [] : [best.name]), ...others],
      notes: [
        ...base.notes,
        ...(impeded ? [`Festa impedida neste dia: ${best.name}. Em geral é transferida ou apenas comemorada — consulte um Ordo.`] : []),
      ],
      check: base.check || impeded,
    }
  }

  const displaced = temporal.kind === 'sunday' || rankNum(temporal.rank) <= 3 ? [temporal.title] : []
  return {
    date,
    season: temporal.season,
    seasonLabel: SEASON_LABEL[temporal.season],
    title: best.name,
    rank: best.rank,
    color: best.color,
    kind: 'feast',
    commemorations: [...displaced, ...others],
    notes: best.note ? [best.note] : [],
    check: false,
  }
}

/** Todos os dias de um mês (formato "YYYY-MM"). */
export function monthDays(month: string, feasts: readonly FixedFeast[]): LiturgicalDay[] {
  const [y, m] = month.split('-').map(Number) as [number, number]
  const total = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return Array.from({ length: total }, (_, i) => liturgicalDay(isoOf(y, m, i + 1), feasts))
}

/** Próximas celebrações de destaque (I e II classe) a partir de uma data. */
export function upcomingHighlights(from: ISODate, feasts: readonly FixedFeast[], limit = 5, horizonDays = 120): LiturgicalDay[] {
  const result: LiturgicalDay[] = []
  for (let i = 0; i <= horizonDays && result.length < limit; i++) {
    const day = liturgicalDay(addDays(from, i), feasts)
    const notable = day.rank === 'I' || (day.rank === 'II' && day.kind !== 'feria')
    if (notable) result.push(day)
  }
  return result
}

/** Converte uma linha do banco em FixedFeast (somente do calendário de 1962). */
export function toFixedFeasts(
  rows: ReadonlyArray<{ calendar: string; month: number; day: number; name: string; rank: LiturgicalRank; color: LiturgicalColor; note: string }>,
): FixedFeast[] {
  return rows
    .filter((row) => row.calendar === 'rit-1962')
    .map((row) => ({ month: row.month, day: row.day, name: row.name, rank: row.rank, color: row.color, note: row.note || undefined }))
}
