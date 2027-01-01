---
name: hsr-build-calculator
description: Usa esta skill al cambiar este proyecto, especialmente sus módulos, interfaz o datos persistidos.
---

# HSR Build Calculator

- Antes de cambiar código, consulta `README.md` y los documentos relevantes de `docs/`. No leas documentación no relacionada.
- Para un módulo nuevo, guarda sus componentes en `src/components/<module-name>/`; usa un nombre de módulo en inglés.
- La persistencia usa IndexedDB (`src/lib/indexedDB.ts`) para personajes, equipos, conos de luz y reliquias (artefactos). Reutiliza sus funciones y esquemas; si cambias la estructura almacenada, cuida la migración y la importación/exportación para no perder datos existentes.
- Sigue los tipos y patrones ya usados en `src/`. Evita añadir dependencias o abstraer de más.
- Si cambias textos que se encuentra dentro de `public/locales/<lenguages>`, actualiza ambos idiomas (`public/locales/en/` y `public/locales/es/`). De lo contrario no, el añadir nuevos texto se encarga otro.
- Valida los cambios con `pnpm run build` y, si corresponde, `pnpm run lint` (El script pnpm.ps1 está bloqueado por la política de ejecución de Windows; usar el ejecutable .cmd equivalente para validar el build.)
- Para probar la aplicación en el navegador con datos reales de ejemplo, abre la ruta `/settings`, usa **Importar datos desde JSON** y carga `docs/hsk_builder_backup.json` desde el selector de archivos. Confirma la importación con **Combinar (Recomendado)** para no borrar datos existentes y verifica que aparezcan los personajes y demás datos importados; no pruebes solo con formularios vacíos.
