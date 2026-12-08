import { defineField, defineType } from 'sanity'

export const savedTradeType = defineType({
  name: 'saved-trade',
  title: 'Saved Trade',
  type: 'document',
  fields: [
    // 1. Core Execution & Strategy Link
    defineField({
      name: 'account_type',
      title: 'Account Type',
      type: 'string',
      options: {
        list: [
          { title: 'Real Money (Live)', value: 'real' },
          { title: 'Paper Trading (Demo)', value: 'paper' },
        ],
        layout: 'radio',
      },
      initialValue: 'real',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'strategy',
      title: 'Strategy',
      type: 'reference',
      to: [{ type: 'strategy' }],
      description: 'Playbook strategy used for this trade',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'symbol',
      title: 'Symbol / Pair',
      type: 'string',
      description: 'e.g., XAUUSD, BTCUSDT, NAS100, EURUSD',
      validation: (rule) => rule.required().uppercase(),
    }),
    defineField({
      name: 'direction',
      title: 'Direction',
      type: 'string',
      options: {
        list: [
          { title: 'Long (Buy)', value: 'long' },
          { title: 'Short (Sell)', value: 'short' },
        ],
        layout: 'radio',
      },
      initialValue: 'long',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'session',
      title: 'Trading Session',
      type: 'string',
      options: {
        list: [
          { title: 'Asian', value: 'asian' },
          { title: 'London', value: 'london' },
          { title: 'New York', value: 'new-york' },
          { title: 'London / NY Overlap', value: 'overlap' },
          { title: 'Nifty Morning', value: 'nifty-9-12' },
          { title: 'Nifty Evening', value: 'nifty-12-3' },
        ],
      },
    }),
    defineField({
      name: 'status',
      title: 'Trade Status',
      type: 'string',
      options: {
        list: [
          { title: 'Open', value: 'open' },
          { title: 'Closed', value: 'closed' },
          { title: 'Breakeven', value: 'breakeven' },
        ],
        layout: 'radio',
      },
      initialValue: 'closed',
      validation: (rule) => rule.required(),
    }),

    // 2. Timing
    defineField({
      name: 'entry_time',
      title: 'Entry Date & Time',
      type: 'datetime',
      initialValue: () => new Date().toISOString(),
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'exit_time',
      title: 'Exit Date & Time',
      type: 'datetime',
    }),

    // 3. Price, Risk & Position Sizing
   
    defineField({
      name: 'risk_taken',
      title: 'Risk Taken (₹)',
      type: 'number',
      validation: (rule) => rule.required().positive(),
    }),
    defineField({
      name: 'target',
      title: 'Target (₹)',
      type: 'number',
      validation: (rule) => rule.positive(),
    }),
    defineField({
      name: 'lot_size',
      title: 'Position / Lot Size',
      type: 'number',
      description: 'Lots, contracts, or units traded (e.g., 0.10)',
      validation: (rule) => rule.required().positive(),
    }),

    // 4. Performance Results
    defineField({
      name: 'net_pnl',
      title: 'Net P&L (₹)',
      type: 'number',
      description: 'Final profit or loss after commissions/swaps (use negative for losses)',
    }),
    defineField({
      name: 'r_multiple',
      title: 'R-Multiple',
      type: 'number',
      description: 'Reward-to-risk realized (e.g., 2.5 for +2.5R, -1 for -1R)',
    }),
    defineField({
      name: 'outcome',
      title: 'Outcome',
      type: 'string',
      options: {
        list: [
          { title: 'Win', value: 'win' },
          { title: 'Loss', value: 'loss' },
          { title: 'Breakeven', value: 'breakeven' },
          { title: 'Running', value: 'running' },
        ],
        layout: 'radio',
      },
      initialValue: 'win',
    }),

    // 5. Journal Review & Psychology
   defineField({
      name: 'setup_grade',
      title: 'Setup Grade / Feel',
      type: 'string',
      options: {
        list: [
          { title: 'Satisfying', value: 'satisfying' },
          { title: 'Okay', value: 'okay' },
          { title: 'Not Satisfying', value: 'not-satisfying' },
          { title: 'Frustrated', value: 'frustrated' },
        ],
        layout: 'radio',
      },
      initialValue: 'satisfying',
    }),
    defineField({
      name: 'mistakes',
      title: 'Execution Mistakes',
      type: 'array',
      of: [{ type: 'string' }],
      options: {
        list: [
          { title: 'None (Followed Plan)', value: 'none' },
          { title: 'FOMO Entry', value: 'fomo' },
          { title: 'Moved Stop Loss', value: 'moved-sl' },
          { title: 'Early Exit', value: 'early-exit' },
          { title: 'Over-leveraged', value: 'over-leveraged' },
          { title: 'Revenge Trade', value: 'revenge-trade' },
          { title: 'Over Trading', value: 'over-trading' },
        ],
      },
    }),
    defineField({
      name: 'chart_screenshot',
      title: 'Chart Screenshot',
      type: 'image',
      options: {
        hotspot: true,
      },
    }),
    defineField({
      name: 'notes',
      title: 'Trade Notes & Reflections',
      type: 'text',
      rows: 4,
      description: 'Pre-trade thesis, execution emotions, and lessons learned.',
    }),
  ],

  preview: {
    select: {
      symbol: 'symbol',
      direction: 'direction',
      pnl: 'net_pnl',
      strategyName: 'strategy.strategy_name',
      media: 'chart_screenshot',
    },
    prepare({ symbol, direction, pnl, strategyName, media }) {
      const formattedPnl =
        typeof pnl === 'number'
          ? `${pnl >= 0 ? '+' : ''}₹${pnl.toFixed(2)}`
          : 'Open'
      return {
        title: `${symbol || 'TRADE'} • ${direction?.toUpperCase() || ''} (${formattedPnl})`,
        subtitle: strategyName ? `Strategy: ${strategyName}` : 'No Strategy Linked',
        media,
      }
    },
  },
})