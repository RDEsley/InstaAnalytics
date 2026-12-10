// pages/_app.tsx
import '../app/globals.css';      // ajusta o caminho se você mover o CSS para `styles/`
import type { AppProps } from 'next/app';
import Providers from '@/components/Providers';

export default function MyApp({ Component, pageProps }: AppProps) {
  return (
    <Providers>
      <Component {...pageProps} />
    </Providers>
  );
}
