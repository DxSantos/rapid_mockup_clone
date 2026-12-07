# DL Mockups

Plataforma web para criar apresentações comerciais de produtos com artes personalizadas, visualização 2D/3D e exportação em alta resolução. O catálogo é data-driven, o editor compõe a arte de forma determinística e a mesma composição é usada no palco 2D, no modelo 3D e nas exportações.

## Status das fases e gates

- **FASE 1** concluída e validada: dashboard, biblioteca, navegação, editor 2D/3D, exportação e links 3D.
- **FASE 2** concluída e validada: editor completo (upload, arraste, escala, rotação, undo/redo, zoom, fundo, salvamento).
- **FASE 3** concluída e validada: motor 3D (geometrias paramétricas, UV), exportação PNG/MP4/GLB e link 3D.
- **FASE 4** em andamento: auth, planos, admin, catálogo custom, projetos na nuvem, limites configuráveis, composição multiobjeto, bibliotecas de cenas e exportações.

## Stack

- **Next.js 15** (App Router, Route Handlers, Turbopack) + **React 19** + **TypeScript**
- **Tailwind CSS v4**
- **Three.js** + **React Three Fiber** (modelos paramétricos e **GLB reais**, UV mapping, captura PNG/GLB)
- **Zustand** (estado do app, editor e links compartilhados)
- **mp4-muxer + WebCodecs** (vídeo MP4 do turntable, com fallback MediaRecorder)
- Persistência server-side em JSON (`.data/db.json`) isolada em `src/server/store.ts`, com adaptador opcional Prisma/PostgreSQL (`src/server/prismaClient.ts`, ativado por `DATABASE_URL`).

## Como rodar

```bash
npm install
npm run dev
# http://localhost:3000
```

Scripts:

```bash
npm run dev     # next dev --turbopack
npm run build   # build de produção
npm run start   # servir o build
npm run lint    # eslint
npx tsc --noEmit
```

Variáveis de ambiente (opcional em desenvolvimento):

```bash
AUTH_SECRET="um-segredo-forte"    # ver .env.example
AUTH_EXPOSE_RESET="0"             # em produção, 1 expõe o token de recuperação na API
DATABASE_URL="postgresql://..."   # usado apenas após migrar para Prisma/PostgreSQL
```

## Contas de demonstração

| Perfil | E-mail | Senha |
| --- | --- | --- |
| Administrador | `admin@dlmockups.com` | `admin123` |
| Cliente | `ana@studio.com` | `demo1234` |

Os usuários de demonstração são criados de forma idempotente no primeiro login.

## Funcionalidades

- **Dashboard** com métricas, categorias, recentes e atalhos.
- **Biblioteca** com 27 mockups, busca, filtros por categoria, favoritos, ordenação e paginação.
- **Composição multiobjeto**: editor aceita múltiplas imagens como objetos sobre a mesma área de impressão (adicionar, remover, mover, redimensionar, girar), com biblioteca de cenas salvas.
- **Editor 2D** com upload validado (PNG/JPG/WEBP até 10 MB), área de impressão, arraste, escala, rotação, centralizar/ajustar/girar, zoom, undo/redo, fundo do palco e salvamento de projeto.
- **Editor 3D** com modelo paramétrico por produto ou **GLB real** (quando o produto define `modelUrl`), órbita/zoom, iluminação por ambiente e arte aplicada por UV na malha principal do modelo.
- **Exportação** em PNG (1080, 2K e 4K), MP4 (duração e resolução configuráveis) e GLB, com controle de cota por plano.
- **Link 3D** publicado no servidor, com validade configurável (7/30/90 dias ou permanente), rota pública `/compartilhar/[token]` e cache local para uso offline.
- **Autenticação** por cookie de sessão httpOnly assinado (HMAC SHA-256) e senha com scrypt.
- **Recuperação de senha** com token de uso único e validade de 30 minutos em `/recuperar-senha` e `/redefinir-senha`.
- **Perfil** em `/conta`: edição de nome e troca de senha (exige a senha atual).
- **Projetos na nuvem**: ao salvar no editor com sessão ativa, o projeto é sincronizado com a API e pode ser reaberto em `/projetos`.
- **Área administrativa** em `/admin` com métricas, gestão de planos/papéis e **CRUD do catálogo** (categorias, mockups, áreas de impressão, ocultar/restaurar itens base), **limites de plano configuráveis** e **relatório de exportações**.
- **Catálogo efetivo** servido por `/api/catalog`: base data-driven + customizações do admin, usado pela biblioteca, dashboard, editor e links 3D.
- **API REST** para autenticação, projetos, exportações e administração.

## Rotas de API

| Método | Rota | Descrição |
| --- | --- | --- |
| POST | `/api/auth/register` | Cria conta e inicia sessão |
| POST | `/api/auth/login` | Autentica e grava cookie |
| POST | `/api/auth/logout` | Encerra a sessão |
| GET/PATCH | `/api/auth/me` | Usuário da sessão / atualiza nome, plano e senha |
| POST | `/api/auth/forgot` | Inicia recuperação de senha (resposta genérica) |
| POST | `/api/auth/reset` | Redefine a senha com token de uso único |
| GET/POST | `/api/projects` | Lista / cria projetos do usuário |
| GET/PATCH/DELETE | `/api/projects/:id` | Detalhe / atualiza / remove projeto |
| GET/POST | `/api/exports` | Histórico/cota / registra exportação |
| GET/POST | `/api/shares` | Lista / publica links 3D |
| GET/DELETE | `/api/shares/:token` | Payload público / remove link (dono ou admin) |
| GET/PATCH | `/api/admin/users` | Lista / altera plano e papel (admin) |
| GET | `/api/admin/stats` | Métricas agregadas (admin) |
| GET | `/api/catalog` | Catálogo efetivo (base + customizações) |
| GET | `/api/plans` | Limites vigentes por plano |
| GET/PATCH | `/api/admin/plans` | Relatório de uso / configura limites por plano (admin) |
| GET | `/api/admin/catalog` | Catálogo com origem dos itens e ocultos (admin) |
| POST | `/api/admin/mockups` | Cadastra mockup customizado (admin) |
| PATCH/DELETE | `/api/admin/mockups/:id` | Edita/restaura/oculta/remove mockup (admin) |
| POST | `/api/admin/categories` | Cria categoria (admin) |
| PATCH/DELETE | `/api/admin/categories/:id` | Renomeia/remove categoria customizada (admin) |

Respostas seguem `{ ok: true, data }` ou `{ ok: false, error }`. O middleware protege `/admin` e `/api/admin`; a checagem de papel ocorre na página e nas rotas.

## Estrutura

```
src/
  app/                 # páginas e route handlers
  components/          # dashboard, biblioteca, editor, 3D, admin, auth
  data/mockups.json    # catálogo data-driven
  lib/                 # catálogo, composição da arte, exportação, imagem, tipos
  server/              # persistência JSON, catálogo efetivo, auth, planos, validação
  store/               # Zustand (app, editor, shares)
prisma/schema.prisma   # modelo relacional planejado (ETAPA 13)
tests/e2e/             # bateria Playwright (ETAPA 15)
```

## Banco de dados (planejado)

O schema relacional completo está em `prisma/schema.prisma` e cobre `users`, `plans`, `subscriptions`, `categories`, `products`, `mockups`, `mockup_models`, `print_areas`, `projects`, `project_objects`, `scenes`, `favorites`, `usage_records`, `exports`, `shared_links` e `password_resets`, com relacionamentos, índices e chaves únicas.

O runtime atual usa o adaptador JSON (`.data/db.json`) com as mesmas entidades. A migração para PostgreSQL/Prisma consiste em:

```bash
npm install prisma @prisma/client
npx prisma generate
npx prisma migrate dev --name init   # usando DATABASE_URL do .env
```

O Prisma Client (v6) já está instalado/generado e a camada `src/server/store.ts` expõe `USE_PRISMA` com adaptadores Prisma (`readDbViaPrisma`/`writeDbViaPrisma`) mantendo o fallback JSON. A troca definitiva (execução da migração e gravações completas) acompanha na fase incremental do banco.

e substituir as funções de `src/server/store.ts` por consultas Prisma, mantendo as interfaces usadas pelas rotas.

## Planos

| Plano | Exportações/mês | Projetos |
| --- | --- | --- |
| Grátis | 3 | 5 |
| Profissional | 30 | 30 |
| Empresarial | 999 | 999 |

Os limites são aplicados no servidor (`src/server/plans.ts`) e podem ser ajustados em **Admin → Planos e uso**, com efeito imediato nas rotas de projetos e exportações. As cotas de exportação são mensais e zeradas automaticamente na virada do mês (`src/server/usage.ts`).

## Testes

```bash
npx playwright install chromium   # uma vez
npm run test:e2e
```

A bateria cobre navegação, biblioteca, upload e manipulação de arte, salvamento, exportação PNG 1080/4K, MP4 configurável, editor 3D, links 3D com validade, autenticação, recuperação/troca de senha, perfil, CRUD do catálogo no admin, limites de plano aplicados na cota, relatório de exportações, painel admin, projetos na nuvem e layout mobile.

## Limitações e próximos passos

- A persistência em JSON é adequada para desenvolvimento/demonstração; o schema Prisma/PostgreSQL já está definido e a troca fica restrita a `src/server/*`.
- O envio de e-mail ainda não está integrado: em desenvolvimento/teste a API devolve o token de recuperação; em produção, defina `AUTH_EXPOSE_RESET=0` e conecte um provedor transacional.
- Os links 3D são publicados no servidor e armazenados também em `localStorage` como cache; links antigos criados apenas no navegador continuam funcionando localmente.
- O catálogo administrativo permite criar/editar/ocultar mockups e criar/renomear/remover categorias; o upload de modelos GLB/glTF e de imagens de preview em object storage é o próximo incremento do admin.
- Modelos 3D reais de produto (`public/models/*.glb`) são assets **CC0** obtidos do [Grab3D](https://grab3d.com/models/): xícara (`tea-cup`) para os mockups de caneca e garrafa térmica (`thermos`) para os de garrafa. Os demais produtos usam geometria paramétrica. A arte é aplicada por UV na malha de maior volume, preservando bases, pires, tampas e alças.
- O editor mantém um espelho local (Zustand) e sincroniza com a API quando há sessão; conflitos offline ainda não têm resolução automática.
- Próximos passos sugeridos: upload de artefatos em object storage, provedor de e-mail e cobrança real dos planos.

