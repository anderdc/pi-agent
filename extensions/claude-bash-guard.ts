/**
 * Applies the Claude Code bash guard to pi's bash tool.
 *
 * The rule itself (which hosts are off-limits) lives in one place, the Claude
 * Code PreToolUse hook script, so pi and Claude never disagree and nothing
 * host-specific is stored in this repo. Each bash command is piped to that
 * script in the same JSON shape Claude Code uses; if the script answers with a
 * "deny" decision, the command is blocked with the script's reason.
 */

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { isToolCallEventType, type ExtensionAPI } from "@earendil-works/pi-coding-agent";

const guardScript = join(process.env.HOME ?? "", ".claude/hooks/block-raspi.sh");

export default function (pi: ExtensionAPI) {
	pi.on("session_start", (_event, ctx) => {
		if (!existsSync(guardScript)) {
			ctx.ui.notify(`claude-bash-guard: ${guardScript} not found, bash commands are NOT guarded`, "warning");
		}
	});

	pi.on("tool_call", (event) => {
		if (!isToolCallEventType("bash", event) || !existsSync(guardScript)) return;

		const run = spawnSync("bash", [guardScript], {
			input: JSON.stringify({ tool_input: { command: event.input.command } }),
			encoding: "utf8",
			timeout: 10_000,
		});
		const out = (run.stdout ?? "").trim();
		if (!out) return;

		try {
			const decision = JSON.parse(out)?.hookSpecificOutput;
			if (decision?.permissionDecision === "deny") {
				return { block: true, reason: decision.permissionDecisionReason ?? "Blocked by bash guard" };
			}
		} catch {
			return { block: true, reason: "Bash guard returned output that could not be read; blocking to be safe" };
		}
	});
}
