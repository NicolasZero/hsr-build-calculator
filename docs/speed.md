# Velocidad, adelanto de accion y Action Value

## Conceptos basicos

En Honkai: Star Rail, el **Action Value (AV)** representa el tiempo que le falta a una unidad para ejecutar su siguiente accion. Mientras el AV es mayor, la unidad tarda mas en actuar; cuando llega a `0`, se ejecuta su accion y el AV vuelve a comenzar desde su valor base.

Por esta razon, aumentar la Velocidad (SPD) reduce el AV y permite a la unidad actuar con mayor frecuencia.

## Velocidad total

La velocidad visible y utilizada por el juego se calcula a partir de tres tipos de SPD:

```text
SPD Total = SPD Base × (1 + SPD%) + SPD Plana
```

Donde:

- **SPD Base** es la velocidad base del personaje.
- **SPD%** es la suma de los porcentajes de velocidad obtenidos de reliquias, conos de luz, habilidades y otros efectos.
- **SPD Plana** es la velocidad sumada directamente mediante bonos planos.

Por ejemplo, si un personaje tiene `100` de SPD base, `20%` de SPD porcentual y `15` de SPD plana:

```text
SPD Total = 100 × (1 + 0.20) + 15
SPD Total = 120 + 15
SPD Total = 135
```

El porcentaje se aplica antes de sumar los puntos planos.

## AV base

Cada unidad tiene un AV base calculado a partir de su velocidad total:

```text
AV Base = 10.000 / SPD
```

Si la unidad tiene `134` de SPD:

```text
AV Base = 10.000 / 134
AV Base ≈ 74.626
```

Esto significa que debe acumular aproximadamente `74.626` puntos de avance de AV para que la unidad reciba una accion.

Al comenzar el combate, al aparecer una unidad o inmediatamente despues de una accion, su AV vuelve a su AV base, salvo que un efecto aplique un adelanto de accion adicional.

## Adelanto y retraso de accion

### Adelanto de accion

El adelanto de accion, o **Action Advance (AA)**, reduce directamente el AV actual:

```text
AV Nuevo = max(0, AV Actual - AV Base × Adelanto%)
```

El resultado tiene un piso de `0`: el AV no puede volverse negativo.

Por ejemplo, el set de cuatro piezas Águila del Crepúsculo adelanta la accion en `25%` al usar la Definitiva:

```text
Adelanto = 0.25 × AV Base
AV Nuevo = AV Actual - Adelanto
```

Si la unidad tiene `134` de SPD y su AV actual es `74.626`:

```text
AV Base = 74.626
Adelanto = 74.626 × 0.25 = 18.6565
AV Nuevo = 74.626 - 18.6565 = 55.9695
```

El adelanto se calcula usando el **AV base**, no el AV restante que tenga la unidad en ese momento.

### Retraso de accion

Los retrasos de accion funcionan de forma inversa:

```text
AV Nuevo = AV Actual + AV Base × Retraso%
```

Si existe adelanto y retraso al mismo tiempo, puede calcularse primero el efecto neto:

```text
Efecto Neto = Adelanto% - Retraso%
AV Nuevo = max(0, AV Actual - AV Base × Efecto Neto)
```

Un adelanto del `25%` y un retraso del `10%` producen un efecto neto del `15%`.

## Cambio de velocidad a mitad de combate

Si la velocidad cambia mientras una unidad ya tiene AV restante, el juego debe trasladar el porcentaje del medidor entre las velocidades antigua y nueva.

```text
AV Nuevo = AV Actual × SPD Anterior / SPD Nueva
```

Por ejemplo, si una unidad tiene `50 AV` restantes a `134 SPD` y luego pasa a `167 SPD`:

```text
AV Nuevo = 50 × 134 / 167
AV Nuevo ≈ 40.12
```

Esto evita perder el progreso relativo del medidor al modificar la velocidad.

El juego conserva el porcentaje recorrido del gauge. La unidad no obtiene ni pierde tiempo gratuitamente al cambiar de SPD; su nuevo AV representa la misma posicion relativa dentro del nuevo AV base.

## Ciclos y AV acumulado

En modos organizados por ciclos, existe un limite de AV que se utiliza para contar cuantas acciones puede realizar una unidad durante el periodo.

### Limites de los modos

| Modo | Primer ciclo | Ciclos siguientes | Limite |
|---|---:|---:|---:|
| Salon del Olvido (MoC) | 150 AV | 100 AV por ciclo | 10 ciclos |
| Pura Ficcion (PF) | 150 AV | 100 AV por ciclo | 4 ciclos |
| Arbitraje Atipico | 300 AV | 100 AV por ciclo | 6 ciclos |
| Espejismo Apocaliptico | Sin ciclos | Barra unica | 2.000 AV |

En el Arbitraje Atipico, el primer ciclo comienza con `300 AV`; los ciclos posteriores tienen `100 AV`.

En el Espejismo Apocaliptico no se suman ciclos: existe una barra que comienza en `2.000 AV` y disminuye hasta llegar a `0`.

## Numero de acciones estimado

Para estimar el numero de acciones acumuladas dentro de varios ciclos, se puede usar:

```text
Acciones = floor(AV Acumulado × SPD / 10.000 + AA Acumulado)
```

Donde:

- **AV Acumulado** es la suma de todos los limites de AV del periodo.
- **AA Acumulado** es la suma decimal de todos los adelantos de accion que se aplican durante el periodo.
- `floor` redondea hacia abajo al entero anterior.

Por ejemplo, en dos ciclos de Salon del Olvido:

```text
AV Acumulado = 150 + 100 = 250
AA Acumulado = 0
```

Con `180` de SPD:

```text
Acciones = floor(250 × 180 / 10.000 + 0)
Acciones = floor(4.5)
Acciones = 4
```

En este metodo aproximado, el primer resultado siempre se basa en el primer ciclo y el AA acumulado se suma como una fraccion de accion. No indica exactamente en que momento ocurre cada habilidad.

## Calculo de velocidad minima

Para obtener una velocidad minima estimada necesaria para alcanzar `N` acciones, la formula es:

```text
SPD = max(0, (N - AA Acumulado) × 10.000 / AV Acumulado)
```

Los porcentajes de adelanto deben convertirse a valores decimales:

- `25%` = `0.25`
- `50%` = `0.50`
- `100%` = `1.00`

Si el resultado es menor que `0`, se limita a `0`.

### Ejemplo: dos ciclos y 5 acciones con Águila

Condiciones del ejemplo:

- Primer ciclo: `150 AV`.
- Segundo ciclo: `100 AV`.
- AV acumulado: `250 AV`.
- El set Águila adelanta `25%` al usar la Definitiva.
- Se esperan dos adelantos: `50%` acumulado.
- Meta: `5` acciones.

Se sustituyen los valores:

```text
5 = 250 / (10.000 / SPD) + 0.50
```

Como `250 / (10.000 / SPD)` es igual a `250 × SPD / 10.000`:

```text
5 = (250 × SPD + 5.000) / 10.000
```

Se despeja:

```text
50.000 = 250 × SPD + 5.000
45.000 = 250 × SPD
SPD = 180
```

Segun este metodo, se requieren al menos `180 SPD` para alcanzar la meta.

## Breakpoints

Un **breakpoint** es el valor minimo de velocidad necesario para obtener una accion adicional dentro de un limite de AV determinado.

Ejemplo: en el primer ciclo de Salon del Olvido hay `150 AV`.

Con `133.4 SPD`:

```text
AV Base = 10.000 / 133.4 ≈ 74.96
150 / 74.96 ≈ 2
```

Por tanto, esta velocidad permite aproximadamente dos acciones en el primer ciclo.

Sin embargo, el juego trabaja internamente con valores decimales ocultos de SPD. Por ello:

- Los breakpoints exactos pueden variar por decimales que no se ven en pantalla.
- Un adelanto puede mover una unidad a una accion adicional antes de lo esperado.
- Un retraso puede eliminar esa accion.
- Los cambios de oleada pueden reiniciar posiciones o AV segun las reglas del modo.

Para una cuenta exacta hay que simular la secuencia turno a turno, no solo dividir el AV acumulado.

## Formula aproximada frente a simulacion exacta

### Formula aproximada

La formula acumulada:

```text
floor(AV Acumulado × SPD / 10.000 + AA Acumulado)
```

es util para estimar rapidamente cuantos turnos alcanzara una unidad. Tambien permite calcular una velocidad minima candidata.

### Simulacion exacta

La simulacion exacta debe conservar el AV restante y repetir los siguientes pasos:

1. Calcular el AV base de la velocidad actual.
2. Aplicar adelantos o retrasos usando el AV base.
3. Restar el AV restante consumido por cada ciclo.
4. Reiniciar el AV al AV base despues de cada accion.
5. Repetir hasta agotar el limite del ciclo.
6. Transferir el AV restante al siguiente ciclo.
7. Aplicar las modificaciones de velocidad y avances del siguiente ciclo.

El calculo exacto es importante porque el momento en que se activa una habilidad puede modificar el numero real de acciones. El resultado acumulado aproxima cuantas acciones existen dentro del periodo, pero no reproduce por si solo el turno exacto en que se producen las habilidades.
