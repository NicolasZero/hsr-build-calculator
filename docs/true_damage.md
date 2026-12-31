En Honkai: Star Rail, el True DMG (Daño Verdadero) es un daño sin tipo que no se ve afectado por defensas, resistencias, escudos/mitigaciones ni modificadores normales como CRIT, DMG% o vulnerabilidad.

Cómo funciona en la práctica

• No es un golpe base independiente (en kits de personajes): En la mayoría de casos, funciona como un "eco" o porcentaje adicional calculado a partir de daño ya resuelto (por ejemplo, el soporte de Mem del Trazacaminos de Reminiscencia, el almacenamiento/distribución del kit de Cipher o ciertos Eidolones).
• Evita la doble reducción: Como el daño original ya pasó por DEF, RES y demás multiplicadores del cálculo base, aplicar el porcentaje como True DMG evita que ese extra vuelva a castigarse por defensas.
• Multiplicador separado: Al ir por fuera de DMG% y CRIT, suele rendir muy bien junto a amplificadores que ya suben el daño base del ataque.
• No cuenta como ataque extra: En habilidades como la definitiva de Cipher, el True DMG añadido no se considera lanzar un ataque adicional por separado.

Detalles clave para cálculos y simuladores

• Orden de fases: Si estás modelando esto en un calculador, trátalo como un multiplicador post-daño original (tras DEF/RES/DMG% de la instancia base), nunca como un stat dentro de DMG%.
• Excepciones de modo: En modos especiales o mecánicas de etapa/universo pueden aparecer efectos fijos o porcentuales distintos a los ecos de personajes.