<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Descrição

Este projeto é um backend de blog construído com o framework [NestJS](https://github.com/nestjs/nest), utilizando TypeScript, Prisma e testes automatizados.

## Estrutura de pastas

- **`.vscode/`**: configurações específicas do VS Code para este projeto (por exemplo, formatação, extensões recomendadas e depuração).
- **`prisma/`**: configurações do ORM Prisma.
  - **`schema.prisma`**: definição do modelo de dados (tabelas, relações, enums, etc).
  - **`migrations/`**: histórico de migrações do banco de dados geradas pelo Prisma.
  - **`prisma.module.ts` / `prisma.service.ts`**: integração do Prisma com o NestJS, expondo o cliente do banco via injeção de dependência.
- **`src/`**: código-fonte principal da aplicação NestJS.
  - **`main.ts`**: ponto de entrada da aplicação.
  - **`app.module.ts`**: módulo raiz que agrega os demais módulos.
  - **`auth/`**: autenticação e autorização (login, registro, guardas JWT, decorators e estratégias).
  - **`users/`**: regras de negócio relacionadas a usuários (perfils público/privado, atualização de perfil etc.).
  - **`posts/`**: funcionalidades de posts do blog (CRUD, upload de imagem, agendamentos, DTOs e serviços).
  - **`comments/`**: criação, listagem e atualização de comentários dos posts, incluindo DTOs e interfaces de request.
  - **`likes/`**: lógica de curtidas em posts ou comentários.
  - **`search/`**: pesquisa de posts e outros recursos, com DTOs de request/response.
  - **`shared/`**: código compartilhado entre módulos (por exemplo, interfaces comuns como `request` ou `user-payload`).
  - **`common/`**: utilidades e funções auxiliares reutilizáveis (por exemplo, utilitários de hash e e-mail).
- **`test/`**: testes automatizados.
  - **`*.spec.ts`**: testes unitários e de integração dos módulos (por exemplo, `auth`, `comments`, `likes`, `search`).
  - **`auth.e2e-spec.ts`, `app.e2e-spec.ts`**: testes end-to-end da API.
  - **`jest.config.js`, `jest-e2e.json`**: configuração do Jest para testes unitários e e2e.
- **Arquivos de configuração na raiz**:
  - **`docker-compose.yml`**: definição dos serviços Docker usados no desenvolvimento (por exemplo, banco de dados).
  - **`.dockerignore`**: arquivos/pastas que são ignorados pelo Docker build.
  - **`.gitignore`**: arquivos/pastas ignorados pelo Git.
  - **`.prettierrc`**: regras de formatação de código (Prettier).
  - **`eslint.config.mjs`**: configuração do ESLint.
  - **`nest-cli.json`**: configuração da CLI do NestJS.
  - **`tsconfig.json` / `tsconfig.build.json`**: configuração do compilador TypeScript (desenvolvimento e build).
  - **`package.json` / `package-lock.json`**: dependências, scripts e metadados do projeto Node.js.
  - **`GUIA_POSTMAN.md`, `POSTS_SETUP.md`, `REVISÃO_AUTENTICAÇÃO.md`**: documentos auxiliares com guias e anotações sobre o projeto.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
