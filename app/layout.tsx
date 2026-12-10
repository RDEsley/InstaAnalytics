import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import Providers from '@/components/Providers';

const inter = Inter({ subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  title: {
    default: 'InstaAnalytics — análise de perfis do Instagram',
    template: '%s · InstaAnalytics',
  },
  description:
    'Analise perfis públicos do Instagram: engajamento, ranking dos posts do melhor para o pior, melhor dia para postar, hashtags e formatos que mais engajam.',
  applicationName: 'InstaAnalytics',
  openGraph: {
    title: 'InstaAnalytics',
    description: 'Ranking de posts, engajamento e insights de perfis públicos do Instagram.',
    type: 'website',
    locale: 'pt_BR',
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#ec4899',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${inter.className} antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
