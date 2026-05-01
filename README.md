# front-kard

Frontend de Kard construido con Next.js 16, React 19 y Tailwind CSS 4.

---

## Requisitos previos

- Node.js 18 o superior
- npm 9 o superior

Verificá que los tenés instalados:

```bash
node --version
npm --version
```

---

## 1. Clonar el repositorio

```bash
git clone <url-del-repo>
cd front-kard
```

---

## 2. Instalar dependencias

```bash
npm install
```

---

## 3. Configurar variables de entorno

Creá un archivo `.env.local` en la raíz del proyecto:

```bash
cp .env.example .env.local
```

Completá los valores en `.env.local`:

```env
# Google OAuth (mismas credenciales que el back)
GOOGLE_CLIENT_ID=...apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-...

# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=una_clave_secreta_larga_y_aleatoria

# URL del backend
NEXT_PUBLIC_API_URL=http://localhost:8000
```

> **Importante:** El frontend requiere que el backend esté corriendo en el puerto 8000. Levantá primero el `back-kard`.

---

## 4. Levantar el servidor de desarrollo

```bash
npm run dev
```

La aplicación queda disponible en [http://localhost:3000](http://localhost:3000).

---

## Comandos disponibles

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo con hot-reload |
| `npm run build` | Compilar para producción |
| `npm run start` | Servidor de producción (requiere build previo) |
| `npm run lint` | Verificar errores de lint |

---

## Orden para levantar el proyecto completo

1. Levantar el **backend** primero (ver README de `back-kard`)
2. Levantar el **frontend**:

```bash
cd front-kard
npm install
npm run dev
```

---

## Estructura del proyecto

```
front-kard/
├── app/             # Rutas y páginas (App Router de Next.js)
├── components/      # Componentes reutilizables
├── context/         # Contextos de React
├── hooks/           # Custom hooks
├── locales/         # Traducciones i18n
├── types/           # Tipos TypeScript
├── utils/           # Funciones utilitarias
├── public/          # Archivos estáticos
├── .env.local       # Variables de entorno (no commitear)
├── next.config.ts   # Configuración de Next.js
└── package.json     # Dependencias y scripts
```
