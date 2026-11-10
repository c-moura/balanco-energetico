# Publicação de uma nova Matriz Aberta

O administrador envia o `.xlsx` pelo botão **Editar**. O navegador valida as abas **Matriz Consolidada** de dois anos consecutivos e `mat_eletricidade_pb_expandida`, converte os dados para o formato usado pelo painel e envia a nova base ao servidor. O servidor valida novamente o JSON antes de substituir a base compartilhada. Os usuários consultam a base sem acesso ao fluxo de publicação.

## Configuração necessária em produção

O projeto usa o preset Cloudflare do Nitro. Para manter uma base compartilhada entre requisições e instâncias, configure uma namespace Cloudflare KV com o binding `BEPB_DATA` e defina estes secrets no ambiente de produção:

- `ADMIN_USERNAME`: `observatorio`
- `ADMIN_PASSWORD`: `P@ssw0rd`

Crie a namespace KV com `npx wrangler kv namespace create BEPB_DATA` e adicione o ID retornado ao arquivo de configuração do Worker:

```toml
[[kv_namespaces]]
binding = "BEPB_DATA"
id = "<ID retornado pelo Wrangler>"
```

Cadastre `ADMIN_USERNAME` e `ADMIN_PASSWORD` como secrets no ambiente de produção do Worker (por exemplo, com `npx wrangler secret put ADMIN_USERNAME` e `npx wrangler secret put ADMIN_PASSWORD`).

O cookie de sessão é HttpOnly, SameSite Strict e expira em oito horas. O servidor não habilita credenciais administrativas padrão em produção. Sem o binding KV, a aplicação segue exibindo a base embarcada, mas login e publicação retornam erro de configuração.

## Desenvolvimento local

Sem o binding KV, o servidor de desenvolvimento usa armazenamento em memória. Os dados atualizados ficam visíveis aos usuários ligados à mesma instância local e permanecem até o servidor ser reiniciado. Para desenvolvimento, o login padrão é `observatorio` / `P@ssw0rd`.

## Estrutura esperada do XLSX

- Duas abas chamadas `Matriz Consolidada AAAA`, com anos consecutivos e o ano mais recente imediatamente posterior ao último ano publicado.
- 21 colunas de energéticos e linhas da matriz consolidada no formato da planilha atual.
- Aba `mat_eletricidade_pb_expandida`, com anos na linha 2 e série incluindo o novo ano.
- Tamanho máximo do arquivo: 20 MB.

Uma publicação válida substitui os dados dos anos que já existem no arquivo, acrescenta o novo ano consolidado e atualiza a série elétrica histórica completa. A base antiga só é substituída depois que a conversão e as validações do servidor forem concluídas.
