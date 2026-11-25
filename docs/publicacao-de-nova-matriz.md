# Publicação de uma nova Matriz Aberta

O administrador usa o botão **Editar** para gerenciar os anos visíveis e enviar uma nova Matriz Aberta. De dois a cinco anos podem ficar ativos no seletor público; pelo menos dois devem permanecer ativos para os gráficos comparativos. Essa configuração é guardada junto da base compartilhada. Ao publicar um novo XLSX válido, o ano mais recente é ativado automaticamente e, se necessário, o ano ativo mais antigo é desativado para manter o limite de cinco.

Anos adicionados também podem ser ocultados sem apagar a base. Para remover definitivamente um ano adicionado, use o ícone de lixeira e confirme a operação. A API exclui a matriz daquele ano e remove a coluna equivalente da série elétrica, quando presente. Os anos da base embarcada original não podem ser excluídos, e a aplicação exige que restem pelo menos dois anos cadastrados. O limite de cinco se aplica aos anos visíveis, não ao total de anos guardados.

O navegador valida as abas **Matriz Consolidada** de dois anos consecutivos e `mat_eletricidade_pb_expandida`, converte os dados para o formato usado pelo painel e envia a nova base ao servidor. O arquivo XLSX pode ter até 20 MiB; o JSON serializado enviado à API deve ficar abaixo de 5 MiB. O servidor valida novamente o JSON antes de substituir a base compartilhada. Os usuários consultam a base sem acesso ao fluxo de publicação.

## Netlify

O arquivo `netlify.toml` configura o build com o preset Netlify do Nitro, Node.js 22 e publicação dos arquivos em `dist`. A aplicação usa Netlify Blobs para guardar a base e as sessões administrativas entre chamadas das Functions; o armazenamento é site-wide e não precisa de provisionamento manual.

No painel do Netlify, configure as variáveis de ambiente `ADMIN_USERNAME` e `ADMIN_PASSWORD` com escopo disponível para Functions. Use `balancoenergetico` como usuário e cadastre a senha administrativa como segredo. As variáveis definidas no `netlify.toml` são apenas de build e não substituem esses secrets de runtime.

## Cloudflare

Para usar Cloudflare em vez de Netlify, configure uma namespace Cloudflare KV com o binding `BEPB_DATA` e defina estes secrets no ambiente de produção:

- `ADMIN_USERNAME`: `balancoenergetico`
- `ADMIN_PASSWORD`: cadastre uma senha forte como secret no ambiente de produção.

Crie a namespace KV com `npx wrangler kv namespace create BEPB_DATA` e adicione o ID retornado ao arquivo de configuração do Worker:

```toml
[[kv_namespaces]]
binding = "BEPB_DATA"
id = "<ID retornado pelo Wrangler>"
```

Cadastre `ADMIN_USERNAME` e `ADMIN_PASSWORD` como secrets no ambiente de produção do Worker (por exemplo, com `npx wrangler secret put ADMIN_USERNAME` e `npx wrangler secret put ADMIN_PASSWORD`). Nunca inclua o valor da senha em arquivos de configuração versionados.

O cookie de sessão é HttpOnly, SameSite Strict e expira em oito horas. O servidor não habilita credenciais administrativas padrão em produção. Sem o armazenamento compartilhado, a aplicação segue exibindo a base embarcada, mas login e publicação retornam erro de configuração.

## Desenvolvimento local

Sem o binding KV, o servidor de desenvolvimento usa armazenamento em memória. Os dados atualizados ficam visíveis aos usuários ligados à mesma instância local e permanecem até o servidor ser reiniciado. Configure `ADMIN_USERNAME` e `ADMIN_PASSWORD` no ambiente do terminal antes de iniciar o servidor; não há credenciais padrão no código.

## Estrutura esperada do XLSX

- Exatamente duas abas `Matriz Consolidada AAAA`: o último ano publicado e o ano seguinte.
- 21 colunas de energéticos e exatamente as mesmas 47 linhas, na mesma ordem da matriz já publicada.
- Aba `mat_eletricidade_pb_expandida`, com o histórico elétrico completo já publicado e somente o novo ano acrescentado.
- Tamanho máximo do arquivo: 20 MiB.
- O JSON convertido enviado à API deve ter até 5 MiB.

Uma publicação válida substitui os dados dos anos que já existem no arquivo, acrescenta o novo ano consolidado e atualiza a série elétrica histórica completa. A base antiga só é substituída depois que a conversão e as validações do servidor forem concluídas.

Para a visão geral do sistema, modelo de dados, rotas e armazenamento, consulte [Arquitetura e fluxo de dados](arquitetura.md).
