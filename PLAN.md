# KidNess website plan

**For approval · workflow steps 1–3.** Visitors can learn about the cattery, see which kittens are available and call the owner. The owner manages listings in Russian on a phone. No sales, payments, reservations, contact forms, registration or deployment in this scope.

## Open questions for me

1. What public phone number including country code, email, city and social profile URLs should appear? Which optional contacts should stay private?
2. Which coat colours should the owner be able to select? Please supply the names or codes you use. Approve the Finnish, English and Russian labels before implementation.
3. Do you approve the split map, the first two sentences of About repeated on Home, and the site-authored strings below? Should the client supply any replacement source files for the issues listed below, particularly confirmation of the November 2026 WCF statement?
4. May we use the proposed home and About photos? Should we start with an empty catalogue or publish former kittens too? For each initial listing we need its name, sex, colour, birth date, status, approved photos in cover-first order and publication permission.
5. Are JPEG, PNG and WebP enough for the owner's phone, or is HEIC required? Is 12 MiB per photo sufficient?
6. What is the Git remote URL for origin? I recommend a private repository. What domain should be used for canonical links? Which hosting option and monthly budget do you prefer, and who will maintain the server? Deployment needs separate approval.

## Source review

The initial workspace contained the brief, three UTF-8 text files and 51 JPEG files including the logo. No existing app, Git repository or Graphify graph. Rechecked Finnish at 9,753 bytes and 166 lines. English has 171 lines and Russian 147. Treat all sources as read-only.

### Content issues for the client

These are review questions. Preserve every passage exactly pending client-supplied replacements.

| Topic | What the sources say |
|---|---|
| WCF and Fennica Cattus | RU 16–18 describes planned guidance. FI 17–18 and EN 18–19 describe current guidance. Confirm actual status and club styling. |
| Breed recognition | FI 67–69, EN 68–70 and RU 62–64 give November 2026, SSS, SSL and a separate standard. Please confirm the date, codes and standard against the client's WCF reference. |
| Children | RU 40 says absolutely safe even for small children. FI 38 says safe in families with small children. EN 39–40 describes possible suitability. |
| Genetics and health | RU 68–69 says the breeds have almost nothing in common genetically. FI 72 and EN 73–74 say they differ. RU 110–112 is also more categorical about eye discharge than FI 118–119 and EN 119–120. Ask the client to review these claims, testing language and health guarantees. |
| Handover | FI 40–50 vs 158–166, EN 42–52 vs 161–171 and RU 42–45 vs 141–147. Toys and a gift package appear in Kittens. Why us mentions coupons and a printed guide. Confirm what is included and whether the pedigree is mailed after sterilisation at 10–12 months. |
| Proofreading | FI 32 “PENNUSTAMME” and 91 “TERVEYS TIETOA”, EN 153 “havegrown”, RU 15 “тесты на ген вислоухости не требуется”, 38 “прогельмитизированы”, 59 “признание”, 94 “необходимых”, 105 “2.Из-за”, 121 “каким либо” and 141 “гарантировано” merit review. |

### Routes and text mapping

Every public route starts with /fi, /en or /ru. A valid URL wins. At / use the saved language if valid, otherwise Finnish. Store the choice in localStorage when available. The header switcher preserves the path and kitten ID. Unknown pages return a localized 404. Never substitute another language's passage.

| Suffix | Reading order |
|---|---|
| base | Logo, hero photo, home title, exact About opening ending after FI 4, EN 3 or RU 5 after “занятием для души.”, available kittens or call invitation, phone link. This reuses two complete sentences without altering About. |
| /about | Complete About section and one domestic photo. |
| /kittens | Available, reserved, former (moved) groups, then complete Our kittens section. Empty availability always offers a call, even if other groups have entries. Hide empty reserved and former groups. |
| /kittens/:id | Published name, ordered photos, translated facts, local date, status, phone and link back. Drafts and missing IDs return the same 404. |
| /breed | Breed, health, important information in source order. |
| /why-us | Complete Why us section. |
| /contact | Clickable public phone with tel: destination, approved email, city and social links. Hide absent optional values. Require phone before launch. |
| /admin, /admin/login, /admin/kittens/new, /admin/kittens/:id | Russian list, login, draft creation and editing respectively. No language switcher. |

### Exact split map

Numbers are one-based physical lines of content/about.fi.txt, content/about.en.txt and content/about.ru.txt, inclusive. Each comma starts a block. H is a section heading, S a subheading, P a paragraph, I one numbered item spanning the indicated lines, L one separate list item **per line** in the range. Blank lines separate blocks. Retain typed hyphens and numbers, suppress duplicate markers. Render FI 159–164 as six items without adding punctuation. Russian inline package descriptions stay paragraphs.

| Section | FI | EN | RU |
|---|---|---|---|
| About | H1, P3–8, P10–18, P20–24, P26–28, P30 | H1, P2–3, P5–7, P9–10, P12–14, P16–19, P21–22, P24–26, P28–30 | H1, P3–10, P12–18, P20–29, P31–32 |
| Our kittens | H32, P34–38, P40, L41–47, P49–50, P52–56 | H32, P34–36, P38–40, P42, L43–49, P51–52, P54–55, P57–59 | H34, P36–40, P42–45, P47–50 |
| Breed | H58, P60–69, P70–72, P73–81, P82–89 | H61, P62–70, P72–83, P85–91 | H52, P54–60, P62–64, P66–75, P77–82 |
| Health | H91, P92–98, P99–102 | H93, P94–98, P99–100, P101, L102–105 | H84, P86–96 |
| Important information | H103, S104, P105–109, S110, P111–117, P118–121 | H106, S107, P108–111, S112, P113–118, P119–122 | H98, I100–103, I105–114 |
| Why us | H123, P124, S126, P127–131, S133, P134–138, S140, P141–144, S146, P147–152, P154–157, P158, L159–164, P165–166 | H124, P125, S127, P128–133, S135, P136–140, S142, P143–146, S148, P149–151, P153–159, P161, L162–167, P169–171 | H116, P117, P118–123, P124–128, P129–131, P132–140, P141–147 |

Join wrapped lines inside one block with one ordinary space. Decode only English &#38;#39; and &#38;quot; once into apostrophe and double quote. The current English file has apostrophe entities on lines 58 and 88. Render plain text. Preserve internal spaces, exact casing, punctuation, dates, source markers and order. The splits within uninterrupted prose above are proposals for approval.

Store reviewed blocks by locale separately from UI strings. npm run check:content independently reads the three originals using the approved ranges, checks every nonblank line appears exactly once in order, and compares section, kind, count and text against stored blocks. Check the home excerpts separately. Fail with locale, block and source lines on any mismatch. Never regenerate expected and actual in the same check. Test altered punctuation, missing items, reordered blocks and double decoding.

## Visual direction and assets

Use the black field and warm taupe cat-and-yarn linework of assets/logo.jpg. Keep the original square mark intact against black. Pair a quiet cream background with generous margins, family photographs, short navigation and a clear phone action. On wide screens place the hero photo beside the introduction. On mobile keep the heading and phone close to the image. No carousel or text over busy fur.

| Token | Proposed value |
|---|---|
| Ink / paper / surface | #211B18 / #FBF7F1 / #FFFFFF |
| Logo field / decorative taupe / action | #000000 / #A18475 / #644637 with white text |
| Focus | #174D52 with a contrasting white outer ring |
| Type | Georgia with serif fallback for headings, system sans for UI and body, 18px body, 1.6 line height, 65ch measure |
| Space / corners / controls | 4, 8, 12, 16, 24, 32, 48, 72px / 12px / minimum 48px targets |

Propose assets/meidän valmistuneet/meidän valmistuneet/Liter B/KidNess Basilio4.jpg (1536 × 2048, kitten at the cat tree) for the portrait hero and assets/IMG_20261008_102918.jpg (498 × 632, two cats at the window) for About at modest size. Both are editorial images, never availability claims. Avoid visible paperwork such as IMG_20261029_103735.jpg. Review home details before publication.

The nested Litera A and Liter B folders include Amedeo, Angelika, Basilio, Baylis and Betelgeuse. IMG_20260830_134600.jpg matches KidNess Betelgeuse1.jpg byte for byte. Some Baylis images also appear in smaller versions. Use one approved version only. Do not infer identity, status, age, sex or colour from a filename or image. No stock or generated cats. Keep original photos outside the public directory and Git. Publish only approved, metadata-free derivatives.

## Site-authored strings

All entries here are **site-authored**, separate from client passages. Slashes between entries separate individual labels. Reuse these exact labels for links, accessible names, page headings and controls where applicable. Braces indicate data. Brand, logo alternative and footer use “KidNess”. Switcher labels in every locale are “Suomi”, “English”, “Русский”. Social link text uses the supplied profile name. Dates use the locale's numeric date format.

| Key group | Finnish | English | Russian |
|---|---|---|---|
| Navigation | Etusivu / Meistä / Pennut / Rotu ja terveys / Miksi me? / Yhteystiedot | Home / About us / Kittens / Breed and health / Why us? / Contact | Главная / О нас / Котята / Порода и здоровье / Почему мы? / Контакты |
| Accessibility | Siirry sisältöön / Päävalikko / Kieli | Skip to content / Main menu / Language | Перейти к содержанию / Главное меню / Язык |
| Home title | KidNess-kissala | KidNess Cattery | Питомник KidNess |
| Groups | Vapaat pennut / Varatut pennut / Omaan kotiin muuttaneet pennut | Available kittens / Reserved kittens / Former kittens | Свободные котята / Зарезервированные котята / Наши выпускники |
| Empty availability | Vapaita pentuja ei juuri nyt ole. Soita ja kysy tulevista pentueista. | No kittens are available right now. Call us to ask about upcoming litters. | Сейчас свободных котят нет. Позвоните нам, чтобы узнать о будущих помётах. |
| Actions | Soita meille / Takaisin pentuihin | Call us / Back to kittens | Позвонить нам / Вернуться к котятам |
| Fields | Sukupuoli / Väri / Syntymäaika / Tila | Sex / Colour / Date of birth / Status | Пол / Окрас / Дата рождения / Статус |
| Sex | Uros / Naaras | Male / Female | Кот / Кошка |
| Status | Vapaa / Varattu / Muuttanut omaan kotiin | Available / Reserved / Moved | Свободен / Зарезервирован / Переехал |
| Contacts | Puhelin / Sähköposti / Kaupunki | Phone / Email / City | Телефон / Электронная почта / Город |
| Gallery | Edellinen kuva / Seuraava kuva / {name}, kuva {n}/{total} | Previous photo / Next photo / {name}, photo {n} of {total} | Предыдущее фото / Следующее фото / {name}, фото {n} из {total} |
| Editorial alternatives | Kissanpentu kiipeilypuussa / Kaksi kissaa ikkunan ääressä | Kitten on a cat tree / Two cats by a window | Котёнок на кошачьем дереве / Две кошки у окна |
| Request states | Ladataan… / Tietojen lataaminen epäonnistui. / Yritä uudelleen / Sivua ei löytynyt | Loading… / Could not load the information. / Try again / Page not found | Загрузка… / Не удалось загрузить данные. / Попробовать снова / Страница не найдена |

Home uses the home title as document title. Other titles use “{navigation label} — KidNess”, “{name} — KidNess” or “{localized 404 heading} — KidNess”. Admin uses “{Russian screen heading} — KidNess”. No extra footer copy. Colour labels remain pending the approved list. No invented placeholders on the site.

| Meta description | Finnish | English | Russian |
|---|---|---|---|
| Home | Tutustu KidNess-kissalaan ja Scottish Straight -pentuihin Suomessa. | Meet KidNess Cattery and its Scottish Straight kittens in Finland. | Познакомьтесь с питомником KidNess и шотландскими прямоухими котятами в Финляндии. |
| About | Tutustu KidNess-kissalan arkeen ja kissojen hoitoon. | Read about daily life and cat care at KidNess. | Узнайте о жизни кошек и уходе за ними в питомнике KidNess. |
| Kittens | Katso KidNessin pennut ja niiden varaustilanne. | See the KidNess kittens and their availability. | Посмотрите котят KidNess и узнайте, кто из них свободен. |
| Detail | {name} – kuvat ja tiedot KidNess-kissalassa. | Photos and details of {name} at KidNess Cattery. | {name} — фотографии и сведения о котёнке из питомника KidNess. |
| Breed | Lue Scottish Straight -rodusta, terveydestä ja hoidosta. | Learn about the Scottish Straight breed, health and care. | Узнайте о шотландских прямоухих кошках, их здоровье и уходе за ними. |
| Why | Lue, mitä saat pennun mukana KidNess-kissalasta. | Find out what comes with a kitten from KidNess. | Узнайте, что вы получите вместе с котёнком из KidNess. |
| Contact | KidNess-kissalan yhteystiedot. | Contact details for KidNess Cattery. | Контакты питомника KidNess. |

### Russian-only admin strings

Reuse Russian field, status, sex, gallery and request labels above. Use the same error text for equivalent failures.

| Purpose | Individual strings |
|---|---|
| Session | Вход / Логин / Пароль / Войти / Выйти / Неверный логин или пароль. / Слишком много попыток. Попробуйте позже. / Войдите снова. |
| List and form | Котята / Котят пока нет. / Добавить котёнка / Новый котёнок / Редактировать / Редактирование котёнка / Имя / Черновик / На сайте / Показывать на сайте / Сохранить / Сохранено / Отмена |
| Photos | Фотографии / Сначала сохраните котёнка, затем добавьте фотографии. / Добавить фото / JPEG, PNG или WebP до 12 МБ / Обложка / Сделать обложкой / Переместить выше / Переместить ниже / Удалить фото / Удалить это фото? |
| Delete | Удалить котёнка / Удалить котёнка «{name}» и все его фотографии? / Удалить |
| Validation and failures | Проверьте это поле. / Для публикации нужна хотя бы одна фотография. / Файл слишком большой. / Не удалось прочитать фотографию. / Обновите страницу и повторите попытку. / Не удалось сохранить изменения. / Не удалось удалить. |

## Structure and decisions

Use npm workspaces with a single lockfile, strict TypeScript throughout and lint rules prohibiting explicit any. Vite builds React with React Router. Express serves the built app and REST API on one origin. Vite proxies local API requests. Docker Compose provides PostgreSQL locally. Use CSS Modules and shared tokens. Native links, inputs and dialogs cover the controls.

| Path | Responsibility |
|---|---|
| web/src | Routes, public pages, Russian admin, components, styles, reviewed content and UI dictionaries |
| api/src | Express, database access, owner CLI, sessions, uploads, media and initial page metadata |
| api/migrations | Numbered transactional PostgreSQL migrations |
| shared/src | Zod validation, inferred request and response types, enums and locale contracts |
| scripts, tests | Content verification, asset preparation and browser checks |
| content, assets | Original read-only inputs. Never serve these directories directly. |

**Query layer.** Use node-postgres (pg) with parameterized SQL and node-pg-migrate. Four small related tables need explicit constraints, row locks and predictable transactions. A full ORM would duplicate much of the shared schema. Test migrations against real PostgreSQL.

**Typed i18n.** Use a small typed dictionary. Locale is fi, en or ru. Each must implement the same required navigation, accessibility, actions, states, contacts, gallery, titles and description keys plus exhaustive sex, status and approved colour records. Templates have typed arguments for name, n and total. Require six ordered client sections per language with independent block lengths. Admin has a separate Russian-only dictionary. No optional UI keys, fallback text or runtime translation library. Build runs type checking before Vite. A missing locale, enum member, template argument or key fails compilation.

### Database

| Table | Columns and rules |
|---|---|
| owner | Singleton primary key constrained to 1, unique login, Argon2id password hash, created_at timestamptz. |
| sessions | Hashed random session ID primary key, nullable owner foreign key for pre-login CSRF only, csrf_token, expires_at timestamptz indexed for cleanup. |
| kittens | UUID primary key, name text 1–80 characters, sex male/female, colour approved code, birth_date date, status available/reserved/moved, published boolean default false, created_at and updated_at timestamptz. Check constraints for all fixed values. Index publication, status and birth date. |
| photos | UUID primary key, kitten_id cascading foreign key, unique private storage key, nonnegative position, positive dimensions and variant manifest with widths and keys. Deferrable unique kitten_id and position pair. |

The first photo is the cover. Lock the kitten row during photo or publication changes. Require contiguous positions from zero and a cover before publishing. Removing the cover promotes the next image. Reject removing the last published photo until the listing is hidden. Drafts may have no photos. Reject future birth dates in Finland. Sort newest birth date first with UUID as tie-breaker.

### API contract

All routes below start with /api. JSON except file uploads, binary images and empty 204 responses. Validate path, body, query and file inputs, reject unknown fields. IDs are UUIDs. No request body unless specified.

* **Fields** contains name (string), sex, colour, birthDate (YYYY-MM-DD) and status per database rules. **Edit** is a nonempty subset of Fields plus optional published (boolean).
* **Photo** contains id and variants (ordered list of url string, width and height in pixels). **Kitten** contains id, Fields and ordered photos. **AdminKitten** adds published. Storage keys and session IDs never appear in JSON.
* **Session** contains authenticated (boolean) and csrfToken (string). **Order** contains photoIds, an exact, duplicate-free permutation of this kitten's photo IDs.

| Method and path | Request | Success |
|---|---|---|
| GET /kittens | Optional status filter | 200 array of published Kitten, all statuses by default |
| GET /kittens/:id | — | 200 published Kitten |
| GET /photos/:photoId/:width | Existing variant width | 200 WebP for a published kitten only |
| GET /session | — | 200 Session, create short anonymous session if needed |
| POST /session | login and password strings | 200 rotated authenticated Session |
| DELETE /session | Authenticated | 204 invalidate and clear cookie |
| GET /admin/kittens | — | 200 array of AdminKitten including drafts |
| POST /admin/kittens | Fields | 201 AdminKitten as draft |
| GET /admin/kittens/:id | — | 200 AdminKitten |
| PATCH /admin/kittens/:id | Edit including status-only updates | 200 updated AdminKitten |
| DELETE /admin/kittens/:id | After UI confirmation | 204 remove record and retire images |
| POST /admin/kittens/:id/photos | Multipart, one file named photo | 201 updated AdminKitten |
| PUT /admin/kittens/:id/photos/order | Order, cover first | 200 updated AdminKitten |
| DELETE /admin/kittens/:id/photos/:photoId | — | 200 updated AdminKitten |
| GET /admin/photos/:photoId/:width | Existing variant width | 200 private WebP, including draft previews |

Errors contain a stable code and optional field name, translated by the UI. 400 INVALID_INPUT, 401 UNAUTHENTICATED, 403 CSRF, 404 NOT_FOUND, 409 PHOTO_REQUIRED or ORDER_CONFLICT, 413 TOO_LARGE, 415 INVALID_IMAGE, 429 RATE_LIMITED with Retry-After, 500 INTERNAL. No stack traces, SQL or private paths. Distinguish network errors from empty results.

### Authentication, privacy and recovery

* Create the sole owner via an interactive CLI with hidden password input. Use [Argon2id](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) and invalidate sessions after a password reset. No credentials in arguments, logs or source. Commit only .env.example with empty secret values.
* Issue an opaque random session in an HttpOnly, Secure, SameSite=Lax, host-only cookie scoped to /. Use HTTPS, rotate on login, expire anonymous sessions after 15 minutes and owner sessions after 8 hours. Check authenticated ownership server-side on every /admin API route, including previews. No-store for admin, session and private images.
* Check same origin and a [session-bound CSRF token](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) on every mutation including login, logout and multipart requests. Limit login attempts per IP and account, starting at five failed attempts per 15 minutes. Use generic failures.
* Limit uploads to 12 MiB and 50 megapixels. Verify signature and actual decode with Sharp, accept single-frame JPEG, PNG and WebP, auto-orient, downsize to 480, 960 and 1600px without upscaling, strip metadata and discard originals. Generate opaque keys. PhotoStore offers put, read and remove with a private local disk implementation. Never expose a static upload directory. Check publication on every public image request with mandatory revalidation.
* Clean up failed writes and retry orphan removal after committed deletes. Back up PostgreSQL and photos together nightly with writes paused, encrypted off-host, 30 daily copies. Document restoring the matching pair to an isolated instance, clearing sessions, checking counts and covers, and testing sign-in and public visibility before switching over.

## Components and prop interfaces

Route components obtain params and data from React Router. Locale and the matching dictionary come from the public layout. Props below are required unless marked optional. Actions that change data return a promise and disable duplicate submission while pending.

| Component | Props |
|---|---|
| PublicLayout | locale (Locale), contacts (Contacts), children (ReactNode) |
| LanguageSwitcher | current (Locale), path (string) |
| CallLink | phone (string), optional showNumber (boolean) |
| Passage | section (ordered readonly text blocks), headingLevel (1 or 2) |
| Home, About, Breed, WhyUs, Contact, Kittens, KittenDetail, NotFound | Route components without external props |
| KittenGroup | status (Status), kittens (readonly Kitten list) |
| KittenCard | kitten (Kitten) |
| Gallery | name (string), photos (readonly Photo list) |
| RequestState | state (loading or error), optional retry (no arguments) |
| Login | onLogin (login and password strings) |
| AdminList | kittens (readonly AdminKitten list), onStatus (id, Status), onLogout (no arguments) |
| KittenEditor | optional kitten (AdminKitten), onSave (Fields or Edit), optional onDelete (id) |
| PhotoEditor | kitten (AdminKitten), onUpload (File), onOrder (Order), onRemove (photo ID) |
| ConfirmDialog | question and action (strings), onConfirm and onCancel (no arguments) |

Contacts contains a required phone and optional email, city and list of social name and HTTPS URL pairs. No rich text input. Keep the owner flow short. Save a draft, add photos, move the cover to first place, then publish. Offer move buttons for touch and keyboard. Return focus after confirmation or cancellation.

## Quality and verification

* **Accessibility** — WCAG 2.2 AA. Use landmarks, skip link, logical heading levels, visible focus, keyboard navigation, native form labels and inline errors announced to assistive technology. Show status in words. Provide useful image alternatives, avoid repeated card announcements, respect reduced motion and disable autoplay. Check 4.5:1 normal text and 3:1 large text and controls, 320px reflow and 200% zoom.
* **SEO** — Express emits escaped localized title, description, html lang, absolute canonical and reciprocal fi/en/ru hreflang plus Finnish x-default in initial HTML. Keep them synchronized on navigation. Resolve published detail names server-side. Return real 404s and noindex errors and admin. Exclude drafts from all public metadata.
* **Performance** — Responsive WebP with dimensions, prioritize the hero, lazy-load below-fold media and admin routes. Keep the first public JS load under 150 KiB compressed as a target. Check mobile LCP ≤2.5s, CLS ≤0.1 and field INP ≤200ms when measured data is available.
* **Tests** — Vitest for schemas, dictionaries, content and UI. Supertest with isolated PostgreSQL and temporary storage for REST, authentication and uploads. Playwright and axe for phone and desktop workflows, plus manual keyboard, screen reader and photo privacy review. Verify restore independently of production.

## Hosting options

Monthly planning estimates in USD for low traffic in an EU region, before tax, domain, extra storage and overages. Both use a single Express service behind HTTPS, persistent disk for photos and encrypted backups in a private bucket. Recheck prices and region before purchase. No deployment without separate approval.

| Option | Monthly estimate | Responsibility |
|---|---|---|
| A. Self-managed | $12 for a 2 GiB [DigitalOcean Droplet](https://www.digitalocean.com/pricing/droplets) plus $5 for [Spaces](https://www.digitalocean.com/pricing/spaces-object-storage) = **$17** | Run PostgreSQL on the same host. Lowest cost if a maintainer handles patching, monitoring and recovery. |
| B. Managed PostgreSQL | Same $17 plus [PostgreSQL from $15.15](https://www.digitalocean.com/pricing/managed-databases) = **from $32.15** | Recommended if the budget allows. Provider manages the database. A maintainer still handles the app server, photos and restore checks. |

## Implementation tasks after approval

Only the documentation commit belongs to this review. Initialize main and commit PLAN.md alone as `docs: add PLAN.md`. Obtain origin before the first push. No history rewrites. Review each diff before pushing. If a push fails, stop and report it without retrying.

For each numbered task, explicitly spawn sol_implementer using GPT-6.2 Sol with the full task, the brief, this plan, relevant source paths and the instruction to leave client content unchanged. The orchestrator reviews and returns corrections to the implementer. Work sequentially where files overlap. The implementer commits one verified task as `task N: <short title>`. The orchestrator runs npm run typecheck, npm run lint, npm test, npm run build and npm run check:content before each implementation push to origin main. Keep checks real from the first scaffold. Never commit secrets, uploads, node_modules, dist or private originals.

Paths are relative to the repository. Brace groups enumerate exact filenames.

1. **Workspace and source baseline** — `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.js`, `.gitignore`, `.env.example`, `compose.yaml`, `{api,web,shared}/package.json`, `{api,web,shared}/tsconfig.json`, `web/index.html`, `web/vite.config.ts`, `web/src/main.tsx`, `api/src/server.ts`, `shared/src/locale.ts`, `scripts/check-content.ts`, `tests/content.test.ts`, `content/about.{fi,en,ru}.txt` (track untouched). Fresh install builds all workspaces, PostgreSQL becomes healthy, all checks run and a changed source fixture fails baseline verification.
2. **Approved text** — `web/src/content/{fi,en,ru}.json`, `shared/src/sections.ts`, `scripts/{split-map,check-content}.ts`, `tests/content.test.ts`. All mapped blocks and excerpts compare exactly. Mutation tests catch omitted, altered or duplicated text.
3. **Contracts and translations** — `shared/src/{catalog,contracts,messages}.ts`, `web/src/i18n/{fi,en,ru,admin}.ts`, `tests/{catalog,i18n}.test.ts`. All approved labels compile. Missing key fixture fails type checking. Invalid dates, colours and statuses fail validation.
4. **Database** — `api/migrations/001-initial.ts`, `api/src/{db,migrate}.ts`, `api/test/db.test.ts`. Migrate an empty database, verify constraints, rerun safely and test rollback in isolation.
5. **Owner access** — `api/src/{server,app,owner,session,security,errors}.ts`, `api/test/session.test.ts`. CLI creates one owner. Verify cookies, token rotation, expiry, logout, rate limiting, CSRF failures and default denial across the admin router.
6. **Catalogue API** — `api/src/{app,kittens,admin-kittens}.ts`, `api/test/kittens.test.ts`. Test create, edit, publish, filter, change status, hide and delete. Verify draft isolation and publication rules.
7. **Private media** — `api/src/{app,photos,photo-store,variants}.ts`, `api/test/photos.test.ts`. Reject oversized or disguised uploads. Verify orientation, metadata removal, cover changes, order conflicts, cleanup and denied draft image access.
8. **Public shell** — `web/src/{main,routes,contacts}.tsx`, `web/src/components/{PublicLayout,LanguageSwitcher,CallLink,RequestState}.tsx`, `web/src/styles/{tokens.css,layout.module.css}`, `web/src/pages/NotFound.tsx`, `tests/navigation.test.tsx`. Test all language prefixes, saved preference, unavailable storage, deep links, focus and phone destinations.
9. **Editorial pages** — `scripts/prepare-assets.ts`, `web/public/images/{logo,hero,about}.webp`, `web/src/components/Passage.tsx`, `web/src/pages/{Home,About,Breed,WhyUs,Contact}.tsx`, `web/src/styles/pages.module.css`, `web/src/routes.tsx`, `tests/pages.test.tsx`. Render only approved derivatives and verbatim text. Check list markers, headings, language isolation and contact omission.
10. **Public listings** — `web/src/{routes.tsx,api.ts}`, `web/src/pages/{Home,Kittens,KittenDetail}.tsx`, `web/src/components/{KittenGroup,KittenCard,Gallery}.tsx`, `web/src/styles/kittens.module.css`, `tests/kittens.test.tsx`. Test empty, error, reserved-only, moved-only and mixed results, phone CTA, gallery and missing detail.
11. **Metadata** — `api/src/{app,metadata}.ts`, `web/src/routes.tsx`, `shared/src/metadata.ts`, `api/test/metadata.test.ts`. Verify raw HTML and client navigation for every locale, reciprocal links, escaped names, real 404s and admin noindex.
12. **Russian owner screens** — `web/src/{routes.tsx,api.ts}`, `web/src/admin/{Login,AdminList,KittenEditor,ConfirmDialog}.tsx`, `web/src/admin/admin.module.css`, `tests/admin.test.tsx`. On mobile, sign in, save a draft, edit status, cancel or confirm deletion, handle expiry and sign out in Russian.
13. **Photo controls** — `web/src/admin/{KittenEditor,PhotoEditor}.tsx`, `web/src/admin/admin.module.css`, `tests/photos.test.tsx`. Upload, reorder, change cover, remove and publish from a phone or keyboard. Verify persistence after refresh and useful errors.
14. **Acceptance and handover** — `playwright.config.ts`, `tests/{public,owner,accessibility}.spec.ts`, `README.md`. Run end-to-end flows in three public languages and Russian admin. Record accessibility and performance results. Document local startup, CLI, migrations, backup and verified clean restore. Report deviations and remaining launch decisions. Stop before deployment.
