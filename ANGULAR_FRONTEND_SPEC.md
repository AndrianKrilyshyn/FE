# Специфікація Фронтенду (Angular)

## 0. Бізнес-логіка та Роль Фронтенду
Платформа онлайн-прокторингу має єдиний клієнтський додаток (SPA), написаний на Angular. Він обслуговує дві ключові категорії користувачів, надаючи їм принципово різний інтерфейс та функціонал.

> **Важливо:** Платформа є загальним інструментом оцінювання, не прив'язаним до конкретних освітніх установ. Відповідно, термінологія не містить академічних понять типу "student", "teacher", "class".

Фронтенд — це **найкритичніша інфраструктурна ланка запису відео**. Жоден інший сервіс не має доступу до камери користувача, тому стабільність клієнтського застосунку має бути абсолютною.

### Розподіл ролей

#### 🛡️ Examiner (Екзаменатор)
* **Модуль шаблонів (Templates):** Список шаблонів, які створив цей екзаменатор, із кнопкою "Create new template". Клік на запис відкриває конструктор тестів (реактивні форми Angular), де можна додавати різні типи питань. Результат роботи конструктора формується у великий JSON і відправляється на бекенд як Шаблон (`test_template`).
* **Модуль тестів (My Tests):** Показує активні (заплановані / запущені) тести. Кожна картка відображає назву тесту, код доступу (access code) або пряме посилання, кількість спроб. Через контекстне меню (⋯) можна: Редагувати, Закрити (припинити прийом спроб), Видалити, Переглянути спроби. Кнопка "Create new test" дозволяє зв'язати шаблон із запланованим тестом.
* **Модуль звітів (Reports):** Показує **всі** спроби по всіх тестах цього екзаменатора. Фільтрація по тесту через query-параметр `testId`. Клік по рядку відкриває деталі спроби: метадані кандидата, Trust Score, відповіді з індикаторами правильності, відеокліпи з S3. Кнопка Details доступна лише для спроб зі статусом `COMPLETED`.

#### 📋 Candidate (Кандидат)
* **Вхід через код/посилання:** Кандидат отримує унікальне посилання або код доступу. На лендинг-сторінці вводить email та ім'я (реєстрація не потрібна). Після цього переходить до перевірки обладнання і тесту.
* **Невидимий прокторинг:** Поки кандидат клікає на відповіді, глибоко в фоні працюють сервіси Angular, які записують відеопотік, нарізають його і відправляють у хмару. Процес має бути оптимізованим і не впливати на плавність роботи інтерфейсу.

> **Архітектурне рішення:** Email-based вхід для кандидатів замість повної реєстрації. Це знижує поріг входу — не потрібно створювати акаунт заради одноразового тесту. Водночас email дозволяє асоціювати результати з кандидатом, і в майбутньому — показувати історію пройдених тестів за цим email.

---

## 1. Архітектура та Основні Модулі

Додаток розділений на ліниво завантажувані (Lazy Loaded) модулі, щоб кандидатам не вантажився важкий конструктор тестів, а екзаменаторам — механізми запису відео.

1. **AuthModule**: Авторизація екзаменаторів (login/register — лише для ролі `EXAMINER`). Маршрути: `/auth/login`, `/auth/register`.
2. **CandidateModule** (публічний, без повної авторизації):
   * `TestEntryComponent` (Лендинг: ввести email + ім'я → equipment check → тест). Access code береться з URL-параметру.
   * `EquipmentCheckComponent` (Перевірка камери та **мікрофону** перед стартом).
   * `TestRunnerComponent` (Виведення питань, таймер, запис відео).
3. **ExaminerModule** (захищений, потрібен JWT з `role=EXAMINER`):
   * `TemplateListComponent` (Список шаблонів + перехід до конструктора).
   * `TemplateEditorComponent` (Створення/редагування шаблону через Angular Reactive Forms).
   * `TestsListComponent` (Список активних тестів: access code, кількість спроб, ⋯ меню).
   * `ReportsComponent` (Всі спроби по всіх тестах, з деталями).
   * `ExaminerLayoutComponent` (Shell-компонент з навігацією).
4. **CoreModule (Proctoring)**:
   * `MediaCaptureService` — сервіс для роботи з веб-камерою та мікрофоном.
   * `UploaderService` — сервіс для відправки чанків відео в хмару.
   * `RetryQueueService` — персистентна черга невдалих завантажень (IndexedDB).
   * `UploadStateService` — реактивний стан поточного процесу завантаження (pending / uploaded / failed / inFlight).
   * `TestStateService` — стан поточного тесту кандидата (питання, відповіді, таймер, localStorage).
   * `CandidateSessionService` — сесія кандидата між компонентами (sessionStorage).
   * `AuthService` — JWT-автентифікація для екзаменаторів.

### 1.1 Захист роутів (Guards)

* `AuthGuard` — блокує доступ до ExaminerModule без дійсного JWT-токену.
* `RoleGuard` — перевіряє роль `EXAMINER` з JWT. Дозволяє доступ лише до ExaminerModule.
* **CandidateModule не потребує AuthGuard** — вхід через access code + email, без JWT.

### 1.2 Маршрутизація (Routes)

```
/                              → редирект на /auth/login
/auth/login                    → логін (лише для екзаменаторів)
/auth/register                 → реєстрація (лише для екзаменаторів)
/test/:accessCode              → публічна лендинг-сторінка кандидата (TestEntryComponent)
/test/:accessCode/check        → перевірка обладнання (EquipmentCheckComponent)
/test/:accessCode/run          → проходження тесту (TestRunnerComponent)
/examiner                      → редирект на /examiner/tests
/examiner/templates            → список шаблонів (TemplateListComponent)
/examiner/templates/:id/edit   → редактор шаблону (TemplateEditorComponent)
/examiner/tests                → список тестів (default) (TestsListComponent)
/examiner/reports              → звітність (ReportsComponent)
**                             → редирект на /auth/login
```

---

## 2. Найскладніший механізм: Прокторинг (Запис та Відправка Відео)

Це серце клієнтського застосунку. Воно має працювати без збоїв навіть при поганому інтернеті.

### 2.1 Як це працює технічно (Флоу відео)
1. **Ініціалізація камери:** Під час входу в `EquipmentCheckComponent` викликається `navigator.mediaDevices.getUserMedia({ video: true, audio: true })`.
   > **Увага:** Аудіо **записується** (audio: true в MediaCaptureService). Кодеки перебираються у порядку пріоритету: `vp9+opus → vp8+opus → opus → webm`.
2. **Підготовка ключів:** Angular робить запит на Java-бекенд: *"Дай мені N безпечних посилань (Presigned URLs) на завантаження відео в AWS"*. Зберігає ці лінки у внутрішню чергу (масив у пам'яті). Розмір батчу — `50` (налаштовується через `environment.presignedUrlBatchSize`). Поріг поповнення — `5` (при залишку ≤5 URL автоматично запитуються наступні).
3. **Запис (MediaRecorder API):** В Angular створюється екземпляр `MediaRecorder`. Метод старту викликається з параметром часу `mediaRecorder.start(30000)` (**30 секунд**, налаштовується через `environment.chunkDurationMs`). Це означає, що кожні 30 секунд браузер автоматично віддає подію `ondataavailable` із записаним відео-фрагментом (Blob).
   > **Чому 30 секунд, а не 5 хвилин:** Менший chunk = менший об'єм даних у пам'яті браузера, менший ризик втрати даних при краші вкладки або перебоях мережі.
4. **Завантаження напряму в хмару (Direct-to-Cloud):**
   * Як тільки Angular отримує готовий Blob відео, він дістає перший лінк зі своєї черги Presigned URL.
   * Робить стандартний HTTP `PUT` запит і кладе Blob прямо на сервери Amazon S3 (`Content-Type: video/webm`).
   * Якщо лінки в черзі закінчуються — Angular асинхронно просить у Java-бекенда ще 50 штук.

### 2.2 Стратегія відмовостійкості (Retry Queue)

Якщо `PUT` запит падає через проблеми з мережею, Angular перехоплює помилку і застосовує наступну стратегію:

* **Persistent Retry Queue через IndexedDB** (бібліотека `idb`): невдалий Blob зберігається в IndexedDB (`proctoring-retry-queue`), щоб пережити перезавантаження вкладки.
* **Exponential backoff в UploaderService:** Для нових завантажень — до **3** повторних спроб із затримкою `2000ms × 2^(n-1)`, максимум `64_000ms`. Для retry-черги — до **5** спроб за тією ж формулою.
* При відновленні мережі (подія `online`) сервіс автоматично відновлює чергу і відправляє збережені фрагменти.

### 2.3 Поведінка при перезавантаженні сторінки (F5)

1. `CandidateSessionService` зчитує сесію кандидата з `sessionStorage` (accessCode, email, name, testId, attemptId, contentSchema).
2. `TestStateService` зчитує стан тесту з `localStorage` (поточне питання, вибрані відповіді, **час, що залишився з корекцією на час офлайн**).
3. Якщо час вийшов поки сторінка була закрита — стан очищається, відновлення не відбувається.
4. `EquipmentCheckComponent` повторно запитує дозвіл камери і **перезапускає** `MediaRecorder`.
5. `UploaderService` при ініціалізації (метод `init()`) автоматично дістає залишки з IndexedDB Retry Queue і відновлює їх відправку.

---

## 3. Комунікація з Java-Бекендом (REST)

Angular використовує `HttpClient` для обміну даними з бекендом. **Жоден відеофайл на бекенд не відправляється!** JWT-токен автоматично додається до кожного запиту екзаменатора через `JwtInterceptor`.

### Основні виклики (по компонентах/сервісах):

* **`AuthService`**
  * Логін: `POST /api/auth/login` → `{ token }`
  * Реєстрація (лише EXAMINER): `POST /api/auth/register` → `{ token }`

* **`TemplateListComponent`**
  * Список шаблонів: `GET /api/tests/templates`

* **`TemplateEditorComponent`**
  * Отримати один шаблон: `GET /api/tests/templates/{id}`
  * Створити шаблон: `POST /api/tests/templates`
  * Оновити шаблон: `PUT /api/tests/templates/{id}`

* **`TestsListComponent`**
  * Список тестів екзаменатора: `GET /api/tests`
  * Список шаблонів (для форми створення тесту): `GET /api/tests/templates`
  * Створити тест (зв'язати шаблон): `POST /api/tests`
  * Змінити статус тесту (ACTIVE/CLOSED): `PATCH /api/tests/{id}`
  * Видалити тест: `DELETE /api/tests/{id}`

* **`TestEntryComponent`** (публічний, без JWT)
  * Отримати тест за access code: `GET /api/tests/by-code/{accessCode}`
  * Почати спробу: `POST /api/attempts/start` (body: `{ accessCode, candidateEmail, candidateName }`)
    Відповідь: `{ attemptId, testId, testTitle, durationMinutes, contentSchema }`

* **`TestRunnerComponent`** (публічний, без JWT)
  * Отримати деталі тесту (для відновлення після F5): `GET /api/tests/{testId}`
  * Завершити спробу: `POST /api/attempts/{attemptId}/finish` (body: `{ answersJson: "..." }`)

* **`UploaderService`** (публічний, без JWT)
  * Отримати Presigned URLs: `GET /api/attempts/{attemptId}/video-upload-urls?count={N}`

* **`ReportsComponent`** (потребує JWT EXAMINER)
  * Список усіх спроб екзаменатора: `GET /api/reports/attempts`
  * Список спроб конкретного тесту: `GET /api/reports/tests/{testId}`
  * Деталі спроби (Trust Score + відповіді + звіт): `GET /api/reports/attempt/{attemptId}/detail`

---

## 4. Стейт-менеджмент (Управління станом)

Оскільки під час проходження тесту стан кандидата постійно змінюється (таймер зменшується, питання перемикаються, відео вантажиться на фоні), використовуються **Signals** (`signal`, `computed`) для локального стану компонентів, і **RxJS** для асинхронних потоків (retry-логіка, MediaRecorder events, network events).

* **`TestStateService`:** Пам'ятає поточне питання, вибрані відповіді та час до кінця. Персистується в `localStorage` для відновлення після F5. При відновленні коректує залишок часу з урахуванням часу, проведеного офлайн.

* **`CandidateSessionService`:** Зберігає дані сесії кандидата (email, name, testId, attemptId, contentSchema, accessCode) у `sessionStorage`. Використовується для передачі даних між `TestEntry → EquipmentCheck → TestRunner`.

* **`UploadStateService`:** Реактивний стан завантаження. Тримає лічильники: `pendingCount` (нові чанки), `uploadedCount` (успішно завантажені), `failedCount` (в retry-черзі), `inFlightCount` (активні HTTP-запити). Computed `isAllComplete` = true коли всі три лічильники = 0.

* **Завершення тесту:** Коли кандидат натискає "Завершити тест", `TestRunnerComponent` спершу зупиняє `MediaRecorder` (який генерує фінальний чанк), потім викликає `UploaderService.waitForAllUploads()` (пулінг кожні 500ms до `isAllComplete`), і лише потім відсилає `POST /api/attempts/{attemptId}/finish`.

---

## 5. Технологічний стек

| Категорія | Технологія |
|-----------|-----------|
| Framework | Angular 21.2 |
| UI-компоненти | PrimeNG 21 (`primeng`, `@primeng/themes`, `@primeuix/themes`) |
| Стейт | Angular Signals (`signal`, `computed`) |
| Асинхронність | RxJS 7.8 |
| IndexedDB | `idb` 8.x |
| Стилі | Vanilla CSS (custom properties) + Tailwind CSS 4 (dev) |
| Мова | TypeScript 5.9 |
| Тестування | Vitest (`ng test`) |