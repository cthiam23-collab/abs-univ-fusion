/**
 * Catalogue de recherche ABS.
 *
 * Source unique, sans dépendance React : l'explorateur de la page d'accueil, la
 * recherche globale du site et les pages /research la lisent. Ajouter une entrée
 * ici suffit à la rendre cherchable et affichée partout.
 */

export const RESEARCH_KINDS = [
  { value: "publication", label: "Publication", plural: "Publications" },
  { value: "project", label: "Projet", plural: "Projets" },
  { value: "axis", label: "Axe", plural: "Axes" },
  { value: "center", label: "Centre", plural: "Centres" },
] as const

export type ResearchKind = (typeof RESEARCH_KINDS)[number]["value"]

export const RESEARCH_AXES = [
  {
    value: "entrepreneuriat",
    label: "Entrepreneuriat & PME africaines",
    short: "Entrepreneuriat",
  },
  {
    value: "mines",
    label: "Industries extractives & développement durable",
    short: "Mines",
  },
  {
    value: "finance",
    label: "Finance, finance islamique & inclusion",
    short: "Finance",
  },
  {
    value: "numerique",
    label: "Numérique, IA & transformation des organisations",
    short: "Numérique & IA",
  },
  {
    value: "international",
    label: "Relations internationales & intégration africaine",
    short: "International",
  },
  {
    value: "medias",
    label: "Médias, communication & information publique",
    short: "Médias",
  },
] as const

export type ResearchAxisKey = (typeof RESEARCH_AXES)[number]["value"]

/** Familles utilisées par le filtre de la page /research/centers. */
export type CenterCategory = "mgmt" | "ingenierie" | "medias"

interface BaseEntry {
  id: string
  title: string
  summary: string
  /** Centre, laboratoire ou chaire de rattachement. */
  unit: string
  axis: ResearchAxisKey
  year?: number
  keywords: string[]
  href: string
}

export interface PublicationEntry extends BaseEntry {
  kind: "publication"
  /** Nature du document, affichée en tête de fiche. */
  type: string
  /** Signature courte et revue, reprises dans l'onglet Publications de /research. */
  authors?: string
  journal?: string
  featured?: boolean
}

export interface ProjectEntry extends BaseEntry {
  kind: "project"
  /** Structure porteuse, forme courte. */
  lead: string
}

export interface AxisEntry extends BaseEntry {
  kind: "axis"
  image: string
}

export interface CenterEntry extends BaseEntry {
  kind: "center"
  short: string
  category: CenterCategory
  image: string
  activities: string[]
}

export type ResearchEntry = PublicationEntry | ProjectEntry | AxisEntry | CenterEntry

export const RESEARCH_ENTRIES: ResearchEntry[] = [
  // Publications
  {
    id: "pub-finance-islamique-infrastructures",
    kind: "publication",
    type: "Étude de recherche appliquée",
    title: "Finance islamique et financement des infrastructures en Afrique de l'Ouest : quelles trajectoires pour le Mali ?",
    summary:
      "Analyse des mécanismes mourabaha et sukuk appliqués au financement de projets d'infrastructures, avec scénarios concrets d'application au contexte malien et recommandations à destination des décideurs et investisseurs de la région.",
    unit: "Laboratoire Finance & Ingénierie Financière",
    axis: "finance",
    year: 2026,
    keywords: ["Finance islamique", "Sukuk", "Mourabaha", "Infrastructures", "UEMOA"],
    href: "/research/publications",
  },
  {
    id: "pub-ia-generative-pme",
    kind: "publication",
    type: "Note de recherche",
    title: "IA générative et pilotage des PME : usages, opportunités et garde-fous pour les entreprises maliennes",
    summary:
      "Premiers résultats d'un prototypage d'outils d'aide à la décision accessibles aux dirigeants de PME : prévision de trésorerie, gestion des stocks et analyse client, avec un accent sur la sobriété technologique et la confidentialité des données.",
    unit: "Laboratoire Numérique & Intelligence Artificielle",
    axis: "numerique",
    year: 2026,
    keywords: ["Intelligence artificielle", "PME", "Prévision de trésorerie", "Gouvernance des données"],
    href: "/research/publications",
  },
  {
    id: "pub-contenu-local-mines",
    kind: "publication",
    type: "Rapport d'observatoire",
    title: "Or, bauxite et développement : quel contenu local pour les industries extractives maliennes ?",
    summary:
      "Baromètre annuel des pratiques des compagnies aurifères et bauxitiques opérant au Mali : contenu local, redevances versées aux collectivités, dialogue communautaire et trajectoires de développement durable. Une référence pour les acteurs du secteur.",
    unit: "Observatoire des Industries Minières et du Développement Durable",
    axis: "mines",
    year: 2025,
    keywords: ["Gouvernance minière", "Contenu local", "RSE", "Développement durable"],
    href: "/research/publications",
    featured: true,
    authors: "Équipe ABS — Observatoire des Industries Minières",
    journal: "Recherche & Territoires Ouest-Africains",
  },
  {
    id: "pub-entreprendre-bamako",
    kind: "publication",
    type: "Cahier de recherche",
    title: "Entreprendre à Bamako : trajectoires et modèles économiques des jeunes entreprises",
    summary:
      "Recensement et analyse de l'écosystème startup de la capitale malienne : secteurs porteurs, obstacles au financement, rôle des incubateurs et des diasporas, et trajectoires de formalisation des jeunes entreprises issues du secteur informel.",
    unit: "Centre d'Excellence en Management & Entrepreneuriat",
    axis: "entrepreneuriat",
    year: 2025,
    keywords: ["Écosystème startup", "Bamako", "Financement des PME", "Formalisation"],
    href: "/research/publications",
    featured: true,
    authors: "Corps professoral ABS — Centre d'Excellence en Management & Entrepreneuriat",
    journal: "Cahiers de la Recherche ABS",
  },
  {
    id: "pub-supply-chain-cedeao",
    kind: "publication",
    type: "Étude de recherche appliquée",
    title: "Supply chain régionale : logistique et compétitivité des échanges commerciaux au sein de l'espace CEDEAO",
    summary:
      "Comment les corridors logistiques ouest-africains et la mise en œuvre de la ZLECAf transforment les chaînes d'approvisionnement : coûts, délais, douanes et opportunités pour les opérateurs économiques maliens.",
    unit: "Chaire Relations Internationales & Intégration Africaine",
    axis: "international",
    year: 2025,
    keywords: ["Supply chain", "ZLECAf", "CEDEAO", "Logistique"],
    href: "/research/publications",
  },
  {
    id: "pub-marches-publics",
    kind: "publication",
    type: "Note de recherche",
    title: "Gouvernance des marchés publics au Mali : transparence, numérique et confiance",
    summary:
      "État des lieux de la commande publique malienne et pistes de digitalisation pour renforcer la transparence et l'accès des PME locales aux marchés publics, à partir d'un corpus de dossiers d'appels d'offres analysés avec les étudiants.",
    unit: "Centre d'Excellence en Management & Entrepreneuriat",
    axis: "entrepreneuriat",
    year: 2025,
    keywords: ["Marchés publics", "Transparence", "Digitalisation", "PME"],
    href: "/research/publications",
  },
  {
    id: "pub-mobile-money-femmes",
    kind: "publication",
    type: "Cahier de recherche",
    title: "Mobile money et inclusion financière des femmes entrepreneures au Sahel",
    summary:
      "Enquête auprès de femmes entrepreneures de Bamako et des régions : comment le mobile money court-circuite les barrières classiques de l'accès au crédit et ce qu'il reste à construire pour une inclusion financière complète.",
    unit: "Laboratoire Finance & Ingénierie Financière",
    axis: "finance",
    year: 2024,
    keywords: ["Mobile money", "Inclusion financière", "Entrepreneuriat féminin", "Sahel"],
    href: "/research/publications",
    featured: true,
    authors: "Laboratoire Finance & Ingénierie Financière ABS",
    journal: "Cahiers de la Recherche ABS",
  },
  {
    id: "pub-medias-secteur-minier",
    kind: "publication",
    type: "Étude de recherche appliquée",
    title: "Médias et information économique au Mali : la couverture du secteur minier dans la presse nationale",
    summary:
      "Analyse quantitative et qualitative de la couverture médiatique des questions minières : qualité des données citées, place du journalisme de données et enjeux pour le débat public sur la gouvernance des ressources.",
    unit: "Centre Médias & Communication",
    axis: "medias",
    year: 2024,
    keywords: ["Journalisme de données", "Information économique", "Secteur minier", "Mali"],
    href: "/research/publications",
  },
  {
    id: "pub-managers-ia",
    kind: "publication",
    type: "Article pédagogique",
    title: "Former les managers africains à l'ère de l'intelligence artificielle : le pari de la pédagogie 80% pratique",
    summary:
      "Retour d'expérience du modèle ABS : comment intégrer l'IA, l'anglais professionnel et l'entrepreneuriat dans un cursus LMD fondé sur 80% de pratique, et ce que cela change pour l'employabilité des diplômés au Mali.",
    unit: "Corps professoral ABS",
    axis: "numerique",
    year: 2024,
    keywords: ["Pédagogie", "Intelligence artificielle", "LMD", "Employabilité"],
    href: "/research/publications",
  },

  // Projets en cours
  {
    id: "projet-cartographie-startups",
    kind: "project",
    title: "Cartographie de l'écosystème startup de Bamako",
    summary:
      "Recensement et analyse des jeunes entreprises de la capitale : secteurs porteurs, obstacles au financement, rôle des incubateurs et des diasporas.",
    unit: "Centre d'Excellence en Management & Entrepreneuriat",
    lead: "Centre d'Excellence en Management & Entrepreneuriat",
    axis: "entrepreneuriat",
    keywords: ["Écosystème startup", "Bamako", "Incubateurs", "Financement"],
    href: "/research",
  },
  {
    id: "projet-barometre-minier",
    kind: "project",
    title: "Baromètre de la gouvernance minière au Mali",
    summary:
      "Suivi annuel des pratiques des compagnies aurifères : contenu local, redevances, dialogue communautaire et trajectoires de développement durable.",
    unit: "Observatoire des Industries Minières et du Développement Durable",
    lead: "Observatoire des Industries Minières",
    axis: "mines",
    keywords: ["Gouvernance minière", "Contenu local", "Redevances", "Communautés"],
    href: "/research",
  },
  {
    id: "projet-finance-islamique-infrastructures",
    kind: "project",
    title: "Finance islamique et financement des infrastructures",
    summary:
      "Étude des mécanismes mourabaha et sukuk appliqués au financement de projets en Afrique de l'Ouest, avec scénarios d'application au Mali.",
    unit: "Laboratoire Finance & Ingénierie Financière",
    lead: "Laboratoire Finance & Ingénierie Financière",
    axis: "finance",
    keywords: ["Sukuk", "Mourabaha", "Infrastructures", "Afrique de l'Ouest"],
    href: "/research",
  },
  {
    id: "projet-ia-pme-maliennes",
    kind: "project",
    title: "IA et pilotage des PME maliennes",
    summary:
      "Prototypage d'outils d'aide à la décision accessibles aux dirigeants de PME : prévision de trésorerie, gestion des stocks, analyse client.",
    unit: "Laboratoire Numérique & Intelligence Artificielle",
    lead: "Laboratoire Numérique & IA",
    axis: "numerique",
    keywords: ["Intelligence artificielle", "PME", "Trésorerie", "Stocks"],
    href: "/research",
  },
  {
    id: "projet-medias-information-economique",
    kind: "project",
    title: "Médias et information économique : la couverture du secteur minier dans la presse malienne",
    summary:
      "Analyse de la qualité de l'information économique citoyenne : données citées, journalisme de données et enjeux du débat public sur la gouvernance des ressources.",
    unit: "Centre Médias & Communication",
    lead: "Centre Médias & Communication",
    axis: "medias",
    keywords: ["Journalisme de données", "Presse", "Secteur minier", "Débat public"],
    href: "/research",
  },

  // Axes de recherche
  {
    id: "axe-entrepreneuriat",
    kind: "axis",
    title: "Entrepreneuriat & PME africaines",
    summary:
      "Comment naissent, grandissent et résistent les entreprises maliennes : modèles économiques, financement des PME, écosystème startup de Bamako, formalisation du secteur informel et entrepreneuriat féminin.",
    unit: "Centre d'Excellence en Management & Entrepreneuriat",
    axis: "entrepreneuriat",
    keywords: ["Écosystème startup", "Financement des PME", "Entrepreneuriat féminin", "Secteur informel"],
    href: "/research",
    image: "/images/campus/IMG-20250212-WA0016.jpg",
  },
  {
    id: "axe-mines",
    kind: "axis",
    title: "Industries extractives & développement durable",
    summary:
      "Le Mali est une terre d'or et de bauxite. Nos travaux analysent la gouvernance minière, la redistribution locale des revenus, l'impact environnemental et la responsabilité sociale des entreprises du secteur.",
    unit: "Observatoire des Industries Minières et du Développement Durable",
    axis: "mines",
    keywords: ["Gouvernance minière", "RSE", "Impact environnemental", "Or", "Bauxite"],
    href: "/research",
    image: "/images/campus/IMG-20250212-WA0021.jpg",
  },
  {
    id: "axe-finance",
    kind: "axis",
    title: "Finance, finance islamique & inclusion",
    summary:
      "Microfinance, mobile money, finance islamique et ingénierie financière : comment connecter les acteurs économiques ouest-africains aux circuits de financement, y compris conformes aux principes de l'Islam.",
    unit: "Laboratoire Finance & Ingénierie Financière",
    axis: "finance",
    keywords: ["Finance islamique", "Mobile money", "Inclusion financière", "Microfinance"],
    href: "/research",
    image: "/images/gallery/IMG-20250216-WA0015.jpg",
  },
  {
    id: "axe-numerique",
    kind: "axis",
    title: "Numérique, IA & transformation des organisations",
    summary:
      "Intelligence artificielle appliquée à la gestion, cybersécurité des PME, gouvernance des données et digitalisation des services publics dans le contexte ouest-africain.",
    unit: "Laboratoire Numérique & Intelligence Artificielle",
    axis: "numerique",
    keywords: ["IA appliquée", "Gouvernance des données", "Transformation digitale", "Cybersécurité"],
    href: "/research",
    image: "/images/campus/IMG-20250212-WA0022.jpg",
  },
  {
    id: "axe-international",
    kind: "axis",
    title: "Relations internationales & intégration africaine",
    summary:
      "CEDEAO, ZLECAf, diplomatie économique et géopolitique des ressources : la Chaire ABS éclaire la place du Mali et de l'Afrique de l'Ouest dans les chaînes de valeur mondiales.",
    unit: "Chaire Relations Internationales & Intégration Africaine",
    axis: "international",
    keywords: ["ZLECAf", "CEDEAO", "Diplomatie économique", "Géopolitique"],
    href: "/research",
    image: "/images/gallery/IMG-20250216-WA0030.jpg",
  },
  {
    id: "axe-medias",
    kind: "axis",
    title: "Médias, communication & information publique",
    summary:
      "Qualité de l'information économique, journalisme de données, communication de crise et liberté de la presse : un axe au service d'une opinion publique éclairée et d'entreprises transparentes.",
    unit: "Centre Médias & Communication",
    axis: "medias",
    keywords: ["Journalisme de données", "Communication", "Information économique", "Presse"],
    href: "/research",
    image: "/images/gallery/IMG-20250216-WA0060.jpg",
  },

  // Centres et laboratoires
  {
    id: "centre-management-entrepreneuriat",
    kind: "center",
    title: "Centre d'Excellence en Management & Entrepreneuriat",
    short: "CEME",
    category: "mgmt",
    summary:
      "Comprendre comment naissent, grandissent et résistent les entreprises maliennes et ouest-africaines. Le CEME accompagne les fondateurs, analyse l'écosystème startup de Bamako et travaille sur la formalisation du secteur informel, qui représente l'essentiel de l'économie malienne.",
    unit: "ABS — Bamako",
    axis: "entrepreneuriat",
    keywords: ["Écosystème startup", "Financement des PME", "Entrepreneuriat féminin", "Formalisation de l'informel"],
    href: "/research/centers",
    image: "/images/campus/IMG-20250212-WA0016.jpg",
    activities: [
      "Cartographie annuelle de l'écosystème entrepreneurial de Bamako",
      "Ateliers de business modelling avec les étudiants des masters",
      "Études de cas d'entreprises maliennes diffusées en cours",
    ],
  },
  {
    id: "centre-observatoire-mines",
    kind: "center",
    title: "Observatoire des Industries Minières et du Développement Durable",
    short: "OIMDD",
    category: "ingenierie",
    summary:
      "Le Mali est une terre d'or et de bauxite. L'Observatoire suit en continu les pratiques des compagnies extractives : contenu local, redevances versées aux collectivités, impact environnemental et dialogue communautaire, pour que la richesse minière se transforme en développement durable.",
    unit: "ABS — Bamako",
    axis: "mines",
    keywords: ["Gouvernance minière", "Contenu local", "RSE extractive", "Impact environnemental"],
    href: "/research/centers",
    image: "/images/campus/IMG-20250212-WA0021.jpg",
    activities: [
      "Baromètre annuel de la gouvernance minière au Mali",
      "Séminaires avec les opérateurs du secteur de l'or et de la bauxite",
      "Mémoires étudiants sur les retombées locales des sites miniers",
    ],
  },
  {
    id: "centre-laboratoire-finance",
    kind: "center",
    title: "Laboratoire Finance & Ingénierie Financière",
    short: "LaFIF",
    category: "mgmt",
    summary:
      "Connecter les acteurs économiques ouest-africains aux circuits de financement : microfinance, mobile money, marchés de capitaux de l'UEMOA et finance islamique — mourabaha, moucharaka, sukuk — appliquées au financement des entreprises et des infrastructures.",
    unit: "ABS — Bamako",
    axis: "finance",
    keywords: ["Finance islamique", "Mobile money", "Inclusion financière", "Marchés UEMOA"],
    href: "/research/centers",
    image: "/images/gallery/IMG-20250216-WA0015.jpg",
    activities: [
      "Études sur le financement des infrastructures par les sukuk en Afrique de l'Ouest",
      "Suivi de l'inclusion financière des femmes entrepreneures au Sahel",
      "Simulations de gestion de portefeuille avec les étudiants en finance",
    ],
  },
  {
    id: "centre-laboratoire-numerique",
    kind: "center",
    title: "Laboratoire Numérique & Intelligence Artificielle",
    short: "LaNIA",
    category: "ingenierie",
    summary:
      "L'IA n'est pas réservée aux grandes capitals : le LaNIA prototype des outils accessibles aux dirigeants de PME maliennes — prévision de trésorerie, gestion des stocks, analyse client — et travaille sur la cybersécurité, la gouvernance des données et la digitalisation des services publics.",
    unit: "ABS — Bamako",
    axis: "numerique",
    keywords: ["IA appliquée à la gestion", "Cybersécurité des PME", "Gouvernance des données", "E-gouvernement"],
    href: "/research/centers",
    image: "/images/campus/IMG-20250212-WA0022.jpg",
    activities: [
      "Prototypage d'outils d'aide à la décision pour PME",
      "Hackathons et projets étudiants sur des données réelles locales",
      "Formations à la culture des données pour les managers",
    ],
  },
  {
    id: "centre-medias-communication",
    kind: "center",
    title: "Centre Médias & Communication",
    short: "CMC",
    category: "medias",
    summary:
      "Une opinion publique éclairée et des entreprises transparentes passent par une information de qualité. Le CMC travaille sur le journalisme économique et de données, la communication de crise et la liberté de la presse dans le contexte malien et sahélien.",
    unit: "ABS — Bamako",
    axis: "medias",
    keywords: ["Journalisme de données", "Information économique", "Communication de crise", "Liberté de la presse"],
    href: "/research/centers",
    image: "/images/gallery/IMG-20250216-WA0060.jpg",
    activities: [
      "Analyses de la couverture médiatique de l'économie malienne",
      "Ateliers fact-checking avec les étudiants en communication",
      "Rencontre annuelle médias-entreprises sur le campus ABS",
    ],
  },
  {
    id: "centre-chaire-international",
    kind: "center",
    title: "Chaire Relations Internationales & Intégration Africaine",
    short: "CRIIA",
    category: "medias",
    summary:
      "CEDEAO, ZLECAf, diplomatie économique, géopolitique des ressources : la Chaire éclaire la place du Mali et de l'Afrique de l'Ouest dans les chaînes de valeur mondiales et forme les futurs négociateurs de l'intégration africaine.",
    unit: "ABS — Bamako",
    axis: "international",
    keywords: ["ZLECAf", "CEDEAO", "Diplomatie économique", "Géopolitique des ressources"],
    href: "/research/centers",
    image: "/images/gallery/IMG-20250216-WA0030.jpg",
    activities: [
      "Conférences diplomatiques ouvertes au public",
      "Simulations de négociations commerciales africaines",
      "Notes d'analyse sur les politiques d'intégration régionale",
    ],
  },
]

const isPublication = (entry: ResearchEntry): entry is PublicationEntry => entry.kind === "publication"
const isProject = (entry: ResearchEntry): entry is ProjectEntry => entry.kind === "project"
const isAxis = (entry: ResearchEntry): entry is AxisEntry => entry.kind === "axis"
const isCenter = (entry: ResearchEntry): entry is CenterEntry => entry.kind === "center"

/** Vues typées par nature, utilisées par les pages /research. */
export const RESEARCH_PUBLICATIONS = RESEARCH_ENTRIES.filter(isPublication)
export const RESEARCH_FEATURED_PUBLICATIONS = RESEARCH_PUBLICATIONS.filter((entry) => entry.featured)
export const RESEARCH_PROJECTS = RESEARCH_ENTRIES.filter(isProject)
export const RESEARCH_AXIS_ENTRIES = RESEARCH_ENTRIES.filter(isAxis)
export const RESEARCH_CENTERS = RESEARCH_ENTRIES.filter(isCenter)
