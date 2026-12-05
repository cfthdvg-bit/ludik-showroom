# Шоурум брендовой одежды

Сайт-визитка шоурума в Нижнем Новгороде, ул. Максима Горького, 76, 1 этаж. На сайте есть демонстрационный каталог с фильтрами, лукбук и Яндекс Карты с маршрутом до шоурума.

**Технологии** — HTML, CSS, JavaScript, GSAP и ScrollTrigger, Node.js, Express, Docker Compose и Render.

## Запуск

Требуется Node.js 22 или новее.

```bash
npm ci
npm start
```

Сайт будет доступен по адресу [localhost:3000](http://localhost:3000). Чтобы задать другой порт, укажите `PORT` в окружении или скопируйте `.env.example` в `.env` и отредактируйте его. Для запуска в контейнере используйте `docker compose up --build`.

```bash
npm run check
curl -fsS http://localhost:3000/api/health
curl -fsS http://localhost:3000/api/collection
```

`GET /api/health` возвращает `{"status":"ok"}`. Коллекция хранится в `data/collection.json`. Отдельная модель доступна по `GET /api/collection/:id`.

## Публикация через GitHub и Render

1. Создайте пустой репозиторий на GitHub. Добавьте и закоммитьте файлы проекта, подключите адрес репозитория как `origin` и отправьте ветку `main`.

   ```bash
   git add .
   git commit -m "Prepare showroom site for publication"
   git remote add origin https://github.com/YOUR-USERNAME/ludik-showroom.git
   git push -u origin main
   ```

   Если `origin` уже настроен, используйте существующий remote. Файлы `.env`, ключи и `node_modules/` исключены из Git.

2. В Render выберите **New → Blueprint** и подключите ветку `main`. Файл `render.yaml` задаёт Docker-сервис, план **Free** и проверку `/api/health`. При доступности Free примените Blueprint.
3. После запуска откройте выданный HTTPS-адрес. Проверьте главную страницу и `/api/health`. При включённом Auto-Deploy обновления публикуются после push в `main`. Для своего домена задайте `SITE_URL`.

[Документация Render о бесплатном тарифе](https://render.com/docs/free)

## Происхождение изображений

Иллюстрации для обложки, каталога и лукбука в `public/images/` созданы для проекта с помощью OpenAI ImageGen. [Условия использования изображений](https://openai.com/policies/terms-of-use/)
