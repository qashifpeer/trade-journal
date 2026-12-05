import { defineField, defineType } from 'sanity'

export const strategyType = defineType({
  name: 'strategy',
  title: 'Trading Strategy',
  type: 'document',
  fields: [
    defineField({
      name: 'strategy_id',
      title: 'Strategy ID',
      type: 'slug',
      description: 'Unique identifier for the strategy (e.g., strat-001 or orb-breakout)',
      options: {
        source: 'strategy_name',
        maxLength: 96,
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'strategy_name',
      title: 'Strategy Name',
      type: 'string',
      description: 'Short, recognizable name (e.g., ORB 15m Breakout)',
      validation: (rule) => rule.required().min(3).max(80),
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'text',
      rows: 4,
      description: 'Detailed breakdown of the thesis, market conditions, and why the edge exists.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'status',
      title: 'Status',
      type: 'string',
      options: {
        list: [
          { title: 'Active', value: 'active' },
          { title: 'Backtesting', value: 'backtesting' },
          { title: 'Paused', value: 'paused' },
          { title: 'Retired', value: 'retired' },
        ],
        layout: 'radio',
      },
      initialValue: 'active',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'created_at',
      title: 'Created At',
      type: 'datetime',
      initialValue: () => new Date().toISOString(),
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: {
      title: 'strategy_name',
      subtitle: 'status',
    },
    prepare({ title, subtitle }) {
      return {
        title,
        subtitle: subtitle ? `Status: ${subtitle.toUpperCase()}` : '',
      }
    },
  },
})