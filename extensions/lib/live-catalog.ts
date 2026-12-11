/**
 * Shared by chutes-models.ts and engy-models.ts: register a provider from its
 * live OpenAI-style `GET /models` list, cached on disk.
 *
 * - Startup reads <id>-models.cache.json (gitignored), so it costs a file read.
 *   Only a machine's very first start, with no cache, waits for the network
 *   (at most FIRST_FETCH_TIMEOUT_MS; offline means no models this session).
 * - Every start then refetches in the background and re-registers the
 *   provider, so a new or removed model shows up in the same session.
 * - It tells you in the pi UI when something is off: the list could not be
 *   fetched at all, the cache is over STALE_AFTER_DAYS old because refreshes
 *   keep failing, or the list changed (a removed model you are using is a warning).
 *
 * pi loads only extensions/*.ts and extensions/<dir>/index.ts, so this file
 * (lib/, no index.ts) is not loaded as an extension by itself.
 */

import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type ExtensionAPI, getAgentDir } from "@earendil-works/pi-coding-agent";

const FIRST_FETCH_TIMEOUT_MS = 4000;
const REFRESH_TIMEOUT_MS = 15000;
const STALE_AFTER_DAYS = 3;

type Level = "info" | "warning" | "error";

export type LiveProvider<Raw extends { id: string }> = {
	id: string; // provider id in pi, e.g. "chutes"
	name: string;
	baseUrl: string;
	keyFile: string; // file name in the agent dir holding the API key
	toModels: (catalog: Raw[]) => Array<{ id: string } & Record<string, unknown>>;
};

export async function registerLiveProvider<Raw extends { id: string }>(pi: ExtensionAPI, p: LiveProvider<Raw>) {
	const agentDir = getAgentDir();
	const cachePath = join(agentDir, `${p.id}-models.cache.json`);

	// Messages wait for the first session_start, when a UI exists.
	let ctx: any;
	const pending: Array<[string, Level]> = [];
	const say = (msg: string, level: Level) => {
		if (ctx?.hasUI) ctx.ui.notify(`${p.id}: ${msg}`, level);
		else if (!ctx) pending.push([msg, level]);
	};
	pi.on("session_start", (_event, c) => {
		ctx = c;
		if (c.hasUI) for (const [msg, level] of pending.splice(0)) c.ui.notify(`${p.id}: ${msg}`, level);
	});

	const fetchCatalog = async (timeoutMs: number): Promise<Raw[]> => {
		const res = await fetch(`${p.baseUrl}/models`, { signal: AbortSignal.timeout(timeoutMs) });
		if (!res.ok) throw new Error(`GET /models: HTTP ${res.status}`);
		const { data } = (await res.json()) as { data: Raw[] };
		if (!Array.isArray(data)) throw new Error("GET /models: no data array");
		return data;
	};

	const register = (catalog: Raw[]) => {
		const models = p.toModels(catalog);
		pi.registerProvider(p.id, {
			name: p.name,
			baseUrl: p.baseUrl,
			api: "openai-completions",
			apiKey: `!cat "${join(agentDir, p.keyFile)}"`,
			models,
		});
		return new Set(models.map((m) => m.id));
	};

	let cached: Raw[] | undefined;
	try {
		if (existsSync(cachePath)) cached = JSON.parse(readFileSync(cachePath, "utf-8"));
	} catch {
		cached = undefined; // corrupt cache: treat as missing
	}

	if (!cached) {
		try {
			const fresh = await fetchCatalog(FIRST_FETCH_TIMEOUT_MS);
			writeFileSync(cachePath, JSON.stringify(fresh));
			register(fresh);
		} catch (err) {
			say(`could not fetch the model list (${(err as Error).message}); no ${p.name} models this session`, "error");
		}
		return;
	}

	const before = register(cached);

	// Refresh in the background; never blocks startup.
	fetchCatalog(REFRESH_TIMEOUT_MS)
		.then((fresh) => {
			writeFileSync(cachePath, JSON.stringify(fresh));
			const after = register(fresh);
			const added = [...after].filter((id) => !before.has(id));
			const removed = [...before].filter((id) => !after.has(id));
			if (!added.length && !removed.length) return;
			const inUse = ctx?.model?.provider === p.id && removed.includes(ctx.model.id);
			const parts = [
				added.length ? `added ${added.join(", ")}` : "",
				removed.length ? `removed ${removed.join(", ")}` : "",
			].filter(Boolean);
			say(
				`model list changed: ${parts.join("; ")}${inUse ? ` (you are using ${ctx.model.id}: switch with /model)` : ""}`,
				inUse ? "warning" : "info",
			);
		})
		.catch((err) => {
			const days = (Date.now() - statSync(cachePath).mtimeMs) / 86_400_000;
			if (days > STALE_AFTER_DAYS)
				say(`model list is ${Math.floor(days)} days old; refresh failed (${(err as Error).message})`, "warning");
		});
}
