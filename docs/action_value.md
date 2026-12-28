En Honkai: Star Rail, el Action Value (AV) mide el "tiempo" que falta para que un personaje o enemigo actúe: cuanto menor es el AV, antes llega su turno, y al llegar a 0 se ejecuta la acción.

Fórmula base y velocidad

• Velocidad total (SPD): SPD = SPD Base * (1 + SPD%) + SPD Plana.
• AV base: AV Base = 10,000 / SPD.
• Al empezar el combate (y tras cada turno), el AV se reinicia a su AV base. Si quieres verlo en pantalla, puedes activarlo en Ajustes → Otros (mostrar Action Value en combate).

Cambios de SPD, adelantos y retrasos

• Cambio de SPD a mitad de turno: el AV restante se reescala para mantener el mismo porcentaje del gauge:
AV(nuevo) = AV(actual) * SPD(anterior) / SPD(nueva)
• Adelanto / retraso de acción (Action Advance / Delay): resta o suma una fracción del AV base (no del AV restante), con piso en 0:
AV(nuevo) = max (0, AV(actual) - AV Base * (Adelanto% - Retraso%))
Por ejemplo, un adelanto del 25% del set Águila (4 piezas) recorta 0.25 * AV Base tras usar la Definitiva.

Ciclos y puntos de corte (breakpoints)

• En modos por ciclos como Salón del Olvido, el Ciclo 0 dura 150 AV y los siguientes 100 AV cada uno (por eso 133.4 SPD / ~74.96 AV suele permitir 2 acciones en el Ciclo 0).
• Los cambios de oleada reinician posiciones/AV según la regla del modo, así que los breakpoints exactos dependen de si hay adelantos (como ¡Danza! ¡Danza! ¡Danza! o Águila) y de los decimales ocultos de SPD.
• Puedes revisar las fórmulas completas en la Speed Wiki de Honkai: Star Rail (https://honkai-star-rail.fandom.com/wiki/Speed)