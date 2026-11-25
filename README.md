# Balanço Energético da Paraíba (BEPB)

> Painel interativo para consulta aos dados do Balanço Energético da Paraíba.

A aplicação organiza indicadores de oferta, transformação e consumo de energia em painéis e relatórios. A base consolidada é mantida em JSON; a interface filtra, agrega e apresenta os dados sem reconstruir o balanço energético.

## Funcionalidades

- Panorama e indicadores da matriz energética e elétrica.
- Visões de fontes primárias e secundárias, setores econômicos, autoprodução, geração distribuída e séries históricas.
- Relatório Síntese com comparação de anos selecionáveis.
- Área administrativa para publicar uma nova edição anual, ativar ou ocultar anos e excluir anos adicionados.
- Armazenamento compartilhado da base publicada e das sessões administrativas no Netlify.

## Tecnologias

- React, TypeScript e TanStack Start/Router.
- Vite, Nitro e Tailwind CSS.
- Netlify Functions e Netlify Blobs para a publicação configurada neste repositório.
- SheetJS (`xlsx`) para ler os arquivos enviados pelo administrador.

## Executar localmente

Requisitos: Node.js 22 ou superior e Bun para instalar a partir do lockfile versionado.

```sh
bun install
bun run dev
```

A aplicação fica disponível no endereço local informado pelo Vite (normalmente `http://localhost:5173`). Para usar os recursos administrativos localmente, configure `ADMIN_USERNAME` e `ADMIN_PASSWORD` no ambiente do terminal antes de iniciar o servidor. O projeto não contém uma senha padrão.

No PowerShell:

```powershell
$env:ADMIN_USERNAME = "balancoenergetico"
$env:ADMIN_PASSWORD = Read-Host "Senha administrativa"
bun run dev
```

O armazenamento em desenvolvimento é em memória. Bases publicadas localmente não são compartilhadas entre instâncias e são perdidas quando o processo reinicia.

## Scripts

| Comando           | Ação                                        |
| ----------------- | ------------------------------------------- |
| `bun run dev`     | Inicia o servidor de desenvolvimento.       |
| `bun run build`   | Gera a compilação de produção.              |
| `bun run preview` | Abre uma prévia da compilação local.        |
| `bun run lint`    | Executa o ESLint.                           |
| `bun run test`    | Executa os testes automatizados com Vitest. |

## Dados

- `src/data/bepb.json`: base BEPB embarcada e fallback de leitura da aplicação. É a fonte que os componentes e gráficos consultam.
- `src/data/Matriz Aberta PB 2024-25 V03.xlsx`: planilha de referência usada na extração da base inicial; não é necessária para a execução normal do painel.
- `src/lib/bepb.ts`: funções de leitura e consulta da matriz e das séries.
- `src/lib/import-bepb-workbook.ts`: leitura e validação de uma nova edição XLSX no navegador.

A planilha enviada pelo admin é convertida para a estrutura JSON usada pelo painel. O servidor valida o conjunto e guarda a base compartilhada; os gráficos apenas leem, filtram e somam os valores existentes. Veja [Arquitetura e fluxo de dados](docs/arquitetura.md) e [Publicação de uma nova Matriz Aberta](docs/publicacao-de-nova-matriz.md).

## Publicar no Netlify

O arquivo `netlify.toml` configura o comando `npm run build`, a pasta publicada `dist`, Node.js 22 e o preset `netlify` do Nitro.

1. Conecte o repositório ao Netlify.
2. Em **Project configuration → Environment variables**, defina `ADMIN_USERNAME` e `ADMIN_PASSWORD`. O escopo deve incluir **Functions** e os valores precisam existir no contexto **Production**.
3. Use `balancoenergetico` como usuário e uma senha administrativa secreta, definida apenas no painel do Netlify.
4. Faça um novo deploy depois de salvar ou alterar variáveis de ambiente.

O Netlify Blobs guarda a base atual e as sessões; o acesso é configurado no runtime das Functions. Não coloque senhas em `netlify.toml`, código, documentação, commits ou no navegador. Para instruções detalhadas, consulte [Publicação de uma nova Matriz Aberta](docs/publicacao-de-nova-matriz.md).

## Documentação

- [Arquitetura, rotas e modelo de dados](docs/arquitetura.md)
- [Publicação e administração da Matriz Aberta](docs/publicacao-de-nova-matriz.md)
- [Rotas TanStack](src/routes/README.md)
