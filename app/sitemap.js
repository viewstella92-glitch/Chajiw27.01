import { listIndexable, SITE_URL } from "../lib/seo";

// Only pages whose Thai gloss was reviewed are listed (see SEO.md).
export const dynamic = "force-dynamic";

export default async function sitemap() {
  const pages = await listIndexable();
  return [
    { url: SITE_URL + "/", changeFrequency: "weekly", priority: 1 },
    ...pages.map((p) => ({ url: SITE_URL + p.path, lastModified: p.updated ? new Date(p.updated) : undefined, changeFrequency: "monthly", priority: 0.6 })),
  ];
}
