import { createClient } from 'next-sanity'

import { apiVersion, dataset, projectId } from '../env'


/**
 * Standard read client for Server Components & GROQ queries.
 * useCdn is false so newly logged or closed trades reflect immediately.
 */
export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: false,
});

/**
 * Authenticated write client for Server Actions (/save-trade, /open-trades, /strategy).
 * Never import this into a "use client" component.
 */

export const writeClient = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: false, // Set to false if statically generating pages, using ISR or tag-based revalidation
  token: process.env.SANITY_API_WRITE_TOKEN,
})
