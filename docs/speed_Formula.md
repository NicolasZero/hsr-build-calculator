
la fórmula:
AV total del ciclo /(10000 / Velocidad total del personaje) + valor decimal total del % de avance de acción = número de turnos

Ejemplo:
Condicion del ejemplo, El primer ciclo tiene 150 de AV, mientras que los siguientes ciclos tienen 100 de AV cada uno.

Entonces, ¿Cuánta velocidad (x) debería tener un personaje si quiere moverse 5 turnos en 2 ciclos (150 AV + 100 AV) solo con el set de Águila (adelanta la acción, AA, al usar la ultimate un 25%)?  Asumiendo que puede usar la ultimate dos veces en dos ciclos (+50% AA), acá está la cuenta:

250/(10000 / x) + 0.50 = 5
→ (250x + 5000) / 10000 = 5
Multiplicamos ambos lados por 10000 para sacar el 10000
250x + 5000 = 50000
250x = 50000 - 5000
250x = 45000
x = 45000 / 250
x = 180

Datos extras
Salon olvidado (MoC), primer ciclo  150 AV, ciclos siguientes 100 AV. maxima cantidad de ciclos 10
Pura Ficción (PF), primer ciclo  150 AV, ciclos siguientes 100 AV. maxima cantidad de ciclos 4
Arbitraje Atípico, primer ciclo  300 AV, ciclos siguientes 100 AV. maxima cantidad de ciclos 6
Espejismo Apocalíptico, No utiliza ciclos, en su lugar, usa una barra de 2000 de av que va disminuyendo hasta llegar a 0

## Calculadora

La calculadora usa los límites de AV indicados arriba. Para un periodo de varios ciclos, suma el AV del primer ciclo y el de cada ciclo siguiente. El número de acciones acumuladas se estima con:

`⌊AV acumulado × Velocidad / 10000 + AA acumulado⌋`

Para estimar la velocidad mínima para alcanzar `N` acciones:

`Velocidad = max(0, (N - AA acumulado) × 10000 / AV acumulado)`

El avance de acción del primer ciclo y el avance adicional de cada ciclo posterior se ingresan como porcentajes. El resultado representa acciones acumuladas en los límites del ciclo; no simula cuándo se activan habilidades ni el momento exacto del avance.
