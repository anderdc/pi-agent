/**
 * Builds the `chutes` provider from Chutes' live model list instead of a
 * hand-kept list in models.json, so every machine gets the same, current set.
 *
 * Only TEE (confidential-compute) models are registered.
 *
 * Startup cost is a local file read: the list is cached in
 * chutes-models.cache.json (gitignored) and refreshed in the background.
 * Only the very first start on a machine, with no cache yet, waits for the
 * network (at most FIRST_FETCH_TIMEOUT_MS).
 *
 * Per-model tweaks (e.g. thinkingLevelMap) go in models.json under
 * providers.chutes.modelOverrides; pi applies those on top of this list.
 * The API key is read from chutes.key in the agent dir.
 */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type ExtensionAPI, getAgentDir } from "@earendil-works/pi-coding-agent";

const BASE_URL = "https://llm.chutes.ai/v1";
const FIRST_FETCH_TIMEOUT_MS = 4000;
const REFRESH_TIMEOUT_MS = 15000;

type ChutesModel = {
	id: string;
	context_length?: number;
	max_output_length?: number;
	supported_features?: string[];
	input_modalities?: string[];
	pricing?: { prompt?: number; completion?: number; input_cache_read?: number };
	confidential_compute?: boolean;
};

async function fetchCatalog(timeoutMs: number): Promise<ChutesModel[]> {
	const res = await fetch(`${BASE_URL}/models`, { signal: AbortSignal.timeout(timeoutMs) });
	if (!res.ok) throw new Error(`GET /models: HTTP ${res.status}`);
	const { data } = (await res.json()) as { data: ChutesModel[] };
	return data;
}

function toPiModels(catalog: ChutesModel[]) {
	return catalog
		.filter((m) => m.confidential_compute === true)
		.map((m) => ({
			id: m.id,
			name: m.id.split("/").pop() ?? m.id,
			reasoning: m.supported_features?.includes("reasoning") ?? false,
			input: m.input_modalities?.includes("image") ? ["text", "image"] : ["text"],
			cost: {
				input: m.pricing?.prompt ?? 0,
				output: m.pricing?.completion ?? 0,
				cacheRead: m.pricing?.input_cache_read ?? 0,
				cacheWrite: 0,
			},
			contextWindow: m.context_length ?? 128000,
			maxTokens: m.max_output_length ?? 16384,
		}))
		.sort((a, b) => a.id.localeCompare(b.id));
}

export default async function (pi: ExtensionAPI) {
	const agentDir = getAgentDir();
	const cachePath = join(agentDir, "chutes-models.cache.json");

	const register = (catalog: ChutesModel[]) =>
		pi.registerProvider("chutes", {
			name: "Chutes",
			baseUrl: BASE_URL,
			api: "openai-completions",
			apiKey: `!cat "${join(agentDir, "chutes.key")}"`,
			models: toPiModels(catalog),
		});

	let cached: ChutesModel[] | undefined;
	try {
		if (existsSync(cachePath)) cached = JSON.parse(readFileSync(cachePath, "utf-8"));
	} catch {
		cached = undefined; // corrupt cache: treat as missing
	}

	if (cached) {
		register(cached);
	} else {
		try {
			const fresh = await fetchCatalog(FIRST_FETCH_TIMEOUT_MS);
			writeFileSync(cachePath, JSON.stringify(fresh));
			register(fresh);
		} catch {
			return; // offline on first run: no Chutes models this session
		}
		return;
	}

	// Refresh in the background; never blocks startup.
	fetchCatalog(REFRESH_TIMEOUT_MS)
		.then((fresh) => {
			writeFileSync(cachePath, JSON.stringify(fresh));
			register(fresh);
		})
		.catch(() => {});
}
