-- =====================================================================
--  NECTARA — Script de base de datos (MySQL 8 / MariaDB 10.4+)
--  Refleja las migraciones de backend/database/migrations; en la app
--  la base se crea con `php artisan migrate`, este script es para la
--  documentación y para crearla a mano si hiciera falta.
--  Nombres y tipos compatibles con las convenciones de Laravel/Eloquent:
--  tablas en plural, PK `id` BIGINT UNSIGNED, FK `<modelo>_id`,
--  `created_at` / `updated_at`.
-- =====================================================================

DROP DATABASE IF EXISTS nectara_app;
CREATE DATABASE nectara_app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE nectara_app;

-- ---------------------------------------------------------------------
-- USERS (migración por defecto de Laravel + columnas `rol` y `tareas_automaticas`)
-- ---------------------------------------------------------------------
CREATE TABLE users (
    id                BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name              VARCHAR(255) NOT NULL,
    email             VARCHAR(255) NOT NULL UNIQUE,
    email_verified_at TIMESTAMP NULL,
    password          VARCHAR(255) NOT NULL,
    remember_token    VARCHAR(100) NULL,
    rol               ENUM('apicultor','admin') NOT NULL DEFAULT 'apicultor',
    plan              VARCHAR(10) NOT NULL DEFAULT 'gratis',  -- gratis | premium (lo cambia el administrador)
    usos_ia           SMALLINT UNSIGNED NOT NULL DEFAULT 0,   -- usos de MaIA gastados en la cuenta gratuita
    tareas_automaticas BOOLEAN NOT NULL DEFAULT FALSE,  -- MaIA propone tareas cada semana
    created_at        TIMESTAMP NULL,
    updated_at        TIMESTAMP NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- APIARIOS: cada usuario tiene uno o varios
-- ---------------------------------------------------------------------
CREATE TABLE apiarios (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT UNSIGNED NOT NULL,
    nombre      VARCHAR(100) NOT NULL,
    ubicacion   VARCHAR(255) NULL,
    descripcion TEXT NULL,
    created_at  TIMESTAMP NULL,
    updated_at  TIMESTAMP NULL,
    CONSTRAINT fk_apiarios_user FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY uq_apiario_nombre_usuario (user_id, nombre)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- COLMENAS: pertenecen a un apiario
-- ---------------------------------------------------------------------
CREATE TABLE colmenas (
    id         BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    apiario_id BIGINT UNSIGNED NOT NULL,
    codigo     VARCHAR(30) NOT NULL,              -- identificador visible (ej. "A-01")
    tipo       ENUM('layens','langstroth','dadant','perfeccion','otro') NOT NULL DEFAULT 'langstroth',
    estado     ENUM('activa','huerfana','enjambrada','muerta','vendida') NOT NULL DEFAULT 'activa',
    fecha_alta DATE NULL,
    notas      TEXT NULL,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    CONSTRAINT fk_colmenas_apiario FOREIGN KEY (apiario_id)
        REFERENCES apiarios(id) ON DELETE CASCADE,
    UNIQUE KEY uq_colmena_codigo_apiario (apiario_id, codigo)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- REINAS: historial de reinas de cada colmena (solo una activa)
-- ---------------------------------------------------------------------
CREATE TABLE reinas (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    colmena_id      BIGINT UNSIGNED NOT NULL,
    anio_nacimiento YEAR NULL,
    marcada         BOOLEAN NOT NULL DEFAULT FALSE,
    color_marca     ENUM('blanco','amarillo','rojo','verde','azul') NULL,
    origen          ENUM('propia','comprada','enjambre','desconocido') NOT NULL DEFAULT 'desconocido',
    activa          BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_retirada  DATE NULL,
    created_at      TIMESTAMP NULL,
    updated_at      TIMESTAMP NULL,
    CONSTRAINT fk_reinas_colmena FOREIGN KEY (colmena_id)
        REFERENCES colmenas(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- REVISIONES: inspecciones periódicas de una colmena
-- ---------------------------------------------------------------------
CREATE TABLE revisiones (
    id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    colmena_id     BIGINT UNSIGNED NOT NULL,
    fecha          DATE NOT NULL,
    reina_vista    BOOLEAN NOT NULL DEFAULT FALSE,
    hay_puesta     BOOLEAN NOT NULL DEFAULT FALSE,   -- huevos / cría joven
    cuadros_cria   TINYINT UNSIGNED NULL,
    cuadros_miel   TINYINT UNSIGNED NULL,
    nivel_varroa   ENUM('nulo','bajo','medio','alto') NULL,
    temperamento   ENUM('tranquila','normal','agresiva') NULL,
    estado_general ENUM('bueno','regular','malo') NOT NULL DEFAULT 'bueno',
    observaciones  TEXT NULL,
    dictada        BOOLEAN NOT NULL DEFAULT FALSE,   -- revisión dictada por voz en MaIA
    envio_id       CHAR(36) NULL,   -- UUID del navegador: evita duplicar un envío repetido
    created_at     TIMESTAMP NULL,
    updated_at     TIMESTAMP NULL,
    CONSTRAINT fk_revisiones_colmena FOREIGN KEY (colmena_id)
        REFERENCES colmenas(id) ON DELETE CASCADE,
    UNIQUE KEY uq_revisiones_envio (colmena_id, envio_id),
    INDEX idx_revisiones_fecha (colmena_id, fecha)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- TRATAMIENTOS: sanitarios (principalmente varroa)
-- ---------------------------------------------------------------------
CREATE TABLE tratamientos (
    id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    colmena_id     BIGINT UNSIGNED NOT NULL,
    producto       VARCHAR(100) NOT NULL,
    materia_activa VARCHAR(100) NULL,
    motivo         ENUM('varroa','nosemosis','loque','otro') NOT NULL DEFAULT 'varroa',
    dosis          VARCHAR(50) NULL,
    fecha_inicio   DATE NOT NULL,
    fecha_fin      DATE NULL,                     -- NULL = tratamiento en curso
    observaciones  TEXT NULL,
    envio_id       CHAR(36) NULL,   -- UUID del navegador: evita duplicar un envío repetido
    created_at     TIMESTAMP NULL,
    updated_at     TIMESTAMP NULL,
    CONSTRAINT fk_tratamientos_colmena FOREIGN KEY (colmena_id)
        REFERENCES colmenas(id) ON DELETE CASCADE,
    UNIQUE KEY uq_tratamientos_envio (colmena_id, envio_id),
    INDEX idx_tratamientos_fecha (colmena_id, fecha_inicio)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- ALIMENTACIONES
-- ---------------------------------------------------------------------
CREATE TABLE alimentaciones (
    id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    colmena_id    BIGINT UNSIGNED NOT NULL,
    fecha         DATE NOT NULL,
    tipo          ENUM('jarabe_1_1','jarabe_2_1','candy','polen','otro') NOT NULL,
    cantidad      DECIMAL(6,2) NOT NULL,
    unidad        ENUM('kg','l') NOT NULL DEFAULT 'kg',
    observaciones TEXT NULL,
    envio_id      CHAR(36) NULL,   -- UUID del navegador: evita duplicar un envío repetido
    created_at    TIMESTAMP NULL,
    updated_at    TIMESTAMP NULL,
    CONSTRAINT fk_alimentaciones_colmena FOREIGN KEY (colmena_id)
        REFERENCES colmenas(id) ON DELETE CASCADE,
    UNIQUE KEY uq_alimentaciones_envio (colmena_id, envio_id),
    INDEX idx_alimentaciones_fecha (colmena_id, fecha)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- CONSULTAS_IA: historial del asistente (útil para la memoria y la demo)
-- ---------------------------------------------------------------------
CREATE TABLE consultas_ia (
    id         BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id    BIGINT UNSIGNED NOT NULL,
    pregunta   TEXT NOT NULL,
    respuesta  TEXT NULL,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    CONSTRAINT fk_consultas_user FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- TAREAS: lista de tareas del apicultor, propuestas por MaIA o anotadas
-- ---------------------------------------------------------------------
CREATE TABLE tareas (
    id         BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id    BIGINT UNSIGNED NOT NULL,
    colmena_id BIGINT UNSIGNED NULL,                -- NULL = tarea general, no de una colmena
    titulo     VARCHAR(255) NOT NULL,
    detalle    TEXT NULL,
    fecha      DATE NULL,
    hecha      BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    CONSTRAINT fk_tareas_user FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE,
    -- Si se borra la colmena, la tarea se queda como general
    CONSTRAINT fk_tareas_colmena FOREIGN KEY (colmena_id)
        REFERENCES colmenas(id) ON DELETE SET NULL,
    INDEX idx_tareas_pendientes (user_id, hecha)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- MATERIALES: inventario de la Base (material guardado, no las colmenas de los apiarios)
-- ---------------------------------------------------------------------
CREATE TABLE materiales (
    id         BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id    BIGINT UNSIGNED NOT NULL,
    grupo      ENUM('colmenar','envasado') NOT NULL,
    nombre     VARCHAR(100) NOT NULL,               -- libre: "Cuadros", "Botes de cristal"...
    medida     VARCHAR(50) NULL,                    -- "Layens", "500 g"...
    cantidad   INT UNSIGNED NOT NULL,               -- en unidades enteras
    minimo     INT UNSIGNED NULL,                   -- aviso de «queda poco»; NULL = sin aviso
    notas      TEXT NULL,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    CONSTRAINT fk_materiales_user FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;


-- =====================================================================
--  DATOS DE EJEMPLO
--  Usuario de prueba: demo@nectara.test / demo1234 (persona inventada)
-- =====================================================================
INSERT INTO users (name, email, email_verified_at, password, created_at, updated_at) VALUES
('Cuenta Demostración', 'demo@nectara.test', NOW(),
 '$2y$12$BJlvmVhuK/HOm1NBO4wd8.8AJd0VQnVBRIpRPkDJIYqH/tcC4lU3K', NOW(), NOW());

INSERT INTO apiarios (user_id, nombre, ubicacion, descripcion, created_at, updated_at) VALUES
(1, 'Apiario do Souto', 'Ribeira Sacra', 'Zona de castaños, orientado al sur', NOW(), NOW()),
(1, 'Apiario da Serra', 'Serra do Courel', 'Zona de brezo, altitud media', NOW(), NOW());

INSERT INTO colmenas (apiario_id, codigo, tipo, estado, fecha_alta, notas, created_at, updated_at) VALUES
(1, 'S-01', 'langstroth', 'activa',   '2025-04-10', NULL, NOW(), NOW()),
(1, 'S-02', 'langstroth', 'activa',   '2025-04-10', NULL, NOW(), NOW()),
(1, 'S-03', 'layens',     'huerfana', '2025-05-02', 'Sin reina desde septiembre', NOW(), NOW()),
(2, 'C-01', 'dadant',     'activa',   '2024-06-15', NULL, NOW(), NOW()),
(2, 'C-02', 'dadant',     'muerta',   '2024-06-15', 'Perdida en invierno', NOW(), NOW());

INSERT INTO reinas (colmena_id, anio_nacimiento, marcada, color_marca, origen, activa, created_at, updated_at) VALUES
(1, 2025, TRUE,  'azul',     'comprada', TRUE, NOW(), NOW()),
(2, 2024, TRUE,  'verde',    'propia',   TRUE, NOW(), NOW()),
(4, 2023, FALSE, NULL,       'enjambre', TRUE, NOW(), NOW());

INSERT INTO revisiones (colmena_id, fecha, reina_vista, hay_puesta, cuadros_cria, cuadros_miel, nivel_varroa, temperamento, estado_general, observaciones, created_at, updated_at) VALUES
(1, '2026-09-05', TRUE,  TRUE,  5, 4, 'bajo',  'tranquila', 'bueno',   NULL, NOW(), NOW()),
(1, '2026-10-10', TRUE,  TRUE,  4, 5, 'medio', 'tranquila', 'bueno',   'Preparar invernada', NOW(), NOW()),
(2, '2026-10-10', FALSE, TRUE,  3, 3, 'alto',  'normal',    'regular', 'Tratar varroa cuanto antes', NOW(), NOW()),
(3, '2026-10-12', FALSE, FALSE, 0, 2, 'medio', 'agresiva',  'malo',    'Huérfana, valorar unir con S-01', NOW(), NOW()),
(4, '2026-10-15', TRUE,  TRUE,  6, 6, 'bajo',  'normal',    'bueno',   NULL, NOW(), NOW());

INSERT INTO tratamientos (colmena_id, producto, materia_activa, motivo, dosis, fecha_inicio, fecha_fin, observaciones, created_at, updated_at) VALUES
(1, 'Apivar',      'amitraz',       'varroa', '2 tiras', '2026-08-20', '2026-10-01', NULL, NOW(), NOW()),
(2, 'Ácido oxálico','ácido oxálico','varroa', '5 ml/calle', '2026-10-12', NULL, 'Tratamiento en curso', NOW(), NOW());

INSERT INTO alimentaciones (colmena_id, fecha, tipo, cantidad, unidad, observaciones, created_at, updated_at) VALUES
(1, '2026-10-10', 'jarabe_2_1', 2.00, 'l',  'Refuerzo de otoño', NOW(), NOW()),
(3, '2026-10-12', 'candy',      1.00, 'kg', NULL, NOW(), NOW()),
(4, '2026-10-15', 'jarabe_2_1', 3.00, 'l',  NULL, NOW(), NOW());

INSERT INTO tareas (user_id, colmena_id, titulo, detalle, fecha, hecha, created_at, updated_at) VALUES
(1, 2, 'Finalizar el tratamiento de oxálico', 'Revisar la caída de varroa antes de retirarlo', '2026-11-12', FALSE, NOW(), NOW());
