import { mutation, query, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { validateParams, type RunParams } from "./missionLogic";

export const createRun = mutation({
  args: {
    missionId: v.string(),
    params: v.optional(v.any()),
    sessionId: v.string(),
  },
  handler: async (ctx, args) => {
    const { missionId, params } = validateParams(
      args.missionId,
      args.params as RunParams | undefined,
    );
    if (!args.sessionId || args.sessionId.length > 128)
      throw new Error("Invalid session");
    const since = Date.now() - 60_000;
    const recent = await ctx.db
      .query("runs")
      .withIndex("by_session_createdAt", (q) =>
        q.eq("sessionId", args.sessionId).gt("createdAt", since),
      )
      .collect();
    if (recent.length >= 5) throw new Error("Rate limit reached");
    if (
      recent.some(
        (r) =>
          r.status === "queued" ||
          r.status === "waking" ||
          r.status === "running",
      )
    )
      throw new Error("A run is already in progress");
    const runId = await ctx.db.insert("runs", {
      missionId,
      params,
      status: "queued",
      stdout: "",
      stderr: "",
      exitCode: null,
      durationMs: null,
      executor: "mock",
      sessionId: args.sessionId,
      createdAt: Date.now(),
    });
    await ctx.scheduler.runAfter(0, internal.execute.executeRun, {
      runId,
      missionId,
      params,
    });
    return runId;
  },
});

export const listRuns = query({
  args: { sessionId: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query("runs")
      .withIndex("by_session_createdAt", (q) =>
        q.eq("sessionId", args.sessionId),
      )
      .order("desc")
      .take(30),
});

export const patchRun = internalMutation({
  args: {
    id: v.id("runs"),
    status: v.optional(
      v.union(
        v.literal("queued"),
        v.literal("waking"),
        v.literal("running"),
        v.literal("done"),
        v.literal("error"),
      ),
    ),
    stdout: v.optional(v.string()),
    stderr: v.optional(v.string()),
    exitCode: v.optional(v.union(v.number(), v.null())),
    durationMs: v.optional(v.union(v.number(), v.null())),
    executor: v.optional(v.union(v.literal("instabox"), v.literal("mock"))),
  },
  handler: async (ctx, args) => {
    const { id, ...patch } = args;
    await ctx.db.patch(id, patch);
  },
});
