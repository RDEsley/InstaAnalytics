# Política de segurança

Se você encontrou uma vulnerabilidade, **não abra uma issue pública**.

Use a aba **Security → Report a vulnerability** deste repositório (GitHub Private Vulnerability Reporting) e descreva:

- o que é possível fazer e o impacto;
- os passos para reproduzir;
- a versão/commit afetado.

Respondemos em até 7 dias. Agradecemos a divulgação responsável.

## Escopo

- Autenticação e sessão (Better Auth)
- APIs em `pages/api/` (`analyze`, `history`, `image`)
- Acesso ao banco (`lib/repository.ts`)

Fora do escopo: limites do plano gratuito do Apify e disponibilidade de serviços de terceiros.
