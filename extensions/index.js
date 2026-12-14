// Pi extension: DuckDuckGo web search and page fetching as native tools.
// Shares the implementation with the optional duckduckgo-search skill scripts.

import { DEFAULT_MAX_BYTES, DEFAULT_MAX_LINES, formatSize, truncateHead } from "@earendil-works/pi-coding-agent";
import { StringEnum } from "@earendil-works/pi-ai";
import { Type } from "typebox";
import { fetchContent, formatContent } from "../skills/duckduckgo-search/scripts/content.js";
import { formatResults, search } from "../skills/duckduckgo-search/scripts/search.js";

const LIMITS = { maxLines: DEFAULT_MAX_LINES, maxBytes: DEFAULT_MAX_BYTES };
const ANNOTATIONS = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true };

/** Wrap text as a tool result, truncated to pi's output limits; `hint` says how to get the rest when cut. */
function textResult(text, details, hint) {
	const out = truncateHead(text, LIMITS);
	const notice = out.truncated ? `\n[Output truncated: showing ${formatSize(out.outputBytes)} of ${formatSize(out.totalBytes)}. ${hint}]` : "";
	return { content: [{ type: "text", text: out.content + notice }], details };
}

export default function duckduckgoTools(pi) {
	pi.registerTool({
		name: "duckduckgo_search",
		label: "DuckDuckGo Search",
		description:
			"Search the web with DuckDuckGo (no API key). Returns up to max_results items with title, URL and summary. " +
			"Keep under ~30 searches per minute; if DuckDuckGo reports rate limiting, wait a few minutes before retrying. " +
			"Output is capped at 50KB.",
		promptSnippet: "duckduckgo_search: web search via DuckDuckGo (no API key needed)",
		annotations: ANNOTATIONS,
		parameters: Type.Object({
			query: Type.String({ description: "Search query" }),
			max_results: Type.Optional(
				Type.Integer({ minimum: 1, maximum: 50, description: "Maximum results to return (default 10)" })
			),
			region: Type.Optional(
				Type.String({ description: "Region code, e.g. us-en, br-pt, jp-ja (default: DDG_REGION env var or none)" })
			),
			safe_search: Type.Optional(
				StringEnum(["strict", "moderate", "off"], { description: "SafeSearch mode (default: DDG_SAFE_SEARCH env var or moderate)" })
			),
		}),
		async execute(_toolCallId, params, signal) {
			const results = await search(params.query, {
				maxResults: params.max_results,
				region: params.region,
				safeSearch: params.safe_search,
				signal,
			});
			return textResult(
				formatResults(results),
				{
					query: params.query,
					region: params.region,
					safeSearch: params.safe_search,
					results,
				},
				"Ask for fewer results (lower max_results) or a more specific query."
			);
		},
	});

	pi.registerTool({
		name: "duckduckgo_fetch_content",
		label: "Fetch Page Content",
		description:
			"Fetch a public http(s) URL and return its readable text (HTML is converted to cleaned text; plain text, " +
			"JSON and XML are returned as-is). Long pages are paginated: the footer gives the next offset to pass as start. " +
			"Private, loopback and link-local addresses are refused. Output is capped at 50KB.",
		promptSnippet: "duckduckgo_fetch_content: fetch a web page and read it as text",
		annotations: ANNOTATIONS,
		parameters: Type.Object({
			url: Type.String({ description: "http(s) URL to fetch" }),
			start: Type.Optional(
				Type.Integer({
					minimum: 0,
					description: "Character offset to start from (default 0); use the offset from the previous footer to continue a long page",
				})
			),
			max_chars: Type.Optional(
				Type.Integer({ minimum: 1, maximum: 12000, description: "Maximum characters to return (default 8000)" })
			),
		}),
		async execute(_toolCallId, params, signal) {
			const page = await fetchContent(params.url, { start: params.start, maxLength: params.max_chars, signal });
			return textResult(
				formatContent(page, `Call again with start=${page.next} to see more`),
				{
					url: params.url,
					finalUrl: page.url,
					title: page.title,
					start: page.start,
					total: page.total,
					truncated: page.truncated,
				},
				"Use a smaller max_chars and continue with start."
			);
		},
	});
}
