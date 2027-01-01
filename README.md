# Build - Calculator

Herramienta para crear y comparar builds de personajes de Honkai: Star Rail.

## Funcionalidades

### Página de bienvenida

La página principal ofrece accesos directos para crear personajes, artefactos y conos de luz. La creación de equipos está disponible desde el encabezado.

### Registrar personajes

Permite configurar las estadísticas base, artefactos, conos de luz, reliquias, buffs y un kit de habilidades por personaje. El kit incluye plantillas rápidas, multiplicadores, distribución de impactos y efectos secundarios; se guarda junto con el personaje.

### Personajes guardados

Muestra los personajes almacenados localmente. Permite buscarlos, cambiar su vista, cargarlos para editar o eliminarlos.

### Equipos

Permite crear equipos con hasta cuatro personajes guardados y consultar los buffs y estadísticas compartidas entre sus miembros.

### Calculador de daño

Calcula daño general, de Exultación y de Ultra Ruptura. También permite configurar varios enemigos, resistencia elemental, debilidades, objetivo único o múltiples objetivos y revisar el historial de ataques.

El simulador de combate usa las habilidades guardadas de cada personaje y aplica el kit DPS de objetivo único a personajes antiguos que todavía no tengan uno.

### Calculador de velocidad

Calcula acciones por ciclo y velocidad requerida según el modo de juego, los ciclos y los avances de acción.

### Configuración y datos

- Permite elegir tema claro, oscuro o del sistema.
- Permite cambiar el idioma de la interfaz entre español e inglés.
- Guarda personajes y equipos en almacenamiento local.
- Permite exportar, importar y eliminar los datos guardados.

## Próximas funcionalidades

- Comparar personajes o equipos.
- Simular combates.
- Agregar favoritos y filtros para buscar personajes y equipos.
- Ampliar el modo offline y las instalaciones para Android y PC.
- Mejorar la interfaz para PC, teléfonos y tablets.

## Desarrollado con

- Vite
- React
- TypeScript
- Tailwind CSS
- shadcn/ui

## Comandos

Ejecutar en la terminal:

```bash
pnpm run dev
```

Crear un build:

```bash
pnpm run build
```

Iniciar build local:

```bash
pnpm run preview
```
