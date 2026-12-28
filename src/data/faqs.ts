import { SITE } from "../config"

export interface FaqItem {
  question: string
  answer: string
  note?: string
  link?: { href: string; label: string; external?: boolean }
}

export const faqs: FaqItem[] = [
  {
    question:
      "Can I watch S4C Clic with Welsh and English subtitles at the same time?",
    answer:
      'Yes. ClicCymraeg lets you display dual Welsh and English subtitles simultaneously on any S4C Clic programme that provides both subtitle tracks. You can also keep English hidden and use the "Show English sentence" button whenever you want to check a line, while hovering over any Welsh word for an instant translation.',
  },
  {
    question: "Which browsers are supported?",
    answer:
      "ClicCymraeg is a desktop browser extension that works with Chrome and Chromium-based browsers such as Edge and Brave, with Firefox support coming soon. Because mobile browsers do not support this type of extension on S4C Clic, it is designed for desktop.",
  },
  {
    question: "Does it work on every S4C Clic programme?",
    answer:
      'Under the hood, ClicCymraeg uses the subtitles provided by S4C, so it works on any programme that includes Welsh subtitles. Programmes without Welsh subtitles, such as some live broadcasts or news bulletins, will not show interactive words. Likewise, dual English subtitles and the "Show English sentence" button only work when S4C provides English subtitles for that programme.',
  },
  {
    question: "Is ClicCymraeg free? Do I need an account?",
    answer:
      "Yes, it is completely free with no account, ads, or paywall. The Welsh dictionary, subtitle history, and watch time tracker all run locally in your browser.",
    note: "As an independent developer, I've built ClicCymraeg as a passion project for the Welsh learning community. That being said, support from users goes a long way in helping me dedicate more time to improving and maintaining it.",
    link: {
      href: SITE.kofiUrl,
      label: "Support the project",
      external: true,
    },
  },
  {
    question: "Does it handle Welsh mutations and verb forms?",
    answer:
      "Yes. Hovering over a word automatically resolves soft, nasal, and aspirate mutations, common contractions like mae'n and i'r, and many conjugated forms back to the original word.",
  },
  {
    question: "How does Anki flashcard export work?",
    answer:
      "ClicCymraeg connects to the desktop Anki app through the free AnkiConnect add-on. With one click, it creates a flashcard with the word, English definition, Welsh and English sentences, a video screenshot, and the audio clip.",
    link: { href: "/anki", label: "Read the Anki setup guide" },
  },
  {
    question: "What if I spot a missing word or wrong definition?",
    answer:
      "You can report any missing or inaccurate definition directly from the word popup inside the extension. Every report helps improve the Welsh dictionary for everyone.",
  },
  {
    question: "How do I report a bug or request a feature?",
    answer:
      "You can send bug reports, general feedback, or feature ideas using the feedback button inside the extension popup, or by emailing",
    link: { href: `mailto:${SITE.contactEmail}`, label: SITE.contactEmail },
  },
]

export function getFaqAnswerText(item: FaqItem): string {
  const parts: string[] = []
  if (!item.note && item.link) {
    parts.push(`${item.answer} ${item.link.label}.`)
  } else {
    parts.push(item.answer)
  }

  if (item.note) {
    if (item.link) {
      parts.push(`${item.note} ${item.link.label}.`)
    } else {
      parts.push(item.note)
    }
  }

  return parts.join(" ")
}
