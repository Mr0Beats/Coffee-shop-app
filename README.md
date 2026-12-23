# Beats Coffee (coffee-shop-app)

Повноцінний Cloud-Native Full-Stack вебзастосунок (SPA) для автоматизації процесів замовлення кави та десертів. Проєкт еволюціонував від локального прототипу до масштабованої хмарної інфраструктури з автоматизованим CI/CD конвеєром.

## Ключові можливості (Features)
* **Клієнтська вітрина:** Адаптивний дизайн (Mobile-First), темна/світла тема (Dark Mode), кошик із підрахунком вартості.
* **Безшовне відстеження:** Клієнт бачить зміну статусу замовлення в реальному часі без необхідності реєстрації (через `localStorage`).
* **Рольова модель (RBAC):** Розділення прав доступу на рівні Backend та Frontend (`Admin` та `Employee`).
* **Smart Admin Panel:** Бариста може керувати статусами замовлень, а Адміністратор - додавати нові товари з можливістю завантаження зображень (Base64) безпосередньо з пристрою.
* **UI/UX:** Glassmorphism (ефект скла), неблокуючі Toast-повідомлення, Skeleton Loaders при завантаженні даних.

## Архітектура та Технологічний стек

Проєкт побудовано за принципом монорепозиторію з використанням **MERN стеку** та запаковано в **Docker**:
* **Frontend:** React.js, Vite, Tailwind CSS v4, Lucide React (роздається через **Nginx** як Reverse Proxy).
* **Backend:** Node.js, Express.js (з уніфікованим Error Handler та валідацією).
* **Database:** MongoDB, Mongoose ODM.
* **DevOps & Cloud:** Docker, Docker Compose, GitHub Actions (CI/CD), AWS EC2 (Ubuntu).

**Діаграма інфраструктури:**
```mermaid
graph LR
    Client[Browser / Mobile] -->|HTTP:80| Nginx[Nginx Proxy]
    Nginx -->|/api/*| API[Node.js Backend]
    Nginx -->|Static| React[React Frontend]
    API <-->|Mongoose| DB[(MongoDB)]
```

---

## Інструкція для розробників (Локальний запуск)

Для запуску проєкту на вашому комп'ютері має бути встановлений **Docker** та **Docker Compose**. Вам не потрібно встановлювати Node.js чи MongoDB!

### 1. Клонування та налаштування
```bash
git clone https://github.com/Mr0Beats/Coffee-shop-app.git
cd Coffee-shop-app
```
Створіть файл `.env` у корені проєкту для вашого Docker Hub логіну:
```env
DOCKER_USERNAME=ваш_логін
```

### 2. Запуск екосистеми
Збірка та запуск контейнерів у фоновому режимі:
```bash
docker-compose up -d --build
```
Відкрийте у браузері: [http://localhost](http://localhost)

### 3. Наповнення бази даних (Опціонально)
Щоб додати початкове меню, виконайте скрипт всередині працюючого бекенд-контейнера:
```bash
docker exec -it coffee_backend node seed.js
```
Для створення тестового адміністратора:
```bash
curl -X POST http://localhost/api/auth/register -H "Content-Type: application/json" -d "{\"username\":\"boss\", \"password\":\"123456\", \"role\":\"admin\"}"
```

---

## Документація API (Backend Endpoints)

Усі запити до API здійснюються за базовою адресою: `http://localhost:5000/api`

### Продукти (Меню)
* **`GET /products`** — Отримати весь список доступних товарів. *(Публічний)*
* **`POST /products`** — Додати новий товар (URL або Base64). *(Потребує JWT токен адміна)*
* **`DELETE /products/:id`** — Видалити товар. *(Потребує JWT токен адміна)*

### Замовлення (Orders)
* **`POST /orders`** — Створити нове замовлення. *(Публічний)*
  
  **Приклад тіла запиту (JSON):**
  ```json
  {
    "customerName": "Олександр",
    "phone": "+380501234567",
    "pickupTime": "14:30",
    "orderType": "З собою",
    "paymentMethod": "Картка (Apple/Google Pay)",
    "items": [
      { "productName": "Еспресо", "price": 40, "quantity": 2 }
    ]
  }
  ```

* **`GET /orders`** — Отримати всі замовлення. *(Потребує JWT)*
* **`GET /orders/:id`** — Отримати статус конкретного замовлення. *(Публічний)*
* **`PATCH /orders/:id/status`** — Змінити статус замовлення. *(Потребує JWT)*
  
  **Приклад тіла запиту (JSON):**
  ```json
  {
    "status": "Готується"
  }
  ```

### Авторизація (Auth)
* **`POST /auth/register`** — Реєстрація нового працівника (`role: employee` або `role: admin`).
* **`POST /auth/login`** — Вхід у систему. Повертає JWT токен та роль.

---

## Хмарне розгортання (CI/CD)
Проєкт має налаштований пайплайн у `.github/workflows/ci-cd.yml`. 
При кожному `push` у гілку `main`, GitHub Actions автоматично:
1. Збирає оптимізовані Docker-образи.
2. Публікує їх у Docker Hub.
3. Підключається по SSH до сервера **AWS EC2**.
4. Розгортає нову версію застосунку (Zero-downtime deployment).

## Скріншоти

**Сплеш-скрін та головна вітрина (Dark Mode):**
<img width="4024" height="2540" alt="13 60 233 245_ (1)" src="https://github.com/user-attachments/assets/11f866fe-be36-4b0b-977e-b0cf45109c30" />
<img width="4024" height="2540" alt="1" src="https://github.com/user-attachments/assets/deb8a094-3a55-499b-8f90-2558f9929902" />

**Оформлення замовлення та Відстеження:**
<img width="4024" height="2540" alt="2" src="https://github.com/user-attachments/assets/dc5a0160-92dc-4664-a103-2c5d113b9e61" />
<img width="4024" height="2540" alt="3" src="https://github.com/user-attachments/assets/8e340371-6fec-45f1-a97a-cc9d53e3d115" />

**Панель Баристи (Керування статусами):**
<img width="4024" height="2540" alt="4" src="https://github.com/user-attachments/assets/53e275de-61d1-4f78-a420-8f30d0485133" />
<img width="4024" height="2540" alt="6" src="https://github.com/user-attachments/assets/b1d0fa9a-f9ae-41f1-8925-89503c395ccd" />

**Панель Адміністратора (RBAC - Додавання товару):**
<img width="4024" height="2540" alt="5" src="https://github.com/user-attachments/assets/ba4d7ab9-8519-4440-acd0-88263a0d1853" />

---
*Розроблено в рамках технологічної практики.*
