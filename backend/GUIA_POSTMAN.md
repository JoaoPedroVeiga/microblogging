# 🚀 Guia de Uso do Postman - Endpoints de Posts

## 📋 Pré-requisitos

1. Servidor rodando: `npm run start:dev`
2. Postman instalado
3. Usuário criado e autenticado (para endpoints protegidos)

**Base URL da API:** `http://localhost:3000/api` (todas as rotas usam o prefixo `/api`)

---

## 🍪 Testar autenticação com **cookies** (recomendado)

A API define os tokens em **cookies** após login/register. O Postman guarda e reenvia esses cookies automaticamente.

### 1. Ativar envio de cookies no Postman

1. Abra **Settings** (ícone de engrenagem) no Postman.
2. Em **General**, confirme que **“Send no-cookie header”** está **desligado** (o Postman envia cookies por padrão).
3. Opcional: em **Cookies** você pode ver/gerir os cookies por domínio (`localhost`).

### 2. Login (receber os cookies)

| Campo | Valor |
|-------|--------|
| **Método** | `POST` |
| **URL** | `http://localhost:3000/api/auth/login` |
| **Body** | raw → JSON |

**Body (JSON):**
```json
{
  "email": "seu-email@example.com",
  "password": "SuaSenha@123"
}
```

1. Clique em **Send**.
2. Na resposta, abra a aba **Headers** e confira se existem headers **Set-Cookie** (ex.: `accessToken`, `refreshToken`).
3. O Postman guarda esses cookies para `localhost` e vai enviá-los nas próximas requisições.

### 3. Rotas protegidas (sem colar token)

Não é preciso preencher o header **Authorization**. Os cookies são enviados sozinhos.

**Ver perfil (GET /auth/me):**

| Campo | Valor |
|-------|--------|
| **Método** | `GET` |
| **URL** | `http://localhost:3000/api/auth/me` |
| **Headers** | Nenhum (deixe o Postman enviar os cookies) |

Clique em **Send**. Deve retornar os dados do utilizador.

### 4. Refresh (renovar tokens)

| Campo | Valor |
|-------|--------|
| **Método** | `POST` |
| **URL** | `http://localhost:3000/api/auth/refresh` |
| **Body** | Nenhum (o refresh token vai no cookie) |

Clique em **Send**. A resposta traz novos tokens e novos **Set-Cookie**; o Postman atualiza os cookies.

### 5. Logout (limpar cookies)

| Campo | Valor |
|-------|--------|
| **Método** | `POST` |
| **URL** | `http://localhost:3000/api/auth/logout` |

Clique em **Send**. O servidor limpa os cookies. Depois disso, **GET /auth/me** deve dar 401.

### Ordem sugerida para testar

1. **POST** `http://localhost:3000/api/auth/login` (com email/senha no body).
2. **GET** `http://localhost:3000/api/auth/me` (sem headers → deve dar 200).
3. **POST** `http://localhost:3000/api/auth/refresh` (sem body → deve dar 200).
4. **GET** `http://localhost:3000/api/auth/me` (ainda autenticado com os novos cookies).
5. **POST** `http://localhost:3000/api/auth/logout`.
6. **GET** `http://localhost:3000/api/auth/me` (sem cookies → deve dar 401).

### Ver os cookies no Postman

- **Cookies**: botão **Cookies** (por baixo do botão Send) → escolha o domínio `http://localhost:3000` e veja `accessToken` e `refreshToken` (se existirem).

---

## 🔐 Passo 1: Autenticação (Login) – com header Bearer (alternativa)

### 1.1 Criar Request de Login

1. Abra o Postman
2. Crie uma nova requisição: **POST**
3. URL: `http://localhost:3000/api/auth/login`
4. Vá para a aba **Body**
5. Selecione **raw** e **JSON**
6. Cole o seguinte JSON:

```json
{
  "email": "seu-email@example.com",
  "password": "SuaSenha@123"
}
```

7. Clique em **Send**

### 1.2 Salvar o Token

Na resposta, você receberá algo como:

```json
{
  "user": { ... },
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Copie o `accessToken`** - você vai precisar dele!

---

## 📝 Passo 2: Criar um Post

### 2.1 Configurar Request

1. Crie uma nova requisição: **POST**
2. URL: `http://localhost:3000/api/posts`
3. Vá para a aba **Headers**
4. Adicione um novo header:
   - **Key**: `Authorization`
   - **Value**: `Bearer SEU_ACCESS_TOKEN_AQUI`
   - (Substitua `SEU_ACCESS_TOKEN_AQUI` pelo token que você copiou)

### 2.2 Configurar Body

1. Vá para a aba **Body**
2. Selecione **raw** e **JSON**
3. Cole o seguinte JSON:

```json
{
  "title": "Meu primeiro post no blog",
  "content": "Este é o conteúdo do meu primeiro post. Aqui posso escrever tudo que quiser sobre o tema!",
  "published": true
}
```

**Exemplo completo com todos os campos:**

```json
{
  "title": "Meu primeiro post no blog",
  "content": "Este é o conteúdo do meu primeiro post. Aqui posso escrever tudo que quiser sobre o tema!",
  "image": "https://example.com/imagem.jpg",
  "published": true,
  "expiredAt": "2024-12-31T23:59:59Z"
}
```

### 2.3 Enviar Request

1. Clique em **Send**
2. Você deve receber uma resposta com o post criado:

```json
{
  "id": "clx1234567890",
  "title": "Meu primeiro post no blog",
  "content": "Este é o conteúdo...",
  "image": null,
  "published": true,
  "expiredAt": null,
  "authorId": "user-123",
  "createdAt": "2024-12-07T10:30:00.000Z",
  "updatedAt": "2024-12-07T10:30:00.000Z",
  "author": {
    "id": "user-123",
    "username": "seuusername",
    "name": "Seu Nome",
    "avatar": null
  },
  "_count": {
    "likes": 0,
    "comments": 0
  }
}
```

---

## 📸 Passo 3: Upload de Imagem

### 3.1 Configurar Request

1. Crie uma nova requisição: **POST**
2. URL: `http://localhost:3000/api/posts/upload`
3. Vá para a aba **Headers**
4. Adicione:
   - **Key**: `Authorization`
   - **Value**: `Bearer SEU_ACCESS_TOKEN_AQUI`

### 3.2 Configurar Body

1. Vá para a aba **Body**
2. Selecione **form-data**
3. Adicione uma nova chave:
   - **Key**: `file` (selecione **File** no dropdown ao lado)
   - **Value**: Clique em **Select Files** e escolha uma imagem

### 3.3 Enviar Request

1. Clique em **Send**
2. Você receberá a URL da imagem:

```json
{
  "url": "http://localhost:3000/uploads/1234567890-abc123.jpg"
}
```

3. Use essa URL no campo `image` ao criar um post!

---

## 📋 Passo 4: Listar Posts

### 4.1 Listagem Básica

1. Crie uma nova requisição: **GET**
2. URL: `http://localhost:3000/api/posts`
3. Clique em **Send**

### 4.2 Com Filtros e Paginação

1. Na aba **Params**, adicione os seguintes parâmetros:

| Key | Value | Descrição |
|-----|-------|-----------|
| `page` | `1` | Número da página |
| `limit` | `10` | Itens por página |
| `sort` | `popular` | Ordenação (popular ou recent) |
| `days` | `7` | Filtrar últimos X dias |

**URL final será:**
```
http://localhost:3000/api/posts?page=1&limit=10&sort=popular&days=7
```

### 4.3 Exemplos de URLs

```
# Posts populares dos últimos 7 dias
http://localhost:3000/api/posts?sort=popular&days=7&page=1&limit=10

# Posts recentes
http://localhost:3000/api/posts?sort=recent&page=1&limit=10

# Todos os posts (sem filtros)
http://localhost:3000/api/posts?page=1&limit=10
```

---

## 👁️ Passo 5: Visualizar um Post Específico

1. Crie uma nova requisição: **GET**
2. URL: `http://localhost:3000/api/posts/ID_DO_POST`
   - Substitua `ID_DO_POST` pelo ID que você recebeu ao criar o post
   - Exemplo: `http://localhost:3000/api/posts/clx1234567890`
3. Clique em **Send**

---

## ✏️ Passo 6: Atualizar um Post

### 6.1 Configurar Request

1. Crie uma nova requisição: **PATCH**
2. URL: `http://localhost:3000/api/posts/ID_DO_POST`
3. Vá para a aba **Headers**
4. Adicione:
   - **Key**: `Authorization`
   - **Value**: `Bearer SEU_ACCESS_TOKEN_AQUI`

### 6.2 Configurar Body

1. Vá para a aba **Body**
2. Selecione **raw** e **JSON**
3. Cole o JSON com os campos que deseja atualizar:

```json
{
  "title": "Título atualizado",
  "content": "Conteúdo atualizado do post..."
}
```

**Nota:** Você pode atualizar apenas os campos que desejar. Campos não enviados não serão alterados.

### 6.3 Enviar Request

1. Clique em **Send**
2. Você receberá o post atualizado

---

## 🗑️ Passo 7: Deletar um Post

1. Crie uma nova requisição: **DELETE**
2. URL: `http://localhost:3000/api/posts/ID_DO_POST`
3. Vá para a aba **Headers**
4. Adicione:
   - **Key**: `Authorization`
   - **Value**: `Bearer SEU_ACCESS_TOKEN_AQUI`
5. Clique em **Send**

**Resposta:**
```json
{
  "message": "Post deletado com sucesso"
}
```

---

## 💡 Dicas e Truques

### Salvar Token Automaticamente

1. Crie uma **Collection** no Postman
2. Crie um script de **Tests** no login para salvar o token automaticamente:

```javascript
if (pm.response.code === 200) {
    const response = pm.response.json();
    pm.environment.set("accessToken", response.accessToken);
}
```

3. Depois, use `{{accessToken}}` no header Authorization

### Criar Variáveis de Ambiente

1. Clique no ícone de engrenagem (⚙️) no canto superior direito
2. Crie um novo ambiente
3. Adicione variáveis:
   - `baseUrl`: `http://localhost:3000/api`
   - `accessToken`: (será preenchido pelo script acima)

4. Use `{{baseUrl}}/api/posts` nas URLs

### Collection Completa

Crie uma collection com todos os endpoints:

```
📁 Blog API
  📁 Auth
    🔵 POST Login
    🔵 POST Register
    🔵 POST Refresh Token
    🔵 GET Profile
  📁 Posts
    🔵 POST Create Post
    🔵 GET List Posts
    🔵 GET Get Post
    🟡 PATCH Update Post
    🔴 DELETE Delete Post
    🔵 POST Upload Image
```

---

## 🔍 Verificando Respostas

### Resposta de Sucesso (201 Created)
```json
{
  "id": "...",
  "title": "...",
  "content": "...",
  ...
}
```

### Resposta de Erro (400 Bad Request)
```json
{
  "statusCode": 400,
  "message": ["title deve ter no mínimo 3 caracteres"],
  "error": "Bad Request"
}
```

### Resposta de Não Autorizado (401)
```json
{
  "statusCode": 401,
  "message": "Authentication required",
  "error": "Unauthorized"
}
```

### Resposta de Sem Permissão (403)
```json
{
  "statusCode": 403,
  "message": "Você não tem permissão para atualizar este post",
  "error": "Forbidden"
}
```

---

## 🎯 Exemplo Completo: Criar Post com Imagem

1. **Upload da Imagem:**
   - POST `http://localhost:3000/api/posts/upload`
   - Headers: `Authorization: Bearer TOKEN`
   - Body: form-data → file: [sua-imagem.jpg]
   - Resposta: `{"url": "http://localhost:3000/uploads/..."}`

2. **Criar Post com a URL da Imagem:**
   - POST `http://localhost:3000/api/posts`
   - Headers: `Authorization: Bearer TOKEN`
   - Body (JSON):
   ```json
   {
     "title": "Post com imagem",
     "content": "Este post tem uma imagem!",
     "image": "http://localhost:3000/uploads/1234567890-abc123.jpg",
     "published": true
   }
   ```

---

## ✅ Checklist de Testes

- [ ] Login e obter token
- [ ] Criar post sem imagem
- [ ] Upload de imagem
- [ ] Criar post com imagem
- [ ] Listar posts (sem filtros)
- [ ] Listar posts (com filtros)
- [ ] Visualizar post específico
- [ ] Atualizar post (como autor)
- [ ] Tentar atualizar post de outro usuário (deve dar erro 403)
- [ ] Deletar post (como autor)
- [ ] Tentar deletar post de outro usuário (deve dar erro 403)

---

## 🆘 Troubleshooting

### Erro 401 (Unauthorized)
- Verifique se o token está correto
- Verifique se o token não expirou (faça login novamente)
- Verifique se o header está no formato: `Bearer TOKEN`

### Erro 400 (Bad Request)
- Verifique se o JSON está válido
- Verifique se todos os campos obrigatórios estão preenchidos
- Verifique as validações (título mínimo 3 caracteres, conteúdo mínimo 10 caracteres)

### Erro 404 (Not Found)
- Verifique se o ID do post está correto
- Verifique se o servidor está rodando
- Verifique se a URL está correta

### Imagem não aparece
- Verifique se a URL da imagem está acessível
- Verifique se a pasta `uploads/` existe
- Verifique se o servidor tem permissão de escrita

---

## 📚 Documentação Swagger

Para ver a documentação completa e testar diretamente no navegador:

1. Inicie o servidor: `npm run start:dev`
2. Acesse: `http://localhost:3000/api`
3. Use a interface Swagger para testar os endpoints!

