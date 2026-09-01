# Validação de release

O gate canônico é executado a partir de uma instalação reproduzível:

```sh
npm ci
npm run validate
```

`npm run validate` executa, nesta ordem:

1. testes unitários e de integração jsdom, cobrindo cálculo, formatação, validação, permanência do último sucesso e reutilização;
2. testes Playwright em Chromium, cobrindo layout, contraste, labels, regiões anunciáveis, teclado, estado `disabled`, desempenho local e limites funcionais;
3. build Vite de produção em `dist/`;
4. smoke test em Chromium contra a prévia exclusivamente estática de `dist/`, executando o bundle e verificando assets locais, cálculo, retenção do último sucesso após erro, reutilização, descarte no reload, rodapé exato e ausência de funcionalidades fora do escopo;
5. varredura dos arquivos de runtime por APIs de rede, cookies, Web Storage e IndexedDB, além dos arquivos versionados por padrões de credenciais, tokens, chaves privadas e senhas reais.

Nenhum gate requer backend, credencial, serviço externo ou estado de uma execução anterior. A varredura pode ser executada isoladamente com `npm run scan:security`, e o smoke do build com `npm run test:static` após `npm run build`.

## Resultado verificado

Em 24 de agosto de 2026, após `npm ci`, o comando `npm run validate` foi aprovado
integralmente: 27 testes Node.js, 7 testes Chromium, build de 7 módulos, página e
2 assets no smoke estático, 6 arquivos de runtime sem rede/persistência e todos os
arquivos candidatos à versão sem padrões de segredos. O smoke executou o fluxo crítico diretamente no bundle de produção servido de `dist/`. A instalação informou zero
vulnerabilidades conhecidas pelo audit do npm.
