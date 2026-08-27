import type { Metadata } from 'next';
import { DM_Sans, Manrope } from 'next/font/google';
import { engineManifest } from './engine-manifest';
import './globals.css';

const bodyFont = DM_Sans({ variable: '--font-body', subsets: ['latin'] });
const displayFont = Manrope({ variable: '--font-display', subsets: ['latin'] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: "Malu's TOEFL Coach",
  description: 'A focused, adaptive study coach for the 2026 TOEFL iBT.',
  openGraph: {
    title: "Malu's TOEFL Coach",
    description: 'A focused, adaptive study coach for the 2026 TOEFL iBT.',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: "Malu's TOEFL Coach" }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: "Malu's TOEFL Coach",
    description: 'A focused, adaptive study coach for the 2026 TOEFL iBT.',
    images: ['/og.png'],
  },
};

void engineManifest;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${bodyFont.variable} ${displayFont.variable}`}>{children}</body>
    </html>
  );
}
