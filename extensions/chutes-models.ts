/**
 * The `chutes` provider, built from Chutes' live model list instead of a
 * hand-kept list in models.json, so every machine gets the same, current set.
 * Only TEE (confidential-compute) models are registered.
 *
 * Caching, background refresh and warnings: see lib/live-catalog.ts.
 * Per-model tweaks (e.g. thinkingLevelMap) go in models.json under
 * providers.chutes.modelOverrides. The API key is read from chutes.key in the agent dir.
 */

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { registerLiveProvider } from "./lib/live-catalog.ts";

type ChutesModel = {
	id: string;
	context_length?: number;
	max_output_length?: number;
	supported_features?: string[];
	input_modalities?: string[];
	pricing?: { prompt?: number; completion?: number; input_cache_read?: number }; // $ per 1M tokens
	confidential_compute?: boolean;
};

export default async function (pi: ExtensionAPI) {
	await registerLiveProvider<ChutesModel>(pi, {
		id: "chutes",
		name: "Chutes",
		baseUrl: "https://llm.chutes.ai/v1",
		keyFile: "chutes.key",
		toModels: (catalog) =>
			catalog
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
				.sort((a, b) => a.id.localeCompare(b.id)),
	});
}
