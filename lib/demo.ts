// Análise de exemplo com um perfil FICTÍCIO, para conhecer o painel sem gastar
// créditos do Apify (útil quando os créditos do mês acabam).
import { AnalysisResult } from './types';
import { processApifyData } from './processApify';

const CAPTIONS = [
  'Novo blend da casa chegou! Notas de chocolate e caramelo ☕ #cafeespecial #barista',
  'Bastidores da torra de hoje 🔥 #torradecafe #cafeespecial',
  'Qual é o seu método favorito? V60, prensa ou espresso? #metodosdepreparo',
  'Latte art de segunda-feira para começar bem a semana #latteart #barista',
  'Receita: cold brew em 3 passos. Salva pra fazer no fim de semana! #coldbrew #receita',
  'Visitamos a fazenda parceira no sul de Minas 🌱 #origem #cafeespecial',
  'Promo da semana: pão de queijo + coado por R$ 12 #promo',
  'Novo horário: abrimos às 7h a partir de amanhã!',
  'Carrossel: 5 erros comuns ao moer café em casa #dicas #cafeespecial',
  'Música ao vivo sexta à noite 🎶 #eventos',
  'Tutorial: como fazer espresso tônica #receita #verao',
  'Obrigado pelos 10 mil seguidores! ❤️',
];

const TYPES = ['Video', 'Sidecar', 'Image', 'Video', 'Video', 'Sidecar', 'Image', 'Image', 'Sidecar', 'Image', 'Video', 'Image'];

export const buildDemoAnalysis = (now: Date = new Date()): AnalysisResult => {
  const latestPosts = Array.from({ length: 24 }, (_, i) => {
    const date = new Date(now);
    date.setDate(date.getDate() - Math.round(i * 2.6 + 1));
    date.setHours([8, 12, 18, 19, 20][i % 5], 15, 0, 0);
    const type = TYPES[i % TYPES.length];
    const base = type === 'Video' ? 820 : type === 'Sidecar' ? 640 : 380;
    const weekendBoost = date.getDay() === 0 || date.getDay() === 6 ? 1.35 : 1;
    const wave = 0.7 + ((i * 37) % 11) / 10;
    const likes = Math.round(base * weekendBoost * wave);
    return {
      id: `demo-${i + 1}`,
      shortCode: `demo${i + 1}`,
      url: 'https://www.instagram.com/',
      type,
      caption: CAPTIONS[i % CAPTIONS.length],
      likesCount: i === 7 ? -1 : likes,
      commentsCount: Math.round(likes * (0.03 + ((i * 13) % 7) / 100)),
      timestamp: date.toISOString(),
    };
  });

  const result = processApifyData([
    {
      username: 'cafe.exemplo',
      fullName: 'Café Exemplo · perfil fictício',
      biography: 'Perfil de demonstração do InstaAnalytics.\nOs números são gerados, não é uma conta real.',
      followersCount: 10_240,
      followsCount: 312,
      postsCount: 486,
      verified: false,
      private: false,
      latestPosts,
    },
  ]);
  return { ...result, timestamp: now.toISOString() };
};

export const DEMO_USERNAME = 'cafe.exemplo';
