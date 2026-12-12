// ===========================
// SEO & Metadata Components
// ===========================

import { Metadata } from 'next';

export const siteConfig = {
  name: 'Jay Jalaram Rentals',
  description: 'Professional dish & bowl rental management for weddings, feasts, and celebrations. Track inventory, orders, customers, and settlements in one place.',
  url: 'https://jayjalaram.dpdns.org',
  ogImage: '/og-image.png',
  twitterHandle: '@jayjalaram',
  locale: 'en-IN',
  themeColor: '#c2410c',
};

export function generateMetadata(overrides: Partial<Metadata> = {}): Metadata {
  const title = overrides.title ? `${overrides.title} | ${siteConfig.name}` : siteConfig.name;
  const description = overrides.description || siteConfig.description;
  const url = overrides.openGraph?.url || siteConfig.url;
  const ogImage = overrides.openGraph?.images?.[0] || siteConfig.ogImage;

  return {
    title,
    description,
    metadataBase: new URL(siteConfig.url),
    alternates: {
      canonical: url,
    },
    openGraph: {
      type: 'website',
      locale: siteConfig.locale,
      url,
      title,
      description,
      siteName: siteConfig.name,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: siteConfig.name,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      site: siteConfig.twitterHandle,
      creator: siteConfig.twitterHandle,
      title,
      description,
      images: [ogImage],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    icons: {
      icon: '/favicon.svg',
      shortcut: '/favicon.svg',
      apple: '/apple-touch-icon.png',
    },
    manifest: '/site.webmanifest',
    ...overrides,
  };
}

export const pageMetadata = {
  login: generateMetadata({
    title: 'Sign In',
    description: 'Sign in to manage your dish & bowl rental inventory, orders, and customers.',
    robots: { index: false, follow: false },
  }),
  dashboard: generateMetadata({
    title: 'Dashboard',
    description: 'Overview of your rental business — revenue, active orders, inventory status, and top-rented items.',
  }),
  orders: generateMetadata({
    title: 'Order Tracking',
    description: 'Track all rental orders — filter by status, search, view bills, and manage returns.',
  }),
  customers: generateMetadata({
    title: 'Customers',
    description: 'Manage your customer directory — view history, pending dues, and contact details.',
  }),
  inventory: generateMetadata({
    title: 'Inventory',
    description: 'Manage your dish & bowl inventory — stock levels, pricing, and low-stock alerts.',
  }),
};