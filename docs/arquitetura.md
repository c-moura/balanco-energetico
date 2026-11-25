# Arquitetura e fluxo de dados

Este documento descreve a aplicação BEPB, como os dados chegam aos painéis e como administrar uma edição anual.

## Visão geral

O projeto é uma aplicação full-stack em React, TypeScript e TanStack Start. TanStack Router cria as páginas a partir dos arquivos em `src/routes`; Vite faz o build e Nitro prepara o servidor para o Netlify.

```text
Matriz Aberta XLSX
       │ envio autenticado pelo admin
       ▼
import-bepb-workbook.ts ── valida e converte
       │ JSON no formato BEPB
       ▼
POST /api/bepb-data ── valida novamente
       │
       ▼
Netlify Blobs (base compartilhada)
       │ GET /api/bepb-data
       ▼
BepbDataProvider ── atualiza o estado da aplicação
       │
       ▼
rotas e componentes ── consultam, filtram e agregam valores
```

Os gráficos não reconstroem o balanço. A base é extraída do workbook, validada e armazenada; a camada de visualização lê os valores e aplica as agregações próprias de cada indicador.

## Estrutura do repositório

| Caminho                                      | Responsabilidade                                                                             |
| -------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `src/data/bepb.json`                         | Base JSON embarcada, versão inicial e fallback caso ainda não exista uma base compartilhada. |
| `src/data/Matriz Aberta PB 2024-25 V03.xlsx` | Workbook de referência da base embarcada; não é lido pelo painel em tempo de execução.       |
| `src/lib/bepb.ts`                            | Tipos e funções de consulta à matriz, anos, séries elétricas e indicadores derivados.        |
| `src/lib/import-bepb-workbook.ts`            | Leitura e validação das abas do XLSX no navegador; monta o JSON cumulativo enviado à API.    |
| `src/components/bepb/BepbDataProvider.tsx`   | Busca a base servida por `/api/bepb-data` e mantém o estado compartilhado entre componentes. |
| `src/components/bepb/LoginControl.tsx`       | Login administrativo, publicação de planilhas, seleção de anos e exclusão de ano adicionado. |
| `src/lib/server/bepb-storage.ts`             | Acesso ao armazenamento, variáveis administrativas e sessões.                                |
| `src/routes/api.auth.ts`                     | API para consultar sessão, autenticar e encerrar sessão.                                     |
| `src/routes/api.bepb-data.ts`                | API para consultar e administrar a base de dados.                                            |
| `src/routes/painel.*.tsx`                    | Páginas do painel e dos relatórios.                                                          |
| `netlify.toml`                               | Comando de build, diretório publicado e preset do Nitro no Netlify.                          |

## Navegação

| URL                            | Conteúdo                                                                       |
| ------------------------------ | ------------------------------------------------------------------------------ |
| `/`                            | Capa do Balanço Energético da Paraíba e indicadores do ano mais recente ativo. |
| `/painel`                      | Redireciona para `/painel/panorama`.                                           |
| `/painel/panorama`             | Panorama energético.                                                           |
| `/painel/fontes-primarias`     | Fontes primárias.                                                              |
| `/painel/fontes-secundarias`   | Fontes secundárias.                                                            |
| `/painel/setores`              | Consumo por setores da economia.                                               |
| `/painel/matriz-energetica`    | Matriz energética da Paraíba.                                                  |
| `/painel/matriz-eletrica`      | Matriz elétrica da Paraíba.                                                    |
| `/painel/capacidade-instalada` | Indicadores de capacidade e geração.                                           |
| `/painel/autoproducao`         | Autoprodução de eletricidade.                                                  |
| `/painel/series-historicas`    | Séries históricas.                                                             |
| `/painel/relatorio-final`      | Relatório final.                                                               |
| `/painel/relatorio-sintese`    | Comparativo de anos e indicadores.                                             |
| `/painel/geracao-distribuida`  | Geração distribuída.                                                           |
| `/painel/recursos-reservas`    | Recursos e reservas energéticas.                                               |
| `/painel/socioeconomia`        | Energia e socioeconomia.                                                       |

O link de Micro e Mini Geração Distribuída abre um relatório externo do Power BI.

## Modelo dos dados

O tipo principal está em `src/lib/bepb.ts`:

```ts
type BepbData = {
  matriz: Record<
    string,
    {
      cols: string[];
      rows: [string, number[]][];
    }
  >;
  eletrica: {
    years: number[];
    rows: [string, number[]][];
  };
  activeYears?: string[];
};
```

- `matriz`: matrizes consolidadas indexadas pelo ano. Cada linha contém um rótulo e os valores alinhados às colunas de energéticos.
- `eletrica`: série expandida em GWh; cada linha tem um rótulo e uma série alinhada à lista `years`.
- `activeYears`: anos consolidados que ficam disponíveis nos seletores. Se não estiver definido, a API escolhe os anos consolidados mais recentes, até cinco.

O JSON atualmente embarcado contém as matrizes de 2024 e 2025. Edições enviadas pelo admin ficam na base compartilhada do ambiente de produção, não são gravadas automaticamente em `src/data/bepb.json` nem no Git.

## Fluxo de leitura

1. `BepbDataProvider` inicia com a base embarcada importada em `src/lib/bepb.ts`.
2. O navegador solicita `GET /api/bepb-data`.
3. A API lê `bepb:dataset:v1` no armazenamento compartilhado; se a chave não existir, responde com o JSON embarcado.
4. A resposta inclui `activeYears`. Os componentes consultam a base por funções como `v`, `matrixRows`, `matrixCols` e `elAt`.

O carregamento da base é público para permitir a visualização. Operações que escrevem ou excluem dados exigem sessão de admin e validação de origem.

## Fluxo de atualização anual

1. O admin entra com as variáveis `ADMIN_USERNAME` e `ADMIN_PASSWORD` configuradas no servidor.
2. O navegador aceita um XLSX com até 20 MiB e processa o arquivo em `import-bepb-workbook.ts`.
3. O arquivo deve conter exatamente duas abas `Matriz Consolidada AAAA` (o ano mais recente já publicado e o próximo ano) e a aba `mat_eletricidade_pb_expandida`.
4. Cada matriz precisa ter exatamente 21 colunas de energéticos e 47 linhas, com os mesmos rótulos e ordem da base atual. A série elétrica precisa manter os anos já existentes e adicionar somente o novo ano.
5. O navegador converte o conteúdo para `BepbData` e envia `POST /api/bepb-data`.
6. A API valida a estrutura e a progressão dos anos antes de gravar a base completa. O JSON serializado tem limite de 5 MiB.
7. Após sucesso, a tela atualiza imediatamente e a base publicada fica disponível para todos os usuários.

A planilha fonte pode conter fórmulas, mas a importação lê os valores calculados disponíveis no arquivo; fórmulas não são executadas pelo servidor. O arquivo precisa estar salvo com os valores resultantes antes do envio.

## Administração dos anos

- O admin escolhe de dois a cinco anos ativos. A seleção atualiza todos os usuários.
- O Relatório Síntese abre com os dois anos ativos mais recentes; seus seletores permitem escolher outros anos ativos.
- Um ano adicionado pode ser ocultado sem apagar seus dados.
- A lixeira exclui permanentemente uma matriz adicionada e remove a coluna correspondente da série elétrica, se houver. A API protege os anos que fazem parte do JSON embarcado e mantém pelo menos dois anos cadastrados.
- Os anos cadastrados não se limitam a cinco; o limite de cinco se aplica aos anos ativos/visíveis simultaneamente.

## APIs

Todas as APIs são servidas pela aplicação TanStack Start.

| Método e URL            | Acesso  | Descrição                                                                |
| ----------------------- | ------- | ------------------------------------------------------------------------ |
| `GET /api/bepb-data`    | Público | Retorna a base compartilhada ou a base embarcada, junto dos anos ativos. |
| `POST /api/bepb-data`   | Admin   | Valida e publica a base cumulativa recebida em JSON.                     |
| `PATCH /api/bepb-data`  | Admin   | Atualiza a lista de dois a cinco anos ativos.                            |
| `DELETE /api/bepb-data` | Admin   | Recebe `{ "year": "AAAA" }` e exclui um ano adicionado.                  |
| `GET /api/auth`         | Público | Informa se o cookie atual corresponde a uma sessão administrativa.       |
| `POST /api/auth`        | Público | Valida usuário e senha e cria a sessão administrativa.                   |
| `DELETE /api/auth`      | Público | Encerra a sessão e expira o cookie.                                      |

A sessão usa um token aleatório guardado no armazenamento e um cookie `HttpOnly`, `SameSite=Strict`, com validade de oito horas. Em produção, não existe credencial padrão no código.

## Armazenamento e ambientes

### Netlify (configuração atual)

- Netlify Blobs, store `bepb-app-data`, guarda a base e as sessões entre deploys.
- O Netlify disponibiliza o contexto necessário às Functions. A aplicação reconhece as variáveis de runtime do Netlify, incluindo `SITE_ID`.
- Defina `ADMIN_USERNAME` e `ADMIN_PASSWORD` no Project configuration, com escopo Functions e valor para Production.
- Após alterar uma variável, faça um novo deploy para aplicá-la às Functions.
- A configuração de build no `netlify.toml` não deve conter senhas.

### Desenvolvimento local

Sem binding de KV ou ambiente Netlify, o servidor usa mapas em memória para sessões e dados alterados. Os valores duram somente enquanto o processo estiver ativo; isso serve para desenvolvimento e não equivale a publicação compartilhada.

Configure as credenciais no ambiente do terminal antes de iniciar `bun run dev`. O código e a documentação não devem conter o valor de `ADMIN_PASSWORD`.

### Cloudflare KV (alternativa)

O adaptador de armazenamento também reconhece o binding `BEPB_DATA` do Cloudflare KV. O deployment padrão deste repositório, porém, é Netlify; mudar o provedor requer configurar o preset e os bindings correspondentes.

## Manutenção

- Preserve a estrutura e a ordem das 47 linhas e 21 colunas entre edições anuais.
- Atualize a base JSON embarcada somente quando a edição versionada precisar mudar; uploads do admin são atualizações runtime no armazenamento compartilhado.
- Não coloque credenciais, tokens ou segredos em arquivos versionados ou no bundle enviado ao navegador.
- `src/routes/README.md` contém convenções de rotas do TanStack Router.
- Scripts disponíveis estão no `package.json`: `dev`, `build`, `preview`, `lint`, `test`, `test:watch` e `format`.
