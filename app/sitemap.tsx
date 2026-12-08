import type { MetadataRoute } from "next";
import { SITE_URL as BASE_URL } from "@/lib/seo";
import { LEGACY_REDIRECTS } from "@/lib/legacy-redirects";
import { DYNAMIC_MASTER_SLUGS } from "@/lib/masters-data";
import { isTranslated } from "@/lib/i18n";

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
  "/student-life/events",
  "/student-life/extracurricular-activities",
  "/student-life/facilities",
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

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];

  for (const route of CANONICAL_ROUTES) {
    const url = route === "/" ? BASE_URL : `${BASE_URL}${route}`;
    if (/^\/[^/]+$/.test(route) && Object.hasOwn(LEGACY_REDIRECTS, route)) {
      continue;
    }
    entries.push({ url });
  }

  for (const slug of DYNAMIC_MASTER_SLUGS) {
    if (!isTranslated(slug)) {
      continue;
    }
    const url = `${BASE_URL}/${slug}`;
    if (Object.hasOwn(LEGACY_REDIRECTS, slug)) {
      continue;
    }
    entries.push({ url });
  }

  return entries;
}
