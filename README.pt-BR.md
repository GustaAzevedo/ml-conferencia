# MLConf, as telas

Conferência de pacotes para uma operação de logística. Importe a lista esperada, leia cada caixa e veja a resposta do outro lado do galpão.

*[Read in English](README.md)*

![Gravação de uma conferência. Os códigos são lidos um depois do outro, e a tela fica vermelha quando um pacote não está na lista](docs/images/check-pt.gif)

**Para rodar o sistema inteiro com um comando, comece pelo [repositório da API](https://github.com/GustaAzevedo/MLConf-Back/blob/main/README.pt-BR.md).** Você só precisa do Docker.

## O que as telas fazem

- **Respondem em uma palavra.** Amarelo segue, preto já foi lido, vermelho separa. Ícone, palavra e som dizem a mesma coisa.
- **Não perdem leitura.** O leitor digita mais rápido do que a rede responde, então os códigos esperam na fila. O que falhar fica na lista para ser reenviado.
- **Avisam quando o campo perde o foco,** porque a próxima leitura iria para lugar nenhum.
- **Mostram o que ficou de fora da planilha** antes de começar.
- **Respeitam o papel de cada pessoa.** Operadores leem. Gerentes também importam, finalizam e cuidam da equipe. A API confere de novo.
- **Funcionam com teclado, leitor de tela e celular, no claro e no escuro.**

A organização do código e as decisões estão no [README em inglês](README.md#how-it-is-built).

## Testes

```bash
npm test -- --watch=false   # regras: leitura da planilha e fila de leituras
npm run e2e                 # seis fluxos completos no Chrome, com o sistema no ar
```

Para o segundo, suba o sistema pelo repositório da API e defina `MLCONF_MANAGER_PASSWORD` com o valor do arquivo `.env` de lá.

## Licença

[MIT](LICENSE)
