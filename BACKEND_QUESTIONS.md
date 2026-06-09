# Питання до бекенду для UX-рефакторингу фронтенду

> Контекст: Фронтенд вже реалізований на базі Candidate/Examiner з code-based входом для кандидатів (без реєстрації). Нижче — статус кожного питання за поточним станом коду.

---

## 1. Термінологія (Roles)

~~Ми перейменовуємо ролі: `STUDENT` → `CANDIDATE`, `TEACHER` → `EXAMINER`~~

**✅ Вирішено.** Фронтенд використовує виключно ролі `EXAMINER` (у JWT-claims і RegisterRequest) та Candidate (безaтентифікаційний флоу). Жодних посилань на `STUDENT`/`TEACHER` у коді немає.

---

## 2. Access Code для тестів

**✅ Вирішено.** Фронтенд використовує `GET /api/tests/by-code/{accessCode}` у `TestEntryComponent`. Код береться з URL-параметра `:accessCode` маршруту `/test/:accessCode`. Поле `accessCode` передається і в `POST /api/attempts/start`.

---

## 3. Старт спроби без JWT (Candidate flow)

**✅ Вирішено.** `TestEntryComponent` надсилає `POST /api/attempts/start` з body:
```json
{ "accessCode": "...", "candidateEmail": "...", "candidateName": "..." }
```
без JWT-заголовку (кандидати не мають токену). Очікувана відповідь:
```json
{ "attemptId": "...", "testId": "...", "testTitle": "...", "durationMinutes": ..., "contentSchema": {...} }
```
Це відображено в `CandidateStartRequest` / `CandidateStartResponse` у `api-responses.model.ts`.

---

## 4. Presigned URLs без JWT

**✅ Вирішено.** `UploaderService` викликає:
```
GET /api/attempts/{attemptId}/video-upload-urls?count=50
```
без JWT (кандидати — неавторизовані). Авторизація відбувається неявно через UUID `attemptId`.

---

## 5. Оновлення тесту (Update)

**✅ Вирішено.** `TestsListComponent` використовує:
```
PATCH /api/tests/{id}   body: { status: "ACTIVE" | "CLOSED" }
```
для зміни статусу тесту (toggle ACTIVE/CLOSED).

---

## 6. Видалення тесту

**✅ Вирішено.** `TestsListComponent` використовує:
```
DELETE /api/tests/{id}
```
Поведінка при наявних спробах — визначається бекендом.

---

## 7. Оновлення шаблону

**✅ Вирішено.** `TemplateEditorComponent` використовує обидва ендпойнти:
```
GET /api/tests/templates/{id}      — завантажити для редагування
PUT /api/tests/templates/{id}      — зберегти зміни
POST /api/tests/templates          — створити новий
```

---

## 8. Звітність — всі спроби екзаменатора

**✅ Вирішено.** `ReportsComponent` використовує два ендпойнти:
```
GET /api/reports/attempts              — всі спроби по всіх тестах examiner'а
GET /api/reports/tests/{testId}        — спроби конкретного тесту (фільтр через query ?testId=...)
```
Перемикання між ними відбувається автоматично залежно від наявності `filteredTestId` (query-параметр).

---

## 9. Деталі спроби (Report Detail)

**✅ Вирішено.** `ReportsComponent` при кліку "Details" викликає:
```
GET /api/reports/attempt/{attemptId}/detail
```
Відповідь (`AttemptDetail`):
```json
{
  "attemptId": "...",
  "candidateEmail": "...",
  "candidateName": "...",
  "testTitle": "...",
  "status": "COMPLETED",
  "startedAt": "...",
  "finishedAt": "...",
  "answersJson": "{...}",
  "contentSchema": { "questions": [...] },
  "report": {
    "id": "...",
    "attemptId": "...",
    "trustScore": 73,
    "totalViolations": 5,
    "recordingDurationSec": 1694,
    "events": [
      {
        "startTimeSec": 121,
        "endTimeSec": 122,
        "severity": "HIGH",
        "confidence": 0.81,
        "thumbnailUrl": "https://...presigned...",
        "clipUrl":      "https://...presigned...",
        "violations": [
          { "category": "LOOK_AWAY", "severity": "HIGH", "startTimeSec": 121, "endTimeSec": 122, "confidence": 0.81 }
        ]
      }
    ]
  }
}
```
Якщо AI-звіт ще не згенеровано — `report: null`. Фронтенд показує вкладку "Proctoring" з повідомленням *"Report is being generated"*.

> **Важливо:** `categoryBreakdown` **не повертається бекендом** — він обчислюється **на фронтенді** з `events[].violations[]` в `VideoPlayerDialogComponent.breakdown` computed property.

---

## 10. Завершення спроби (`finish`)

**✅ Вирішено.** `TestStateService.finishAttempt()` викликає:
```
POST /api/attempts/{attemptId}/finish
body: { "answersJson": "{...}" }   // JSON.stringify(answers)
```
без JWT (кандидати — неавторизовані). Виклик відбувається **після** того як всі відеочанки завантажені (через `UploaderService.waitForAllUploads()`).

---

## 11. Відкриті питання до бекенду

> Питання 1–10 вирішені. Нижче — нові питання, що виникли під час реалізації.

### 11.1 Подвійне URL-кодування presigned URL
При реальних запитах до `/api/reports/attempt/{id}/detail` `thumbnailUrl` і `clipUrl` повертаються у форматі:
```
https://bucket.s3.amazonaws.com/https%3A//bucket.s3.amazonaws.com/...?X-Amz-...?X-Amz-...
```
URL виглядає як вкладений у інший URL — тобто presigned URL двічі підписується або двічі URL-кодується на бекенді. Фронтенд підставляє ці URL в `<img src>` / `<video src>` напряму, тому такі URL не завантажуються.

**Потрібно:** бекенд має повертати чистий presigned URL без подвійного кодування.

### 11.2 Пагінація для `/api/reports/attempts`
При великій кількості спроб відповідь може бути важкою. Чи планується серверна пагінація? Зараз фронтенд отримує весь список і робить клієнтську пагінацію через PrimeNG Table (15 рядків на сторінку).
