import { videos } from "@/lib/videos"

// Release dates for the bundled interviews are based on their first public site commits.
export const explainers = [
  {
    id: "reading-short-news", category: "Technology & AI",
    title: "Catching up without scrolling through long articles",
    description: "A dailymattr reader shares how she catches up on the news and why she prefers short updates to scrolling through long paragraphs.",
    video: videos.customerStory2V2, seconds: 71, uploadDate: "2026-11-16T16:16:43+05:30",
  },
  {
    id: "finding-credible-news", category: "Money & Markets",
    title: "How a reader decides which news to trust",
    description: "What makes an update feel credible? A reader talks about the difficulty of telling which stories are authentic when she checks the news online.",
    video: videos.customerStory2, seconds: 63, uploadDate: "2026-11-13T13:46:07+05:30",
  },
  {
    id: "following-banking-and-markets", category: "Banking & Insurance",
    title: "Keeping up with banking and markets without feeling drained",
    description: "A reader explains how short news updates help him follow banking and markets while keeping the time he spends online manageable.",
    video: videos.explainerBankingInsurance, seconds: 57, uploadDate: "2026-11-27T14:22:12+05:30",
  },
]
