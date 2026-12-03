<div align="center">
  <a href="https://saudemais.plovatto.dev/">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="./.github/assets/hero-still-pt.webp">
      <img alt="Saúde+: plataforma de clínica para pacientes, médicos e administradores. Cuidado calmo e claro, agendado em poucos toques. Uma animação passa pela área do paciente no celular, pela agenda semanal do médico e pelo painel da administração" src="./.github/assets/hero-pt.webp" width="100%">
    </picture>
  </a>

  <br>
  <br>

<a href="https://saudemais.plovatto.dev/"><img alt="Abrir o Saúde+" src="./.github/assets/btn-live-pt.webp" height="48"></a>
&nbsp;
<a href="https://saudemais-api.plovatto.dev/docs/"><img alt="Docs da API" src="./.github/assets/btn-api-pt.webp" height="48"></a>
&nbsp;
<a href="README.md"><img alt="English version" src="./.github/assets/btn-lang-pt.webp" height="48"></a>

  <br>
  <br>

<a href="https://github.com/Plovatto/SaudeMais/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/Plovatto/SaudeMais/ci.yml?branch=main&style=flat-square&label=CI"></a>
<a href="https://github.com/Plovatto/SaudeMais/actions/workflows/e2e.yml"><img alt="Testes ponta a ponta" src="https://img.shields.io/github/actions/workflow/status/Plovatto/SaudeMais/e2e.yml?branch=main&style=flat-square&label=E2E"></a>
<a href="https://scorecard.dev/viewer/?uri=github.com/Plovatto/SaudeMais"><img alt="OpenSSF Scorecard" src="https://img.shields.io/ossf-scorecard/github.com/Plovatto/SaudeMais?style=flat-square&label=OpenSSF%20Scorecard&color=brightgreen"></a>
<a href="https://www.w3.org/WAI/WCAG22/quickref/"><img alt="WCAG 2.2 AA" src="https://img.shields.io/badge/accessibility-WCAG%202.2%20AA-brightgreen?style=flat-square"></a>
<a href="LICENSE"><img alt="Licença MIT" src="https://img.shields.io/badge/license-MIT-brightgreen?style=flat-square"></a>
</div>

<br>

<p align="center">O Saúde+ é um app web para agendar consultas e exames, com um login e três perfis: pacientes agendam e veem resultados, médicos confirmam e organizam o dia, e administradores cuidam da clínica. Este repositório é o cliente web. O servidor fica em <a href="https://github.com/Plovatto/API-SaudeMais">API-SaudeMais</a>.</p>

<p align="center"><img alt="" src="./.github/assets/profile-stripe.svg" width="100%" height="8"></p>

<details>
<summary><strong>Sumário</strong></summary>

- [Três perfis, um login](#três-perfis-um-login)
- [Para pacientes](#para-pacientes)
- [Para médicos](#para-médicos)
- [Para a clínica](#para-a-clínica)
- [Todas as telas, um sistema](#todas-as-telas-um-sistema)
- [Calmo por natureza](#calmo-por-natureza)
- [Experimente](#experimente)
- [Funcionalidades](#funcionalidades)
- [Tecnologias](#tecnologias)
- [Qualidade](#qualidade)
- [Como executar](#como-executar)
- [Como funciona](#como-funciona)
- [Scripts](#scripts)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Deploy](#deploy)
- [Como contribuir](#como-contribuir)
- [Segurança](#segurança)
- [Autora](#autora)
- [Licença](#licença)

</details>

## Três perfis, um login

Uma conta pode ser paciente, médico e administrador, e cada perfil tem a sua cor e a sua tela inicial.

<img alt="Três celulares lado a lado: o início do paciente em verde-azulado com o próximo agendamento e atalhos para agendar consulta ou exame, o início do médico em azul com a próxima consulta e os registros pendentes, e o painel do administrador em grafite com consultas concluídas, comparecimento, cancelamentos e ocupação" src="./.github/assets/profiles.webp" width="100%">

## Para pacientes

Agende consultas e exames só em horários livres, acompanhe cada agendamento e veja os resultados assim que o laboratório liberar.

<img alt="Sua saúde, sua agenda: o início do paciente no computador e no celular, com o aviso de um pedido não confirmado, o próximo agendamento confirmado, atalhos para agendar consulta ou exame, retornos pendentes e resultados recentes" src="./.github/assets/patient.webp" width="100%">

## Para médicos

Pedidos para confirmar, a agenda do dia e os registros pendentes, organizados por horário.

<img alt="Um dia claro para cada médico: a agenda semanal no computador com as consultas de cada dia e o resumo do paciente, ao lado do início do médico no celular com a próxima consulta, a agenda, os horários de atendimento e os registros pendentes" src="./.github/assets/doctor.webp" width="100%">

## Para a clínica

Comparecimento, cancelamentos, ocupação e demanda, atualizados para qualquer período.

<img alt="A clínica inteira num relance: o painel da administração com 2.388 consultas concluídas, 92,2% de comparecimento, satisfação de 4,3, volume de agendamentos por status, status dos agendamentos e um mapa de calor dos horários mais procurados por dia e hora" src="./.github/assets/admin.webp" width="100%">

## Todas as telas, um sistema

Login, escolha de perfil, agendamentos, resultados de exame e o painel usam os mesmos componentes, no celular e no computador, nos temas claro e escuro.

<img alt="Saúde+, sua saúde e sua agenda num só lugar: uma parede de celulares com a tela de login, a escolha de perfil, o painel do administrador, um resultado de colesterol com itens fora da referência e a lista de agendamentos" src="./.github/assets/screens.webp" width="100%">

## Calmo por natureza

Verde-azulado, azul-marinho e linho, com a fonte Figtree e bastante espaço para respirar.

<table>
  <tr>
    <td width="50%"><img alt="Cuidado calmo e claro: o moodboard do Saúde+ com fotos de eucalipto, a paleta verde-azulado, azul-marinho e linho, a fonte Figtree e o app do paciente" src="./.github/assets/design.webp"></td>
    <td width="50%"><img alt="Cuidado agendado em poucos toques: uma colagem com o painel da administração, os inícios do paciente e do médico e uma foto de eucalipto com o texto 3 perfis, um login" src="./.github/assets/moodboard.webp"></td>
  </tr>
</table>

## Experimente

<a href="https://saudemais.plovatto.dev/"><img alt="QR code que abre saudemais.plovatto.dev, ao lado dos endereços das versões em português e inglês e de um aviso de que o app pode ser instalado pelo navegador" src="./.github/assets/demo-pt.webp" width="100%"></a>

Na tela de login, os botões de **Contas de exemplo** preenchem o e-mail e a senha para você. As contas são compartilhadas e seguem as mesmas regras de qualquer conta, então os dados podem mudar a qualquer momento.

| Perfil                           | E-mail                    | Senha               |
| :------------------------------- | :------------------------ | :------------------ |
| Paciente                         | `paciente@saudemais.test` | `paciente-demo-123` |
| Médico (e paciente)              | `medico@saudemais.test`   | `medico-demo-123`   |
| Paciente, médico e administrador | `admin@saudemais.com`     | `completo-demo-123` |

## Funcionalidades

<table>
  <tr>
    <td width="50%" valign="top">
      <p><img alt="" src="./.github/assets/icons/booking.svg" width="40" height="40"><br><strong>Agendamento em poucos toques</strong><br>Consultas e exames só em horários livres, com reagendamento, cancelamento e histórico com filtros.</p>
      <br>
      <p><img alt="" src="./.github/assets/icons/medicines.svg" width="40" height="40"><br><strong>Receitas e medicamentos</strong><br>Receitas assinadas pelo médico viram uma lista de medicamentos, e os documentos assinados podem ser verificados.</p>
      <br>
      <p><img alt="" src="./.github/assets/icons/notifications.svg" width="40" height="40"><br><strong>Notificações e app instalável</strong><br>Lembretes por push de consultas e medicamentos, contador de não lidas e instalação como app.</p>
    </td>
    <td width="50%" valign="top">
      <p><img alt="" src="./.github/assets/icons/results.svg" width="40" height="40"><br><strong>Resultados de exame</strong><br>Resultados com valores de referência, itens fora da faixa em destaque e impressão.</p>
      <br>
      <p><img alt="" src="./.github/assets/icons/health.svg" width="40" height="40"><br><strong>Minha saúde</strong><br>Alergias, condições, pressão e peso sempre à mão, além dos retornos sugeridos.</p>
      <br>
      <p><img alt="" src="./.github/assets/icons/assistant.svg" width="40" height="40"><br><strong>Assistente</strong><br>Pergunte do seu jeito: ele encontra o que você precisa e prepara ações, como um agendamento, para você confirmar. Usa o Google Gemini.</p>
    </td>
  </tr>
</table>

<details>
<summary>Ver o que cada perfil pode fazer</summary>

<br>

**Paciente**

- Agenda consultas e exames em horários livres, reagenda, cancela e filtra o histórico
- Vê resultados de exame com valores de referência e imprime
- Acompanha cuidados pendentes, receitas e medicamentos, e avalia as consultas

**Médico**

- Confirma pedidos, conclui consultas com pressão e peso e registra faltas
- Agenda semanal, horários de atendimento e folgas
- Prontuário, registro de consulta e indicadores de ocupação e faltas

**Administrador**

- Painel com comparecimento, cancelamentos, ocupação e horários mais procurados
- Usuários e perfis, catálogo de especialidades, exames e unidades, feriados e fechamentos
- Política de agendamento, integrações, avisos, relatórios e log de auditoria

**Em todo o app**

- Português e inglês, com endereços traduzidos (`/paciente/agendamentos` vira `/en/patient/bookings`)
- Temas claro e escuro, uma cor por perfil e layouts para celular e computador
- Acessibilidade com alvo WCAG 2.2 AA, verificada com axe nos testes ponta a ponta

</details>

## Tecnologias

<img alt="Feito com: React 19 na interface, TypeScript de ponta a ponta, Vite no build e no servidor de desenvolvimento, Tailwind CSS 4 para tokens e temas, React Router para rotas em português e inglês, TanStack Query para o cache da API, React Hook Form com Zod nos formulários, openapi-typescript para tipos do contrato, Vitest para testes de unidade e Playwright com axe para testes ponta a ponta e de acessibilidade" src="./.github/assets/built-pt.webp" width="100%">

<details>
<summary>Ver todas as ferramentas e para que servem</summary>

| Tecnologia                                                                           | Uso                                      |
| :----------------------------------------------------------------------------------- | :--------------------------------------- |
| [React](https://react.dev/) 19 + [TypeScript](https://www.typescriptlang.org/)       | Interface e componentes tipados          |
| [Vite](https://vite.dev/)                                                            | Servidor de desenvolvimento e build      |
| [Tailwind CSS](https://tailwindcss.com/) 4                                           | Tokens de design, temas e layout         |
| [React Router](https://reactrouter.com/)                                             | Rotas, com caminhos traduzidos           |
| [TanStack Query](https://tanstack.com/query)                                         | Cache e sincronização com a API          |
| [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/)            | Formulários e validação                  |
| [i18next](https://www.i18next.com/) + [react-i18next](https://react.i18next.com/)    | Português e inglês                       |
| [openapi-typescript](https://openapi-ts.dev/)                                        | Tipos gerados do contrato da API         |
| [React Icons](https://react-icons.github.io/react-icons/)                            | Ícones                                   |
| ESLint + Prettier                                                                    | Análise e formatação do código           |
| [Vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/)      | Testes de unidade e de componentes       |
| [Playwright](https://playwright.dev/) + [axe](https://github.com/dequelabs/axe-core) | Testes ponta a ponta e de acessibilidade |

</details>

## Qualidade

<img alt="Verificado a cada push, em Node 22, 24 e 26: formatação com Prettier, lint com ESLint e as regras de i18n, tipos com tsc, 1.807 testes com Vitest e o build do Vite com a saída de SEO conferida. Depois, testes ponta a ponta com Playwright em Chromium e WebKit, acessibilidade com axe para WCAG 2.2 AA, análise do CodeQL e OpenSSF Scorecard semanal" src="./.github/assets/quality-pt.webp" width="100%">

<details>
<summary>Como cada verificação funciona</summary>

- [`ci.yml`](.github/workflows/ci.yml) roda em Node 22, 24 e 26: formatação, conferência de que os tipos da API batem com o contrato, lint, checagem de tipos, testes e build. Depois confere a saída da hospedagem estática (canonical e `hreflang`, sitemap, `404.html` e Content-Security-Policy) e roda o `npm audit` nas dependências de produção.
- [`e2e.yml`](.github/workflows/e2e.yml) popula e sobe a API e roda os testes do Playwright em Chromium e WebKit, com o axe conferindo cada tela.
- O [CodeQL](https://github.com/Plovatto/SaudeMais/security/code-scanning) analisa o código, o [OpenSSF Scorecard](https://scorecard.dev/viewer/?uri=github.com/Plovatto/SaudeMais) roda toda semana e o Dependabot agrupa as atualizações de dependências.

</details>

## Como executar

Requer [Node.js](https://nodejs.org/) 22.22.2+, 24.15+ ou 26+ e npm. Para testar a integração completa, mantenha também a [Saúde+ API](https://github.com/Plovatto/API-SaudeMais) rodando.

1. Clone o repositório e instale as dependências:

   ```bash
   git clone https://github.com/Plovatto/SaudeMais.git
   cd SaudeMais
   npm install
   ```

2. Copie o arquivo de ambiente:

   ```bash
   cp .env.example .env
   ```

3. Inicie o servidor de desenvolvimento. O app abre em <http://localhost:5173>:

   ```bash
   npm run dev
   ```

| Variável                 | Descrição                                                                                                  |
| :----------------------- | :--------------------------------------------------------------------------------------------------------- |
| `VITE_API_URL`           | URL da Saúde+ API, por exemplo `http://localhost:3001`. O build falha se ela faltar ou for inválida        |
| `VITE_IMAGE_STORAGE_URL` | Opcional. A origem `https` de onde o navegador baixa as imagens dos exames, adicionada ao `img-src` da CSP |
| `VITE_ASSISTANT_ENABLED` | Opcional. Use `false` para esconder o assistente                                                           |
| `VITE_GA_ID`             | Opcional. Id do Google Analytics (`G-XXXXXXXXXX`), carregado só depois do aceite de cookies                |
| `VITE_CLARITY_ID`        | Opcional. Id do Microsoft Clarity, carregado só depois do aceite de cookies                                |

> [!WARNING]
> Como toda variável `VITE_`, elas ficam visíveis no código publicado, então nunca coloque segredos nelas.

## Como funciona

<details>
<summary>Armazenamento de imagens</summary>

`VITE_IMAGE_STORAGE_URL` é a origem `https` das imagens dos exames: o `OBJECT_STORAGE_ENDPOINT` da API (R2 ou Oracle) ou, na AWS, `https://<bucket>.s3.<região>.amazonaws.com`. Ela entra no `img-src` da política de segurança do build; sem ela, o navegador bloqueia as imagens. Defina também como variável do Pages.

</details>

<details>
<summary>Medição de uso e consentimento</summary>

`VITE_GA_ID` e `VITE_CLARITY_ID` são opcionais. Em branco, nenhuma ferramenta de medição é carregada e o aviso de cookies não aparece. Preenchidas, elas só rodam depois que a pessoa aceita o aviso, a escolha vale até ser alterada na política de privacidade, e o build libera na Content-Security-Policy apenas os domínios das ferramentas configuradas.

</details>

<details>
<summary>Páginas, idiomas e SEO</summary>

O build gera um HTML por página pública em português (`/login`, `/cadastro`, `/termos` e `/privacidade`) e em inglês (`/en/login`, `/en/sign-up`, `/en/terms` e `/en/privacy`), cada um com título, descrição, canonical, `hreflang` (`pt-BR`, `en` e `x-default` apontando para o português), cartões de compartilhamento e dados estruturados no idioma da página, para que o Google indexe cada uma com resposta 200. O `404.html` serve de fallback para as demais rotas, com `noindex`, e o build injeta uma Content-Security-Policy que só permite chamadas para a API (e para as ferramentas de medição, se configuradas).

Os marcadores `<!--seo:head-->` e `<!--seo:noscript-->` do `index.html` são preenchidos pelo plugin em [`seo/pages.ts`](seo/pages.ts), que também gera o `sitemap.xml` com as duas versões de cada página, o `robots.txt` (bloqueando as áreas logadas nos dois idiomas) e um manifesto por idioma (`site.webmanifest` e `en/site.webmanifest`). Os textos vêm de `src/locales/*/seo.json` e `nav.json`.

Todas as rotas, inclusive as áreas logadas, têm versão em inglês sob `/en` com slugs em inglês, tirados do dicionário único de [`src/config/route-segments.ts`](src/config/route-segments.ts). O app continua montando os caminhos em português, um redirecionamento leva cada pessoa à versão do seu idioma, e trocar o idioma reescreve o endereço. `public/llms.txt` (bilíngue) é mantido à mão.

</details>

<details>
<summary>Tipos da API</summary>

Os tipos da API em `src/lib/api/schema.d.ts` são gerados a partir do contrato OpenAPI em `src/lib/api/openapi.json` com `npm run api:types`, e o CI falha se os tipos gerados não baterem mais com o contrato.

</details>

## Scripts

| Comando                | Descrição                                                 |
| :--------------------- | :-------------------------------------------------------- |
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

## Estrutura do projeto

<details>
<summary>Ver a árvore de pastas</summary>

```text
src/
├── app/              # Componente raiz, rotas e guards de sessão e perfil
├── components/       # Componentes reutilizáveis (ui, layout, agendamentos, formulários e outros)
├── config/           # Variáveis de ambiente validadas e CSP do build
├── constants/        # Áreas, páginas e navegação de cada perfil
├── features/         # Uma pasta por tela ou domínio (patient-home, book-exam, doctor-agenda e outras)
├── hooks/            # Hooks reutilizáveis entre features
├── lib/              # Cliente da API, sessão, datas, tema e i18n
├── locales/          # Traduções em português e inglês
├── styles/           # CSS global e tokens de design
├── sw/               # Service worker (shell offline e notificações push)
├── test/             # Configuração e fixtures dos testes
└── main.tsx

e2e/                  # Testes ponta a ponta com Playwright e axe
seo/                  # Plugin de build das páginas públicas, sitemap, robots e manifestos
```

</details>

## Deploy

<details>
<summary>Como o site é publicado no GitHub Pages</summary>

O site é publicado no GitHub Pages pelo [`pages.yml`](.github/workflows/pages.yml) a cada push na `main`. Ele é servido em `saudemais.plovatto.dev`, e a API em `saudemais-api.plovatto.dev`.

Configuração única nas opções do repositório:

- **Settings → Pages:** a origem deve estar como **GitHub Actions**.
- **Settings → Pages → Custom domain:** `saudemais.plovatto.dev`, com **Enforce HTTPS** ativo.
- **Settings → Secrets and variables → Actions → Variables:** `VITE_API_URL` deve apontar para a API publicada, com `https`. `VITE_IMAGE_STORAGE_URL`, `VITE_GA_ID` e `VITE_CLARITY_ID` entram na mesma lista quando forem usadas.

No DNS, o subdomínio `saudemais` é um registro `CNAME` apontando para `plovatto.github.io`. A origem `https://saudemais.plovatto.dev` também precisa constar em `CORS_ORIGIN` na API.

</details>

## Como contribuir

Issues e pull requests são bem-vindos. Leia o [guia de contribuição](CONTRIBUTING.md) para conhecer as convenções de branch, commit, testes e pull request.

## Segurança

Não abra issues públicas para vulnerabilidades. Relate de forma privada, como descrito na [política de segurança](SECURITY.md).

## Autora

**Pandora Becker Lovatto** · [@Plovatto](https://github.com/Plovatto) · [plovatto.dev](https://plovatto.dev/)

## Licença

Distribuído sob a [Licença MIT](LICENSE).

<br>

<p align="center"><img alt="" src="./.github/assets/profile-stripe.svg" width="100%" height="8"></p>

<p align="center"><a href="#readme"><img alt="Voltar ao topo" src="./.github/assets/logo-mark.svg" width="44"></a></p>
