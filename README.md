# Sistema de Recetas - Monorepo

Este proyecto es un monorepo que contiene una aplicación web de recetas desarrollada con Vue 3 y TypeScript.

## Estructura del Proyecto

```
recipes-system-monorepo/
├── apps/
│   └── frontend/       # Aplicación principal de recetas
├── packages/           # Paquetes compartidos (si existen)
├── pnpm-workspace.yaml # Configuración del monorepo
└── package.json        # Scripts globales
```

## Requisitos Previos

- **Node.js**: 20.x o superior
- **pnpm**: 9.x o superior

## Instalación

1. Clona el repositorio:

   ```bash
   git clone <url-del-repositorio>
   cd recipes-system-monorepo
   ```

2. Instala las dependencias:
   ```bash
   pnpm install
   ```

## Ejecución

### Desarrollo

Para iniciar la aplicación en modo de desarrollo:

```bash
pnpm dev
```

Esto iniciará el servidor de desarrollo para la aplicación `frontend`.

### Construcción

Para construir la aplicación:

```bash
pnpm build
```

## Scripts Disponibles

- `pnpm dev`: Inicia todas las aplicaciones en modo de desarrollo
- `pnpm build`: Construye todas las aplicaciones
