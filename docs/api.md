# Referencia de la API de Nectara

API REST de Laravel que consume el frontend en React. Todas las rutas empiezan por `/api` y devuelven JSON.

*Generada a partir de `php artisan route:list --path=api` (56 rutas). Si se añade una ruta, hay que añadirla aquí.*

---

## Cómo se usa

**Autenticación.** `POST /api/login` (o `/api/register`) devuelve `{ user, token }`. El resto de peticiones llevan la cabecera:

```
Authorization: Bearer <token>
Accept: application/json
```

El token dura **8 horas**, o **30 días** si el login se hace con `recordar: true`. Los caducados se borran cada día (`sanctum:prune-expired`).

**Roles.** Cada usuario es `apicultor` o `admin` (columna `users.rol`):
- **Apicultor:** gestión apícola y MaIA. Lo comprueba el Gate `apicultor`.
- **Admin:** solo la zona de administración. Lo comprueba el Gate `administrar`.

Los dos pueden gestionar su propia cuenta.

**Límites de peticiones.** Cada límite tiene nombre propio, así que agotar uno no bloquea los demás. Si se supera, la API responde 429.

| Nombre | Límite | Rutas |
|---|---|---|
| `acceso` | 6 por minuto | registro e inicio de sesión |
| `recuperar` | 6 por minuto | pedir el enlace para cambiar la contraseña y usarlo |
| `verificar` | 6 por minuto | confirmar el email con el enlace del correo |
| `reenviar` | 3 por hora | pedir otro correo para confirmar el email |
| `cuenta` | 6 por minuto | cambiar los datos, la contraseña o borrar la cuenta (piden la contraseña) |
| `ia` | 10 por minuto | preguntar a MaIA, interpretar revisiones dictadas y generar tareas (cada llamada cuesta dinero) |
| `borrar-apiario` | 6 por minuto | borrar un apiario (pide la contraseña) |
| `admin-borrar` | 6 por minuto | el admin borra una cuenta (pide su contraseña) |
| `materiales` | 60 por minuto | corregir un material de la Base (cada cambio de cantidad escribe en el historial) |

**Formato de las respuestas.** Los datos de la gestión apícola salen por API Resources (`app/Http/Resources/`): cada uno elige los campos que se devuelven, sin `user_id` ni `updated_at`. El objeto va sin envoltorio `{ data: ... }` y las fechas van como `AAAA-MM-DD`.

**Códigos de respuesta.**

| Código | Cuándo |
|---|---|
| 200 / 201 / 204 | Correcto / creado / borrado (sin contenido) |
| 401 | Sin token, o con un token caducado |
| 403 | El rol no puede usar la ruta (por ejemplo, un admin en la gestión apícola), falta confirmar el email (MaIA), o la acción no se permite (por ejemplo, tratar una colmena muerta) |
| 404 | No existe **o es de otro usuario**: las policies responden igual en los dos casos para no revelar que existe |
| 422 | Datos no válidos. El cuerpo trae `{ message, errors: { campo: [mensajes] } }` |
| 429 | Límite de peticiones superado |
| 503 | MaIA no está disponible (falta la clave de la IA en producción) |

---

## Públicas

| Método | Ruta | Límite | Qué hace |
|---|---|---|---|
| POST | `/register` | `acceso` | Crea una cuenta de apicultor y devuelve su token. Envía un correo de bienvenida con el enlace para confirmar el email. Rechaza contraseñas filtradas y lleva honeypot contra bots |
| POST | `/login` | `acceso` | Comprueba email y contraseña y devuelve un token nuevo (`recordar` para 30 días) |
| POST | `/password/olvidada` | `recuperar` | Envía por correo el enlace para cambiar la contraseña. Responde siempre 204, exista o no la cuenta |
| POST | `/password/restablecer` | `recuperar` | Cambia la contraseña con el `token` del correo (60 minutos, un solo uso), el `email`, `password` y `password_confirmation`. Cierra todas las sesiones y da el email por confirmado (el enlace ha llegado a ese correo) |
| POST | `/email/verificar` | `verificar` | Confirma el email con el enlace firmado del correo (`id`, `hash`, `expires` y `signature` en la URL; 24 horas). No pide sesión. Responde 204, o 422 si el enlace no es válido o ha caducado |

## Cuenta propia (cualquier usuario con sesión)

| Método | Ruta | Límite | Qué hace |
|---|---|---|---|
| GET | `/user` | — | Datos del usuario de la sesión (incluidos su rol, su `email_verified_at` —`null` si falta confirmar el email—, su `plan` —`gratis` o `premium`—, `usos_ia`, `usos_ia_restantes`, que es `null` en premium, `avisos_base`, y `apiarios_count` y `colmenas_count`) |
| POST | `/logout` | — | Revoca el token de esta sesión |
| POST | `/email/reenviar` | `reenviar` | Envía otra vez el enlace para confirmar el email. Si ya está confirmado, responde 204 sin enviar nada |
| PUT | `/user` | `cuenta` | Cambia el nombre o el email. Pide `current_password`. Un email nuevo queda sin confirmar (`email_verified_at: null`) y recibe el enlace, con un máximo de 3 correos por hora |
| PUT | `/user/password` | `cuenta` | Cambia la contraseña y cierra las sesiones de los demás dispositivos |
| DELETE | `/user` | `cuenta` | Borra la cuenta y todos sus datos. Pide la contraseña |

## Gestión apícola (solo apicultores)

### Panel

| Método | Ruta | Límite | Qué hace |
|---|---|---|---|
| GET | `/resumen` | — | Cifras del panel: apiarios, colmenas, colmenas activas y tratamientos en curso; y `materiales_bajos`, los materiales de la Base en su mínimo o por debajo (como en `GET /materiales`) |
| GET | `/copia` | — | Todos los apiarios del usuario con sus colmenas y los historiales de cada una, en una sola petición. La aplicación los guarda en el navegador para verlos sin conexión |
| GET | `/alertas` | — | Alertas del panel, de más a menos urgentes. Lista de `{tipo, nivel, apiario, colmena, texto, enlace}`: `nivel` es `alta`, `media` o `baja`; `apiario` y `colmena` son el nombre del apiario y el código de la colmena (`null` en `tareas_vencidas`); `enlace` es la ruta del frontend adonde lleva |

Tipos de `/alertas`:
- `sin_revisar`: más de 30 días sin revisión, o ninguna.
- `varroa_alta`, `huerfana` y `tareas_vencidas`: nivel alta.
- `tratamiento_termina` (termina en 3 días o menos), `estado_malo` y `sin_reina_ni_puesta`: nivel media.
- `reina_vieja` (3 años o más): nivel baja.

### Apiarios

| Método | Ruta | Límite | Qué hace |
|---|---|---|---|
| GET | `/apiarios` | — | Lista de apiarios del usuario |
| POST | `/apiarios` | — | Crea un apiario (el nombre no puede repetirse entre los del usuario). Cuenta `gratis` con 1 apiario: 422 en `nombre` |
| GET | `/apiarios/{apiario}` | — | Ficha del apiario con sus colmenas |
| PUT / PATCH | `/apiarios/{apiario}` | — | Edita el apiario |
| DELETE | `/apiarios/{apiario}` | `borrar-apiario` | Borra el apiario con todas sus colmenas. Pide la contraseña |

### Colmenas

| Método | Ruta | Límite | Qué hace |
|---|---|---|---|
| POST | `/apiarios/{apiario}/colmenas` | — | Crea colmenas en el apiario. Con `cantidad` (1-50, por defecto 1) las numera desde `codigo` (`S-04` → `S-04`…`S-53`). Los códigos de la serie que ya existen en el apiario se saltan; si existen todos (o el único, con `cantidad` 1), 422. Cuenta `gratis`: si con las nuevas pasa de 20 colmenas (en cualquier estado), 422 en `cantidad` y no se crea ninguna. Devuelve siempre una lista con las creadas |
| GET | `/colmenas/{colmena}` | — | Ficha de la colmena con su apiario y todo su historial |
| PUT | `/colmenas/{colmena}` | — | Edita la colmena (código, tipo, estado, fecha de alta, notas) |
| DELETE | `/colmenas/{colmena}` | — | Borra la colmena y su historial (sin contraseña) |

### Historial de una colmena

Se crea desde la colmena y se corrige o borra por su id. En una colmena **muerta o vendida** no se pueden añadir tratamientos, alimentaciones ni reinas (403), pero sí corregir y borrar su historial.

Los tres `POST /colmenas/{colmena}/…` de revisiones, tratamientos y alimentaciones admiten `envio_id` (opcional, un UUID que genera el cliente). Si se repite en la misma colmena no se guarda otra vez: se devuelve el registro que ya estaba, con 200 en lugar de 201.

| Método | Ruta | Límite | Qué hace |
|---|---|---|---|
| GET | `/revisiones/dictadas` | — | Las 20 últimas revisiones dictadas por voz en MaIA (`dictada: true`) de las colmenas propias, con `colmena { id, codigo, apiario { id, nombre } }` |
| POST | `/colmenas/{colmena}/revisiones` | — | Anota una revisión (no puede tener fecha futura). `dictada: true` si viene de la pestaña Revisión de MaIA |
| PUT | `/revisiones/{revision}` | — | Corrige una revisión |
| DELETE | `/revisiones/{revision}` | — | Borra una revisión |
| POST | `/colmenas/{colmena}/tratamientos` | — | Anota un tratamiento. No puede haber dos en curso con el mismo producto |
| PATCH | `/tratamientos/{tratamiento}/finalizar` | — | Pone la fecha de fin a un tratamiento en curso |
| PUT | `/tratamientos/{tratamiento}` | — | Corrige un tratamiento |
| DELETE | `/tratamientos/{tratamiento}` | — | Borra un tratamiento |
| POST | `/apiarios/{apiario}/tratamientos` | — | Anota el mismo tratamiento en varias colmenas del apiario (`colmenas: [ids]`), todos o ninguno |
| GET | `/apiarios/{apiario}/tratamientos` | — | Registro de tratamientos del apiario entre `desde` y `hasta` (opcionales), para imprimir |
| POST | `/colmenas/{colmena}/alimentaciones` | — | Anota una alimentación |
| POST | `/apiarios/{apiario}/alimentaciones` | — | Anota la misma alimentación en varias colmenas del apiario (`colmenas: [ids]`, ni muertas ni vendidas), todas o ninguna |
| PUT | `/alimentaciones/{alimentacion}` | — | Corrige una alimentación |
| DELETE | `/alimentaciones/{alimentacion}` | — | Borra una alimentación |
| POST | `/colmenas/{colmena}/reinas` | — | Registra una reina nueva; la que estaba activa se retira con la fecha de hoy |
| PUT | `/reinas/{reina}` | — | Corrige los datos de una reina |
| DELETE | `/reinas/{reina}` | — | Borra un registro de reina. Si era la activa, la colmena se queda sin reina activa |

### Base (inventario de material)

| Método | Ruta | Límite | Qué hace |
|---|---|---|---|
| GET | `/materiales` | — | Inventario del usuario, por nombre y medida |
| POST | `/materiales` | — | Añade un material (y anota el movimiento `alta`): `grupo` (`colmenar`, `envasado` o `producto`), `nombre` (hasta 100 caracteres), `medida` (opcional, hasta 50), `cantidad` (entero de 0 a 999999), `minimo` (opcional, entero de 0 a 999999: con `cantidad` igual o menor, el frontend avisa de que queda poco), `precio` (opcional, euros por unidad, de 0 a 999999.99 con 2 decimales como mucho; se devuelve como texto, `"0.35"`), `proveedor` (opcional, hasta 100) y `notas` (opcional, hasta 2000). Si el usuario ya tiene uno con el mismo nombre y medida, 422 |
| PUT / PATCH | `/materiales/{material}` | — | Corrige un material. Se envían todos los campos, también para cambiar solo la cantidad; `origen: "ajuste"` (opcional, lo mandan los botones −/+) para que el historial lo anote como ajuste y no como corrección. Si cambia la cantidad, se anota un movimiento (en una transacción que bloquea la fila, para no descuadrarse con un envasado a la vez). Límite: 60 por minuto |
| GET | `/materiales/{material}/movimientos` | — | Historial del material: los 50 últimos cambios de cantidad, del más reciente al más antiguo (`id`, `cambio` con signo, `cantidad_final`, `motivo`: `alta`, `ajuste`, `envasado` o `edicion`, y `fecha`). Material de otro, 404 |
| DELETE | `/materiales/{material}` | — | Borra un material (y su historial) |
| PUT | `/materiales/avisos` | — | Activa o desactiva el correo de los lunes con el material bajo (`activos: true/false`). Devuelve `{ "avisos_base": true/false }` |
| POST | `/materiales/envasar` | — | Descuenta al envasar: `botes` (entero de 1 a 10000) y `materiales` (ids de materiales propios del grupo `envasado`, sin repetir, como mucho 50). Resta `botes` a cada uno en un solo UPDATE que vuelve a comprobar la cantidad, y anota un movimiento `envasado` por material; si alguno no llega (o otra petición lo gastó a la vez), 422 y no cambia nada. Límite: 30 por minuto. Devuelve el inventario, como `GET /materiales` |

El inventario no tiene relación con las colmenas de los apiarios: no cuenta para el límite de la cuenta `gratis`, no va en `/copia` y MaIA no lo recibe.

### MaIA (asistente de IA)

| Método | Ruta | Límite | Qué hace |
|---|---|---|---|
| POST | `/asistente` | `ia` | Pregunta a MaIA (`pregunta`, hasta 300 caracteres) sobre los datos propios: apiarios, colmenas y el inventario de la Base (sin las notas). Guarda la consulta y devuelve `{ id, respuesta }` |
| GET | `/asistente` | — | Las 10 últimas consultas del usuario |
| POST | `/asistente/revision` | `ia` | MaIA interpreta una revisión dictada (`dictado`, hasta 300 caracteres). **No guarda nada**: devuelve `{ propuesta, colmenas }`, con la propuesta ya revisada (una colmena ajena o un valor fuera de lista se quedan en `null`) y las colmenas propias para elegir. Se guarda después con `POST /colmenas/{colmena}/revisiones` |
| DELETE | `/asistente/{id}` | — | Borra una consulta propia (204). Si es de otro usuario, 404 |
| GET | `/tareas` | — | Lista de tareas del usuario; las pendientes, por apiario y colmena (las sin colmena al final) y después por fecha |
| POST | `/tareas/generar` | `ia` | MaIA propone tareas a partir de los datos (`peticion` opcional). Como mucho 5 por vez, cada una de una colmena distinta (las generales, con `colmena_id` null, no cuentan), y 50 pendientes |
| PUT | `/tareas/automaticas` | — | Activa o desactiva las tareas semanales automáticas (`activas: true/false`) |
| PATCH | `/tareas/{tarea}` | — | Marca una tarea como hecha o pendiente (`hecha`) |
| DELETE | `/tareas/{tarea}` | — | Borra una tarea |

Con el email **sin confirmar**, las tres rutas que llaman a la IA (`POST /asistente`, `POST /asistente/revision` y `POST /tareas/generar`) responden **403** con un mensaje, sin gastar ningún uso, y no se preparan las tareas automáticas de los lunes. El resto de la API funciona igual.

Las cuentas `gratis` tienen 10 usos de MaIA: cada `POST /asistente`, cada `POST /asistente/revision`, cada `POST /tareas/generar` y cada lista automática de los lunes gasta uno (si la IA falla, se devuelve). Sin usos, esas rutas responden **403** con un mensaje para pedir el paso a premium. Las cuentas `premium` no tienen ese límite (sí el de `ia` por minuto).

## Administración (solo admin)

| Método | Ruta | Límite | Qué hace |
|---|---|---|---|
| GET | `/admin/usuarios` | — | Lista de cuentas con sus datos generales, plan y usos de MaIA (sin datos apícolas) |
| PATCH | `/admin/usuarios/{user}/plan` | — | Cambia el plan de un apicultor (`plan`: `gratis` o `premium`). Con un admin, 403. Queda en el log (solo ids) |
| DELETE | `/admin/usuarios/{user}` | `admin-borrar` | Borra una cuenta. Pide la contraseña del admin. El último admin no se puede borrar, y el borrado queda en el log de auditoría (solo ids) |
