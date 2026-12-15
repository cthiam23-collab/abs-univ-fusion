/**
 * Plan du site ABS — source unique des liens publics.
 *
 * Le menu principal (components/site-header.tsx) et la recherche globale
 * (components/site-search.tsx) lisent tous les deux ces tables : ajouter une
 * page ici la rend navigable ET cherchable, sans deuxième liste à tenir.
 *
 * Les libellés passent par le système de traduction (fr par défaut).
 */

export type NavLink = { labelKey: string; href: string }

export type SiteLinkGroup = { labelKey: string; links: NavLink[] }

const universiteLinks: NavLink[] = [
  { labelKey: "nav.presentation", href: "/about" },
  { labelKey: "nav.mission", href: "/about/mission" },
  { labelKey: "nav.valeurs", href: "/about/values" },
  { labelKey: "nav.histoire", href: "/about/history" },
  { labelKey: "nav.equipe", href: "/about/faculty-staff" },
  { labelKey: "nav.gouvernance", href: "/about/governance" },
  { labelKey: "nav.motDirectrice", href: "/about/mot-de-la-directrice" },
  { labelKey: "nav.actualites", href: "/about/news" },
  { labelKey: "nav.galerie", href: "/about/gallery" },
  { labelKey: "nav.campus", href: "/campus" },
  { labelKey: "nav.visiteCampus", href: "/campus-tour" },
  { labelKey: "nav.planCampus", href: "/campus/map" },
]

const bachelors: NavLink[] = [
  { labelKey: "nav.filiereAdmin", href: "/programs/business-administration" },
  { labelKey: "nav.filiereRai", href: "/programs/international-relations" },
  { labelKey: "nav.filiereJc", href: "/programs/journalism-communication" },
  { labelKey: "nav.filiereInfo", href: "/programs/engineering/computer-science" },
  { labelKey: "nav.filiereGcm", href: "/programs/geological-civil-mining-engineering" },
]

const masters: NavLink[] = [
  { labelKey: "nav.tousMasters", href: "/programs/masters" },
  { labelKey: "nav.mba", href: "/programs/masters/mba" },
  { labelKey: "nav.managementProjets", href: "/programs/masters/project-management" },
  { labelKey: "nav.managementInternational", href: "/programs/masters/international-business" },
  // Les 13 Masters avec fiche dédiée générée dynamiquement (lib/masters-data.ts).
  { labelKey: "nav.masterFif", href: "/programs/masters/finance-entreprise-ingenierie-financiere" },
  { labelKey: "nav.masterFinIslamique", href: "/programs/masters/finance-islamique" },
  { labelKey: "nav.masterAcg", href: "/programs/masters/audit-controle-gestion" },
  { labelKey: "nav.masterScm", href: "/programs/masters/supply-chain-management" },
  { labelKey: "nav.masterDdrse", href: "/programs/masters/developpement-durable-rse" },
  { labelKey: "nav.masterGmp", href: "/programs/masters/gouvernance-marches-publics" },
  { labelKey: "nav.masterMrh", href: "/programs/masters/management-rh" },
  { labelKey: "nav.masterInfo", href: "/programs/masters/ingenierie-informatique" },
  { labelKey: "nav.masterGmin", href: "/programs/masters/genie-minier" },
  { labelKey: "nav.masterJou", href: "/programs/masters/journalisme" },
  { labelKey: "nav.masterRi", href: "/programs/masters/relations-affaires-internationales" },
  { labelKey: "nav.masterEnt", href: "/programs/masters/entrepreneuriat" },
  { labelKey: "nav.masterDef", href: "/programs/masters/strategie-politique-defense" },
]

const academicsLinks: NavLink[] = [
  // Pack SAP (GDDDM) : mis en tête de la colonne pour être trouvé en un coup d'œil.
  { labelKey: "nav.packSap", href: "/programs/sap" },
  { labelKey: "nav.catalogueProgrammes", href: "/academics/programs" },
  { labelKey: "nav.approchePedagogique", href: "/academics/pedagogy" },
  { labelKey: "nav.catalogueCours", href: "/academics/course-catalog" },
  { labelKey: "nav.departements", href: "/academics/departments" },
  { labelKey: "nav.calendrierAcademique", href: "/academics/calendar" },
  { labelKey: "nav.innovation", href: "/innovation" },
  { labelKey: "nav.englishAcademy", href: "/english-academy" },
]

const admissionsLinks: NavLink[] = [
  { labelKey: "nav.conditionsAdmission", href: "/admissions" },
  { labelKey: "nav.admissionBachelor", href: "/admissions/undergraduate" },
  { labelKey: "nav.admissionMaster", href: "/admissions/graduate" },
  { labelKey: "nav.dossierMaster", href: "/admissions/graduate/requirements" },
  { labelKey: "nav.admissionsInternationales", href: "/admissions/international" },
  { labelKey: "nav.candidaterEnLigne", href: "/apply" },
  { labelKey: "nav.candidatureBachelor", href: "/apply/undergraduate" },
  { labelKey: "nav.candidatureInternationale", href: "/apply/international" },
  { labelKey: "nav.aideFinanciere", href: "/financial-aid" },
  { labelKey: "nav.annonces", href: "/announcements" },
]

// Services numériques de l'université (rattachés à la section Université)
const universiteServicesLinks: NavLink[] = [
  { labelKey: "nav.eCampus", href: "/e-campus" },
  { labelKey: "nav.plateformeLms", href: "/e-campus/lms" },
  { labelKey: "nav.classesVirtuelles", href: "/e-campus/virtual-classrooms" },
  { labelKey: "nav.supportInfo", href: "/e-campus/it-support" },
  { labelKey: "nav.portailEtudiant", href: "/student-portal" },
  { labelKey: "nav.ressourcesEtudiantes", href: "/student-resources" },
]

const vieEtudianteLinks: NavLink[] = [
  { labelKey: "nav.vieSurCampus", href: "/campus-life" },
  { labelKey: "nav.restauration", href: "/campus-life/dining" },
  { labelKey: "nav.logement", href: "/campus-life/housing" },
  { labelKey: "nav.organisationsEtudiantes", href: "/campus-life/organizations" },
  { labelKey: "nav.sportsLoisirs", href: "/campus-life/recreation" },
  { labelKey: "nav.vieEtudiante", href: "/student-life" },
  { labelKey: "nav.sport", href: "/student-life/athletics" },
  { labelKey: "nav.evenementsEtudiants", href: "/student-life/events" },
  { labelKey: "nav.clubsActivites", href: "/student-life/extracurricular-activities" },
  { labelKey: "nav.installations", href: "/student-life/facilities" },
  { labelKey: "nav.soutienEtudiants", href: "/student-life/support" },
]

const rechercheLinks: NavLink[] = [
  { labelKey: "nav.rechercheLien", href: "/research" },
  { labelKey: "nav.centresRecherche", href: "/research/centers" },
  { labelKey: "nav.publications", href: "/research/publications" },
  { labelKey: "nav.partenariats", href: "/research/partnerships" },
  { labelKey: "nav.opportunites", href: "/research/opportunities" },
  { labelKey: "nav.collaborer", href: "/research/collaborate" },
]

const servicesLinks: NavLink[] = [
  { labelKey: "nav.servicesCarrieres", href: "/career-services" },
  { labelKey: "nav.bourseEmplois", href: "/career-services/job-board" },
  { labelKey: "nav.ateliersCv", href: "/career-services/resume-workshop" },
  { labelKey: "nav.carrieresInternationales", href: "/career-services/global-careers" },
  { labelKey: "nav.bibliotheque", href: "/library" },
  { labelKey: "nav.catalogueBibliotheque", href: "/library/catalog" },
  { labelKey: "nav.anciensEleves", href: "/alumni" },
  { labelKey: "nav.reseauAnciens", href: "/alumni/networking" },
  { labelKey: "nav.internationale", href: "/international" },
  { labelKey: "nav.partenariatsInternationaux", href: "/international/partnerships" },
  { labelKey: "nav.integrationCulturelle", href: "/cultural-integration" },
]

const contactLinks: NavLink[] = [
  { labelKey: "nav.nousContacter", href: "/contact" },
  { labelKey: "nav.faq", href: "/faq" },
  { labelKey: "nav.admissionsMaster", href: "/contact/graduate-admissions" },
  { labelKey: "nav.contactAdmissionsInternationales", href: "/contact/international-admissions" },
  { labelKey: "nav.joindreBibliotheque", href: "/contact/library" },
  { labelKey: "nav.planifierVisite", href: "/visit" },
  { labelKey: "nav.evenements", href: "/events" },
  { labelKey: "nav.galeriePhotos", href: "/gallery" },
  { labelKey: "nav.calendrier", href: "/calendar" },
]

export {
  universiteLinks,
  bachelors,
  masters,
  academicsLinks,
  admissionsLinks,
  universiteServicesLinks,
  vieEtudianteLinks,
  rechercheLinks,
  servicesLinks,
  contactLinks,
}

/** Regroupement utilisé par la recherche globale (une section = un en-tête). */
export const siteLinkGroups: SiteLinkGroup[] = [
  { labelKey: "nav.universite", links: [...universiteLinks, ...universiteServicesLinks] },
  { labelKey: "nav.colBachelors", links: bachelors },
  { labelKey: "nav.colMasters", links: masters },
  { labelKey: "nav.colAcademique", links: academicsLinks },
  { labelKey: "nav.admissions", links: admissionsLinks },
  { labelKey: "nav.vieEtudiante", links: vieEtudianteLinks },
  { labelKey: "nav.recherche", links: rechercheLinks },
  { labelKey: "nav.services", links: servicesLinks },
  { labelKey: "nav.contact", links: contactLinks },
]
