<div align="center">

<img src="app/icon.png" width="84" alt="InstaAnalytics" />

# InstaAnalytics

**Descubra o que funciona em qualquer perfil público do Instagram.**
Engajamento, ranking dos posts do melhor para o pior, melhor dia e horário para postar, hashtags e formatos que mais engajam.

[![Next.js](https://img.shields.io/badge/Next.js_15-000000?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Neon](https://img.shields.io/badge/Neon_Postgres-00E599?style=for-the-badge&logo=postgresql&logoColor=black)](https://neon.com/)
[![Tailwind](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![CI](https://github.com/RDEsley/InstaAnalytics/actions/workflows/ci.yml/badge.svg)](https://github.com/RDEsley/InstaAnalytics/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)

<img src="docs/screenshots/ranking.png" width="860" alt="Ranking de posts do melhor para o pior" />

</div>

---

## ✨ O que ele faz

| | Recurso | Descrição |
|---|---|---|
| 🏆 | **Ranking de posts** | Todos os posts recentes ordenados do melhor para o pior por engajamento, curtidas, comentários ou data, com a variação de cada um em relação à média do perfil |
| 📈 | **Engajamento** | Taxa de engajamento com avaliação ajustada ao tamanho do perfil, médias por post e evolução ao longo do tempo |
| 📅 | **Melhor dia e horário** | Engajamento médio por dia da semana e o horário com melhores resultados |
| #️⃣ | **Hashtags e formatos** | Hashtags mais usadas com o engajamento médio de cada uma; Reels × carrossel × foto |
| 💡 | **Recomendações** | Dicas geradas a partir dos dados (dia, horário, formato, consistência de publicação) |
| ⬇️ | **Exportação** | Ranking em CSV (abre direto no Excel) e análise completa em JSON |
| 🕘 | **Histórico** | Salvo no Postgres por usuário, com busca, filtros e paginação; abrir uma análise antiga não gasta créditos |
| 👤 | **Modo visitante** | Use sem cadastro: histórico só no navegador e limite de 3 análises por hora |
| 🎬 | **Análise de exemplo** | Perfil fictício para conhecer o painel sem gastar créditos do Apify |
| ⚡ | **Carregamento skeleton** | Telas "fantasma" no formato do conteúdo final e progresso por etapas durante a coleta |

<div align="center">
<img src="docs/screenshots/insights.png" width="49%" alt="Insights" />
<img src="docs/screenshots/login.png" width="49%" alt="Login" />
</div>

---

## 🏗️ Como funciona

```
Navegador ──POST /api/analyze──▶ Next.js (API Route)
                                   ├─ valida sessão (Better Auth) e limite de uso
                                   ├─ valida o @ com Zod
                                   ├─ roda o actor instagram-profile-scraper no Apify
                                   ├─ normaliza os dados (lib/processApify.ts)
                                   └─ grava perfil, posts, métricas e histórico no Postgres (Neon)
Navegador ◀── JSON ──┘
   └─ lib/analytics.ts calcula ranking, dias/horários, hashtags e formatos
      (no navegador, então análises antigas do histórico também ganham os insights novos)

Imagens do Instagram ──▶ /api/image (proxy com allowlist do CDN da Meta)
```

| Pasta | Conteúdo |
|---|---|
| `app/` | Páginas (App Router): painel, login e cadastro |
| `pages/api/` | `analyze`, `history`, `image` (proxy) |
| `components/` | Painel de resultados, skeletons, formulário, histórico |
| `lib/analytics.ts` | Cálculos puros e testados: ranking, frequência, hashtags, formatos |
| `lib/processApify.ts` | Normalização da resposta do Apify |
| `lib/repository.ts` | Acesso ao Postgres (só servidor) |
| `db/schema.sql` | Schema (Better Auth + app) |

---

## 🔐 Segurança

- Sessão por cookie httpOnly (Better Auth); o banco só é acessado pelo servidor.
- APIs aceitam apenas a própria origem; histórico sempre filtrado pelo `user_id` da sessão.
- SQL 100% parametrizado; ordenação vem de lista fixa.
- Limites de uso por usuário/visitante na análise e no login/cadastro (anti força bruta).
- Proxy de imagens com allowlist (`*.cdninstagram.com`, `*.fbcdn.net`), só HTTPS, sem redirecionamentos, tamanho máximo e timeout (evita SSRF).
- CSV exportado protegido contra *CSV injection* (legendas são texto de terceiros).
- Cabeçalhos: CSP, HSTS, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, COOP.

Encontrou uma falha? Veja [SECURITY.md](SECURITY.md).

---

## 🚀 Como executar

**Pré-requisitos:** Node.js 22+, um banco Postgres no [Neon](https://neon.com) (plano Free) e um token do [Apify](https://apify.com).
Só perfis **públicos** podem ser analisados, e a coleta depende dos créditos do Apify.

### Passo a Passo

```bash
# 1. Clone o repositório
git clone https://github.com/RDEsley/InstaAnalytics.git

# 2. Acesse a pasta do projeto
cd InstaAnalytics

# 3. Instale as dependências
npm install

# 4. Configure as variáveis de ambiente
cp .env.example .env.local
# Preencha DATABASE_URL (Neon), BETTER_AUTH_SECRET, BETTER_AUTH_URL e APIFY_API_TOKEN

# 5. Crie as tabelas no banco (idempotente)
npm run db:setup

# 6. Inicie o servidor de desenvolvimento
npm run dev
```

Acesse: **http://localhost:3000**

### Deploy no Vercel

1. Conecte o repositório ao [Vercel](https://vercel.com)
2. Crie o banco: Vercel → **Storage** → **Neon** (plano Free). Isso já preenche `DATABASE_URL` no projeto.
   (Ou crie direto em [neon.com](https://neon.com) e cole a connection string *pooled* em `DATABASE_URL`.)
3. Configure as outras variáveis: `BETTER_AUTH_SECRET` (gere com `openssl rand -base64 32`),
   `BETTER_AUTH_URL` (`https://seu-projeto.vercel.app`) e `APIFY_API_TOKEN`
4. Rode `npm run db:setup` uma vez apontando para esse banco

O plano Free do Neon não pausa nem apaga o projeto por inatividade: o banco só "dorme" após
5 minutos sem uso e acorda sozinho na próxima consulta. Não é preciso nenhum *keep-alive*.

Os usuários antigos foram migrados do Supabase com a senha em bcrypt, e o login continua
aceitando esse formato. Contas novas usam o scrypt padrão do Better Auth.

---

## 🧪 Testes

```bash
npm test          # Jest: analytics, validação, segurança (proxy/CSV), modo visitante
npm run lint
npm run test:e2e  # Cypress
```

---

## 🧭 Roadmap

- [ ] Comparar dois perfis lado a lado
- [ ] Acompanhar a evolução de um perfil ao longo do tempo (snapshots agendados)
- [ ] Recuperação de senha por e-mail
- [ ] Rate limit compartilhado entre instâncias (Redis/Upstash)
- [ ] Tema escuro

---

## 🤝 Contribuindo

Contribuições são bem-vindas! Leia o [CONTRIBUTING.md](CONTRIBUTING.md).

## ⚖️ Aviso

Projeto educacional e open source, **sem vínculo com o Instagram ou a Meta**. Analisa apenas dados públicos. Respeite os Termos de Uso das plataformas e a LGPD.

## 💜 Apoie

O InstaAnalytics é gratuito. Se ele te ajudou, você pode apoiar com qualquer valor por Pix na página **Apoiar o projeto** do app (`/apoiar`, link no rodapé). A doação é opcional e não libera nenhuma função.

## 🪪 Licença

[MIT](LICENSE)

---

## 👨‍💻 Equipe

<div align="center">

**Richard Esley** — *Full Stack Developer* · **Fernanda Mey** — *Developer*

[![Richard GitHub](https://img.shields.io/badge/Richard_GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/RDEsley)
[![Fernanda GitHub](https://img.shields.io/badge/Fernanda_GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/FeMeNiKi)

</div>

---

<div align="center">

⭐ **Se este projeto te ajudou, deixe uma estrela!** ⭐

*Feito com 💚 e muito código TypeScript*

</div>
