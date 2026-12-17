import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  runs: defineTable({
    missionId: v.string(),
    params: v.optional(v.any()),
    status: v.union(
      v.literal("queued"),
      v.literal("waking"),
      v.literal("running"),
      v.literal("done"),
      v.literal("error"),
    ),
    stdout: v.string(),
    stderr: v.string(),
    exitCode: v.union(v.number(), v.null()),
    durationMs: v.union(v.number(), v.null()),
    executor: v.union(v.literal("instabox"), v.literal("mock")),
    sessionId: v.string(),
    createdAt: v.number(),
  })
    .index("by_session_createdAt", ["sessionId", "createdAt"])
    .index("by_createdAt", ["createdAt"]),
});
