/**
 * The `engy` provider, built from Engy's live model list (same approach as
 * chutes-models.ts). Engy models are not TEE.
 *
 * Engy's list has no reasoning flag or output limit, so every model is marked
 * reasoning with up to 64k output; fix a single model in models.json under
 * providers.engy.modelOverrides. Caching, background refresh and warnings:
 * see lib/live-catalog.ts. The API key is read from engy.key in the agent dir.
 */

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { registerLiveProvider } from "./lib/live-catalog.ts";

type EngyModel = {
	id: string;
	context_length?: number;
	input_modalities?: string[];
	pricing?: { prompt?: string; completion?: string; input_cache_read?: string }; // $ per token
};

const perMillion = (v?: string) => Math.round(Number(v ?? 0) * 1e6 * 1e4) / 1e4;

export default async function (pi: ExtensionAPI) {
	await registerLiveProvider<EngyModel>(pi, {
		id: "engy",
		name: "Engy",
		baseUrl: "https://api.engy.ai/v1",
		keyFile: "engy.key",
		toModels: (catalog) =>
			catalog
				.map((m) => ({
					id: m.id,
					name: m.id,
					reasoning: true,
					input: m.input_modalities?.includes("image") ? ["text", "image"] : ["text"],
					cost: {
						input: perMillion(m.pricing?.prompt),
						output: perMillion(m.pricing?.completion),
						cacheRead: perMillion(m.pricing?.input_cache_read),
						cacheWrite: 0,
					},
					contextWindow: m.context_length ?? 128000,
					maxTokens: Math.min(65536, m.context_length ?? 65536),
					// registerProvider does not apply provider-level compat
					compat: {
						supportsStore: false,
						supportsDeveloperRole: false,
						supportsReasoningEffort: false,
						maxTokensField: "max_tokens",
					},
				}))
				.sort((a, b) => a.id.localeCompare(b.id)),
	});
}
