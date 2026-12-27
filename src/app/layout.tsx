import type { Metadata, Viewport } from 'next';
import { Hind_Siliguri, Inter } from 'next/font/google';
import { AppShell } from '@/components/AppShell';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const hindSiliguri = Hind_Siliguri({
  subsets: ['bengali', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-hind-siliguri',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Giftiq — Custom Gift Box Studio',
  description:
    'Build your own personalized luxury gift box with Giftiq — select boxes, wrapping papers, satin ribbons, chocolates, accessories, beauty, stationery, and custom message cards. Delivered across Bangladesh.',
  icons: {
    icon: '/assets/aistudio/Gemini_Generated_Image__18_-Photoroom_cdb80805.png',
    apple: '/assets/aistudio/Gemini_Generated_Image__18_-Photoroom_cdb80805.png',
  },
  openGraph: {
    title: 'Giftiq — Custom Gift Box Studio',
    description:
      'Build your own personalized luxury gift box with Giftiq — select boxes, wrapping papers, satin ribbons, chocolates, accessories, beauty, stationery, and custom message cards. Delivered across Bangladesh.',
    type: 'website',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#FBF8F4',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${hindSiliguri.variable}`}
    >
      <body
        suppressHydrationWarning
        className="font-sans bg-[#FBF8F4] text-[#231F20] antialiased overflow-x-clip"
      >
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
