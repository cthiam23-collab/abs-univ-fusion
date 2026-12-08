import type { MetadataRoute } from "next";
import { SITE_URL as BASE_URL } from "@/lib/seo";
import { LEGACY_REDIRECTS } from "@/lib/legacy-redirects";
import { DYNAMIC_MASTER_SLUGS } from "@/lib/masters-data";

/**
 * Routes éditoriales servies en français. Cette liste est la source de vérité
 * du contenu : elle est entretenue à la main, page par page, et le sitemap ne
 * fait que l'assembler avec les pages masters dynamiques ci-dessous.
 */
const CANONICAL_ROUTES = [
  "/",
  "/about",
  "/about/faculty-staff",
  "/about/gallery",
  "/about/governance",
  "/about/history",
  "/about/mission",
  "/about/mot-de-la-directrice",
  "/about/news",
  "/about/values",
  "/academics/calendar",
  "/academics/course-catalog",
  "/academics/departments",
  "/academics/pedagogy",
  "/academics/programs",
  "/admissions",
  "/admissions/graduate",
  "/admissions/graduate/apply",
  "/admissions/graduate/requirements",
  "/admissions/international",
  "/admissions/undergraduate",
  "/alumni",
  "/alumni/career-services",
  "/alumni/networking",
  "/announcements",
  "/apply",
  "/apply/international",
  "/apply/undergraduate",
  "/calendar",
  "/campus",
  "/campus/map",
  "/campus-life",
  "/campus-life/dining",
  "/campus-life/housing",
  "/campus-life/organizations",
  "/campus-life/recreation",
  "/campus-tour",
  "/career-services",
  "/career-services/counseling",
  "/career-services/employers/recruit",
  "/career-services/events",
  "/career-services/resume-workshop",
  "/contact",
  "/contact/graduate-admissions",
  "/contact/international-admissions",
  "/contact/library",
  "/cookie-policy",
  "/cultural-integration",
  "/e-campus",
  "/e-campus/it-support",
  "/e-campus/lms",
  "/e-campus/virtual-classrooms",
  "/employers/recruit",
  "/english-academy",
  "/events",
  "/events/annual-career-fair",
  "/faculty",
  "/faq",
  "/financial-aid",
  "/gallery",
  "/innovation",
  "/international",
  "/international/partnerships",
  "/international-students",
  "/library",
  "/library/contact",
  "/privacy-policy",
  "/programs",
  "/programs/business-administration",
  "/programs/engineering/computer-science",
  "/programs/geological-civil-mining-engineering",
  "/programs/international-relations",
  "/programs/journalism-communication",
  "/programs/masters",
  "/programs/masters/international-business",
  "/programs/masters/mba",
  "/programs/masters/project-management",
  "/programs/masters/project-management/certifications",
  "/recherche",
  "/research",
  "/research/centers",
  "/research/partnerships",
  "/research/publications",
  "/resources",
  "/resources/career-services",
  "/resources/library",
  "/resources/library/visit",
  "/student-life",
  "/student-life/athletics",
  "/student-life/athletics/contact",
  "/student-life/dining",
  "/student-life/events",
  "/student-life/extracurricular-activities",
  "/student-life/facilities",
  "/student-life/housing",
  "/student-life/organizations",
  "/student-life/support",
  "/student-resources",
  "/student-resources/academic-advising",
  "/student-resources/academic-calendar",
  "/student-resources/career-services",
  "/student-resources/career-services/book-consultation",
  "/student-resources/career-services/events",
  "/student-resources/career-services/resources",
  "/student-resources/counseling",
  "/student-resources/health-services",
  "/student-resources/library",
  "/student-resources/library/databases",
  "/student-resources/support-services",
  "/terms-of-service",
  "/visit",
] as const;

/**
 * Une page master est servie sous /programs/masters/<slug> par
 * app/programs/masters/[slug]/page.tsx — jamais à la racine.
 */
const MASTER_ROUTE_PREFIX = "/programs/masters";

/**
 * Routes des pages masters, assemblées depuis la liste éditoriale.
 *
 * DYNAMIC_MASTER_SLUGS est un intrant obligatoire et vérifié : vide, il ferait
 * disparaître 13 pages du sitemap sans que rien ne le signale (c'est déjà
 * arrivé, le filtre portait alors sur le slug nu au lieu du chemin complet). On
 * échoue donc au build plutôt que de publier un sitemap amputé, et
 * check-sitemap-src.py refuse la même liste vide de son côté.
 */
function masterRoutes(slugs: readonly string[] = DYNAMIC_MASTER_SLUGS): string[] {
  if (slugs.length === 0) {
    throw new Error(
      "DYNAMIC_MASTER_SLUGS est vide dans lib/masters-data.ts : le sitemap " +
        "omettrait toutes les pages masters. Renseigner la liste ou la retirer explicitement.",
    );
  }
  return slugs.map((slug) => {
    if (!slug || slug.startsWith("/") || slug.endsWith("/")) {
      throw new Error(
        `Slug master invalide dans lib/masters-data.ts : ${JSON.stringify(slug)} ` +
          "(attendu : un segment sans barre oblique).",
      );
    }
    return `${MASTER_ROUTE_PREFIX}/${slug}`;
  });
}

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];
  const seen = new Set<string>();

  for (const route of [...CANONICAL_ROUTES, ...masterRoutes()]) {
    // Une URL qui redirige n'a rien à faire dans le sitemap (voir LEGACY_REDIRECTS).
    if (route !== "/" && Object.hasOwn(LEGACY_REDIRECTS, route)) {
      continue;
    }
    if (seen.has(route)) {
      continue;
    }
    seen.add(route);
    entries.push({ url: route === "/" ? BASE_URL : `${BASE_URL}${route}` });
  }

  return entries;
}
