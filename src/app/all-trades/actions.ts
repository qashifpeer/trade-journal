'use server'

import { revalidatePath } from 'next/cache'
import { writeClient } from '@/src/sanity/lib/client'

export type TradeMutationState = {
  success: boolean
  message: string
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

export async function updateTradeAction(
  _prevState: TradeMutationState,
  formData: FormData
): Promise<TradeMutationState> {
  try {
    const tradeId = formData.get('trade_id')?.toString().trim() || ''
    if (!tradeId) {
      return { success: false, message: 'Missing Trade ID.' }
    }

    const strategyId = formData.get('strategy_id')?.toString().trim() || ''
    const accountType = formData.get('account_type')?.toString().trim() || 'real'
    const symbol = formData.get('symbol')?.toString().trim().toUpperCase() || ''
    const direction = formData.get('direction')?.toString().trim() || 'long'
    const session = formData.get('session')?.toString().trim() || ''
    const status = formData.get('status')?.toString().trim() || 'closed'

    const entryTimeRaw = formData.get('entry_time')?.toString().trim() || ''
    const exitTimeRaw = formData.get('exit_time')?.toString().trim() || ''

    const riskTaken = Number(formData.get('risk_taken'))
    const targetRaw = formData.get('target')?.toString().trim()
    const lotSize = Number(formData.get('lot_size'))

    const netPnlRaw = formData.get('net_pnl')?.toString().trim()
    const rMultipleRaw = formData.get('r_multiple')?.toString().trim()
    const outcome = formData.get('outcome')?.toString().trim() || 'win'

    const setupGrade = formData.get('setup_grade')?.toString().trim() || 'satisfying'
    const mistakes = formData.getAll('mistakes').map((m) => m.toString())
    const notes = formData.get('notes')?.toString().trim() || ''

    if (!strategyId || !symbol || !riskTaken || riskTaken <= 0 || !lotSize || lotSize <= 0) {
      return {
        success: false,
        message: 'Strategy, Symbol, Risk Taken (₹), and Lot Size are required.',
      }
    }

    const parsedEntryTime = parseCustomDateTime(entryTimeRaw)
    const parsedExitTime = parseCustomDateTime(exitTimeRaw)

    let imageAssetRef:
      | { _type: 'image'; asset: { _type: 'reference'; _ref: string } }
      | undefined
    const screenshotFile = formData.get('chart_screenshot') as File | null

    if (screenshotFile && screenshotFile.size > 0) {
      const arrayBuffer = await screenshotFile.arrayBuffer()
      const buffer = Buffer.from(arrayBuffer)
      const uploadedAsset = await writeClient.assets.upload('image', buffer, {
        filename: screenshotFile.name || `${symbol}-${Date.now()}.png`,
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

    const patch = writeClient.patch(tradeId).set({
      strategy: { _type: 'reference', _ref: strategyId },
      account_type: accountType,
      symbol,
      direction,
      status,
      risk_taken: riskTaken,
      lot_size: lotSize,
      outcome,
      setup_grade: setupGrade,
      mistakes,
      notes,
      ...(session ? { session } : {}),
      ...(parsedEntryTime ? { entry_time: parsedEntryTime } : {}),
      ...(parsedExitTime ? { exit_time: parsedExitTime } : {}),
      ...(imageAssetRef ? { chart_screenshot: imageAssetRef } : {}),
    })

    // Unset legacy stop_loss/take_profit and handle optional numeric fields cleanly
    const fieldsToUnset: string[] = ['stop_loss', 'take_profit']
    const fieldsToSet: Record<string, number> = {}

    if (targetRaw !== undefined && targetRaw !== '') {
      fieldsToSet.target = Number(targetRaw)
    } else {
      fieldsToUnset.push('target')
    }

    if (netPnlRaw !== undefined && netPnlRaw !== '') {
      fieldsToSet.net_pnl = Number(netPnlRaw)
    } else {
      fieldsToUnset.push('net_pnl')
    }

    if (rMultipleRaw !== undefined && rMultipleRaw !== '') {
      fieldsToSet.r_multiple = Number(rMultipleRaw)
    } else {
      fieldsToUnset.push('r_multiple')
    }

    if (Object.keys(fieldsToSet).length > 0) {
      patch.set(fieldsToSet)
    }
    if (fieldsToUnset.length > 0) {
      patch.unset(fieldsToUnset)
    }

    await patch.commit()

    revalidatePath('/')
    revalidatePath('/all-trades')
    revalidatePath('/open-trades')

    return {
      success: true,
      message: `${symbol} updated successfully.`,
    }
  } catch (error) {
    console.error('Sanity Update Trade Error:', error)
    return {
      success: false,
      message: 'Failed to update trade in Sanity.',
    }
  }
}

export async function deleteTradeAction(tradeId: string): Promise<TradeMutationState> {
  try {
    if (!tradeId) {
      return { success: false, message: 'Missing Trade ID.' }
    }

    await writeClient.delete(tradeId)

    revalidatePath('/')
    revalidatePath('/all-trades')
    revalidatePath('/open-trades')

    return {
      success: true,
      message: 'Trade deleted from journal.',
    }
  } catch (error) {
    console.error('Sanity Delete Trade Error:', error)
    return {
      success: false,
      message: 'Failed to delete trade.',
    }
  }
}