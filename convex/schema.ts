import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'

export default defineSchema({
  entries: defineTable({
    kind: v.union(v.literal('meal'), v.literal('activity')),
    title: v.string(),
    date: v.string(),
    period: v.string(),
    color: v.string(),
    note: v.optional(v.string()),
    createdAt: v.number(),
  }).index('by_date', ['date']),
})
