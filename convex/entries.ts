import { v } from 'convex/values'
import { mutation, query } from './_generated/server'

export const list = query({
  args: {},
  handler: async (ctx) => {
    const entries = await ctx.db.query('entries').order('desc').collect()
    return entries.map((entry) => ({
      id: entry._id,
      kind: entry.kind,
      title: entry.title,
      date: entry.date,
      period: entry.period,
      color: entry.color,
      note: entry.note,
      createdAt: entry.createdAt,
    }))
  },
})

export const add = mutation({
  args: {
    kind: v.union(v.literal('meal'), v.literal('activity')),
    title: v.string(),
    date: v.string(),
    period: v.string(),
    color: v.string(),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert('entries', {
      ...args,
      createdAt: Date.now(),
    })
  },
})

export const remove = mutation({
  args: { id: v.id('entries') },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id)
    return null
  },
})
