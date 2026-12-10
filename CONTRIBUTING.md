# Contribuindo

Obrigado pelo interesse! 💜

1. Faça um fork e crie uma branch: `git checkout -b feat/minha-feature`
2. Configure o ambiente seguindo o README (`.env.local`, `npm run db:setup`)
3. Sem token do Apify? Use **"Ver análise de exemplo"** no painel para trabalhar na interface.
4. Antes do PR rode:
   ```bash
   npx tsc --noEmit && npm run lint && npm test
   ```
5. Use [Conventional Commits](https://www.conventionalcommits.org/pt-br/) (`feat:`, `fix:`, `docs:`…)
6. Abra o Pull Request descrevendo o que mudou e, se for visual, com um print.

## Padrões

- Textos da interface em português do Brasil.
- Cálculos novos vão em `lib/analytics.ts` como funções puras, com teste em `lib/analytics.test.ts`.
- Nada de segredos no código: use variáveis de ambiente.
- Acesso ao banco só pelo servidor (`lib/repository.ts`), sempre com SQL parametrizado.
