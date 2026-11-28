# Motion

Guia das animações do Saúde+. O app é usado o dia inteiro por pacientes, médicos e administradores, então a animação existe para orientar e dar retorno, nunca para fazer esperar.

Tudo é nativo: CSS (transições, keyframes, `@starting-style`), View Transitions (`<ViewTransition>` do React) e Web Animations API (`element.animate()`). Não há biblioteca de animação, e não deve haver.

## Onde fica cada coisa

| Arquivo                     | O que tem                                                                                                                                             |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/styles/motion.css`     | Fonte única: durações, curvas, deslocamentos, keyframes, `--animate-*`, animação do `<dialog>`, regras de view transition e o bloco de reduced motion |
| `src/lib/motion.ts`         | Espelho em JS da escala (`MOTION_MS`, `MOTION_EASE`, `MOTION_SHIFT`) e `motionAllowed()`                                                              |
| `src/styles/tokens.test.ts` | Garante que CSS e JS batem e que a escala segue as regras abaixo                                                                                      |

Nenhum componente usa duração ou curva solta. Em classe, use `duration-(--duration-base)` e `ease-out`. Em WAAPI, use `MOTION_MS.base` e `MOTION_EASE.out`.

## Tokens

### Durações

| Token                | Valor             | Uso                                             |
| -------------------- | ----------------- | ----------------------------------------------- |
| `--duration-instant` | 100ms             | press, toggle                                   |
| `--duration-quick`   | 120ms             | troca frequente (dia da agenda)                 |
| `--duration-fast`    | 150ms             | hover, dropdown, switch, checkbox               |
| `--duration-base`    | 220ms             | troca de estado, toast, conteúdo carregado      |
| `--duration-slow`    | 300ms             | modal, drawer, troca de tela                    |
| `--duration-*-exit`  | 120 / 180 / 240ms | saídas, cerca de 20% mais rápidas que a entrada |
| `--duration-spring`  | 360ms             | spring de toast e sucesso                       |
| `--duration-shake`   | 300ms             | erro de validação                               |
| `--duration-chart`   | 600ms             | gráficos                                        |
| `--duration-intro`   | 600ms             | splash, login e revelação do tema (raros)       |

Interação de produto nunca passa de 300ms.

### Curvas

| Token            | Quando                                        |
| ---------------- | --------------------------------------------- |
| `--ease-out`     | entrou ou saiu (padrão)                       |
| `--ease-in-out`  | já estava na tela e mudou de lugar ou tamanho |
| `--ease-hover`   | cor e hover                                   |
| `--ease-spring`  | só toast e feedback de sucesso                |
| `--ease-ambient` | loops decorativos lentos                      |

`ease-in` não é usado em UI. `linear` só em barra de progresso e shimmer.

### Deslocamentos

`--shift-sm` (4px), `--shift-md` (8px), `--shift-page` (12px) e `--scale-enter` (0.96). Nada nasce de `scale(0)`. Com reduced motion os deslocamentos viram zero.

## Quando animar

| Frequência                                                          | Decisão                                  |
| ------------------------------------------------------------------- | ---------------------------------------- |
| Mais de 100 vezes por dia, teclado, atalho, digitação               | Nada                                     |
| Dezenas de vezes por dia (trocar dia na agenda, filtros, paginação) | Mínimo: cross-fade de 120ms, sem stagger |
| Ocasional (modal, drawer, toast, troca de tela)                     | Animação padrão                          |
| Raro (primeira carga do painel, sucesso)                            | Stagger leve e spring                    |

Outras regras:

- Anime só `transform`, `opacity` e, com moderação, `filter` e `clip-path`. Altura de acordeão usa `grid-template-rows`.
- Elementos pareados têm o mesmo tempo: modal e fundo, trilho e pino do switch.
- Popover e dropdown nascem do gatilho (`origin-*`). Modal fica centralizado.
- Hover só com `can-hover:`, que exige `(hover: hover) and (pointer: fine)`.
- Para algo que pode disparar duas vezes seguidas, prefira transição a keyframe: transição retoma do valor atual.

## Peças prontas

Use estas peças em vez de escrever animação na tela.

| Peça                              | Para quê                                                                                                                                                                                                                                                                                                       |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `RoleLayout`                      | Troca de tela com `<ViewTransition>`. Ir mais fundo desliza a página nova vindo do fim, voltar desliza vindo do início, e páginas do mesmo nível só fazem cross-fade. A direção vem da profundidade da página no mapa de áreas (`pageDepth`), marcada em `html[data-nav]`. Sidebar, topo e dock ficam parados. |
| `Morph`                           | Elemento compartilhado entre duas telas. Dê o mesmo `name` nas duas, único na tela (ex.: `patientMorph('detail', id)`).                                                                                                                                                                                        |
| `Loaded` / `Swap`                 | Troca de skeleton para conteúdo, ou entre estados, com cross-fade calmo. `Loaded` usa `useDelayedLoading`: o skeleton fica invisível nos primeiros 150ms e, se aparecer, fica no mínimo 300ms.                                                                                                                 |
| `Dialog` / `Drawer`               | `<dialog>` nativo com `@starting-style`. `closeAnimated` faz a saída com WAAPI onde o navegador não anima `overlay`/`display` (Firefox, Safari).                                                                                                                                                               |
| `AnimatedList`                    | Entrada, saída e reordenação com FLIP. Stagger só na primeira carga (até 6 passos de 40ms). Use `appear={false}` quando a lista é remontada por uma ação frequente.                                                                                                                                            |
| `AnimatedNumber`                  | Número que muda: troca curta com `tabular-nums`.                                                                                                                                                                                                                                                               |
| `ToastProvider`                   | Toast com spring na entrada, empilhamento por FLIP e arrastar para dispensar (`useSwipeDismiss`).                                                                                                                                                                                                              |
| `stagger()` / `staggerChildren()` | Cascata leve para seções da primeira carga.                                                                                                                                                                                                                                                                    |
| `usePresence`                     | Mantém algo montado durante a saída.                                                                                                                                                                                                                                                                           |

## Exemplos

Conteúdo que carrega:

```tsx
<Loaded when={!query.isPending} fallback={<ListSkeleton />}>
  <Lista itens={query.data} />
</Loaded>
```

Nome que voa de uma tela para a outra:

```tsx
<Morph name={patientMorph('detail', appointment.id)}>
  <h2>{appointment.patient.fullName}</h2>
</Morph>
```

Animação via WAAPI com os tokens:

```ts
if (motionAllowed()) {
  element.animate(
    [
      { opacity: 0, transform: `translateY(${MOTION_SHIFT.sm}px)` },
      { opacity: 1, transform: 'none' },
    ],
    {
      duration: MOTION_MS.base,
      easing: MOTION_EASE.out,
    },
  );
}
```

## Reduced motion

Com `prefers-reduced-motion: reduce`, durações viram praticamente zero, deslocamentos viram zero e view transitions não rodam. O conteúdo continua funcionando, só sem movimento. Todo código de animação em JS confere `motionAllowed()` antes de animar.

## Armadilhas conhecidas

- O Tailwind descarta `@keyframes` dentro de `@theme` que nenhum `--animate-*` usa. Keyframes usados só por view transition ficam fora do `@theme`.
- O React não inicia view transition em atualização vinda de `popstate`. O voltar do navegador troca de tela sem animação. Os links "Voltar" do app animam.
- `<ViewTransition>` só dispara em atualizações dentro de transição (`startTransition`, navegação do roteador). Mudança de estado comum, como resposta de query, não dispara. Por isso listas e carregamento usam FLIP e `Swap`.
- Para impedir uma animação CSS, cancele o objeto (`getAnimations()` e `cancel()`). Alternar `animation: none` faz ela recomeçar do zero.
- Dois `Morph` com o mesmo `name` montados ao mesmo tempo cancelam a transição inteira.
