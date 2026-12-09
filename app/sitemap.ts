import type { MetadataRoute } from "next"

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://mbghub.cilokesteh.workers.dev"
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/auth/login`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/auth/sign-up`, changeFrequency: "monthly", priority: 0.6 },
  ]
}
