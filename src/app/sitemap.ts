import { MetadataRoute } from "next";

function baseUrl(): string {
  const host =
    process.env.VERCEL_URL ||
    (typeof window !== "undefined" ? window.location.origin : undefined);

  if (host) return host;

  const protocol = process.env.NODE_ENV === "production" ? "https" : "http";
  const port = process.env.NEXT_PUBLIC_APP_PORT ? `:${process.env.NEXT_PUBLIC_APP_PORT}` : "";
  return `${protocol}://${process.env.NEXTAUTH_URL?.replace(/^https?:\/\//, "").split("/")[0] || "localhost"}${port}`;
}

const base = baseUrl();

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: base,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${base}/auth/signin`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];
}
