import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Heart } from 'lucide-react';

import Logo from '@/components/Logo';
import { DonationPanel } from '@/components/support/DonationPanel';

export const metadata: Metadata = {
  title: 'Apoiar o projeto',
  description: 'Doação voluntária por Pix ao desenvolvedor do InstaAnalytics.',
};

export default function SupportPage() {
  return (
    <div className="dashboard-background relative min-h-screen">
      <div className="bg-grid absolute inset-0" aria-hidden="true" />
      <main className="relative z-10 mx-auto max-w-xl px-4 py-8 sm:py-12">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" aria-label="InstaAnalytics — início"><Logo /></Link>
          <Link href="/" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900">
            <ArrowLeft className="h-4 w-4" /> Voltar
          </Link>
        </div>

        <div className="mt-12 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-brand shadow-lg shadow-pink-500/25">
          <Heart className="h-7 w-7 text-white" aria-hidden="true" />
        </div>
        <h1 className="mt-5 text-4xl font-semibold tracking-tight text-gray-900">Apoiar o projeto</h1>
        <p className="mt-3 leading-7 text-gray-600">
          Usar o InstaAnalytics não custa nada. Se ele te ajudou e você quiser retribuir o trabalho de quem o
          desenvolve e mantém, pode doar qualquer valor por Pix. <strong className="text-gray-900">R$ 1 já ajuda</strong>,
          inclusive a pagar os créditos do Apify que fazem as análises funcionarem.
        </p>
        <p className="mt-2 text-sm leading-6 text-gray-500">
          A doação é opcional, não libera nenhuma função e não muda nada na sua conta.
        </p>

        <DonationPanel />

        <p className="mt-6 text-xs leading-6 text-gray-500">
          O pagamento acontece no app do seu banco. O InstaAnalytics não registra a doação, não coleta dados de
          pagamento e não fica sabendo quem doou nem quanto. Doou por engano? Escreva para{' '}
          <a className="font-medium text-gray-700 underline-offset-2 hover:underline" href="mailto:richardesleyso@gmail.com">
            richardesleyso@gmail.com
          </a>{' '}
          que o valor é devolvido.
        </p>
      </main>
    </div>
  );
}
