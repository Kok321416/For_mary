# OAuth для админки (настройка один раз разработчиком)

Без этого шага клиент не сможет войти в `/admin`.

## 1. GitHub OAuth App

1. GitHub → Settings → Developer settings → **OAuth Apps** → New OAuth App.
2. Application name: `For Mary CMS`
3. Homepage URL: `https://egorovamariyapsy.ru`
4. Authorization callback URL: `https://ВАШ_ВОРКЕР.workers.dev/callback`  
   (подставите после создания Worker)
5. Создайте приложение, скопируйте **Client ID** и **Client Secret**.

## 2. Cloudflare Worker

1. Зарегистрируйтесь на [cloudflare.com](https://dash.cloudflare.com) (бесплатно).
2. Workers & Pages → Create → Worker → вставьте код из `worker.js`.
3. Settings → Variables → добавьте секреты:
   - `GITHUB_CLIENT_ID`
   - `GITHUB_CLIENT_SECRET`
4. Задеплойте, скопируйте URL вида `https://xxx.workers.dev`.
5. Вернитесь в GitHub OAuth App и укажите callback: `https://xxx.workers.dev/callback`.

## 3. Прописать URL в админке

В файле `admin/config.yml` замените:

```yaml
base_url: https://REPLACE_WITH_OAUTH_WORKER.workers.dev
```

на ваш URL воркера.

## 4. Доступ клиенту

1. Репозиторий `Kok321416/For_mary` → Settings → Collaborators → Invite.
2. Клиент принимает приглашение (нужен аккаунт GitHub).
3. Права: **Write** (достаточно для правок контента).
