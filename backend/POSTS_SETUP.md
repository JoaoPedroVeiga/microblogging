# Setup dos Endpoints de Posts

## 📦 Dependências Necessárias

Execute o seguinte comando para instalar as dependências necessárias:

```bash
npm install @nestjs/swagger @nestjs/schedule
```

## 📁 Estrutura Criada

```
src/posts/
├── dto/
│   ├── create-post.dto.ts
│   ├── update-post.dto.ts
│   ├── query-posts.dto.ts
│   └── upload-image.dto.ts
├── posts.service.ts
├── posts.controller.ts
├── upload.service.ts
├── posts-scheduler.service.ts
└── posts.module.ts
```

## 🚀 Funcionalidades Implementadas

### 1. CRUD de Posts

- ✅ **POST /posts** - Criar post (autenticado)
- ✅ **GET /posts** - Listagem pública com filtros
- ✅ **GET /posts/:id** - Visualizar post específico
- ✅ **PATCH /posts/:id** - Atualizar post (apenas autor ou ADMIN)
- ✅ **DELETE /posts/:id** - Deletar post (apenas autor ou ADMIN)

### 2. Filtros e Paginação

- ✅ Paginação: `?page=1&limit=10`
- ✅ Ordenação: `?sort=popular|recent`
- ✅ Filtro por tempo: `?days=7` (últimos X dias)
- ✅ Ordenação por likes (popular) ou data (recent)

### 3. Upload de Imagens

- ✅ **POST /posts/upload** - Upload de imagem (autenticado)
- ✅ Validação de tipo (jpg, jpeg, png, webp)
- ✅ Validação de tamanho (máximo 5MB)
- ✅ Processamento com Sharp (otimização)
- ✅ Retorna URL da imagem

### 4. Job para Posts Expirados

- ✅ Job automático que roda a cada hora
- ✅ Marca posts expirados como não publicados
- ✅ Usa `@nestjs/schedule` com cron

### 5. Documentação Swagger

- ✅ Swagger configurado em `/api`
- ✅ Documentação completa de todos os endpoints
- ✅ Autenticação JWT configurada no Swagger

## 🔧 Configuração

### Variáveis de Ambiente

Adicione ao seu `.env`:

```env
# Upload
UPLOAD_PATH=./uploads
BASE_URL=http://localhost:3000

# Em produção, use:
# BASE_URL=https://seu-dominio.com
```

### Pasta de Uploads

A pasta `uploads/` será criada automaticamente. Certifique-se de que o servidor tem permissão de escrita.

## 📝 Exemplos de Uso

### Criar Post

```bash
POST /posts
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Meu primeiro post",
  "content": "Este é o conteúdo do meu post...",
  "image": "https://example.com/image.jpg",
  "published": true,
  "expiredAt": "2024-12-31T23:59:59Z"
}
```

### Listar Posts

```bash
# Posts populares dos últimos 7 dias
GET /posts?sort=popular&days=7&page=1&limit=10

# Posts recentes
GET /posts?sort=recent&page=1&limit=10

# Todos os posts
GET /posts?page=1&limit=10
```

### Upload de Imagem

```bash
POST /posts/upload
Authorization: Bearer <token>
Content-Type: multipart/form-data

file: <arquivo de imagem>
```

Resposta:
```json
{
  "url": "http://localhost:3000/uploads/1234567890-abc123.jpg"
}
```

### Atualizar Post

```bash
PATCH /posts/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Título atualizado",
  "content": "Conteúdo atualizado..."
}
```

### Deletar Post

```bash
DELETE /posts/:id
Authorization: Bearer <token>
```

## 🔐 Permissões

- **Criar Post**: Qualquer usuário autenticado
- **Listar Posts**: Público (não precisa autenticação)
- **Visualizar Post**: Público
- **Atualizar Post**: Apenas autor ou ADMIN
- **Deletar Post**: Apenas autor ou ADMIN
- **Upload Imagem**: Qualquer usuário autenticado

## ⏰ Job de Posts Expirados

O job roda automaticamente a cada hora e marca posts expirados como não publicados.

Para executar manualmente (útil para testes):

```typescript
// Em um controller ou service
await this.postsSchedulerService.runManually();
```

## 📚 Documentação Swagger

Após iniciar o servidor, acesse:

```
http://localhost:3000/api
```

A documentação Swagger inclui:
- Todos os endpoints
- Schemas dos DTOs
- Exemplos de requisições/respostas
- Autenticação JWT integrada

## 🐛 Troubleshooting

### Erro ao fazer upload

- Verifique se a pasta `uploads/` existe e tem permissão de escrita
- Verifique o tamanho do arquivo (máximo 5MB)
- Verifique o tipo do arquivo (apenas imagens)

### Posts não aparecem na listagem

- Verifique se `published: true`
- Verifique se o post não está expirado (`expiredAt`)
- Verifique os filtros de data (`days`)

### Job não executa

- Verifique se `ScheduleModule.forRoot()` está no `AppModule`
- Verifique os logs do servidor

## ✅ Próximos Passos

1. Instalar dependências: `npm install @nestjs/swagger @nestjs/schedule`
2. Criar pasta `uploads/` (será criada automaticamente)
3. Configurar variáveis de ambiente
4. Testar endpoints via Swagger
5. Em produção, configurar S3 ou CDN para uploads

