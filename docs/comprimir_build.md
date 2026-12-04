Contexto del proyecto: optimización del bundle en React + Vite

Estoy optimizando el rendimiento y el tamaño del bundle inicial de una aplicación llamada HSR Build Calculator.

1. Tecnologías utilizadas
React 19.3.1
TypeScript
Vite
Tailwind CSS
shadcn/ui
Recharts
TanStack React Table
React Router
React i18next
2. Objetivo

Reducir el tamaño del JavaScript inicial mediante React.lazy() y Suspense, evitando cargar dependencias pesadas hasta que sean necesarias.

La prioridad es reducir el JavaScript que descarga inicialmente el usuario sin sacrificar funcionalidades ni introducir complejidad innecesaria.

3. Resultados obtenidos

Inicialmente:

index.js: 634.52 kB
Gzip: 194.10 kB

Después de aplicar optimizaciones:

index.js: 574.55 kB
Gzip: 177.84 kB

Reducción:

59.97 kB del bundle principal.
16.26 kB en gzip.
4. Cambios realizados
Recharts

Se identificó que Recharts aparece en tres archivos:

statsChart.tsx
teamStatsChart.tsx
ui/chart.tsx (componente de shadcn/ui).

El tamaño reportado para el gráfico fue de 372.10 kB.

Todavía está pendiente comprobar si ambos gráficos están correctamente aislados mediante lazy loading y si Recharts termina dentro del bundle principal o en un chunk independiente.

TeamBuilderPage

Se aplicó lazy loading a CharacterStats:

tsx
const TotalStats = lazy(() =>
    import('@/components/characterBuilder/characterStats')
)


Se utiliza:

tsx
<Suspense fallback={<div>Cargando gráfico...</div>}>
    <TotalStats className="bg-muted/40 px-4 py-2 border" />
</Suspense>

BuffsSelector

Se modificó para cargar la tabla de buffs bajo demanda:

tsx
const BuffsDataTable = lazy(() =>
    import("@/components/characterBuilder/buffsTable/buffsDataTable")
)


Se utiliza dentro de:

tsx
<Suspense fallback={<div>Cargando buffs...</div>}>
    <BuffsDataTable
        data={buffs}
        onDelete={handleDeleteModal}
        onEdit={handleEditModal}
    />
</Suspense>


Importante: BuffsSelector ya no importa directamente columns.tsx.

Estructura de la tabla

La estructura actual es:

text
BuffsSelector
    |
    └── lazy()
          |
          └── BuffsDataTable
                |
                ├── DataTable
                |     └── @tanstack/react-table
                |
                └── columns
                      └── TranslatedBuffLabel


buffsDataTable.tsx importa estáticamente DataTable y columns, pero ambos quedan dentro de la cadena de carga diferida de BuffsDataTable.

columns.tsx utiliza:

tsx
import type { ColumnDef } from "@tanstack/react-table"


Por tanto, ese import es exclusivamente de tipos y no incorpora código de ejecución de TanStack Table.

data-table.tsx utiliza:

tsx
import {
    type ColumnDef,
    flexRender,
    getCoreRowModel,
    useReactTable,
} from "@tanstack/react-table"


No se han identificado imports innecesarios. No se considera necesario aplicar más lazy loading a estos archivos.

5. Archivos analizados
calculateTotalStats.tsx

Contiene la lógica de cálculo de estadísticas del personaje y buffs.

Tamaño reportado: 11.99 kB.

Conclusión: mantenerlo como está. No necesita lazy loading ni Suspense.

relicStats.ts

Contiene constantes de estadísticas de reliquias, valores principales y valores predeterminados.

No se identificó ninguna optimización prioritaria.

characterStats.tsx

Es un componente que utiliza TotalStats y obtiene información de useCharacter().

Se carga mediante lazy loading desde TeamBuilderPage.

statsChart.tsx

Utiliza:

tsx
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts"


Contiene un gráfico de estadísticas individuales y filtros para mostrar u ocultar estadísticas.

teamStatsChart.tsx

Utiliza Recharts para representar las contribuciones de los integrantes del equipo.

Contiene:

Gráfico de barras apiladas.
Filtros de estadísticas.
Filtros de integrantes.
Leyendas y tooltips.

También utiliza useMemo y useCallback.

ui/chart.tsx

Es el componente de gráficos basado en shadcn/ui.

Actualmente importa Recharts así:

tsx
import * as RechartsPrimitive from "recharts"


Se planteó sustituir el import de namespace por imports específicos:

tsx
import {
    ResponsiveContainer,
    Tooltip,
    Legend,
} from "recharts"


Y reemplazar las referencias correspondientes.

Sin embargo, todavía no se ha aplicado este cambio ni comprobado su impacto real. Es importante recordar que Vite/Rollup puede realizar tree-shaking incluso con imports de namespace.

6. Análisis del reporte visualizer

Se está utilizando un reporte HTML generado durante el build para analizar el tamaño de las dependencias.

El elemento más grande identificado al ampliar index-BAKgjW23.js fue:

text
root
assets/index-BAKgjW23.js

react-dom@19.3.1
react-dom-client.production.js

Rendered: 517.19KB (20.14%)
Imported By:
assets/index-BAKgjW23.js


Interpretación:

React DOM es una dependencia fundamental.
No se recomienda aplicar lazy loading a React DOM.
No se recomienda cambiar su versión únicamente por el tamaño.
Hay que identificar las dependencias que sí podemos separar del bundle inicial.

Todavía falta inspeccionar los siguientes elementos del reporte:

react
recharts
@tanstack/react-table
scheduler
@phosphor-icons/react o lucide-react, si aparecen.
7. Estado actual y siguiente tarea

La conversación quedó pendiente de continuar con el análisis del reporte HTML de Vite.

Quiero que me ayudes a investigar:

Si statsChart.tsx y teamStatsChart.tsx están correctamente aislados mediante lazy() y Suspense.
Si Recharts está dentro del bundle inicial o en un chunk independiente.
Si conviene modificar ui/chart.tsx para utilizar imports específicos.
Si hay otras dependencias importantes que podamos separar.
Qué optimizaciones ofrecen una reducción real del JavaScript inicial.

Importante: no quiero hacer modificaciones innecesarias. Prefiero analizar primero las dependencias y el reporte de Vite, y después realizar cambios individuales comprobando el resultado de cada build.

El último tamaño confirmado del bundle principal es 574.55 kB (177.84 kB gzip).