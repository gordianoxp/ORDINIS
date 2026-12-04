/**
 * Orações da tradição da Igreja.
 *
 * Critério editorial: só entram textos de uso corrente e estável, sem atribuição
 * duvidosa. A tradução para o português segue a forma mais difundida no Brasil;
 * pequenas variações existem entre edições. Para qualquer oração que não esteja
 * aqui (ou que você prefira em outra versão), use "Minhas orações" e cadastre o
 * texto da sua fonte de confiança.
 */

export type PrayerCategorySlug = 'manha' | 'noite' | 'tradicionais' | 'marianas' | 'missa' | 'protecao' | 'latim'

export type PrayerCategory = { slug: PrayerCategorySlug; name: string; description: string }

export const PRAYER_CATEGORIES: PrayerCategory[] = [
  { slug: 'manha', name: 'Manhã', description: 'Para começar o dia diante de Deus.' },
  { slug: 'noite', name: 'Noite', description: 'Para encerrar o dia em ação de graças e arrependimento.' },
  { slug: 'tradicionais', name: 'Tradicionais', description: 'As orações fundamentais da Igreja.' },
  { slug: 'marianas', name: 'Devoções marianas', description: 'Orações à Virgem Maria.' },
  { slug: 'missa', name: 'Preparação para a Missa', description: 'Para entrar com recolhimento na Santa Missa e agradecer depois.' },
  { slug: 'protecao', name: 'Proteção e anjos', description: 'Súplicas de amparo e proteção.' },
  { slug: 'latim', name: 'Em latim', description: 'Orações tradicionais no texto latino da Igreja.' },
]

export type SystemPrayer = {
  slug: string
  title: string
  category: PrayerCategorySlug
  language: 'pt-BR' | 'la'
  body: string
  /** Origem/observação editorial exibida junto ao texto. */
  source: string
}

const SRC_PT = 'Tradição da Igreja. Versão corrente em português do Brasil; confira com o seu missal ou catecismo de referência.'
const SRC_LA = 'Tradição da Igreja. Texto latino corrente.'

export const SYSTEM_PRAYERS: SystemPrayer[] = [
  {
    slug: 'sinal-da-cruz',
    title: 'Sinal da Cruz',
    category: 'tradicionais',
    language: 'pt-BR',
    source: SRC_PT,
    body: 'Pelo sinal da Santa Cruz, livrai-nos, Deus, nosso Senhor, dos nossos inimigos.\nEm nome do Pai, e do Filho, e do Espírito Santo. Amém.',
  },
  {
    slug: 'pai-nosso',
    title: 'Pai-Nosso',
    category: 'tradicionais',
    language: 'pt-BR',
    source: 'Mt 6,9-13. Versão litúrgica tradicional em português.',
    body: 'Pai nosso, que estais nos céus, santificado seja o vosso nome; venha a nós o vosso reino; seja feita a vossa vontade, assim na terra como no céu.\nO pão nosso de cada dia nos dai hoje; perdoai-nos as nossas ofensas, assim como nós perdoamos a quem nos tem ofendido; e não nos deixeis cair em tentação, mas livrai-nos do mal. Amém.',
  },
  {
    slug: 'ave-maria',
    title: 'Ave-Maria',
    category: 'marianas',
    language: 'pt-BR',
    source: 'Lc 1,28.42 e súplica da Igreja. Versão corrente em português.',
    body: 'Ave Maria, cheia de graça, o Senhor é convosco; bendita sois vós entre as mulheres e bendito é o fruto do vosso ventre, Jesus.\nSanta Maria, Mãe de Deus, rogai por nós, pecadores, agora e na hora de nossa morte. Amém.',
  },
  {
    slug: 'gloria',
    title: 'Glória ao Pai',
    category: 'tradicionais',
    language: 'pt-BR',
    source: SRC_PT,
    body: 'Glória ao Pai, ao Filho e ao Espírito Santo.\nComo era no princípio, agora e sempre. Amém.',
  },
  {
    slug: 'credo-apostolico',
    title: 'Credo Apostólico',
    category: 'tradicionais',
    language: 'pt-BR',
    source: 'Símbolo dos Apóstolos. Versão corrente em português.',
    body: 'Creio em Deus Pai todo-poderoso, criador do céu e da terra; e em Jesus Cristo, seu único Filho, nosso Senhor, que foi concebido pelo poder do Espírito Santo, nasceu da Virgem Maria, padeceu sob Pôncio Pilatos, foi crucificado, morto e sepultado; desceu à mansão dos mortos; ressuscitou ao terceiro dia; subiu aos céus, está sentado à direita de Deus Pai todo-poderoso, donde há de vir a julgar os vivos e os mortos.\nCreio no Espírito Santo, na santa Igreja Católica, na comunhão dos santos, na remissão dos pecados, na ressurreição da carne, na vida eterna. Amém.',
  },
  {
    slug: 'salve-rainha',
    title: 'Salve Rainha',
    category: 'marianas',
    language: 'pt-BR',
    source: SRC_PT,
    body: 'Salve, Rainha, Mãe de misericórdia, vida, doçura e esperança nossa, salve!\nA vós bradamos, os degredados filhos de Eva; a vós suspiramos, gemendo e chorando neste vale de lágrimas.\nEia, pois, advogada nossa, esses vossos olhos misericordiosos a nós volvei; e depois deste desterro mostrai-nos Jesus, bendito fruto do vosso ventre, ó clemente, ó piedosa, ó doce sempre Virgem Maria.\nRogai por nós, Santa Mãe de Deus, para que sejamos dignos das promessas de Cristo. Amém.',
  },
  {
    slug: 'memorare',
    title: 'Lembrai-vos (Memorare)',
    category: 'marianas',
    language: 'pt-BR',
    source: SRC_PT,
    body: 'Lembrai-vos, ó piíssima Virgem Maria, de que nunca se ouviu dizer que algum daqueles que tenham recorrido à vossa proteção, implorado a vossa assistência e reclamado o vosso socorro, fosse por vós desamparado.\nAnimado eu de igual confiança, a vós, Virgem entre todas singular, como a Mãe recorro, de vós me valho e, gemendo sob o peso dos meus pecados, me prostro a vossos pés. Não rejeiteis as minhas súplicas, ó Mãe do Filho de Deus humanado, mas dignai-vos de as ouvir propícia e de me alcançar o que vos rogo. Amém.',
  },
  {
    slug: 'angelus',
    title: 'Angelus',
    category: 'marianas',
    language: 'pt-BR',
    source: 'Devoção tradicional rezada de manhã, ao meio-dia e ao entardecer. Versão corrente em português.',
    body: 'V. O Anjo do Senhor anunciou a Maria.\nR. E ela concebeu do Espírito Santo.\nAve Maria…\n\nV. Eis aqui a serva do Senhor.\nR. Faça-se em mim segundo a vossa palavra.\nAve Maria…\n\nV. E o Verbo divino se fez carne.\nR. E habitou entre nós.\nAve Maria…\n\nV. Rogai por nós, santa Mãe de Deus.\nR. Para que sejamos dignos das promessas de Cristo.\n\nOremos. Infundi, Senhor, a vossa graça em nossas almas, para que nós, que pela anunciação do Anjo conhecemos a encarnação de Cristo, vosso Filho, por sua paixão e cruz sejamos conduzidos à glória da ressurreição. Pelo mesmo Cristo, Senhor nosso. Amém.',
  },
  {
    slug: 'anjo-da-guarda',
    title: 'Oração ao Anjo da Guarda',
    category: 'protecao',
    language: 'pt-BR',
    source: SRC_PT,
    body: 'Santo Anjo do Senhor, meu zeloso guardador, se a ti me confiou a piedade divina, sempre me rege, guarda, governa e ilumina. Amém.',
  },
  {
    slug: 'sao-miguel',
    title: 'Oração a São Miguel Arcanjo',
    category: 'protecao',
    language: 'pt-BR',
    source: 'Oração tradicional, difundida após a determinação de Leão XIII. Versão corrente em português.',
    body: 'São Miguel Arcanjo, defendei-nos no combate, sede o nosso refúgio contra as maldades e ciladas do demônio. Ordene-lhe Deus, instantemente o pedimos, e vós, Príncipe da milícia celeste, pelo poder divino, precipitai no inferno a satanás e os outros espíritos malignos, que andam pelo mundo para perder as almas. Amém.',
  },
  {
    slug: 'vinde-espirito-santo',
    title: 'Vinde, Espírito Santo',
    category: 'manha',
    language: 'pt-BR',
    source: SRC_PT,
    body: 'Vinde, Espírito Santo, enchei os corações dos vossos fiéis e acendei neles o fogo do vosso amor.\nV. Enviai o vosso Espírito e tudo será criado.\nR. E renovareis a face da terra.\n\nOremos. Ó Deus, que instruístes os corações dos vossos fiéis com a luz do Espírito Santo, concedei-nos que, no mesmo Espírito, apreciemos o que é reto e gozemos sempre de suas consolações. Por Cristo, Senhor nosso. Amém.',
  },
  {
    slug: 'ato-de-contricao',
    title: 'Ato de Contrição',
    category: 'noite',
    language: 'pt-BR',
    source: 'Uma das fórmulas correntes; existem outras igualmente válidas. Cadastre a sua, se preferir.',
    body: 'Meu Deus, porque sois tão bom, eu me arrependo de todo o coração de ter pecado e, com o auxílio da vossa graça, proponho firmemente emendar-me e nunca mais vos ofender. Peço-vos perdão e espero que, pela vossa infinita misericórdia, me concedereis o perdão e a vida eterna. Amém.',
  },
  {
    slug: 'alma-de-cristo',
    title: 'Alma de Cristo (Anima Christi)',
    category: 'missa',
    language: 'pt-BR',
    source: 'Oração tradicional, muito usada como ação de graças após a Comunhão. Versão corrente em português.',
    body: 'Alma de Cristo, santificai-me.\nCorpo de Cristo, salvai-me.\nSangue de Cristo, inebriai-me.\nÁgua do lado de Cristo, lavai-me.\nPaixão de Cristo, confortai-me.\nÓ bom Jesus, ouvi-me.\nDentro de Vossas chagas, escondei-me.\nNão permitais que eu me separe de Vós.\nDo inimigo maligno, defendei-me.\nNa hora da minha morte, chamai-me.\nE mandai-me ir para Vós, para que Vos louve com os vossos santos, por todos os séculos dos séculos. Amém.',
  },
  {
    slug: 'o-meu-jesus',
    title: 'Ó meu Jesus (jaculatória do Rosário)',
    category: 'tradicionais',
    language: 'pt-BR',
    source: 'Jaculatória associada às aparições de Fátima, rezada ao fim de cada dezena do Rosário.',
    body: 'Ó meu Jesus, perdoai-nos, livrai-nos do fogo do inferno, levai as almas todas para o Céu e socorrei principalmente as que mais precisarem.',
  },
  // ---- Latim ----
  {
    slug: 'pater-noster',
    title: 'Pater Noster',
    category: 'latim',
    language: 'la',
    source: SRC_LA,
    body: 'Pater noster, qui es in caelis, sanctificetur nomen tuum; adveniat regnum tuum; fiat voluntas tua, sicut in caelo et in terra.\nPanem nostrum quotidianum da nobis hodie; et dimitte nobis debita nostra, sicut et nos dimittimus debitoribus nostris; et ne nos inducas in tentationem; sed libera nos a malo. Amen.',
  },
  {
    slug: 'ave-maria-latim',
    title: 'Ave Maria',
    category: 'latim',
    language: 'la',
    source: SRC_LA,
    body: 'Ave Maria, gratia plena, Dominus tecum; benedicta tu in mulieribus, et benedictus fructus ventris tui, Iesus.\nSancta Maria, Mater Dei, ora pro nobis peccatoribus, nunc et in hora mortis nostrae. Amen.',
  },
  {
    slug: 'gloria-patri',
    title: 'Gloria Patri',
    category: 'latim',
    language: 'la',
    source: SRC_LA,
    body: 'Gloria Patri, et Filio, et Spiritui Sancto.\nSicut erat in principio, et nunc, et semper, et in saecula saeculorum. Amen.',
  },
  {
    slug: 'credo-apostolico-latim',
    title: 'Credo (Símbolo dos Apóstolos)',
    category: 'latim',
    language: 'la',
    source: SRC_LA,
    body: 'Credo in Deum Patrem omnipotentem, Creatorem caeli et terrae. Et in Iesum Christum, Filium eius unicum, Dominum nostrum, qui conceptus est de Spiritu Sancto, natus ex Maria Virgine, passus sub Pontio Pilato, crucifixus, mortuus, et sepultus, descendit ad inferos; tertia die resurrexit a mortuis; ascendit ad caelos, sedet ad dexteram Dei Patris omnipotentis; inde venturus est iudicare vivos et mortuos.\nCredo in Spiritum Sanctum, sanctam Ecclesiam catholicam, sanctorum communionem, remissionem peccatorum, carnis resurrectionem, vitam aeternam. Amen.',
  },
  {
    slug: 'salve-regina',
    title: 'Salve Regina',
    category: 'latim',
    language: 'la',
    source: SRC_LA,
    body: 'Salve, Regina, Mater misericordiae, vita, dulcedo, et spes nostra, salve.\nAd te clamamus, exsules filii Hevae. Ad te suspiramus, gementes et flentes in hac lacrimarum valle.\nEia ergo, advocata nostra, illos tuos misericordes oculos ad nos converte. Et Iesum, benedictum fructum ventris tui, nobis post hoc exsilium ostende.\nO clemens, o pia, o dulcis Virgo Maria.\nV. Ora pro nobis, sancta Dei Genetrix.\nR. Ut digni efficiamur promissionibus Christi.',
  },
  {
    slug: 'sub-tuum-praesidium',
    title: 'Sub tuum praesidium',
    category: 'latim',
    language: 'la',
    source: SRC_LA,
    body: 'Sub tuum praesidium confugimus, Sancta Dei Genetrix; nostras deprecationes ne despicias in necessitatibus, sed a periculis cunctis libera nos semper, Virgo gloriosa et benedicta.',
  },
]

export const findSystemPrayer = (slug: string) => SYSTEM_PRAYERS.find((p) => p.slug === slug)
