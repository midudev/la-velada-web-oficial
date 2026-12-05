import { battles, battlesById } from '@/consts/battles'
import { turso } from '@/lib/database'

interface PredictionRow {
  combat_id: string
  fighter_id: string
  votes: number
}

export interface CombatPrediction {
  combat_id: string
  predictions: Array<{
    fighter_id: string
    votes: number
    percentage: number
  }>
  total_votes: number
}

function createCombatPrediction(combatId: string, rows: PredictionRow[]): CombatPrediction | null {
  const battle = battlesById[combatId]
  if (!battle) return null

  const votesByFighter = new Map(rows.map((row) => [row.fighter_id, row.votes]))
  const totalVotes = battle.boxerIds.reduce(
    (total, fighterId) => total + (votesByFighter.get(fighterId) ?? 0),
    0,
  )

  return {
    combat_id: combatId,
    predictions: battle.boxerIds.map((fighterId) => {
      const votes = votesByFighter.get(fighterId) ?? 0

      return {
        fighter_id: fighterId,
        votes,
        percentage: totalVotes > 0 ? Number(((votes / totalVotes) * 100).toFixed(1)) : 0,
      }
    }),
    total_votes: totalVotes,
  }
}

/**
 * Obtiene todas las predicciones agrupadas por combate.
 */
async function getAllPredictions(): Promise<CombatPrediction[]> {
  const result = await turso.execute({
    sql: `
      SELECT combat_id, fighter_id, votes
      FROM predictions
      ORDER BY combat_id, fighter_id
    `,
  })

  const rowsByCombat = new Map<string, PredictionRow[]>()
  result.rows.forEach((row) => {
    const combatId = row.combat_id as string
    const combatRows = rowsByCombat.get(combatId) ?? []

    combatRows.push({
      combat_id: combatId,
      fighter_id: row.fighter_id as string,
      votes: Number(row.votes ?? 0),
    })

    rowsByCombat.set(combatId, combatRows)
  })

  return battles
    .map((battle) => createCombatPrediction(battle.id, rowsByCombat.get(battle.id) ?? []))
    .filter((prediction): prediction is CombatPrediction => prediction !== null)
}

// Una sola lectura a Turso por proceso de build: las páginas estáticas
// (home, /pronosticos, fichas) reutilizan la misma promesa y evitan N queries.
let buildTimePredictionsPromise: Promise<CombatPrediction[]> | null = null

/**
 * Predicciones fijadas en build para servir HTML estático sin llamar a la API
 * en el cliente. Si Turso no está disponible, devolvemos lista vacía.
 */
export function loadBuildTimePredictions(): Promise<CombatPrediction[]> {
  if (!buildTimePredictionsPromise) {
    buildTimePredictionsPromise = (async () => {
      if (!import.meta.env.TURSO_DATABASE_URL) {
        console.warn(
          'TURSO_DATABASE_URL no definida: se generan pronósticos sin totales de votos.',
        )
        return [] as CombatPrediction[]
      }

      try {
        return await getAllPredictions()
      } catch (error) {
        console.error('Error al cargar predicciones en build:', error)
        return [] as CombatPrediction[]
      }
    })()
  }

  return buildTimePredictionsPromise
}
