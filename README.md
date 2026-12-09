<div align="center">

<img src="https://unblast.com/wp-content/uploads/2025/07/instagram-logo-colored.jpg" width="100" alt="Instagram Logo"/>

# 📊 InstaAnalytics

**Plataforma robusta para análises detalhadas de perfis do Instagram — ideal para influenciadores, profissionais de marketing e empresas.**

[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Neon](https://img.shields.io/badge/Neon_Postgres-00E599?style=for-the-badge&logo=postgresql&logoColor=black)](https://neon.com/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)
[![Status](https://img.shields.io/badge/Status-Em_Desenvolvimento-FFA500?style=for-the-badge)]()

</div>

---

## 📌 Sobre o Projeto

O **InstaAnalytics** é uma plataforma robusta desenvolvida para fornecer análises detalhadas de perfis do Instagram. Ideal para influenciadores, profissionais de marketing e empresas que buscam insights profundos sobre engajamento, crescimento e comportamento de audiência, utilizando **Next.js**, **TypeScript**, **Postgres (Neon)** e **Better Auth**.

> 🎯 Foco em análise de dados, dashboards interativos, autenticação e visualização de métricas.

---

## ✨ Funcionalidades

| Recurso | Descrição |
|---|---|
| 📈 **Análise de perfil** | Coleta dados do Instagram via Apify e gera métricas de engajamento |
| 🏆 **Melhores posts** | Destaques por **mais curtidas**, **mais comentários** e **engajamento total** (curtidas + comentários) |
| 🕘 **Histórico funcional** | Salva buscas por usuário no Postgres (`search_history`) e permite limpar/filtrar |
| 💾 **Persistência/Cache** | Armazena `profiles`, `posts` e `engagement_metrics` no Postgres (Neon) |
| 📊 **Visualização de Dados** | Gráficos interativos com Recharts |
| 👤 **Modo visitante** | Botão "Entrar como visitante" no login: usa o painel sem cadastro, com histórico só no navegador e limite de 3 análises por hora |
| 🔐 **Segurança** | Autenticação com Better Auth (cookie de sessão), banco acessado só pelo servidor, API restrita ao próprio site com sessão verificada e limite por usuário/visitante |
| 🧪 **Testes** | Jest (unitários) e Cypress (e2e) |

---

## 🛠️ Tecnologias & Ferramentas

<div align="center">

| Tecnologia | Descrição |
|---|---|
| ⚛️ React | Biblioteca para interface |
| ▲ Next.js 15 | Framework full-stack |
| 📘 TypeScript | Tipagem estática |
| 🐘 Neon | PostgreSQL serverless (plano gratuito, sem pausa por inatividade) |
| 🔐 Better Auth | Autenticação email/senha dentro do próprio app |
| 🎨 Tailwind CSS | Estilização e design responsivo |
| 📊 Recharts | Gráficos interativos |
| 🧩 Radix UI | Componentes acessíveis |
| 🎭 Framer Motion | Animações |
| 📋 React Hook Form + Zod | Formulários e validação |

</div>

---

## 🚀 Como Executar

### Pré-requisitos

Antes de começar, certifique-se de ter instalado:

- ✅ [Node.js](https://nodejs.org/) (v22+)
- ✅ npm ou Yarn
- ✅ Banco Postgres no [Neon](https://neon.com) (plano Free)
- ✅ Token do Apify (para a análise)

### Requisitos importantes

- **O perfil do Instagram precisa ser público** (não privado) para a análise funcionar.
- A análise depende do **Apify**. Se o token estiver inválido/sem créditos, a análise pode falhar.

### Passo a Passo

```bash
# 1. Clone o repositório
git clone https://github.com/RDEsley/InstaAnalytics.git

# 2. Acesse a pasta do projeto
cd InstaAnalytics

# 3. Instale as dependências
npm install
# ou: yarn install

# 4. Configure as variáveis de ambiente
cp .env.example .env.local
# Preencha DATABASE_URL (Neon), BETTER_AUTH_SECRET, BETTER_AUTH_URL e APIFY_API_TOKEN

# 5. Crie as tabelas no banco (idempotente)
npm run db:setup

# 6. Inicie o servidor de desenvolvimento
npm run dev
# ou: yarn dev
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

### Migrando os dados do Supabase

O script `scripts/migrate-from-supabase.mjs` copia usuários (com as senhas atuais), perfis,
posts, métricas e histórico do Supabase para o Neon. Ele só lê do Supabase e pode ser rodado
mais de uma vez sem duplicar nada.

```bash
SUPABASE_DB_URL="postgresql://postgres.xxxx:SENHA@aws-0-sa-east-1.pooler.supabase.com:5432/postgres" \
DATABASE_URL="postgresql://...neon.tech/neondb?sslmode=require" \
npm run db:migrate-from-supabase
```

`SUPABASE_DB_URL` fica em Supabase → **Project Settings → Database → Connection string**
(use a senha do banco). Os usuários continuam entrando com a mesma senha: o login aceita os
hashes bcrypt do Supabase, e contas novas usam o scrypt padrão do Better Auth.

---

## 📂 Estrutura do Projeto

```
InstaAnalytics/
├── app/                # App Router (Next.js 15)
├── components/         # Componentes React
├── hooks/              # Custom hooks
├── lib/                # Utilitários e configurações
├── pages/              # Páginas (se houver)
├── cypress/e2e/        # Testes E2E
├── db/schema.sql       # Schema do banco (Better Auth + app)
├── scripts/            # db:setup e migração do Supabase
├── next.config.js
├── tailwind.config.ts
├── package.json
└── README.md
```

---

## 🧠 Roadmap de Evolução

- [ ] Implementar análise profunda de hashtags
- [ ] Suporte para gerenciamento de múltiplos perfis
- [ ] Integração com APIs de outras redes sociais
- [ ] Sistema de notificações Push e E-mail

---

## 📖 Aprendizados

Durante o desenvolvimento deste projeto, foram praticados e aprofundados:

- ▲ Arquitetura e **App Router** do Next.js
- 📊 Criação de **dashboards** e visualização de dados com Recharts
- 🐘 **Postgres** serverless (Neon) e autenticação com **Better Auth**
- 🎨 Componentes com **Radix UI** e **Tailwind CSS**
- 📋 Formulários com **React Hook Form** e validação **Zod**
- 🧪 Testes com **Jest** e **Cypress**
- 📘 Boas práticas em **TypeScript**

---

## 🤝 Contribuindo

1. Faça um **Fork** do projeto
2. Crie sua **Branch** (`git checkout -b feature/minha-feature`)
3. **Commit** suas mudanças (`git commit -m 'feat: nova funcionalidade'`)
4. **Push** para a Branch (`git push origin feature/minha-feature`)
5. Abra um **Pull Request**

---

## 🪪 Licença

Este projeto está sob a licença **MIT**. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

---

## 👨‍💻 Equipe RockRedHat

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
