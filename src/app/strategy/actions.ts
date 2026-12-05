'use server'

import { revalidatePath } from 'next/cache'
import { writeClient } from '@/src/sanity/lib/client'

export type StrategyActionState = {
  success: boolean
  message: string
}

const slugify = (text: string) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')

export async function createStrategyAction(
  _prevState: StrategyActionState,
  formData: FormData
): Promise<StrategyActionState> {
  try {
    const strategyName = formData.get('strategy_name')?.toString().trim() || ''
    const rawId = formData.get('strategy_id')?.toString().trim() || ''
    const description = formData.get('description')?.toString().trim() || ''
    const status = formData.get('status')?.toString().trim() || 'active'

    if (!strategyName || !rawId || !description) {
      return {
        success: false,
        message: 'Strategy Name, ID, and Description are required.',
      }
    }

    const slugifiedId = slugify(rawId)

    // Prevent duplicate strategy_id slugs
    const existing = await writeClient.fetch<number>(
      `count(*[_type == "strategy" && strategy_id.current == $slug])`,
      { slug: slugifiedId }
    )

    if (existing > 0) {
      return {
        success: false,
        message: `Strategy ID "${slugifiedId}" already exists. Choose a unique ID.`,
      }
    }

    await writeClient.create({
      _type: 'strategy',
      strategy_id: {
        _type: 'slug',
        current: slugifiedId,
      },
      strategy_name: strategyName,
      description,
      status,
      created_at: new Date().toISOString(),
    })

    revalidatePath('/strategy')

    return {
      success: true,
      message: `Strategy "${strategyName}" deployed to playbook.`,
    }
  } catch (error) {
    console.error('Sanity Create Strategy Error:', error)
    return {
      success: false,
      message: 'Failed to save strategy to Sanity.',
    }
  }
}