# Gestor Multimedia y Pokédex en la Nube (AWS)

Aplicación web construida en equipo para gestionar cuentas de usuario, autenticación biométrica facial y álbumes de imágenes en la nube sobre AWS, junto con un módulo explorador de Pokémon. El proyecto resuelve el almacenamiento desacoplado de archivos multimedia, la persistencia de metadatos relacionales y el procesamiento de visión por computadora y traducción mediante servicios administrados de AWS.

---

## Arquitectura

Construimos una arquitectura cliente-servidor donde el frontend en React consume la API REST en Node.js/Express a través de un balanceador de carga (Load Balancer), además de consultar la API pública de PokeAPI para el visor principal. El backend se ejecuta en instancias Amazon EC2 y delega el almacenamiento de imágenes a Amazon S3, la persistencia de datos a Amazon RDS (MySQL), el análisis facial/visual a Amazon Rekognition y la traducción de descripciones a Amazon Translate.

Adicionalmente, el repositorio incluye un script independiente en Python ([`cosumoApi/app.py`](./cosumoApi/app.py)) orientado a la carga por lotes de cartas desde `api.pokemontcg.io` hacia una base de datos MySQL local, separado del servidor web principal.

```mermaid
flowchart LR
    U["Usuario / Navegador"] --> FE["Frontend Web (React + Vite)"]
    FE -->|"REST JSON / Base64 (VITE_API_URL)"| ELB["Load Balancer (ELB)"]
    FE -->|"GET /pokemon/{id}"| POKE["API Externa: PokeAPI"]
    ELB -->|"Distribución de tráfico y GET /health"| EC2["Instancias EC2: API Node.js + Express (18 endpoints)"]
    EC2 -->|"mysql2 (puerto 3306)"| RDS["Amazon RDS (MySQL)"]
    EC2 -->|"SDK v3: Put / Get / Delete"| S3["Amazon S3 (Bucket de imágenes)"]
    EC2 -->|"SDK v3: CompareFaces, DetectLabels, DetectText"| REK["Amazon Rekognition"]
    EC2 -->|"SDK v3: TranslateText (es, fr, de)"| TR["Amazon Translate"]
```

---

## Stack tecnológico confirmado

Las tecnologías verificadas directamente en los archivos del repositorio (`backend/package.json`, `frontend/package.json` y `cosumoApi/app.py`) son:

- **Backend web (`backend/`):** Node.js (ES Modules) con **Express `^4.21.0`**, **mysql2 `^3.11.2`**, **bcrypt `^5.1.1`**, **cors `^2.8.5`**, **dotenv `^16.4.5`** y **morgan `^1.10.0`**. SDK de AWS v3: `@aws-sdk/client-s3` (`^3.651.1`), `@aws-sdk/client-rekognition` (`^3.658.1`) y `@aws-sdk/client-translate` (`^3.658.1`). *(Nota: `multer` figura en `backend/package.json` sin uso en los controladores, y `uuid` se importa en los controladores sin estar declarado directamente en `package.json`).*
- **Frontend (`frontend/`):** **React `^18.3.1`**, **Vite `^5.4.1`**, **react-router-dom `^6.26.2`**, **react-webcam `^7.2.0`**, **react-toastify `^10.0.5`** y **react-icons `^5.3.0`** *(12 vistas, 6 componentes y 12 rutas declaradas en `frontend/src/routes/pathRoutes.jsx`; `@mui/material` y `@emotion/*` están declarados en `frontend/package.json` sin importarse en `src/`)*.
- **Script de ingesta (`cosumoApi/app.py`):** **Python** con `requests`, `mysql-connector-python` y `python-dotenv` (listados en `cosumoApi/requirements.txt`; sin servidor web Python en la rama `main`, a diferencia de lo mencionado en el manual técnico).
- **Contenedores:** No existen archivos `Dockerfile`, `docker-compose.yml` ni `.dockerignore` en el repositorio.

### Endpoints de la API (`18` en total)

| Archivo | Prefijo / Ruta | Cantidad | Descripción |
| :--- | :--- | :---: | :--- |
| `backend/app.js` | `GET /health` | 1 | Verificación de estado de la API y conexión MySQL (`SELECT 1`) para el Load Balancer |
| `backend/routes/users.routes.js` | `/api/users/*` | 7 | Login (contraseña o facial), registro, perfil por ID, actualización, activación/desactivación facial y eliminación de cuenta |
| `backend/routes/albums.routes.js` | `/api/albums/*` | 10 | CRUD de álbumes, subida/eliminación de imágenes en álbumes, fotos de perfil, análisis/traducción y OCR (`getImageText`) |

---

## Modelo de datos

En el repositorio coexisten dos definiciones de datos en MySQL:

1. **Tablas consultadas por la API Node.js (`5` tablas)** en `backend/controllers/users.controller.js` y `backend/controllers/albums.controller.js`: dan soporte al flujo de usuarios, fotografías de perfil y álbumes. *(Nota: solo `users` tiene `CREATE TABLE` en `database/ddl.sql`; las otras 4 tablas se infieren de las consultas SQL del backend).*
2. **Esquema definido en `database/ddl.sql` (`12` tablas)** para la base `card_db`: modela cartas de Pokémon TCG, ataques, costos de energía, debilidades, resistencias, precios, usuarios, imágenes de usuario y mazos. El script `cosumoApi/app.py` inserta registros en `7` de estas tablas (`cards`, `card_types`, `attacks`, `weaknesses`, `resistances`, `card_images`, `prices`).

### Resumen de tablas principales (Backend Node.js — `5` tablas)

| Tabla | Fuente confirmada | Clave / Relaciones principales | Propósito |
| :--- | :--- | :--- | :--- |
| `users` | `database/ddl.sql`, `users.controller.js` | PK `user_id`; `username` y `email` únicos | Credenciales (`password_hash`), URL/clave S3 de foto de perfil y configuración facial |
| `images` | `users.controller.js`, `albums.controller.js` | PK `image_id` | Almacena la clave/URL de la imagen en S3 (`image_url`) y su descripción |
| `user_profile_images` | `users.controller.js`, `albums.controller.js` | FK `user_id` → `users`, FK `image_id` → `images` | Relación usuario–imágenes de perfil e indicador `is_current_profile_image` |
| `albums` | `users.controller.js`, `albums.controller.js` | PK `album_id`; FK `user_id` → `users` | Álbumes creados por cada usuario |
| `album_images` | `users.controller.js`, `albums.controller.js` | FK `album_id` → `albums`, FK `image_id` → `images` | Asociación N:M entre álbumes e imágenes |

### Resumen del esquema auxiliar (`database/ddl.sql` — `12` tablas)

| Grupo | Tablas | Relaciones principales |
| :--- | :--- | :--- |
| Catálogo de cartas | `cards`, `card_images`, `card_types`, `attacks`, `energy_costs`, `weaknesses`, `resistances`, `prices` | `cards.id` es referenciada por todas las tablas hijas; `energy_costs.attack_id` referencia a `attacks.id` |
| Usuarios y mazos | `users`, `user_images`, `decks`, `deck_cards` | `user_images` y `decks` referencian a `users.user_id`; `deck_cards` une `decks.deck_id` y `cards.id` |

---

## Servicios de AWS usados

| Servicio AWS | Evidencia en el repositorio | Uso en la aplicación |
| :--- | :--- | :--- |
| **Amazon S3** | `@aws-sdk/client-s3` en `backend/controllers/users.controller.js` y `albums.controller.js`; `BUCKET_NAME` en `backend/config.js` | Almacenamiento de imágenes codificadas desde Base64 bajo los prefijos `Fotos_Perfil/`, `Fotos_Reconocimiento_Facial/` y `Fotos_Publicadas/`, más lectura y eliminación de objetos |
| **Amazon Rekognition** | `@aws-sdk/client-rekognition` en `users.controller.js` y `albums.controller.js` | `CompareFacesCommand` (login facial con umbral de similitud `90`), `DetectLabelsCommand` (hasta 10 etiquetas con confianza mínima `75`) y `DetectTextCommand` (extracción de texto en imágenes) |
| **Amazon Translate** | `@aws-sdk/client-translate` en `albums.controller.js` | `TranslateTextCommand` con detección automática de idioma origen (`auto`) hacia español (`es`), francés (`fr`) y alemán (`de`) para descripciones de imágenes |
| **Amazon RDS (MySQL)** | `mysql2` en `backend/database/connection.js`; host RDS configurado en `backend/config.js` | Base de datos relacional para cuentas, metadatos de imágenes, rutas S3 y álbumes |
| **Elastic Load Balancing (ELB)** | `VITE_API_URL` en `frontend/.env.example` y endpoint `GET /health` en `backend/app.js` | Balanceo de peticiones HTTP desde el frontend hacia el backend y verificación periódica de disponibilidad |
| **Amazon EC2** | Arquitectura de despliegue del servidor `backend/` (puerto configurable en `backend/config.js` y health check en `backend/app.js`) | Alojamiento y ejecución de las instancias con la API REST en Node.js/Express |

---

## Seguridad

- **Contraseñas:** En `backend/controllers/users.controller.js`, las contraseñas se almacenan con hash mediante `bcrypt` (10 rondas de *salt*) y se validan con `bcrypt.compare` tanto en el inicio de sesión como al actualizar perfil, activar/desactivar reconocimiento facial o eliminar la cuenta.
- **Autenticación:** El inicio de sesión soporta contraseña o comparación facial con Amazon Rekognition (`SimilarityThreshold: 90`). Las rutas del backend no implementan validación de tokens JWT ni middleware de autorización; el cliente conserva `id` y `username` en `localStorage`.
- **Permisos IAM:** El repositorio no contiene definiciones de roles ni políticas de IAM. El acceso a S3, Rekognition y Translate se realiza mediante credenciales configuradas por variables de entorno (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`) en `backend/config.js`, o mediante la cadena de credenciales por defecto de AWS SDK v3 (como un IAM Role en EC2) si las llaves estáticas no se definen.
- **Security Groups y red:** No hay plantillas de infraestructura ni reglas de Security Groups definidas en código. En la capa de aplicación, `backend/app.js` habilita CORS con `origin: '*'` y `backend/database/connection.js` conecta con MySQL por el puerto `3306`.

---

## Cómo ejecutarlo o desplegarlo

### Requisitos previos

- Node.js y npm
- Base de datos MySQL (local o Amazon RDS) con las tablas `users`, `images`, `user_profile_images`, `albums` y `album_images`
- Cuenta AWS con un bucket S3 creado y permisos para S3, Rekognition y Translate
- Python 3 (solo si se desea ejecutar el script `cosumoApi/app.py`)

### 1. Backend (`backend/`)

1. Instala las dependencias (incluyendo `uuid`, importado en los controladores aunque omitido en `backend/package.json`):
   ```bash
   cd backend
   npm install
   npm install uuid
   ```
2. Copia `backend/.env.example` a `backend/.env` y completa tus credenciales (las variables `.env` están ignoradas en `.gitignore`):
   ```bash
   cp .env.example .env
   ```
   Variables requeridas en `backend/.env`:
   ```env
   PORT=8080
   DB_USER=tu_usuario_mysql
   DB_PASSWORD=tu_password_mysql
   DB_SERVER=tu_host_rds_o_localhost
   DB_DATABASE=semi1_p2
   DB_PORT=3306
   AWS_ACCESS_KEY_ID=tu_access_key
   AWS_SECRET_ACCESS_KEY=tu_secret_key
   AWS_REGION=us-east-1
   BUCKET_NAME=nombre_de_tu_bucket_s3
   ```
3. Inicia el servidor desde `backend/` *(el punto de entrada real es `index.js`, no `src/index.js` como indican los scripts de `package.json`)*:
   ```bash
   node index.js
   ```
4. Verifica disponibilidad en `GET http://localhost:8080/health`.

### 2. Frontend (`frontend/`)

1. Instala dependencias, copia `frontend/.env.example` a `frontend/.env` y apunta `VITE_API_URL` a la URL base de la API (con prefijo `/api` si se consume directamente el backend local sin reescritura en el balanceador):
   ```bash
   cd frontend
   npm install
   cp .env.example .env
   ```
   ```env
   VITE_API_URL=http://localhost:8080/api
   ```
2. Ejecuta en desarrollo o genera el compilado estático (`dist/`):
   ```bash
   npm run dev
   # o para producción:
   npm run build
   ```

### 3. Base de datos y script de ingesta (`database/` y `cosumoApi/`)

- `database/ddl.sql` crea la base `card_db` (12 tablas).
- `cosumoApi/app.py` se ejecuta como script independiente tras instalar dependencias y configurar `cosumoApi/.env`:
  ```bash
  cd cosumoApi
  pip install -r requirements.txt
  cp .env.example .env
  python app.py
  ```

---

## Estructura de carpetas

```text
├── .gitignore
├── Manual de Usuario .pdf
├── Manual técnico.pdf
├── README.md
├── backend/
│   ├── .env.example
│   ├── .gitignore
│   ├── app.js
│   ├── config.js
│   ├── index.js
│   ├── package.json
│   ├── controllers/
│   │   ├── albums.controller.js
│   │   └── users.controller.js
│   ├── database/
│   │   └── connection.js
│   └── routes/
│       ├── albums.routes.js
│       └── users.routes.js
├── cosumoApi/
│   ├── .env.example
│   ├── .gitignore
│   ├── app.py
│   └── requirements.txt
├── database/
│   └── ddl.sql
└── frontend/
    ├── .env.example
    ├── .gitignore
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── components/
        │   ├── AlbumsGallery.jsx
        │   ├── ImageModal.jsx
        │   ├── ModalWebCam.jsx
        │   ├── Navbar.jsx
        │   ├── PokemonCard.jsx
        │   ├── ProfilePhotoGallery.jsx
        │   └── styles/
        ├── routes/
        │   └── pathRoutes.jsx
        └── views/
            ├── AccountDeletion.jsx
            ├── AccountSettings.jsx
            ├── AlbumGallery.jsx
            ├── EditAlbums.jsx
            ├── EditUserInfo.jsx
            ├── ExtractText.jsx
            ├── FacialRecognition.jsx
            ├── HomePage.jsx
            ├── Login.jsx
            ├── Pokedex.jsx
            ├── RegisterUser.jsx
            ├── UploadImage.jsx
            └── styles/
```

---

## Mi aporte

Dentro del equipo de 4 integrantes asumí dos frentes principales:

- **Infraestructura en Amazon EC2 y Load Balancer:** Configuré las instancias EC2 para el despliegue del backend en Node.js y el Elastic Load Balancer para distribuir las peticiones entrantes hacia el servicio, integrando la verificación de disponibilidad mediante la ruta `GET /health` ([`backend/app.js`](./backend/app.js)) y enlazando la URL del balanceador con el cliente mediante `VITE_API_URL` ([`frontend/.env.example`](./frontend/.env.example)).
- **Desarrollo del Frontend:** Construí la interfaz web en React 18 y Vite compuesta por **12 vistas**, **6 componentes** y **12 rutas** ([`frontend/src/routes/pathRoutes.jsx`](./frontend/src/routes/pathRoutes.jsx)), incluyendo la captura de fotografías con cámara web mediante `react-webcam` ([`ModalWebCam.jsx`](./frontend/src/components/ModalWebCam.jsx)), la galería de álbumes y perfil, la extracción de texto, la visualización de etiquetas y traducciones, y el consumo de PokeAPI en la pantalla principal ([`HomePage.jsx`](./frontend/src/views/HomePage.jsx)).

Proyecto en equipo del curso de Seminario de Sistemas 1
