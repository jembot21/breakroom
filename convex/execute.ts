declare const process: { env: Record<string, string | undefined> };
import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import {
  buildExec,
  mockOutput,
  validateParams,
  type RunParams,
} from "./missionLogic";

// Runs one allowlisted mission. With INSTABOX_API_KEY + INSTABOX_MACHINE_ID
// set in the Convex deployment environment, this wakes the Instabox machine
// (builder-1 auto-suspends when idle) and execs the fixed mission command
// via https://api.instabox.sh/v1/machines/{id}/exec. Without credentials it
// falls back to a clearly-labeled mock executor so the demo still works.
export const executeRun = internalAction({
  args: {
    runId: v.id("runs"),
    missionId: v.string(),
    params: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const started = Date.now();
    const { missionId, params } = validateParams(
      args.missionId,
      args.params as RunParams | undefined,
    );
    const key = process.env.INSTABOX_API_KEY;
    const machine = process.env.INSTABOX_MACHINE_ID;
    const patch = (fields: Record<string, unknown>) =>
      ctx.runMutation(internal.runs.patchRun, {
        id: args.runId,
        ...fields,
      } as never);
    try {
      if (!key || !machine) {
        await patch({ status: "running", executor: "mock" });
        await new Promise((r) => setTimeout(r, 650));
        await patch({
          status: "done",
          stdout: mockOutput(missionId, params),
          stderr: "",
          exitCode: 0,
          durationMs: Date.now() - started,
          executor: "mock",
        });
        return;
      }
      await patch({ status: "waking", executor: "instabox" });
      const headers = {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      };
      const base = `https://api.instabox.sh/v1/machines/${machine}`;
      // Wake is a no-op on a running machine and resumes an idle-suspended
      // one (waits up to 45s server-side).
      await fetch(`${base}/wake`, {
        method: "POST",
        headers,
        body: "{}",
      }).catch(() => undefined);
      await patch({ status: "running" });
      const spec = buildExec(missionId, params);
      const res = await fetch(`${base}/exec`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          ...spec,
          timeoutSeconds: 20,
          noHistory: true,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        exitCode?: number;
        stdout?: string;
        stderr?: string;
        timedOut?: boolean;
        code?: string;
        message?: string;
      };
      if (!res.ok) {
        throw new Error(
          `Instabox exec failed (${res.status}${body.code ? ` ${body.code}` : ""})`,
        );
      }
      await patch({
        status: body.exitCode === 0 ? "done" : "error",
        stdout: (body.stdout ?? "").slice(0, 8000),
        stderr: (
          (body.stderr ?? "") + (body.timedOut ? "\n[timed out]" : "")
        ).slice(0, 8000),
        exitCode: body.exitCode ?? null,
        durationMs: Date.now() - started,
        executor: "instabox",
      });
    } catch (err) {
      await patch({
        status: "error",
        stdout: "",
        stderr: err instanceof Error ? err.message : "Executor error",
        exitCode: null,
        durationMs: Date.now() - started,
        executor: key && machine ? "instabox" : "mock",
      });
    }
  },
});
