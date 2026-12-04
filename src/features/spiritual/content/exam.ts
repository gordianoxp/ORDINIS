/**
 * Roteiros de exame de consciência.
 *
 * Seguem estruturas tradicionais da catequese católica (Decálogo, preceitos da Igreja
 * e pecados capitais). São perguntas para reflexão, não um julgamento: a avaliação da
 * gravidade e o discernimento pertencem à consciência bem formada e ao confessor.
 * Nada aqui substitui a orientação de um sacerdote.
 */

export type ExamSection = { title: string; reference?: string; questions: string[] }

export type ExamTemplate = {
  slug: string
  title: string
  theme: string
  description: string
  sections: ExamSection[]
}

export const EXAM_DISCLAIMER =
  'Roteiro de reflexão baseado na catequese tradicional da Igreja. Não substitui o discernimento da consciência nem a orientação de um sacerdote.'

export const EXAM_TEMPLATES: ExamTemplate[] = [
  {
    slug: 'decalogo',
    title: 'Os Dez Mandamentos',
    theme: 'Decálogo',
    description: 'O roteiro mais clássico, organizado pelos Dez Mandamentos (Ex 20,1-17; Dt 5,6-21).',
    sections: [
      {
        title: '1º — Amar a Deus sobre todas as coisas',
        questions: [
          'Tenho dado a Deus o primeiro lugar na minha vida, ou outras coisas passaram à frente dele?',
          'Duvidei voluntariamente da fé ou negligenciei a sua formação?',
          'Recorri a superstições, horóscopos ou práticas contrárias à fé?',
          'Rezo com regularidade ou deixei a oração de lado por comodismo?',
        ],
      },
      {
        title: '2º — Não tomar o santo nome de Deus em vão',
        questions: [
          'Usei o nome de Deus, de Nossa Senhora ou dos santos sem respeito?',
          'Blasfemei ou falei com desprezo das coisas sagradas?',
          'Fiz juramentos falsos ou deixei de cumprir promessas feitas a Deus?',
        ],
      },
      {
        title: '3º — Guardar domingos e festas',
        questions: [
          'Faltei à Santa Missa aos domingos ou dias de preceito por culpa minha?',
          'Participei da Missa com recolhimento ou com distração voluntária?',
          'Trabalhei sem necessidade nesses dias ou deixei de dedicá-los a Deus e à família?',
          'Aproximei-me da Comunhão estando consciente de pecado grave, sem me confessar antes?',
        ],
      },
      {
        title: '4º — Honrar pai e mãe',
        questions: [
          'Tratei meus pais e superiores com respeito e gratidão?',
          'Cumpri meus deveres de estado (família, estudo, trabalho)?',
          'Se tenho filhos ou pessoas sob minha responsabilidade, cuidei da sua formação e do seu exemplo?',
        ],
      },
      {
        title: '5º — Não matar',
        questions: [
          'Guardei rancor, ódio ou desejo de vingança?',
          'Agredi alguém por palavras ou atos, ou me deixei levar pela ira?',
          'Cuidei da minha saúde e da dos outros, sem excessos nem imprudências graves?',
          'Escandalizei alguém, levando-o ao mal por meu exemplo ou palavras?',
        ],
      },
      {
        title: '6º e 9º — Pureza e castidade',
        questions: [
          'Vivi a castidade própria do meu estado de vida?',
          'Consenti em pensamentos, olhares, leituras ou imagens contrários à pureza?',
          'Procurei evitar as ocasiões que me levam a pecar?',
        ],
      },
      {
        title: '7º e 10º — Não furtar e não cobiçar',
        questions: [
          'Apropriei-me do que não é meu ou deixei de restituir o que devo?',
          'Fui honesto no trabalho, nos negócios e nas dívidas?',
          'Fui generoso com os necessitados, segundo as minhas possibilidades?',
          'Cultivei inveja ou cobiça dos bens e do sucesso alheios?',
        ],
      },
      {
        title: '8º — Não levantar falso testemunho',
        questions: [
          'Menti ou enganei alguém em coisa que importa?',
          'Falei mal dos outros, caluniei ou espalhei faltas alheias sem necessidade?',
          'Julguei os outros com temeridade, sem fundamento?',
          'Guardei segredos que devia guardar?',
        ],
      },
    ],
  },
  {
    slug: 'preceitos-da-igreja',
    title: 'Os preceitos da Igreja',
    theme: 'Vida eclesial',
    description: 'Exame a partir dos preceitos tradicionais da Igreja, que indicam o mínimo da vida cristã.',
    sections: [
      { title: '1º — Participar da Missa aos domingos e festas de guarda', questions: ['Participei da Santa Missa nos dias de preceito, salvo impedimento justo?'] },
      { title: '2º — Confessar-se ao menos uma vez ao ano', questions: ['Confessei-me com a frequência devida e com sinceridade?', 'Cumpri a penitência que me foi dada?'] },
      { title: '3º — Comungar ao menos na Páscoa', questions: ['Recebi a Sagrada Comunhão com as devidas disposições, ao menos no tempo pascal?'] },
      { title: '4º — Jejuar e abster-se nos dias determinados', questions: ['Observei os dias de jejum e de abstinência estabelecidos pela Igreja, segundo a minha condição?'] },
      { title: '5º — Ajudar nas necessidades da Igreja', questions: ['Colaborei, segundo as minhas possibilidades, com a vida e as necessidades materiais da Igreja?'] },
    ],
  },
  {
    slug: 'pecados-capitais',
    title: 'Pecados capitais e virtudes opostas',
    theme: 'Vícios e virtudes',
    description: 'Exame pelas inclinações que originam muitos pecados, com a virtude que as combate.',
    sections: [
      { title: 'Soberba — virtude oposta: humildade', questions: ['Busquei ser admirado ou colocar-me acima dos outros?', 'Tive dificuldade em reconhecer erros e aceitar correção?'] },
      { title: 'Avareza — virtude oposta: generosidade', questions: ['Apeguei-me excessivamente ao dinheiro e aos bens?', 'Deixei de ajudar quem estava em necessidade ao meu alcance?'] },
      { title: 'Luxúria — virtude oposta: castidade', questions: ['Deixei-me dominar por desejos desordenados?', 'Cuidei dos meus sentidos e da minha imaginação?'] },
      { title: 'Inveja — virtude oposta: caridade fraterna', questions: ['Entristeci-me com o bem dos outros?', 'Falei ou agi por ciúme ou rivalidade?'] },
      { title: 'Gula — virtude oposta: temperança', questions: ['Cedi a excessos no comer, no beber ou em outros prazeres?', 'Soube privar-me de algo por amor a Deus?'] },
      { title: 'Ira — virtude oposta: mansidão', questions: ['Deixei-me levar por impaciência, gritos ou desprezo?', 'Procurei reconciliar-me depois de uma discussão?'] },
      { title: 'Preguiça — virtude oposta: diligência', questions: ['Negligenciei deveres, oração ou trabalho por acomodação?', 'Adiei o bem que podia fazer agora?'] },
    ],
  },
]

export const findExamTemplate = (slug: string) => EXAM_TEMPLATES.find((t) => t.slug === slug)

/** Chave estável de uma pergunta marcada: "<seção>.<pergunta>" (1-based). */
export const questionKey = (sectionIndex: number, questionIndex: number) => `${sectionIndex + 1}.${questionIndex + 1}`

/** Texto de uma pergunta a partir da chave, se ainda existir no roteiro. */
export function questionFromKey(template: ExamTemplate, key: string): string | null {
  const [s, q] = key.split('.').map((n) => Number(n) - 1)
  if (s === undefined || q === undefined || Number.isNaN(s) || Number.isNaN(q)) return null
  return template.sections[s]?.questions[q] ?? null
}
