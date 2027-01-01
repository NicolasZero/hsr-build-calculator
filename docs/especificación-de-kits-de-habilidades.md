# Especificación Técnica: Kits de Habilidades Configurables (HSR Style)

## 1. Objetivo

Reemplazar los valores provisionales de combate (`100% / 200% / 300% ATQ`) por un sistema de **kits de habilidades configurables por personaje**. Los datos deben estar desacoplados del motor de combate para permitir crear cualquier arquetipo de *Honkai: Star Rail* (DPS, Support, Sustain, Break, etc.) desde el formulario del personaje.

---

## 2. Tipos Base en TypeScript (`src/types/skillKit.ts`)

```typescript
export type SkillType = 'basic' | 'skill' | 'ultimate' | 'talent' | 'technique';

export type TargetType =
  | 'single_enemy'
  | 'blast'
  | 'aoe_enemy'
  | 'bounce'
  | 'single_ally'
  | 'all_allies'
  | 'self';

export type ScalingStat = 'atk' | 'hp' | 'def';

export type DamageElement =
  | 'physical'
  | 'fire'
  | 'ice'
  | 'lightning'
  | 'wind'
  | 'quantum'
  | 'imaginary'
  | 'none';

export type SkillEffectType =
  | 'buff'
  | 'debuff'
  | 'heal'
  | 'shield'
  | 'action_advance'
  | 'energy_regen'
  | 'sp_change';

export interface HitDistribution {
  /** Fracción del multiplicador total que cae en este impacto (la suma debe ser ~1.0) */
  ratio: number;
  /** Fracción del daño de firmeza que aplica este impacto (la suma debe ser ~1.0) */
  toughnessRatio: number;
}

export interface SkillEffect {
  id: string;
  type: SkillEffectType;
  /** Clave de estadística afectada para buff/debuff (ej: 'atk_percent', 'crit_dmg', 'dmg_taken', 'spd') */
  stat?: string;
  /** Valor numérico (ej: 0.24 para +24%, o valor plano para curación/escudo base) */
  value: number;
  /** Estadística con la que escala la curación o el escudo */
  scalingStat?: ScalingStat;
  /** Turnos de duración (0 = instantáneo) */
  duration: number;
  target: TargetType;
  /** Probabilidad base de aplicación (1.0 = 100%) */
  chance?: number;
}

export interface SkillDefinition {
  id: string;
  name: string;
  type: SkillType;
  description?: string;

  // Economía de combate
  /** Positivo consume SP (ej. 1). Negativo genera SP (ej. -1 en básica) */
  spCost: number;
  /** Energía ganada por el usuario al ejecutar la habilidad */
  energyGain: number;
  /** Solo para 'ultimate' si se desea sobrescribir el maxEnergy del personaje */
  energyCost?: number;

  // Objetivo y elemento
  targetType: TargetType;
  damageType: DamageElement;

  // Daño y escalado
  scalingStat?: ScalingStat;
  /** Multiplicador principal en decimal (ej. 2.2 = 220%) */
  multiplier?: number;
  /** Multiplicador secundario para objetivos adyacentes cuando targetType === 'blast' */
  adjacentMultiplier?: number;

  // Firmeza e impactos
  /** Daño total de firmeza base (ej. 30 básica, 60 skill, 90 ult) */
  toughnessDamage: number;
  /** Distribución de golpes para el log y resolución de ruptura por impacto */
  hits: HitDistribution[];
  /** Solo aplica cuando targetType === 'bounce' */
  bounceCount?: number;

  // Efectos secundarios
  effects: SkillEffect[];
}

export interface CharacterSkillKit {
  basic: SkillDefinition;
  skill: SkillDefinition;
  ultimate: SkillDefinition;
  talent?: SkillDefinition;
}
```

---

## 3. Esquema de Validación con Zod (`src/schemas/skillKitSchema.ts`)

```typescript
import { z } from 'zod';

export const hitDistributionSchema = z.object({
  ratio: z.number().min(0).max(1),
  toughnessRatio: z.number().min(0).max(1),
});

export const skillEffectSchema = z.object({
  id: z.string().min(1),
  type: z.enum([
    'buff',
    'debuff',
    'heal',
    'shield',
    'action_advance',
    'energy_regen',
    'sp_change',
  ]),
  stat: z.string().optional(),
  value: z.number(),
  scalingStat: z.enum(['atk', 'hp', 'def']).optional(),
  duration: z.number().int().min(0).default(0),
  target: z.enum([
    'single_enemy',
    'blast',
    'aoe_enemy',
    'bounce',
    'single_ally',
    'all_allies',
    'self',
  ]),
  chance: z.number().min(0).max(1).optional().default(1),
});

export const skillDefinitionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1, 'El nombre es obligatorio'),
  type: z.enum(['basic', 'skill', 'ultimate', 'talent', 'technique']),
  description: z.string().optional(),
  spCost: z.number().int().min(-5).max(5),
  energyGain: z.number().min(0).max(200),
  energyCost: z.number().min(0).max(300).optional(),
  targetType: z.enum([
    'single_enemy',
    'blast',
    'aoe_enemy',
    'bounce',
    'single_ally',
    'all_allies',
    'self',
  ]),
  damageType: z.enum([
    'physical',
    'fire',
    'ice',
    'lightning',
    'wind',
    'quantum',
    'imaginary',
    'none',
  ]),
  scalingStat: z.enum(['atk', 'hp', 'def']).optional(),
  multiplier: z.number().min(0).optional(),
  adjacentMultiplier: z.number().min(0).optional(),
  toughnessDamage: z.number().min(0).default(0),
  hits: z.array(hitDistributionSchema).min(1),
  bounceCount: z.number().int().min(1).max(20).optional(),
  effects: z.array(skillEffectSchema).default([]),
});

export const characterSkillKitSchema = z.object({
  basic: skillDefinitionSchema,
  skill: skillDefinitionSchema,
  ultimate: skillDefinitionSchema,
  talent: skillDefinitionSchema.optional(),
});
```

---

## 4. Plantillas Rápidas (Presets) (`src/data/skillKitPresets.ts`)

Para agilizar la creación de personajes en el formulario, ofrece un selector de arquetipo que autorrellene el kit:

* **DPS Single Target (Cacería):**
  * Básica: `spCost: -1`, `energyGain: 20`, `targetType: 'single_enemy'`, `multiplier: 1.0`, `toughnessDamage: 30`, `hits: [{ ratio: 1, toughnessRatio: 1 }]`.
  * Habilidad: `spCost: 1`, `energyGain: 30`, `targetType: 'single_enemy'`, `multiplier: 2.2`, `toughnessDamage: 60`, `hits: [{ ratio: 0.3, toughnessRatio: 0.3 }, { ratio: 0.7, toughnessRatio: 0.7 }]`.
  * Definitiva: `spCost: 0`, `energyGain: 5`, `targetType: 'single_enemy'`, `multiplier: 4.0`, `toughnessDamage: 90`, `hits: [{ ratio: 1, toughnessRatio: 1 }]`.
* **DPS Blast (Destrucción):**
  * Habilidad: `targetType: 'blast'`, `multiplier: 2.0`, `adjacentMultiplier: 1.0`, `toughnessDamage: 60`.
  * Definitiva: `targetType: 'blast'`, `multiplier: 3.2`, `adjacentMultiplier: 1.6`, `toughnessDamage: 90`.
* **Buffer (Armonía):**
  * Habilidad: `spCost: 1`, `energyGain: 30`, `targetType: 'single_ally'`, `damageType: 'none'`, `toughnessDamage: 0`, `effects: [{ type: 'buff', stat: 'atk_percent', value: 0.4, duration: 2, target: 'single_ally' }]`.
  * Definitiva: `spCost: 0`, `energyGain: 5`, `targetType: 'all_allies'`, `damageType: 'none'`, `effects: [{ type: 'buff', stat: 'crit_dmg', value: 0.36, duration: 3, target: 'all_allies' }]`.
* **Sustain (Abundancia / Preservación):**
  * Habilidad: `spCost: 1`, `energyGain: 30`, `targetType: 'all_allies'`, `damageType: 'none'`, `effects: [{ type: 'heal', value: 0.18, scalingStat: 'hp', duration: 0, target: 'all_allies' }]`.

---

## 5. Diseño de la Interfaz del Formulario

Agregar una nueva pestaña o sección **`Kit de Habilidades`** dentro del formulario actual de personajes:

1. **Barra superior del kit:**
   * Selector de **Plantilla rápida (Preset)** + botón `Aplicar plantilla`.
2. **Sub-pestañas:**
   * `Ataque Básico` | `Habilidad` | `Definitiva` | `Talento (opcional)`
3. **Campos por pestaña:**
   * **Datos generales:** Nombre, Tipo de objetivo (`targetType`), Elemento (`damageType`), Descripción breve.
   * **Economía:** Coste de SP (`spCost`), Energía ganada (`energyGain`), Coste de energía (solo en Definitiva).
   * **Daño (si `damageType !== 'none'`):** Estadística de escalado (`atk` / `hp` / `def`), Multiplicador principal (mostrar en `%` en la UI y guardar en decimal), Multiplicador adyacente (solo si `blast`), Daño de firmeza base (`toughnessDamage`).
   * **Editor de impactos (`hits`):** Input numérico de *Cantidad de golpes* + botón `Repartir equitativamente` + lista editable de `% daño` y `% firmeza` por golpe.
   * **Efectos secundarios (`effects`):** Lista dinámica con botón `+ Añadir efecto` para agregar buffs, debuffs, curaciones, escudos, adelanto de acción o regeneración de energía.

---

## 6. Flujo de Integración con el Motor de Combate

Cuando una unidad ejecuta una `SkillDefinition` en `combatSimulator.tsx`:

1. **Validar recursos:** Comprobar que `teamSP >= skill.spCost` (si `spCost > 0`) y que `unit.energy >= maxEnergy` si es `ultimate`.
2. **Aplicar economía:** Actualizar `teamSP = clamp(teamSP - skill.spCost, 0, maxSP)` y sumar `skill.energyGain` (aplicando eficiencia de recarga de energía si está disponible).
3. **Resolver objetivos:**
   * `single_enemy`: enemigo seleccionado.
   * `blast`: enemigo seleccionado (`multiplier`) + adyacentes (`adjacentMultiplier`).
   * `aoe_enemy`: todos los enemigos vivos.
   * `bounce`: `bounceCount` selecciones aleatorias (usando semilla si está disponible) entre enemigos vivos.
4. **Iterar por impactos (`skill.hits`):**
   * Calcular el daño usando `calculateDamage.ts` con `skill.scalingStat` y el multiplicador correspondiente por `hit.ratio`.
   * Restar `skill.toughnessDamage * hit.toughnessRatio` (si el enemigo tiene debilidad al `damageType`).
   * Si la firmeza cruza de `> 0` a `0`, disparar inmediatamente el evento de **Ruptura**.
5. **Aplicar `skill.effects`:**
   * `heal` / `shield`: escalar con `scalingStat` del lanzador y actualizar HP/escudo.
   * `buff` / `debuff`: insertar en `target.activeEffects` con su `duration`.
   * `action_advance`: reducir el Action Value del objetivo en `(10000 / target.speed) * effect.value`.
6. **Registrar en el Log:** Emitir una entrada clara con el nombre de la habilidad, daño total, golpes, firmeza reducida y efectos aplicados.

---