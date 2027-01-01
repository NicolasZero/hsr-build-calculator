# Resumen
La base ya cubre varias piezas de cálculo, pero todavía no representa una pelea como una secuencia de acciones y cambios de estado. Lo que hay hoy se parece más a un conjunto de herramientas para preparar builds, estimar daño y calcular acciones por ciclo que a un simulador de combate turno a turno.

## Lo que ya existe
- Builds y estadísticas: personajes, equipo, reliquias, conos de luz y buffs configurables; los buffs pueden aplicarse a miembros del equipo y escalar con estadísticas. Ver `calculateTotalStats.ts` y `buffData.ts`.
- Cálculo de daño por instancia: daño general, Exultación y Ultra Ruptura, con críticos y multiplicadores contra el enemigo. Las fórmulas están documentadas en damage_formula.md e implementadas en `calculateDamage.ts`.
- Varios objetivos e impactos: la calculadora contempla ataques de objetivo único, blast, área y rebote, además de grupos de impactos. Ver `damageCalculatorPage.tsx` y `damageCalculator.ts`.
- Enemigos configurables: tienen HP, firmeza, velocidad, debilidades, resistencias y modificadores. Ver `enemyData.ts`.
- Estimación de SPD y ciclos: calcula acciones aproximadas por ciclo y SPD necesaria, con adelanto y retraso agregados. Ver `speedCalculator.ts` y speed.md.
- Mecánicas especiales documentadas: hay notas sobre daño verdadero y Exultación en true_damage.md y exultation.md.

## Lo que falta para simular una pelea
1. Estado de combate vivo. La página de daño calcula resultados y permite registrarlos en un historial, pero registrar el daño no reduce el HP del enemigo ni su firmeza. También faltan estados vivos de HP/energía para personajes y otros recursos de equipo.

2. Acciones ejecutables. El modelo de personaje contiene estadísticas básicas y energía máxima, pero no define el kit de habilidades: costos, multiplicadores por nivel, impactos y efectos de básica, habilidad, definitiva, talento o técnica. Hoy, por ejemplo, el multiplicador se introduce manualmente en la calculadora; ver `character.ts`.

3. Orden real de turnos. El simulador de velocidad calcula acciones de un personaje en ciclos, pero no mantiene una cola compartida entre aliados y enemigos ni resuelve la siguiente unidad que actúa. Tampoco simula turnos enemigos; la SPD del enemigo está en el modelo, pero no participa en ese flujo.

4. Efectos temporales y sus disparadores. Los buffs actuales son configuraciones activas/inactivas, no efectos que se apliquen por una acción o evento y expiren tras cierta cantidad de turnos. Faltan duración, acumulaciones, condiciones, orden de activación y efectos como control, limpieza, curación, escudos, resurrección y daño en el tiempo.

5. Firmeza y ruptura como parte de la secuencia. Se puede calcular daño de Ultra Ruptura y marcar manualmente a un enemigo como roto, pero no hay una resolución de impactos que reduzca firmeza, compruebe debilidades, dispare la ruptura ni aplique su daño y retraso automáticamente.

6. Energía y economía del combate. Hay estadísticas relacionadas con energía y energía máxima, pero falta una reserva actual que cambie por ataques, recibir golpes y efectos; por tanto, el sistema no decide cuándo una definitiva está disponible. También faltan puntos de habilidad y otros recursos necesarios para decidir acciones.

7. Oleadas, reglas y registro de eventos. Para representar encuentros completos harían falta oleadas, condiciones de victoria/derrota y un historial reproducible de eventos: quién actuó, qué objetivo eligió, qué efecto se activó y cómo cambió el estado.

## Orden sugerido
Que no haya animaciones simplifica bastante el proyecto: lo plantearía como un simulador de eventos discretos, no como una escena de combate en tiempo real. El navegador solo tendría que calcular el siguiente evento y mostrar el resultado.

### Diseño recomendado
- Motor en TypeScript puro, separado de React y de la interfaz. Recibe el estado del combate y una acción; devuelve el nuevo estado y los eventos ocurridos. Puede reutilizar el cálculo de daño existente en `calculateDamage.ts`.
- Combate por pasos, con botones como Siguiente turno, Resolver combate y Reiniciar. Cada paso resuelve de inmediato el turno, el daño y los efectos; no necesita animaciones ni sincronización con el reloj.
- Línea de tiempo como salida principal: “Personaje A usa habilidad”, “Enemigo pierde firmeza”, “se activa Ruptura”, “Enemigo B queda derrotado”. Así se entiende qué pasó sin representar cada golpe visualmente.
- Estado de combate explícito: HP y energía actuales, puntos de habilidad, firmeza, orden de turnos, buffs/debuffs con duración y enemigos activos. La calculadora actual ya describe enemigos, pero registrar daño no modifica su estado; ese sería un cambio central.
- Datos de habilidades separados de la lógica: empezar con kits escritos para unos pocos personajes y enemigos, con multiplicadores, costos, impactos y efectos. No intentaría cubrir todo el catálogo antes de validar el motor.
- Decisiones configurables: para el MVP, el jugador elige la acción del aliado y el objetivo; los enemigos usan una política sencilla. La automatización de rotaciones aliadas puede venir después.
- Resultados reproducibles: usar una semilla para cualquier elección aleatoria y guardar el registro de eventos. Esto facilita comparar rotaciones y depurar discrepancias.
- Sincronización con la build existente: importar equipo y estadísticas calculadas, pero mantener separado el estado temporal de combate. La SPD calculada en `speedCalculator.ts` puede servir de referencia, aunque el motor necesitará resolver el orden conjunto de aliados y enemigos.

### Alcance inicial que sugiero
Primero implementaría un escenario pequeño: un equipo, uno o dos enemigos, turnos por Action Value, ataques básicos/habilidad/definitiva, puntos de habilidad, energía, HP y firmeza. Después añadiría ruptura y estados temporales. Dejaría para más adelante los kits y reglas muy particulares, los modos completos y las rotaciones automáticas.

Para el navegador, este enfoque debería ser ligero: empezaría ejecutando la simulación en el hilo principal y consideraría un Web Worker solo si más adelante se hacen muchas simulaciones en lote o búsquedas automáticas de rotacione.

## MVP implementado

La página `src/pages/combatSimulator.tsx` ofrece una primera batalla por Action Value conectada al equipo activo y a sus estadísticas calculadas. Incluye HP y energía de aliados, puntos de habilidad, acciones manuales, enemigos editables (HP, velocidad, firmeza y debilidad), ruptura de firmeza, turnos enemigos automáticos y una línea de tiempo. La ruta está disponible en `/combat-sim`.

Como todavía no se registran kits, los valores de acciones son provisionales: básica 100% ATQ, habilidad 200% ATQ y definitiva 300% ATQ; recuperan/consumen recursos según se indica en la interfaz. Los enemigos atacan al aliado con menor porcentaje de HP y causan 8% de su HP máximo. El daño aliado reutiliza `calculateDamage.ts` y toma su daño esperado para que la secuencia sea reproducible. La ruptura solo cambia el estado del enemigo; el daño y efectos propios de ruptura, los kits reales, las curaciones, los buffs temporales, las oleadas y las reglas de victoria por encuentro quedan para etapas posteriores.