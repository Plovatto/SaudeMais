# Saúde+ Web

[![CI](https://github.com/Plovatto/SaudeMais/actions/workflows/ci.yml/badge.svg)](https://github.com/Plovatto/SaudeMais/actions/workflows/ci.yml)
[![CodeQL](https://github.com/Plovatto/SaudeMais/actions/workflows/github-code-scanning/codeql/badge.svg)](https://github.com/Plovatto/SaudeMais/security/code-scanning)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/Plovatto/SaudeMais/badge)](https://scorecard.dev/viewer/?uri=github.com/Plovatto/SaudeMais)
[![Deploy](https://github.com/Plovatto/SaudeMais/actions/workflows/pages.yml/badge.svg)](https://github.com/Plovatto/SaudeMais/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D22-339933?logo=node.js&logoColor=white)](https://nodejs.org/)

Interface do Saúde+, uma SPA desenvolvida com React, TypeScript e Vite para agendamento de consultas e exames, com áreas para paciente, médico e administrador.

**Acesse o app:** https://saudemais.plovatto.dev/ · **API:** https://saudemais-api.plovatto.dev/docs/

<table>
  <tr>
    <td width="25%"><img src="docs/screenshots/patient-home-mobile.webp" alt="Início do paciente com os atalhos de agendamento e os próximos agendamentos"></td>
    <td width="25%"><img src="docs/screenshots/patient-book-appointment-mobile.webp" alt="Formulário de agendamento de consulta com médico, especialidade, data e horário"></td>
    <td width="25%"><img src="docs/screenshots/doctor-home-mobile.webp" alt="Início do médico com o resumo do dia e as consultas pendentes"></td>
    <td width="25%"><img src="docs/screenshots/doctor-schedule-mobile.webp" alt="Agenda semanal do médico com faixas de horário por dia"></td>
  </tr>
  <tr>
    <td align="center"><em>Início do paciente</em></td>
    <td align="center"><em>Agendar consulta</em></td>
    <td align="center"><em>Início do médico</em></td>
    <td align="center"><em>Agenda semanal</em></td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/patient-home-desktop.webp" alt="Início do paciente no computador, com menu lateral e listas em duas colunas"></td>
    <td width="50%"><img src="docs/screenshots/doctor-agenda-desktop-dark.webp" alt="Agenda do médico no computador, no tema escuro"></td>
  </tr>
  <tr>
    <td align="center"><em>Layout para computador</em></td>
    <td align="center"><em>Tema escuro</em></td>
  </tr>
</table>

## Contas de exemplo

Na tela de login, os botões de **Contas de exemplo** preenchem o e-mail e a senha das contas abaixo. Elas são compartilhadas e seguem as mesmas regras de qualquer conta, então os dados podem mudar a qualquer momento.

| Perfil   | E-mail                    | Senha               |
| -------- | ------------------------- | ------------------- |
| Paciente | `paciente@saudemais.test` | `paciente-demo-123` |
| Médico   | `medico@saudemais.test`   | `medico-demo-123`   |

## Funcionalidades

- SPA criada com React e Vite, organizada por domínios da aplicação
- Paciente: agenda consultas e exames só em horários livres, reagenda, cancela, filtra o histórico e vê resultados de exame com impressão
- Médico: confirma pedidos, conclui com pressão e peso, registra falta e define a agenda semanal
- Administrador: usuários e perfis, catálogo, política de agendamento, integrações e relatórios
- Notificações com contador de não lidas, consultado só com a aba visível
- Tema claro e escuro, cor própria por perfil e layout para celular e computador
- Acessibilidade com alvo WCAG 2.2 AA, verificada com axe nos testes ponta a ponta
- Tipos da API gerados a partir do contrato OpenAPI
- Aliases de importação configurados no Vite

## Tecnologias

- [React](https://react.dev/) 19
- [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/)
- [Tailwind CSS](https://tailwindcss.com/) 4
- [React Router](https://reactrouter.com/)
- [TanStack Query](https://tanstack.com/query) - cache e sincronização com a API
- [React Hook Form](https://react-hook-form.com/) e [Zod](https://zod.dev/) - formulários e validação
- [openapi-typescript](https://openapi-ts.dev/) - tipos gerados a partir do contrato da API
- [React Icons](https://react-icons.github.io/react-icons/)
- ESLint e Prettier - análise e padronização do código
- [Vitest](https://vitest.dev/) e [Testing Library](https://testing-library.com/) - testes unitários e de componentes
- [Playwright](https://playwright.dev/) e [axe](https://github.com/dequelabs/axe-core) - testes ponta a ponta e de acessibilidade

## Como Executar

### Pré-requisitos

Antes de começar, tenha instalado:

- [Node.js](https://nodejs.org/) 22.22.2+, 24.15+ ou 26+
- npm

Para testar a integração completa, mantenha também a [Saúde+ API](https://github.com/Plovatto/API-SaudeMais) em execução.

### Instalação

Clone o repositório:

```bash
git clone https://github.com/Plovatto/SaudeMais.git
```

Acesse a pasta do projeto:

```bash
cd SaudeMais
```

Instale as dependências:

```bash
npm install
```

Crie o arquivo de variáveis de ambiente:

```bash
cp .env.example .env
```

Execute o servidor de desenvolvimento:

```bash
npm run dev
```

O projeto estará disponível em:

```text
http://localhost:5173
```

## Variáveis de Ambiente

As variáveis são definidas no arquivo `.env`, que não deve ser versionado.

Utilize `.env.example` como referência:

```env
VITE_API_URL=http://localhost:3001
VITE_GA_ID=
VITE_CLARITY_ID=
VITE_IMAGE_STORAGE_URL=
```

O build falha se `VITE_API_URL` faltar ou for inválida. Como toda variável `VITE_`, ela fica visível no código publicado, então nunca coloque segredos nela.

`VITE_IMAGE_STORAGE_URL` é opcional: a origem https de onde o navegador baixa as imagens dos exames: o `OBJECT_STORAGE_ENDPOINT` da API (R2, Oracle) ou, na AWS, `https://<bucket>.s3.<região>.amazonaws.com`. Ele entra no `img-src` da política de segurança do build; sem ele, o navegador bloqueia as imagens. Defina também como variável do Pages.

`VITE_GA_ID` (Google Analytics, formato `G-XXXXXXXXXX`) e `VITE_CLARITY_ID` (Microsoft Clarity) são opcionais. Em branco, nenhuma ferramenta de medição é carregada e o aviso de cookies não aparece. Preenchidas, elas só rodam depois que a pessoa aceita o aviso, a escolha vale até ser alterada na política de privacidade, e o build libera na Content Security Policy apenas os domínios das ferramentas configuradas.

## Deploy

O deploy é feito no GitHub Pages pelo workflow `.github/workflows/pages.yml`, disparado a cada push na branch `main`.

Duas configurações são necessárias no repositório:

- Em **Settings → Pages**, a origem deve estar como **GitHub Actions**.
- Em **Settings → Secrets and variables → Actions → Variables**, `VITE_API_URL` deve apontar para a API publicada, com `https`. `VITE_GA_ID` e `VITE_CLARITY_ID` entram na mesma lista quando você quiser ligar a medição de uso.

O site é servido no domínio próprio `saudemais.plovatto.dev`, e a API em `saudemais-api.plovatto.dev`. No DNS, o subdomínio `saudemais` é um registro `CNAME` apontando para `plovatto.github.io`, e em **Settings → Pages → Custom domain** o valor deve ser `saudemais.plovatto.dev`, com **Enforce HTTPS** ativo.

O build gera um HTML por página pública em português (`/login`, `/cadastro`, `/termos` e `/privacidade`) e em inglês (`/en/login`, `/en/sign-up`, `/en/terms` e `/en/privacy`), cada um com título, descrição, canonical, `hreflang` (`pt-BR`, `en` e `x-default` apontando para o português), cartões de compartilhamento e dados estruturados próprios no idioma da página, para que o Google indexe cada uma com resposta 200. O `404.html` serve de fallback para as demais rotas, com `noindex`, e o build injeta uma Content Security Policy que só permite chamadas para a API (e para as ferramentas de medição, se configuradas). Os marcadores `<!--seo:head-->` e `<!--seo:noscript-->` do `index.html` são preenchidos pelo plugin em `seo/pages.ts`, que também gera o `sitemap.xml` com as duas versões de cada página, o `robots.txt` (bloqueando as áreas logadas nos dois idiomas) e um manifesto por idioma (`site.webmanifest` e `en/site.webmanifest`, cada `index.html` aponta para o seu); os textos vêm de `src/locales/*/seo.json` e `nav.json`. Todas as rotas, inclusive as áreas logadas, têm versão em inglês sob `/en` com slugs em inglês (`/paciente/agendamentos` vira `/en/patient/bookings`), tiradas do dicionário único de `src/config/route-segments.ts`; o app continua montando os caminhos em português e um redirecionamento leva cada pessoa à versão do seu idioma, e trocar o idioma reescreve o endereço. `public/llms.txt` (bilíngue) é mantido à mão.

A origem `https://saudemais.plovatto.dev` também precisa constar em `CORS_ORIGIN` na API.

## Scripts

| Comando                | Descrição                                                 |
| ---------------------- | --------------------------------------------------------- |
| `npm run dev`          | Inicia o servidor de desenvolvimento                      |
| `npm run build`        | Executa a checagem de tipos e gera o build de produção    |
| `npm run preview`      | Serve localmente o build de produção (rode `build` antes) |
| `npm run typecheck`    | Executa a checagem de tipos sem gerar arquivos            |
| `npm run lint`         | Executa a análise do código com ESLint                    |
| `npm run lint:fix`     | Corrige problemas de lint automaticamente                 |
| `npm run format`       | Formata o código com Prettier                             |
| `npm run format:check` | Confere a formatação                                      |
| `npm test`             | Executa os testes                                         |
| `npm run test:watch`   | Executa os testes em modo de observação                   |
| `npm run api:types`    | Gera os tipos a partir do contrato da API                 |
| `npm run e2e`          | Executa os testes ponta a ponta                           |
| `npm run e2e:ui`       | Abre os testes ponta a ponta no modo UI do Playwright     |

Para rodar os testes ponta a ponta localmente, veja o [guia de contribuição](CONTRIBUTING.md#end-to-end-tests).

## Estrutura do Projeto

```text
src/
├── app/              # Componente raiz, rotas e guards de sessão e perfil
├── components/       # Componentes reutilizáveis (ui, layout, agendamentos, formulários...)
├── config/           # Variáveis de ambiente validadas e CSP do build
├── constants/        # Áreas, páginas e navegação de cada perfil
├── features/         # Uma pasta por tela ou domínio (patient-home, book-exam, doctor-agenda...)
├── hooks/            # Hooks reutilizáveis entre features
├── lib/              # Cliente da API, sessão, datas, tema e textos em pt-BR
├── styles/           # CSS global e tokens de design
├── test/             # Configuração dos testes
└── main.tsx

e2e/                  # Testes ponta a ponta com Playwright e axe
```

## Licença

Distribuído sob a licença MIT. Veja [LICENSE](LICENSE).
