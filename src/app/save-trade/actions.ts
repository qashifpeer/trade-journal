'use server'

import { revalidatePath } from 'next/cache'
import { writeClient } from '@/src/sanity/lib/client'

export type SaveTradeActionState = {
  success: boolean
  message: string
}

export type SaveTradePayload = {
  strategy_id: string
  account_type: 'real' | 'paper'
  symbol: string
  direction: 'long' | 'short'
  session: string
  status: 'open' | 'closed' | 'breakeven'
  entry_time: string
  exit_time: string
  risk_taken: number
  target?: number
  lot_size: number
  net_pnl?: number
  r_multiple?: number
  outcome: 'win' | 'loss' | 'breakeven' | 'running'
  setup_grade: string
  mistakes: string[]
  notes: string
}

function parseCustomDateTime(value: string): string | undefined {
  if (!value) return undefined

  const match = value
    .trim()
    .match(/^(\d{2})-(\d{2})-(\d{3,4})(?:\s+(\d{2}):(\d{2}))?$/)
  if (match) {
    const [, dd, mm, rawYear, hh = '00', min = '00'] = match
    const yyyy = rawYear.length === 3 ? `2${rawYear}` : rawYear
    const parsed = new Date(`${yyyy}-${mm}-${dd}T${hh}:${min}:00+05:30`)
    if (!isNaN(parsed.getTime())) {
      return parsed.toISOString()
    }
  }

  return undefined
}

export async function saveTradeDirectAction(
  payload: SaveTradePayload,
  screenshotFormData?: FormData
): Promise<SaveTradeActionState> {
  try {
    if (
      !payload.strategy_id ||
      !payload.symbol ||
      !payload.risk_taken ||
      payload.risk_taken <= 0 ||
      !payload.lot_size ||
      payload.lot_size <= 0
    ) {
      return {
        success: false,
        message: 'Strategy, Symbol, Risk Taken (₹), and Lot Size are required.',
      }
    }

    const parsedEntryTime =
      parseCustomDateTime(payload.entry_time) || new Date().toISOString()
    const parsedExitTime = parseCustomDateTime(payload.exit_time)

    let imageAssetRef:
      | { _type: 'image'; asset: { _type: 'reference'; _ref: string } }
      | undefined

    const screenshotFile = screenshotFormData?.get('chart_screenshot') as File | null
    if (screenshotFile && screenshotFile.size > 0) {
      const arrayBuffer = await screenshotFile.arrayBuffer()
      const buffer = Buffer.from(arrayBuffer)
      const uploadedAsset = await writeClient.assets.upload('image', buffer, {
        filename: screenshotFile.name || `${payload.symbol}-${Date.now()}.png`,
        contentType: screenshotFile.type || 'image/png',
      })
      imageAssetRef = {
        _type: 'image',
        asset: {
          _type: 'reference',
          _ref: uploadedAsset._id,
        },
      }
    }

    await writeClient.create({
      _type: 'saved-trade',
      strategy: {
        _type: 'reference',
        _ref: payload.strategy_id,
      },
      account_type: payload.account_type,
      symbol: payload.symbol.trim().toUpperCase(),
      direction: payload.direction,
      ...(payload.session ? { session: payload.session } : {}),
      status: payload.status,
      entry_time: parsedEntryTime,
      ...(parsedExitTime ? { exit_time: parsedExitTime } : {}),
      risk_taken: payload.risk_taken,
      ...(typeof payload.target === 'number' && !isNaN(payload.target)
        ? { target: payload.target }
        : {}),
      lot_size: payload.lot_size,
      ...(typeof payload.net_pnl === 'number' && !isNaN(payload.net_pnl)
        ? { net_pnl: payload.net_pnl }
        : {}),
      ...(typeof payload.r_multiple === 'number' && !isNaN(payload.r_multiple)
        ? { r_multiple: payload.r_multiple }
        : {}),
      outcome: payload.outcome,
      ...(payload.setup_grade ? { setup_grade: payload.setup_grade } : {}),
      ...(payload.mistakes.length > 0 ? { mistakes: payload.mistakes } : {}),
      ...(imageAssetRef ? { chart_screenshot: imageAssetRef } : {}),
      ...(payload.notes ? { notes: payload.notes } : {}),
    })

    revalidatePath('/')
    revalidatePath('/save-trade')
    revalidatePath('/open-trades')
    revalidatePath('/all-trades')

    return {
      success: true,
      message: 'Saved! the trade to Log Book',
    }
  } catch (error) {
    console.error('Sanity Create Trade Error:', error)
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Failed to save trade to Sanity.',
    }
  }
}