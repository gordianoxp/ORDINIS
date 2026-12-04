/**
 * Santo Rosário: mistérios, esquema semanal e sequência das orações.
 *
 * As referências bíblicas são indicadas apenas como remissão (sem citar a tradução
 * de um editor específico). As "meditações" são breves descrições do mistério,
 * escritas para este app; os frutos seguem uma lista tradicional e variam conforme
 * o autor, por isso são apresentados como sugestão de meditação, não como doutrina.
 */

export type MysterySet = 'joyful' | 'luminous' | 'sorrowful' | 'glorious'
export type RosaryScheme = 'traditional' | 'with_luminous'

export type Mystery = {
  title: string
  /** Remissão bíblica ou da Tradição. */
  reference: string
  meditation: string
  fruit: string
}

export type MysterySetInfo = {
  key: MysterySet
  name: string
  short: string
  mysteries: Mystery[]
  note?: string
}

export const MYSTERY_SETS: Record<MysterySet, MysterySetInfo> = {
  joyful: {
    key: 'joyful',
    name: 'Mistérios Gozosos',
    short: 'Gozosos',
    mysteries: [
      { title: 'A Anunciação do Anjo a Nossa Senhora', reference: 'Lc 1,26-38', meditation: 'O anjo Gabriel anuncia a Maria que ela será a Mãe do Filho de Deus, e ela responde com o seu «sim» confiante.', fruit: 'Humildade' },
      { title: 'A Visitação de Nossa Senhora a Santa Isabel', reference: 'Lc 1,39-56', meditation: 'Maria vai às pressas servir a prima Isabel; João Batista exulta no seio materno e Maria proclama o Magnificat.', fruit: 'Caridade para com o próximo' },
      { title: 'O Nascimento de Jesus em Belém', reference: 'Lc 2,1-20', meditation: 'O Filho de Deus nasce pobre numa manjedoura e é adorado pelos pastores.', fruit: 'Desapego dos bens deste mundo' },
      { title: 'A Apresentação de Jesus no Templo', reference: 'Lc 2,22-38', meditation: 'Maria e José oferecem o Menino ao Senhor; Simeão e Ana reconhecem nele o Salvador.', fruit: 'Obediência e pureza' },
      { title: 'O Encontro do Menino Jesus no Templo', reference: 'Lc 2,41-52', meditation: 'Depois de três dias de busca, Maria e José encontram Jesus entre os doutores, ocupado com as coisas do Pai.', fruit: 'Busca de Jesus e sabedoria' },
    ],
  },
  luminous: {
    key: 'luminous',
    name: 'Mistérios Luminosos',
    short: 'Luminosos',
    note: 'Os Mistérios Luminosos foram propostos por São João Paulo II em 2002 (Rosarium Virginis Mariae). Não pertencem ao Rosário tradicional anterior a essa data.',
    mysteries: [
      { title: 'O Batismo de Jesus no Jordão', reference: 'Mt 3,13-17', meditation: 'O Pai declara Jesus seu Filho amado e o Espírito Santo desce sobre ele.', fruit: 'Abertura ao Espírito Santo' },
      { title: 'As Bodas de Caná', reference: 'Jo 2,1-12', meditation: 'A pedido de Maria, Jesus realiza o primeiro sinal; ela diz aos servos: «Fazei o que ele vos disser».', fruit: 'Confiança na intercessão de Maria' },
      { title: 'O Anúncio do Reino de Deus', reference: 'Mc 1,14-15', meditation: 'Jesus proclama a proximidade do Reino e chama à conversão e à fé no Evangelho.', fruit: 'Conversão' },
      { title: 'A Transfiguração do Senhor', reference: 'Mt 17,1-8', meditation: 'No monte, a glória de Jesus se manifesta a Pedro, Tiago e João, e a voz do Pai manda ouvi-lo.', fruit: 'Desejo de santidade' },
      { title: 'A Instituição da Eucaristia', reference: 'Lc 22,14-20', meditation: 'Na Ceia, Jesus entrega o seu Corpo e o seu Sangue como memorial da sua Paixão.', fruit: 'Amor e adoração à Eucaristia' },
    ],
  },
  sorrowful: {
    key: 'sorrowful',
    name: 'Mistérios Dolorosos',
    short: 'Dolorosos',
    mysteries: [
      { title: 'A Agonia de Jesus no Horto das Oliveiras', reference: 'Mt 26,36-46', meditation: 'Jesus reza em angústia ao Pai: «não seja como eu quero, mas como tu queres».', fruit: 'Contrição e conformidade com a vontade de Deus' },
      { title: 'A Flagelação de Jesus', reference: 'Jo 19,1', meditation: 'Jesus é açoitado por nossos pecados e suporta tudo em silêncio.', fruit: 'Mortificação' },
      { title: 'A Coroação de Espinhos', reference: 'Mt 27,27-31', meditation: 'Os soldados zombam de Jesus como rei e lhe cravam uma coroa de espinhos.', fruit: 'Humildade e paciência nas humilhações' },
      { title: 'Jesus carrega a Cruz até o Calvário', reference: 'Jo 19,17; Lc 23,26-32', meditation: 'Jesus carrega a cruz a caminho do Calvário, ajudado por Simão de Cirene.', fruit: 'Paciência nas cruzes' },
      { title: 'A Crucifixão e Morte de Jesus', reference: 'Lc 23,33-46; Jo 19,25-30', meditation: 'Jesus morre na cruz, perdoa os que o crucificam e entrega a Mãe ao discípulo amado.', fruit: 'Perdão e amor a Deus' },
    ],
  },
  glorious: {
    key: 'glorious',
    name: 'Mistérios Gloriosos',
    short: 'Gloriosos',
    mysteries: [
      { title: 'A Ressurreição de Jesus', reference: 'Mt 28,1-10', meditation: 'Ao terceiro dia, Jesus ressuscita dos mortos, como havia anunciado.', fruit: 'Fé' },
      { title: 'A Ascensão de Jesus ao Céu', reference: 'At 1,6-11; Lc 24,50-53', meditation: 'Quarenta dias depois da Páscoa, Jesus sobe ao Céu diante dos discípulos.', fruit: 'Esperança e desejo do Céu' },
      { title: 'A Vinda do Espírito Santo', reference: 'At 2,1-4', meditation: 'O Espírito Santo desce sobre Maria e os Apóstolos reunidos em oração no dia de Pentecostes.', fruit: 'Dons do Espírito Santo' },
      { title: 'A Assunção de Nossa Senhora ao Céu', reference: 'Tradição; dogma proclamado por Pio XII em 1950', meditation: 'Ao fim da vida terrena, Maria é elevada em corpo e alma à glória celeste.', fruit: 'Graça de uma boa morte' },
      { title: 'A Coroação de Nossa Senhora', reference: 'Tradição; cf. Ap 12,1', meditation: 'Maria é glorificada como Rainha do Céu e da terra, intercessora junto ao seu Filho.', fruit: 'Confiança na intercessão de Maria e perseverança' },
    ],
  },
}

/** Dias da semana (0 = domingo) associados a cada conjunto, por esquema. */
const WEEK: Record<RosaryScheme, Record<number, MysterySet>> = {
  // Esquema tradicional (anterior a 2002): sem Luminosos.
  traditional: { 0: 'glorious', 1: 'joyful', 2: 'sorrowful', 3: 'glorious', 4: 'joyful', 5: 'sorrowful', 6: 'glorious' },
  // Esquema com Luminosos (São João Paulo II, 2002).
  with_luminous: { 0: 'glorious', 1: 'joyful', 2: 'sorrowful', 3: 'glorious', 4: 'luminous', 5: 'sorrowful', 6: 'joyful' },
}

export const SCHEME_LABEL: Record<RosaryScheme, string> = {
  traditional: 'Tradicional (15 mistérios)',
  with_luminous: 'Com Mistérios Luminosos (2002)',
}

export function mysterySetForWeekday(weekday: number, scheme: RosaryScheme): MysterySet {
  return WEEK[scheme][((weekday % 7) + 7) % 7]!
}

/** Dias da semana em que o conjunto é indicado no esquema. */
export function weekdaysForSet(set: MysterySet, scheme: RosaryScheme): number[] {
  return Object.entries(WEEK[scheme])
    .filter(([, value]) => value === set)
    .map(([day]) => Number(day))
}

/** Conjuntos disponíveis em cada esquema (o Luminoso só existe no esquema de 2002). */
export function setsForScheme(scheme: RosaryScheme): MysterySet[] {
  return scheme === 'traditional' ? ['joyful', 'sorrowful', 'glorious'] : ['joyful', 'luminous', 'sorrowful', 'glorious']
}

export const WEEKDAY_NAMES = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'] as const

export function weekdaysLabel(set: MysterySet, scheme: RosaryScheme): string {
  const days = weekdaysForSet(set, scheme)
  if (days.length === 0) return 'Sem dia fixo neste esquema'
  return days.map((d) => WEEKDAY_NAMES[d]!.replace('-feira', '')).join(', ')
}

// ------------------------------------------------------------------ Sequência

export type RosaryStep = {
  /** Identificador estável do passo (usado como chave). */
  id: string
  kind: 'opening' | 'announce' | 'prayer' | 'closing'
  /** Slug da oração em prayers.ts (quando houver). */
  prayerSlug?: string
  label: string
  /** Quantas vezes se repete (ex.: 10 Ave-Marias). */
  count: number
  /** Dezena a que pertence (1–5); 0 para início e fim. */
  decade: number
  /** Texto do mistério anunciado (apenas em 'announce'). */
  mystery?: Mystery
}

/**
 * Monta a sequência completa: sinal da cruz, Credo, Pai-Nosso, três Ave-Marias, Glória,
 * cinco dezenas (anúncio do mistério, Pai-Nosso, 10 Ave-Marias, Glória, jaculatória) e Salve Rainha.
 */
export function buildRosarySequence(set: MysterySet): RosaryStep[] {
  const steps: RosaryStep[] = [
    { id: 'sinal', kind: 'opening', prayerSlug: 'sinal-da-cruz', label: 'Sinal da Cruz', count: 1, decade: 0 },
    { id: 'credo', kind: 'opening', prayerSlug: 'credo-apostolico', label: 'Credo', count: 1, decade: 0 },
    { id: 'pai-inicial', kind: 'opening', prayerSlug: 'pai-nosso', label: 'Pai-Nosso', count: 1, decade: 0 },
    { id: 'ave-inicial', kind: 'opening', prayerSlug: 'ave-maria', label: 'Ave-Marias iniciais', count: 3, decade: 0 },
    { id: 'gloria-inicial', kind: 'opening', prayerSlug: 'gloria', label: 'Glória', count: 1, decade: 0 },
  ]
  MYSTERY_SETS[set].mysteries.forEach((mystery, index) => {
    const decade = index + 1
    steps.push(
      { id: `d${decade}-anuncio`, kind: 'announce', label: `${decade}º mistério`, count: 1, decade, mystery },
      { id: `d${decade}-pai`, kind: 'prayer', prayerSlug: 'pai-nosso', label: 'Pai-Nosso', count: 1, decade },
      { id: `d${decade}-ave`, kind: 'prayer', prayerSlug: 'ave-maria', label: 'Ave-Marias', count: 10, decade },
      { id: `d${decade}-gloria`, kind: 'prayer', prayerSlug: 'gloria', label: 'Glória', count: 1, decade },
      { id: `d${decade}-jaculatoria`, kind: 'prayer', prayerSlug: 'o-meu-jesus', label: 'Ó meu Jesus', count: 1, decade },
    )
  })
  steps.push({ id: 'salve', kind: 'closing', prayerSlug: 'salve-rainha', label: 'Salve Rainha', count: 1, decade: 0 })
  return steps
}
