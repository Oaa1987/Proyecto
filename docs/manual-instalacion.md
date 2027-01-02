# Manual de instalación de Nectara

Este manual explica cómo instalar Nectara en un ordenador para desarrollarla o probarla, y cómo se despliega en Laravel Cloud. Está pensado para alguien con conocimientos técnicos básicos: saber abrir una terminal y ejecutar comandos.

La aplicación publicada está en **https://nectara.es**.

## Índice

1. [Cómo está hecha Nectara](#1-cómo-está-hecha-nectara)
2. [Requisitos](#2-requisitos)
3. [Instalación en local](#3-instalación-en-local)
4. [Uso diario en local](#4-uso-diario-en-local)
5. [Variables de entorno](#5-variables-de-entorno)
6. [Pruebas automáticas](#6-pruebas-automáticas)
7. [Despliegue en Laravel Cloud](#7-despliegue-en-laravel-cloud)
8. [Problemas habituales](#8-problemas-habituales)

---

## 1. Cómo está hecha Nectara

El repositorio tiene dos proyectos:

| Carpeta | Qué es | Tecnologías |
|---|---|---|
| `backend/` | API REST: guarda los datos, comprueba permisos y habla con la IA | Laravel 12, PHP 8.2, Sanctum (tokens), MySQL o MariaDB |
| `frontend/` | La interfaz que ve el usuario en el navegador | React 19, Vite, Tailwind CSS 4, React Router, Axios |
| `docs/` | Documentación, imágenes y script SQL de la base de datos | — |

El navegador solo habla con la API de Nectara. La clave del servicio de IA (OpenRouter) vive en el servidor y nunca llega al navegador.

```
Navegador (React) ──/api──▶ Laravel ──▶ MySQL
                                └────▶ OpenRouter (IA del asistente MaIA)
```

## 2. Requisitos

| Programa | Versión | Comprobar con |
|---|---|---|
| PHP | 8.2 o superior | `php -v` |
| Composer | 2 | `composer -V` |
| Node.js | 22 o superior (probado con la 24) | `node -v` |
| npm | el que trae Node | `npm -v` |
| MySQL o MariaDB | cualquiera reciente | — |
| Git | cualquiera reciente | `git --version` |

En Windows, lo más cómodo es **XAMPP**, que trae PHP, MariaDB y phpMyAdmin.

PHP necesita estas extensiones activas: `pdo_mysql`, `pdo_sqlite` (para los tests), `mbstring`, `openssl`, `fileinfo`, `curl` y `zip`. Las de XAMPP ya vienen activadas.

> **En Windows, usa PowerShell** para los comandos de este manual. En Git Bash, `VITE_API_URL=/api` se convierte en una ruta de Windows (`C:/Program Files/Git/api`) y la aplicación compilada no encuentra la API.

## 3. Instalación en local

### 3.1. Descargar el código

```powershell
git clone https://github.com/Oaa1987/Proyecto.git Nectara_app
cd Nectara_app
```

### 3.2. Crear la base de datos

Arranca MySQL (en XAMPP, botón **Start** de MySQL) y crea una base de datos vacía llamada `nectara_app` con el cotejamiento `utf8mb4_unicode_ci`. En phpMyAdmin: **Bases de datos → Crear base de datos**.

O desde la terminal:

```powershell
C:\xampp\mysql\bin\mysql.exe -u root -e "CREATE DATABASE nectara_app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
```

### 3.3. Backend

```powershell
cd backend
composer install
Copy-Item .env.example .env
php artisan key:generate
```

Abre `backend/.env` y revisa los datos de conexión. Con XAMPP recién instalado ya valen los que vienen:

```ini
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=nectara_app
DB_USERNAME=root
DB_PASSWORD=
```

Crea las tablas y carga la cuenta de demostración:

```powershell
php artisan migrate
php artisan db:seed
```

`db:seed` crea una apicultora de prueba con **cuenta premium** (sin los topes de la gratuita), 2 apiarios, 5 colmenas, revisiones, tratamientos y alimentaciones:

| Email | Contraseña |
|---|---|
| `demo@nectara.test` | `demo1234` |

> Ejecuta `db:seed` **una sola vez**. Si lo repites, falla porque el email de la demo ya existe. Para empezar de cero: `php artisan migrate:fresh --seed` (**borra todos los datos**).

### 3.4. Frontend

En otra terminal, desde la raíz del repositorio:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
```

El `.env` del frontend solo tiene una línea, `VITE_API_URL=/api`, y no hace falta cambiarla (se explica en el [apartado 5](#5-variables-de-entorno)).

### 3.5. Arrancar

Hacen falta dos terminales abiertas a la vez:

```powershell
# Terminal 1, en backend/
php artisan serve
```

```powershell
# Terminal 2, en frontend/
npm run dev
```

Abre **http://localhost:5173** y entra con la cuenta de demostración.

Vite reenvía todo lo que empieza por `/api` a Laravel (`http://127.0.0.1:8000`), así que el navegador solo necesita conocer la dirección de Vite. Por eso también se puede probar desde un móvil de la misma red con `npm run dev -- --host` y la IP del ordenador.

## 4. Uso diario en local

| Quiero… | Comando |
|---|---|
| Arrancar la app | `php artisan serve` (backend) y `npm run dev` (frontend) |
| Ver la versión compilada, como en producción | en `frontend/`: `npm run build`, copiar `dist\*` a `backend\public\` y abrir `http://localhost:8000` |
| Aplicar migraciones nuevas | `php artisan migrate` |
| Volver a la base de datos de demo | `php artisan migrate:fresh --seed` (borra todo) |
| Pasar los tests | `php artisan test` |
| Formatear el PHP | `vendor\bin\pint` |
| Revisar el código del frontend | `npm run lint` |
| Comprobar los tipos de TypeScript | `npm run typecheck` |
| Pasar las pruebas del frontend | `npm test` |

Para ver la versión compilada servida por Laravel, en PowerShell:

```powershell
cd frontend
npm run build
Copy-Item -Recurse -Force dist\* ..\backend\public\
Move-Item -Force ..\backend\public\index.html ..\backend\resources\spa.html
```

Esos archivos copiados están en el `.gitignore` del backend: no se suben al repositorio. El `index.html` se mueve a `resources/spa.html` porque lo que está en `public/` lo entrega el servidor web sin pasar por Laravel, y la página saldría sin las cabeceras de seguridad (CSP, HSTS...). El test `SpaTest` falla si queda un `index.html` en `public/`.

### 4.1. Nombrar un administrador

Una cuenta de administrador entra en la zona **Admin**: ve el nombre, el email, la fecha de alta, el plan y los usos de MaIA de todas las cuentas, puede pasar la cuenta de un apicultor de **gratuita** (1 apiario, 20 colmenas y 10 usos de prueba de MaIA) a **premium** (sin límites de apiarios, colmenas ni MaIA) y al revés con el desplegable **Plan**, y puede borrar las de los apicultores. A cambio, **no puede gestionar apiarios ni usar MaIA**: la aplicación la lleva siempre a **Admin** y la API le responde con un error 403. Por eso conviene que sea una cuenta aparte, con un email distinto del de tu cuenta de apicultor.

No hay ninguna pantalla para nombrar administradores, a propósito: el rol no se puede cambiar desde la aplicación. Se hace desde la consola de Laravel:

1. Regístrate en la aplicación con la cuenta que va a ser administradora.
2. En `backend/`, abre la consola:

   ```powershell
   php artisan tinker
   ```

3. Cuando aparezca `>`, escribe esta línea con el email de esa cuenta y pulsa Intro:

   ```php
   App\Models\User::where('email', 'admin@ejemplo.com')->update(['rol' => 'admin']);
   ```

   Si responde `= 1`, se ha cambiado una cuenta; si responde `= 0`, ese email no existe. Sal con `exit`.
4. En la aplicación, **recarga la página** (F5): al abrirse, la app pide al servidor los datos de la cuenta y ya aparece **Admin** en el menú.

Para quitar el rol, repite el paso 3 con `'apicultor'` en vez de `'admin'`.

> En PowerShell, usa la consola de `tinker` como arriba y no `php artisan tinker --execute '…'`: PowerShell quita las comillas dobles de dentro del comando y falla.

El último administrador no puede borrar su propia cuenta desde Perfil: antes hay que nombrar a otro.

## 5. Variables de entorno

### Backend (`backend/.env`)

| Variable | En local | En producción | Para qué sirve |
|---|---|---|---|
| `APP_NAME` | `Nectara` | `Nectara` | Nombre de la app; también da nombre a la cookie de sesión |
| `APP_LOCALE` | `es` | `es` | Idioma de los mensajes de Laravel (errores de validación…). Sin ella salen en inglés |
| `APP_KEY` | la crea `key:generate` | la crea Cloud | Cifrado de Laravel |
| `APP_ENV` | `local` | `production` | En `production` se envía la cabecera HSTS |
| `APP_DEBUG` | `true` | `false` | Con `true`, los errores muestran el código: **nunca en producción** |
| `APP_URL` | `http://localhost:5173` | `https://nectara.es` | Dirección pública de la web. Con ella se forman los enlaces de los correos (bienvenida, confirmar el email y recuperar la contraseña) |
| `LOG_LEVEL` | `debug` | `notice` | Qué se guarda en el log. `notice` y no `error`: así queda anotado qué administrador borró cada cuenta |
| `DB_*` | los de XAMPP | los pone Cloud | Conexión a la base de datos |
| `MAIL_MAILER` | `log` | `resend` (la pone Cloud) | Cómo se envía el correo. Con `log` no se envía nada: el mensaje se escribe en `backend/storage/logs/laravel.log`, y de ahí se copia el enlace para probar |
| `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME` | las de `.env.example` | las pone Cloud | Dirección y nombre del remitente |
| `RESEND_API_KEY` | no hace falta | la pone Cloud | Clave de Resend, el servicio que envía los correos ([apartado 7.10](#710-correo-resend)) |
| `OPENROUTER_API_KEY` | opcional | obligatoria | Clave del servicio de IA |
| `OPENROUTER_MODEL` | `anthropic/claude-haiku-5.5` | `anthropic/claude-haiku-5.5` | Modelo de IA que usa MaIA: Claude Haiku 5.5, de Anthropic, a través de OpenRouter. Es de pago por uso (0,10 $ por millón de tokens de entrada y 0,50 $ por millón de salida; medido el 10/12/2026: unos 0,0005 $ por petición de «Pedir tareas» con 17 colmenas, de 8 a 13 s) y cada respuesta debe llegar en menos de 19 s |

**Sobre la clave de IA:**
- Se consigue en https://openrouter.ai, en **Keys**. El modelo es de pago: hay que cargar créditos antes en **Settings → Credits** (sin saldo, OpenRouter responde 402 y MaIA dice que no está disponible). Conviene ponerle a la clave un límite de gasto.
- Va **solo** en el `.env` o en el panel de Cloud: nunca en el código ni en un commit. El `.env` está en el `.gitignore`.
- Sin clave, el resto de la aplicación funciona igual, pero MaIA no llama a la IA:
  - **En local**, contesta con un mensaje de «modo prueba» que repite la pregunta. Así se puede probar la pantalla sin clave.
  - **En producción** (`APP_ENV=production`), responde «El asistente no está disponible ahora mismo» y anota `Falta OPENROUTER_API_KEY` en el log. No guarda la consulta.
- El backend espera hasta 19 segundos la respuesta, porque el nginx de Laravel Cloud corta las peticiones a los 20 s con un error 504 (comprobado en sus logs). Si la IA no contesta a tiempo, MaIA muestra su mensaje de error y devuelve el uso.

### Frontend (`frontend/.env`)

| Variable | Valor | Para qué sirve |
|---|---|---|
| `VITE_API_URL` | `/api` | Dirección de la API. Es relativa: en local la atiende el proxy de Vite y en producción el mismo Laravel que sirve la web |

Las variables `VITE_*` se escriben dentro del JavaScript al compilar, así que cualquiera puede leerlas: no deben contener nada secreto.

## 6. Pruebas automáticas

```powershell
cd backend
php artisan test
```

Son pruebas de PHPUnit (292, en 31 archivos) que comprueban la API: registro e inicio de sesión, confirmar el email, recuperar la contraseña, que cada usuario solo ve sus propios apiarios y colmenas, corregir y borrar el historial, el inventario de la Base y su historial, validaciones, el asistente, el resumen del panel, la cabecera HSTS, etc.

Los tests usan una base de datos SQLite en memoria (lo indica `backend/phpunit.xml`): **no tocan** la base de datos de MySQL.

GitHub repite las comprobaciones en cada push a `main` y en cada *pull request* (`.github/workflows/pruebas.yml`): Pint y las pruebas de la API con PHP 8.2 y 8.5, y ESLint, los tipos de TypeScript, las pruebas del frontend y la compilación del frontend. El resultado se ve en la pestaña **Actions** del repositorio. Solo avisa: no impide que Laravel Cloud despliegue ese push.

Dependabot (`.github/dependabot.yml`) revisa una vez al mes los paquetes de Composer, los de npm del frontend y las acciones de GitHub, y propone las versiones nuevas en *pull requests*, que pasan las mismas pruebas. Ninguno se acepta solo, y aceptar uno despliega en producción. `config.platform.php` de `backend/composer.json` hace que Composer elija solo paquetes compatibles con PHP 8.2, aunque se ejecute con una versión más nueva. Los avisos de seguridad no salen de ese archivo: se activan en el repositorio, en **Settings → Advanced Security → Dependabot alerts** y **Dependabot security updates**.

## 7. Despliegue en Laravel Cloud

La aplicación se publica como **una sola app** de Laravel Cloud: Laravel sirve la API y también la web de React ya compilada. Cualquier dirección que no sea de `/api` ni de `/assets` devuelve el `index.html` de React, guardado como `backend/resources/spa.html` (ruta de `backend/routes/web.php`), así funcionan las recargas y los enlaces directos. Esa página sale con `Cache-Control: no-cache` y sin `Last-Modified`, para que el navegador pida siempre la última versión después de un despliegue.

El build genera también `sw.js`, un *service worker* que guarda en el navegador una copia de la aplicación (no de los datos) para que se abra sin red. La página se pide siempre primero al servidor, y la copia solo se usa si no hay conexión o tarda más de 5 segundos. El código está en `frontend/src/sw.js`, y `frontend/vite.config.js` le añade la lista de archivos de cada versión. No funciona con `npm run dev`: hace falta la versión compilada, y en un móvil, HTTPS. Es el único archivo del frontend que sigue en JavaScript (con su prueba): se sirve al navegador tal cual, sin compilar.

### 7.1. Crear la aplicación

1. En https://cloud.laravel.com, **New application** y conectar el repositorio de GitHub.
2. **Application directory:** `/backend`.
3. **Región:** Fráncfort (Europa), la misma que indica la política de privacidad.
4. **Recursos:** añadir una base de datos **Laravel MySQL**. Cloud rellena solo las variables `DB_*`.

### 7.2. Comandos de build y de deploy

En **Settings → Deployments**:

**Build commands** (se ejecutan al construir la imagen):

```bash
composer install --no-dev --optimize-autoloader
cd ../frontend && npm ci && VITE_API_URL=/api npm run build && cp -r dist/. ../backend/public/ && mv ../backend/public/index.html ../backend/resources/spa.html
```

La segunda línea compila React, copia el resultado en `backend/public` y saca de ahí el `index.html` a `backend/resources/spa.html`. Si se quedara en `public/`, el servidor de Cloud lo entregaría directamente en `/` sin pasar por Laravel, es decir, sin la CSP ni HSTS del middleware `SecurityHeaders`. `VITE_API_URL` se pasa en el propio comando porque el `.env` del frontend no está en el repositorio. Aquí no hay problema con Git Bash: Cloud compila en Linux.

**Deploy command** (se ejecuta justo antes de publicar cada versión):

```bash
php artisan migrate --force
```

`--force` es obligatorio en producción: sin él, Laravel pide confirmación y el despliegue se queda esperando.

### 7.3. Variables de entorno

En **Settings → Environment → Environment variables**, añadir las del [apartado 5](#5-variables-de-entorno) con sus valores de producción. `APP_KEY` y `DB_*` ya las pone Cloud.

Después de cambiar una variable hay que **volver a desplegar** (botón **Deploy**) para que se aplique.

### 7.4. Primer despliegue y cuenta demo

Pulsa **Deploy** y espera a que ponga **Deployed**. Con **push-to-deploy** activado, cada `git push` a `main` vuelve a desplegar solo.

Para crear la cuenta demo, en **Commands** se ejecuta **una sola vez**:

```bash
php artisan db:seed --force
```

### 7.5. Tareas programadas (scheduler)

En el lienzo del entorno, abrir la caja **App**, activar **Scheduler**, **Save** y **Deploy**.

Cloud ejecuta entonces cada minuto `php artisan schedule:run`, y Laravel lanza las tareas de `backend/routes/console.php`. Ahora mismo hay tres:

| Comando | Cuándo | Qué hace |
|---|---|---|
| `sanctum:prune-expired --hours=24` | Cada día | Borra los tokens de sesión caducados |
| `tareas:semanales` | Los lunes a las 7:00 (hora de Madrid) | MaIA prepara las tareas de la semana a quien tiene activadas las tareas automáticas |
| `base:avisos` | Los lunes a las 7:30 | Manda el correo con el material de la Base en su mínimo o por debajo a quien tiene activado el aviso (y el email confirmado) |

Sin el scheduler activado, las tareas automáticas de los lunes no se generan ni llegan los avisos de la Base.

### 7.6. Dominio

Cloud da una dirección `*.laravel.cloud` gratuita, que se gestiona en **Settings → Network**. Nectara ya no la usa (se quitó el 6 de diciembre de 2026): solo está en su dominio propio, **`nectara.es`**, registrado en Nominalia (0,61 € el primer año). Ese dominio es lo que permite que Google la indexe ([apartado 7.9](#79-buscadores-seo-y-lighthouse)).

Pasos para conectar un dominio propio:
1. En **Settings → Network → Add domain**, escribir `nectara.es` y dejar activada la redirección de `www` al dominio sin `www`, que viene por defecto.
2. Cloud muestra los registros DNS que necesita. En la zona DNS del proveedor (en Nominalia, «Gestión DNS»):
   - registro **A** de `@` (el dominio sin nada delante) → la IP que da Cloud (`103.133.1.1`);
   - registro **A** de `www` → la misma IP. Si `www` era un CNAME, hay que borrarlo antes: un mismo nombre no puede tener CNAME y A a la vez.
   - Se pone un TTL bajo, de 300 segundos, para poder corregir rápido un error.
   - **No hay que tocar** los registros del correo (MX, SPF, DKIM, DMARC…): si se borran, deja de funcionar el correo del dominio.
3. Un dominio `.es` recién comprado tarda unas horas en activarse en el registro de los `.es` (nic.es). Hasta entonces Cloud no puede verificarlo. Después, la verificación y el certificado HTTPS se hacen solos, normalmente en unos 15 minutos.
4. Se cambia `APP_URL` a `https://nectara.es` en las variables de entorno ([apartado 5](#5-variables-de-entorno)) y se vuelve a desplegar.

Cloud pone el certificado HTTPS y redirige `http` a `https` sin configurar nada más. Las URL canónicas, el sitemap y `robots.txt` apuntan a `nectara.es`, que es la única dirección de la aplicación.

### 7.7. Comprobar el despliegue

| Prueba | Resultado esperado |
|---|---|
| Abrir https://nectara.es | Pantalla de inicio de sesión |
| Recargar (F5) en `/apiarios` | La misma página, no un error 404 |
| Abrir `/api/user` sin sesión | `{"message":"Unauthenticated."}` (401) |
| Abrir `/api/no-existe` | Error 404 en JSON, **sin** código ni rutas de archivos (eso indicaría `APP_DEBUG=true`) |
| Abrir `/assets/no-existe.js` | Error 404, **no** la página de inicio |
| Ejecutar `curl.exe -I https://nectara.es` | `Cache-Control` con `no-cache` y sin `Last-Modified` |
| Abrir `/.well-known/security.txt` | Texto plano con `Contact:` (a quién avisar de un fallo de seguridad) |
| Pedir el enlace en «¿Has olvidado la contraseña?» con una cuenta de correo real | Llega el correo, y su enlace empieza por `https://nectara.es` |
| Registrar una cuenta con un correo real y pulsar **Confirmar mi email** en el de bienvenida | El enlace empieza por `https://nectara.es/verificar-correo`; al pulsar el botón de la página, desaparece la franja amarilla |
| Preguntar algo a MaIA con el email confirmado | Respuesta de la IA, no «El asistente no está disponible» |
| Dictar o escribir una revisión en MaIA → Revisión | Sale la ficha «Revisión entendida por MaIA»; al guardarla aparece en «Revisiones dictadas» |

El `security.txt` está en `frontend/public/.well-known/` y caduca en la fecha de su línea `Expires:`. **Hay que renovarla cada año**, como mucho a un año vista: si caduca, quien encuentre un fallo entenderá que el contacto ya no vale.

### 7.8. Nombrar un administrador

Igual que en local ([apartado 4.1](#41-nombrar-un-administrador)): primero se registra la cuenta en https://nectara.es y después, en **Commands**, se ejecuta:

```bash
php artisan tinker --execute 'App\Models\User::where("email", "admin@ejemplo.com")->update(["rol" => "admin"]);'
```

Aquí sí funciona en una sola línea, porque Cloud ejecuta los comandos en Linux. Después, basta con que esa cuenta recargue la página.

Cada vez que un administrador borra una cuenta, el log guarda una línea como `Admin 2 borró la cuenta 7` (solo los números de cuenta, sin nombres ni emails). Se ve en **Logs**, siempre que `LOG_LEVEL` sea `notice` o más bajo ([apartado 5](#5-variables-de-entorno)).

### 7.9. Buscadores (SEO) y Lighthouse

**Notas de Lighthouse en producción** (Chrome, modo móvil):

| Dirección | Rendimiento | Accesibilidad | Prácticas recomendadas | SEO |
|---|---|---|---|---|
| `https://nectara.es` (05/12/2026) | 100 | 100 | 92 | 100 |
| Dirección `*.laravel.cloud` de Cloud (04/12/2026, antes del dominio propio; ya retirada) | 98 | 100 | 81 | 69 |

Por qué cambian y por qué no llegan todas a 100 (el detalle va más abajo):
- **SEO (69 → 100):** Laravel Cloud marca todas las direcciones `*.laravel.cloud` como no indexables (`noindex`). No depende del código: solo se arregla con un dominio propio. En `nectara.es` ya no está esa cabecera y la nota sube a 100.
- **Prácticas recomendadas (92):** Cloudflare mete en la página un script que la CSP de Nectara bloquea, y Lighthouse lo cuenta como error de consola. Para subir la nota habría que permitir scripts dentro del HTML (`'unsafe-inline'`), lo que quitaría la protección contra XSS. Se prefiere la seguridad a la nota.

Además, axe-core 4.14 (normas WCAG 2.0, 2.1 y 2.2, niveles A y AA) no encuentra ninguna infracción ni en las páginas públicas (`/login`, `/registro` y las tres legales) ni en las privadas (panel, apiarios, ficha de apiario, ficha de colmena, las tres pestañas de MaIA y perfil). En las privadas deja algunos contrastes de color «por revisar»: es el texto que va sobre los paisajes de fondo, porque axe no sabe medir el contraste encima de una imagen.

**Lo que tiene Nectara para los buscadores:**
- `frontend/public/robots.txt` deja rastrear todo menos `/api/` y apunta a `sitemap.xml`, que lista las páginas públicas.
- Cada página tiene su título, su descripción y su URL canónica propia, además de datos estructurados (schema.org) e imagen para compartir en redes (`og-nectara.png`).
- Antes del dominio propio, la dirección de Cloud se verificó en **Google Search Console** (tipo «Prefijo de URL») con el archivo `frontend/public/google1e83da7b7b7768cf.html`. Al quitar esa dirección, esa propiedad ya no sirve.
- `nectara.es` está verificado en Search Console como propiedad de tipo **Dominio** (05/12/2026), que cubre también `www` y `http`. Se verifica con un registro TXT `google-site-verification=...` en la zona DNS de Nominalia (se comprueba con `nslookup -type=TXT nectara.es`). **No hay que borrar ese registro**: Google lo vuelve a comprobar de vez en cuando. En esa propiedad está enviado el sitemap `https://nectara.es/sitemap.xml`.

**Por qué hace falta el dominio propio:** Laravel Cloud añade la cabecera `X-Robots-Tag: noindex, nofollow` a todas las direcciones `*.laravel.cloud`, para que los entornos de prueba no salgan en los buscadores. La cabecera no se puede quitar desde la aplicación. Por eso Google no la indexaba y Lighthouse bajaba la nota de SEO a 69 con el aviso «La página no se puede indexar». En un dominio propio Cloud no añade esa cabecera: se comprueba con `curl -I https://nectara.es`, que no debe mostrar `X-Robots-Tag`.

**Por qué Lighthouse no da 100 en «Prácticas recomendadas»** (81 en la dirección de Cloud, 92 en `nectara.es`): Cloudflare, que está delante de Laravel Cloud, inserta en la página un script propio (`challenge-platform`) escrito dentro del HTML. La política de seguridad de contenidos (CSP) de Nectara solo permite scripts de su propio dominio (`script-src 'self'`, en `backend/app/Http/Middleware/SecurityHeaders.php`), así que el navegador lo bloquea. Eso deja un error en la consola y el aviso de que `StorageType.persistent` está obsoleto, y los dos restan puntos. Se ha decidido no tocarlo: para que pasara habría que permitir scripts dentro del HTML (`'unsafe-inline'`), y eso quitaría la protección contra la inyección de código (XSS), que vale más que la nota. Los avisos del apartado «Confianza y seguridad» de Lighthouse (CSP, HSTS, COOP, X-Frame-Options, Trusted Types) son informativos y no cambian la puntuación.

### 7.10. Correo (Resend)

El correo de bienvenida (que lleva el enlace para confirmar el email), los siguientes enlaces de confirmación y el de recuperar la contraseña los envía [Resend](https://resend.com) (el paquete `resend/resend-php` ya está en `composer.json`). Hay que configurarlo **antes** de publicar esa función: sin él, la página dice que el correo va en camino, pero no llega, y las cuentas nuevas no pueden usar MaIA porque no reciben el enlace.

1. **Cuenta y dominio.** En Resend, **Domains → Add domain**: `correo.nectara.es`, región **Ireland (eu-west-1)**. Se usa un subdominio, como recomienda Resend, para no mezclar estos envíos con el correo normal de `nectara.es`.
2. **DNS.** Resend muestra los registros que necesita. Se **añaden** en la zona DNS de Nominalia, copiados tal cual. Si el panel de DNS añade solo `.nectara.es` al final, no hay que escribirlo dos veces. **No se toca ni se borra** ninguno de los que ya hay (MX de `nectara.es`, TXT de Google…). La recepción (**Enable receiving**) se deja **desactivada**: Nectara solo envía, y con ella activada Resend pide un registro MX más y el dominio no llega a **Verified**.
3. Cuando Resend marque el dominio como **Verified**, en Laravel Cloud: **Settings → Integrations → Resend → Connect**.
4. En el entorno, **Add resource → Emails**: elegir el dominio y poner de remitente `no-responder@correo.nectara.es` y el nombre `Nectara`. Cloud crea la clave y rellena `RESEND_API_KEY`, `MAIL_MAILER`, `MAIL_FROM_ADDRESS` y `MAIL_FROM_NAME`. Si alguna ya estaba puesta a mano en el entorno, se quita, porque las escritas a mano tienen prioridad.
5. Comprobar que `APP_URL` es `https://nectara.es` y volver a desplegar.

En Resend hay que dejar desactivado el seguimiento de aperturas y clics (viene así por defecto): no hace falta, y el de clics cambiaría el enlace de la contraseña para pasar por otro servidor.

El plan gratuito permite 100 correos al día y 3.000 al mes. Aunque la región de envío sea Irlanda, Resend guarda los datos de la cuenta y los registros de envío en Estados Unidos: por eso figura en la política de privacidad.

## 8. Problemas habituales

| Síntoma | Causa | Solución |
|---|---|---|
| «No se pudo conectar con el servidor» al entrar | Laravel no está arrancado | `php artisan serve` en `backend/` |
| Error `SQLSTATE[HY000] [2002]` | MySQL apagado | Arrancar MySQL en XAMPP |
| Error `Unknown database 'nectara_app'` | Falta crear la base de datos | [Apartado 3.2](#32-crear-la-base-de-datos) |
| `db:seed` falla con `Duplicate entry 'demo@nectara.test'` | La demo ya existe | Nada que hacer, o `php artisan migrate:fresh --seed` para empezar de cero |
| La versión compilada llama a `C:/Program Files/Git/api` | Se compiló desde Git Bash | Compilar desde PowerShell |
| Error «No application encryption key has been specified» | Falta `APP_KEY` | `php artisan key:generate` |
| En local, MaIA contesta «Modo prueba…» | No hay `OPENROUTER_API_KEY` en el `.env` | Añadir la clave al `.env` |
| En producción, MaIA dice «no está disponible» siempre | Falta la clave (el log dice `Falta OPENROUTER_API_KEY`), la clave es incorrecta (401), no quedan créditos (402) o el modelo ya no existe (404) | Revisar en **Logs** de Cloud el mensaje `Asistente IA:`, corregir la variable y volver a desplegar |
| MaIA responde «confirma antes tu email» (403) | La cuenta no ha confirmado su email. Las que ya existían las confirma una migración | Abrir el enlace del correo o pulsar **Reenviar correo**. Si la cuenta es anterior a esta función, falta `php artisan migrate` |
| MaIA tarda mucho o da error de tiempo | El modelo está saturado o es demasiado lento | Volver a preguntar pasado un rato, o cambiar `OPENROUTER_MODEL` por uno más rápido |
| No llega el correo de bienvenida, el de confirmar el email, el de recuperar la contraseña o el aviso de la Base | En local es lo normal (`MAIL_MAILER=log`): el enlace está en `backend/storage/logs/laravel.log`. En producción: está en spam, el email no tiene cuenta, se pidió otro hace menos de un minuto, se agotó el cupo diario o falta configurar Resend | Mirar **Emails** en Resend y **Logs** en Cloud, y repasar el [apartado 7.10](#710-correo-resend) |
| Demasiados intentos al iniciar sesión | Límite de 6 intentos por minuto | Esperar un minuto |
| El dictado por voz no aparece | El navegador no lo admite | Usar Chrome o Edge |
