# Calculadora de dois valores

Aplicação web estática para realizar operações entre exatamente dois valores e reutilizar o último resultado. A fundação é executada integralmente no navegador com HTML, CSS e módulos JavaScript nativos; não há backend, persistência, chamadas de rede ou configuração secreta.

## Requisitos

- Node.js 20 ou superior
- npm 10 ou superior

## Desenvolvimento

Instale as dependências bloqueadas pelo projeto:

```sh
npm install
```

Inicie o servidor local de desenvolvimento:

```sh
npm start
```

O endereço local é exibido pelo Vite no terminal.

## Validação

Execute toda a suíte automatizada determinística:

```sh
npm test
```

Também é possível executar as camadas separadamente:

```sh
npm run test:unit
npm run test:browser
```

Na primeira preparação do ambiente, instale o Chromium usado pelo Playwright com
`npx playwright install chromium`. Os testes de navegador iniciam o Vite localmente
e validam as viewports de 1280 × 800 e 320 × 568 pixels.

Gere a entrega estática em `dist/`:

```sh
npm run build
```

Execute todos os gates de release (suíte completa, build, smoke do diretório
`dist/` e varredura de segurança):

```sh
npm run validate
```

As verificações finais e o que cada gate comprova estão registradas em
[`docs/RELEASE_VALIDATION.md`](docs/RELEASE_VALIDATION.md).

Os testes unitários usam o test runner nativo do Node.js e um documento jsdom isolado;
os testes visuais usam Chromium headless contra o servidor local. Eles não dependem
de serviços externos nem de estado compartilhado.

## Estrutura

- `index.html`: documento semântico e raiz estável da aplicação.
- `src/main.js`: entrada ES module e bootstrap do navegador.
- `src/domain/calculatorDomain.js`: validação e operações matemáticas puras, sem dependência do DOM.
- `src/formatting/resultFormatter.js`: formatação canônica pura do resultado para exibição e reutilização.
- `src/controller/`: coordenação da interface, validações, último resultado volátil e reutilização.
- `src/view/`: apresentação local e responsiva.
- `tests/`: testes automatizados da fundação.

O conteúdo de `dist/` pode ser publicado por qualquer servidor de arquivos estáticos, mantendo a aplicação client-only.
