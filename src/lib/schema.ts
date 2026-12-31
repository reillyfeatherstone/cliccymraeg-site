import { SITE } from "../config"
import { faqs, getFaqAnswerText } from "../data/faqs"

export type SchemaNode = Record<string, unknown>

export interface BreadcrumbItem {
  name: string
  path: string
}

export interface PageSchemaOptions {
  siteUrl: string
  canonicalUrl: string
  title: string
  description: string
  imageUrl: string
  pageAboutId?: string
  dateModified?: string
  breadcrumbs?: BreadcrumbItem[]
  extraNodes?: SchemaNode[]
}

export function normalizeBaseUrl(siteUrl: string): string {
  return siteUrl.replace(/\/$/, "")
}

export const PERSON_ID = `${SITE.personalSiteUrl.replace(/\/$/, "")}/#person`

export function getSchemaIds(siteUrl: string, canonicalUrl: string) {
  const baseUrl = normalizeBaseUrl(siteUrl)
  return {
    baseUrl,
    person: PERSON_ID,
    website: `${baseUrl}/#website`,
    software: `${baseUrl}/#software`,
    webpage: `${canonicalUrl}#webpage`,
    breadcrumb: `${canonicalUrl}#breadcrumb`,
  }
}

export function createPersonNode(): SchemaNode {
  const personalBaseUrl = normalizeBaseUrl(SITE.personalSiteUrl)
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: "Reilly Featherstone",
    url: `${personalBaseUrl}/`,
    jobTitle: "Actor",
    knowsLanguage: ["en", "cy"],
    sameAs: [
      "https://www.wikidata.org/wiki/Q101103863",
      "https://cy.wikipedia.org/wiki/Reilly_Featherstone",
      SITE.kofiUrl,
    ],
  }
}

export function createWebSiteNode(siteUrl: string): SchemaNode {
  const baseUrl = normalizeBaseUrl(siteUrl)
  return {
    "@type": "WebSite",
    "@id": `${baseUrl}/#website`,
    url: `${baseUrl}/`,
    name: SITE.name,
    description: SITE.description,
    inLanguage: "en",
    publisher: { "@id": PERSON_ID },
  }
}

export function createSoftwareApplicationNode(siteUrl: string): SchemaNode {
  const baseUrl = normalizeBaseUrl(siteUrl)
  const softwareRequirements = SITE.firefoxAddonsUrl
    ? "Requires Google Chrome, Firefox, or a Chromium-based desktop browser"
    : "Requires Google Chrome or a Chromium-based desktop browser"
  const sameAs = [SITE.chromeStoreUrl, SITE.firefoxAddonsUrl].filter(Boolean)

  return {
    "@type": "SoftwareApplication",
    "@id": `${baseUrl}/#software`,
    name: SITE.name,
    description: SITE.description,
    url: `${baseUrl}/`,
    sameAs,
    applicationCategory: "EducationalApplication",
    applicationSubCategory: "Browser Extension",
    operatingSystem: "Windows, macOS, Linux, ChromeOS",
    softwareRequirements,
    softwareVersion: SITE.version,
    installUrl: SITE.chromeStoreUrl,
    downloadUrl: SITE.chromeStoreUrl,
    image: `${baseUrl}/og-image.jpg`,
    screenshot: `${baseUrl}/demo-poster.webp`,
    inLanguage: ["en", "cy"],
    isAccessibleForFree: true,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "GBP",
      availability: "https://schema.org/InStock",
      url: SITE.chromeStoreUrl,
    },
    author: { "@id": PERSON_ID },
    publisher: { "@id": PERSON_ID },
    featureList: [
      "Instant Welsh-to-English subtitle translations on hover for S4C Clic",
      "Watch S4C Clic with dual Welsh and English subtitles at the same time, or reveal the English translation on demand",
      "Automatic resolution of Welsh mutations, contractions, and conjugated verb forms",
      "Offline-first Welsh dictionary running locally in your browser",
      "One-click Anki flashcard export with sentences, screenshots, and audio via AnkiConnect",
      "Local S4C Clic watch-time tracker and subtitle history",
      "Privacy-first and free: no account required, no ads, and no analytics or tracking",
    ],
  }
}

export function createFaqPageNode(siteUrl: string): SchemaNode {
  const baseUrl = normalizeBaseUrl(siteUrl)
  return {
    "@type": "FAQPage",
    "@id": `${baseUrl}/#faq`,
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: getFaqAnswerText(item),
      },
    })),
  }
}

export function createAnkiHowToNode(canonicalUrl: string): SchemaNode {
  return {
    "@type": "HowTo",
    "@id": `${canonicalUrl}#howto`,
    name: "AnkiConnect Setup Guide for ClicCymraeg",
    description:
      "How to connect ClicCymraeg to Anki via AnkiConnect to export Welsh flashcards with sentences, translations, screenshots, and audio.",
    tool: [
      { "@type": "HowToTool", name: "Anki Desktop" },
      {
        "@type": "HowToTool",
        name: `AnkiConnect add-on (code ${SITE.ankiConnectCode})`,
      },
      { "@type": "HowToTool", name: "ClicCymraeg browser extension" },
    ],
    step: [
      {
        "@type": "HowToStep",
        position: 1,
        name: "Install Anki Desktop",
        text: "Install the desktop version of Anki on Windows, macOS, or Linux. Once cards are added on desktop, they sync normally to AnkiMobile and AnkiDroid via AnkiWeb.",
      },
      {
        "@type": "HowToStep",
        position: 2,
        name: "Install the AnkiConnect Add-on",
        text: `Open Anki, go to Tools → Add-ons → Get Add-ons..., paste the AnkiConnect code ${SITE.ankiConnectCode}, click OK, and restart Anki.`,
      },
      {
        "@type": "HowToStep",
        position: 3,
        name: "Connect ClicCymraeg to Anki",
        text: "Leave Anki running in the background, click the ClicCymraeg toolbar icon, open the Anki settings section, confirm the AnkiConnect URL is http://127.0.0.1:8765, test the connection, and choose your target Deck, Note Type, and field mappings.",
      },
    ],
  }
}

export function createBreadcrumbNode(
  siteUrl: string,
  canonicalUrl: string,
  items: BreadcrumbItem[],
): SchemaNode {
  const baseUrl = normalizeBaseUrl(siteUrl)
  return {
    "@type": "BreadcrumbList",
    "@id": `${canonicalUrl}#breadcrumb`,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: new URL(item.path, `${baseUrl}/`).toString(),
    })),
  }
}

export function buildPageJsonLd({
  siteUrl,
  canonicalUrl,
  title,
  description,
  imageUrl,
  pageAboutId,
  dateModified,
  breadcrumbs,
  extraNodes = [],
}: PageSchemaOptions): SchemaNode {
  const ids = getSchemaIds(siteUrl, canonicalUrl)

  const webPageNode: SchemaNode = {
    "@type": "WebPage",
    "@id": ids.webpage,
    url: canonicalUrl,
    name: title,
    description,
    isPartOf: { "@id": ids.website },
    inLanguage: "en",
    primaryImageOfPage: {
      "@type": "ImageObject",
      url: imageUrl,
      width: 1200,
      height: 630,
    },
  }

  if (pageAboutId) {
    webPageNode.about = { "@id": pageAboutId }
  }

  if (dateModified) {
    webPageNode.dateModified = dateModified
  }

  const graph: SchemaNode[] = [
    createWebSiteNode(siteUrl),
    createPersonNode(),
    webPageNode,
  ]

  if (breadcrumbs && breadcrumbs.length > 0) {
    webPageNode.breadcrumb = { "@id": ids.breadcrumb }
    graph.push(createBreadcrumbNode(siteUrl, canonicalUrl, breadcrumbs))
  }

  graph.push(...extraNodes)

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  }
}

export function serializeJsonLd(data: SchemaNode): string {
  return JSON.stringify(data).replace(/</g, "\\u003c")
}
