# Especificación de Interfaz y Experiencia de Usuario: Simulador de Combate (Estilo HSR)

## 1. Visión General y Principios de Diseño

El objetivo de la interfaz en `src/pages/combatSimulator.tsx` es replicar la claridad táctica y la disposición espacial de **Honkai: Star Rail (HSR)** utilizando únicamente componentes de UI en 2D (sin renderizado 3D ni animaciones pesadas), añadiendo herramientas de sandbox y análisis propias de un simulador de teoría (*theorycrafting*).

* **Cero latencia visual:** Las transiciones de estado son instantáneas (o con micro-transiciones CSS de <150ms) para permitir avanzar turnos rápido o ejecutar simulaciones completas.
* **Claridad de lectura:** Toda la información crítica (Action Value, HP, Firmeza, Puntos de Habilidad y Energía) debe ser visible sin hacer scroll.
* **Estética recomendada:** Tema oscuro de alto contraste (`bg-slate-950` / `bg-zinc-900`) con bordes sutiles, acentos por elemento (Físico, Fuego, Hielo, Rayo, Viento, Cuántico, Imaginario) y uso de `tabular-nums` en todos los valores numéricos.

---

## 2. Arquitectura del Layout (Grid / Wireframe)

La vista principal debe ocupar `h-screen` (o `min-h-screen` en pantallas pequeñas) dividida en **una barra superior de control**, **un área central de combate** (con barra lateral de orden de turnos y panel lateral de registro) y **una barra inferior de aliados y acciones**.

```text
+---------------------------------------------------------------------------------+
| [TOP BAR] Ciclo: 0 | AV: 150 | Oleada: 1/1 | [Siguiente] [Simular Todo] [Reset] |
+----------+--------------------------------------------------+-------------------+
|          |              ZONA DE ENEMIGOS                    |                   |
|  ACTION  |   [+ Añadir Enemigo]                             |   LOG / REGISTRO  |
|  ORDER   |                                                  |   DE ACCIONES     |
|  (AV)    |   +---------+   +---------+   +---------+        |                   |
|          |   | Enem. 1 |   | Enem. 2 |   | Enem. 3 |        | • Filtros         |
|  [A1]  0 |   | [HP===] |   | [HP===] |   | [HP===] |        | • [AV 0] C1 usó   |
|  [E1] 24 |   | [BRK==] |   | [BRK==] |   | [BRK==] |        |   Habilidad...    |
|  [A2] 31 |   | Deb/Buf |   | Deb/Buf |   | Deb/Buf |        | • [AV 24] Ruptura |
|  [A3] 45 |   | [Editar]|   | [Editar]|   | [Editar]|        |   en Enemigo 1    |
|          |   +---------+   +---------+   +---------+        |                   |
+----------+--------------------------------------------------+-------------------+
|               BARRA DE ALIADOS Y COMANDOS (HUD INFERIOR)                        |
|  +--------------+ +--------------+ +--------------+ +--------------+  [SP: 3/5] |
|  | Aliado 1 *   | | Aliado 2     | | Aliado 3     | | Aliado 4     |  [Básica]  |
|  | HP [====]    | | HP [====]    | | HP [====]    | | HP [====]    |  [Habil.]  |
|  | EN (100/120) | | EN (ULT!✨)  | | EN (40/100)  | | EN (60/110)  |  [Obj: E1] |
|  +--------------+ +--------------+ +--------------+ +--------------+            |
+---------------------------------------------------------------------------------+
```

---

## 3. Desglose de Componentes y Funcionalidades

### A. Barra Superior (Controles de Simulación)

Agrupa el estado global del encuentro y los controles de flujo de la simulación.

* **Indicadores de estado:**
  * `Ciclo actual` y `AV restante del ciclo` (ej. Ciclo 0 — 150.00 AV).
  * `Oleada actual` (ej. 1/2) y botón rápido para añadir/gestionar oleadas en el futuro.
* **Botones de flujo:**
  * **Siguiente Turno / Ejecutar:** Resuelve la acción seleccionada (si es turno de aliado) o el turno automático del enemigo actual.
  * **Simular Todo el Combate:** Ejecuta automáticamente el bucle de combate usando una política por defecto (ej. IA básica para aliados) hasta victoria, derrota o límite de ciclos. Debe mostrar un resumen final al terminar (Ciclos usados, Daño Total, DPS por personaje).
  * **Pausar / Deshacer (Undo):** *(Recomendado)* Permitir retroceder 1 paso en el historial de estados si el usuario se equivocó de objetivo.
  * **Reiniciar Combate:** Restaura HP, Energía, SP, Firmeza y AV al estado inicial conservando la configuración de enemigos y equipo.
* **Selector de modo:** Toggle opcional entre `Manual` y `Auto-Batalla` (al igual que el botón Auto de HSR).

### B. Panel Izquierdo: Orden de Turnos (*Action Order*)

Similar a la columna izquierda de HSR.

* Muestra la cola ordenada de todas las unidades vivas (aliados y enemigos) según su **Action Value (AV)** actual.
* Cada tarjeta de la cola debe incluir:
  * Avatar/Inicial o color distintivo (borde azul/verde para aliados, rojo/morado para enemigos).
  * Nombre corto o icono de unidad.
  * **AV numérico** exacto (destacando `0` para la unidad activa).
  * Indicador visual si es un **turno extra** o si una **Definitiva** se interpuso en la cola.
* Separador visual entre ciclos (ej. una línea que indique `--- Fin Ciclo 0 ---`).

### C. Área Central: Escenario de Enemigos y Herramientas de Sandbox

Reemplaza el modelo 3D de los enemigos con **tarjetas interactivas** dispuestas en horizontal (soportando de 1 a 5 enemigos).

* **Cabecera del escenario:**
  * Botón **`+ Añadir Enemigo`**: Abre un modal o drawer lateral para añadir un nuevo enemigo desde plantillas (`enemyData.ts`) o uno personalizado.
  * Indicador de modo de selección de objetivo (Single Target, Blast, AoE). Al hacer hover sobre un enemigo con una habilidad *Blast*, resaltar el objetivo principal y los adyacentes.
* **Tarjeta de Enemigo (Enemy Card):**
  * **Barra de Firmeza (Toughness):** Barra blanca arriba del HP. Cambia a estado visual `ROTO (BROKEN)` con opacidad o icono de ruptura cuando llega a 0.
  * **Barra de HP:** Barra roja con valor numérico exacto y porcentaje (ej. `450,000 / 500,000 (90%)`).
  * **Iconos de Debilidades:** Elementos a los que es débil el enemigo.
  * **Estados / Buffs / Debuffs:** Badges pequeños con contador de turnos restantes (ej. `DEF -20% (2t)`, `Quemadura (1t)`).
  * **Acciones rápidas por tarjeta:**
    * Botón **`Editar`** (icono de lápiz): Abre un modal para modificar en caliente HP, HP Máx, Velocidad (SPD), Firmeza, Debilidades y Resistencias.
    * Botón **`Eliminar`**: Quita al enemigo del combate actual.
  * **Selección visual:** Borde brillante/resaltado si es el objetivo actualmente seleccionado para el ataque aliado.

### D. Panel Derecho: Área de Log / Registro de Acciones

Esencial para un simulador sin animaciones, ya que narra todo lo que ocurre.

* **Filtros rápidos (pills):** `Todos` | `Daño` | `Ruptura` | `Turnos` | `Estados`.
* **Formato de cada entrada:**
  * Timestamp lógico: `[C0 | AV 24.5]`.
  * Actor, acción y objetivo: *Personaje A usa Habilidad en Enemigo 1*.
  * Desglose de impacto: Daño total (ej. `45,230`, resaltado si es Crítico, Ruptura o Exultación), firmeza reducida, energía ganada y SP consumido/generado.
  * Eventos encadenados: Indentados visualmente (ej. `↳ ¡Ruptura de Firmeza activada! Enemigo 1 retrasado +25% AV`).
* **Botones del Log:**
  * `Copiar Log` (en texto/JSON para compartir o depurar).
  * `Limpiar vista`.
* Auto-scroll al final cuando se agrega una nueva acción (con opción de desactivar si el usuario está leyendo arriba).

### E. Barra Inferior: HUD de Aliados y Comandos (HSR Style)

Replica la disposición clásica de HSR en la parte baja de la pantalla.

* **4 Tarjetas de Aliados (Izquierda/Centro):**
  * Nombre, Elemento y Vía.
  * **Indicador de turno activo:** La tarjeta del personaje que actúa se eleva ligeramente (`-translate-y-1`) y tiene un borde de enfoque.
  * **Barra de HP** con valor actual/máximo (y barra blanca superpuesta si en el futuro hay Escudos).
  * **Indicador Circular de Energía:**
    * Muestra `Actual / Máx` (ej. `85/120`).
    * Cuando la Energía llega al 100%, el círculo **se ilumina / pulsa** y funciona como **botón clickeable para activar la Definitiva (Ultimate)** en cualquier momento (incluso fuera de turno, igual que en HSR).
  * Badges de buffs/debuffs activos con su duración.
* **Panel de Puntos de Habilidad (SP) y Comandos (Derecha):**
  * **Contador visual de SP:** 5 diamantes/estrellas (llenos en dorado/blanco, vacíos en gris) que muestran los puntos disponibles (`3 / 5`).
  * **Botones de Acción:**
    * **Ataque Básico (`+1 SP`):** Muestra daño estimado al objetivo actual y energía que recupera.
    * **Habilidad (`-1 SP`):** Deshabilitado automáticamente si `SP === 0`. Muestra coste y objetivo (`Single / Blast / AoE`).
    * **Definitiva (si se prefiere también aquí):** O acceso directo desde el círculo de energía del aliado.
  * **Preview de Daño (Tooltip/Subtexto):** Antes de pulsar el botón, mostrar el daño esperado calculado por `calculateDamage.ts` para ayudar en la toma de decisiones.

---

## 4. Modales / Drawers de Soporte

1. **Modal de Añadir / Editar Enemigo:**
   * Campos: Nombre, HP Actual / Máximo, SPD, Firmeza Actual / Máxima, Nivel, Debilidades (multi-select de elementos), Resistencias por elemento.
   * Opción de "Guardar como preset" para reutilizarlo.
2. **Modal de Resumen de Simulación (tras pulsar *Simular Todo*):**
   * Resultado: `Victoria / Derrota`, Ciclos totales y AV total consumido.
   * Tabla de rendimiento por personaje: Daño Total, % del daño del equipo, Número de turnos, Rupturas causadas.
   * Botón para volver al log completo o reiniciar.

---

## 5. Prompt Sugerido para Implementar la Interfaz

*(Puedes pasarle esta sección directamente a la IA que programe los componentes)*

> "Actualiza `src/pages/combatSimulator.tsx` siguiendo la especificación de `combat_ui_spec.md`. Mantén la lógica de cálculo de estado separada de los componentes visuales. Divide la vista en subcomponentes limpios dentro de `src/components/combat/` (`TopBar.tsx`, `ActionOrderPanel.tsx`, `EnemyStage.tsx`, `EnemyCard.tsx`, `EnemyModal.tsx`, `CombatLogPanel.tsx`, `AllyHud.tsx`, `ActionControls.tsx`). Prioriza un diseño oscuro estilo HSR con `tailwindcss`, uso de `tabular-nums`, selección visual de objetivos y el botón 'Simular todo el combate' con un modal de resumen final."