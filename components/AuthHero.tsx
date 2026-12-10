import { BarChart3, CalendarClock, Hash, Trophy } from 'lucide-react';
import Logo from '@/components/Logo';

const FEATURES = [
  { icon: Trophy, title: 'Ranking de posts', text: 'Do melhor para o pior por engajamento, curtidas ou comentários.' },
  { icon: CalendarClock, title: 'Melhor dia e horário', text: 'Descubra quando o público mais interage.' },
  { icon: Hash, title: 'Hashtags e formatos', text: 'Quais hashtags e tipos de mídia rendem mais.' },
  { icon: BarChart3, title: 'Exportação', text: 'Baixe os dados em CSV ou JSON.' },
];

export default function AuthHero({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="space-y-8 text-center lg:text-left">
      <Logo variant="light" className="justify-center lg:justify-start" />
      <div className="space-y-4">
        <h1 className="text-4xl lg:text-5xl font-bold tracking-tight text-white">
          {title}
        </h1>
        <p className="text-lg text-white/70 max-w-md mx-auto lg:mx-0">{subtitle}</p>
      </div>
      <ul className="hidden lg:grid grid-cols-2 gap-4 max-w-lg">
        {FEATURES.map(({ icon: Icon, title: t, text }) => (
          <li key={t} className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
            <Icon className="mb-2 h-5 w-5 text-pink-300" aria-hidden="true" />
            <p className="font-semibold text-white">{t}</p>
            <p className="text-sm text-white/60">{text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
