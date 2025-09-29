'use server';

/**
 * @fileOverview A Genkit flow that adapts web search strategies based on Gemini-suggested recommendations.
 *
 * - adaptiveSearchStrategy - A function that orchestrates the adaptive search process.
 * - AdaptiveSearchStrategyInput - The input type for the adaptiveSearchStrategy function.
 * - AdaptiveSearchStrategyOutput - The return type for the adaptiveSearchStrategy function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AdaptiveSearchStrategyInputSchema = z.object({
  query: z.string().describe('The initial search query.'),
  geminiKeys: z.array(z.string()).optional().describe('Array of Gemini API keys.'),
  useGemini: z.boolean().default(false).describe('Whether to use Gemini for summarization and recommendations.'),
});

export type AdaptiveSearchStrategyInput = z.infer<typeof AdaptiveSearchStrategyInputSchema>;

const AdaptiveSearchStrategyOutputSchema = z.object({
  results: z.string().describe('Aggregated search results and Gemini summaries.'),
});

export type AdaptiveSearchStrategyOutput = z.infer<typeof AdaptiveSearchStrategyOutputSchema>;

export async function adaptiveSearchStrategy(input: AdaptiveSearchStrategyInput): Promise<AdaptiveSearchStrategyOutput> {
  return adaptiveSearchStrategyFlow(input);
}

const adaptiveSearchStrategyFlow = ai.defineFlow(
  {
    name: 'adaptiveSearchStrategyFlow',
    inputSchema: AdaptiveSearchStrategyInputSchema,
    outputSchema: AdaptiveSearchStrategyOutputSchema,
  },
  async input => {
    let aggregatedResults = '';

    // Initial web search using DuckDuckGo (or other public APIs)
    aggregatedResults += `DuckDuckGo Results:\n${await fetchDuckDuckGoResults(input.query)}\n\n`;

    // Use Gemini for summarization and recommendations if enabled and keys are available
    if (input.useGemini && input.geminiKeys && input.geminiKeys.length > 0) {
      const geminiPrompt = ai.definePrompt({
        name: 'geminiSummaryPrompt',
        input: {schema: z.object({query: z.string().describe('The search query.'), searchResults: z.string().describe('The aggregated search results.')})},
        output: {schema: z.object({summary: z.string().describe('A summary of the search results.'), followUpSuggestions: z.array(z.string()).describe('Suggested follow-up searches.')})},
        prompt: `Summarize the following search results for the query "{{query}}":\n\n{{searchResults}}\n\nAlso, suggest three follow-up searches to refine or expand the query.`,
      });

      // Use the first available Gemini key (replace with smart key selection logic)
      const {output: geminiOutput} = await geminiPrompt({
        query: input.query,
        searchResults: aggregatedResults,
      });
      aggregatedResults += `\n\nGemini Summary:\n${geminiOutput?.summary}\n\n`;

      // Adapt search strategy based on Gemini suggestions (example: fetch more results for suggested topics)
      if (geminiOutput?.followUpSuggestions) {
        aggregatedResults += `\n\nFollow-up Searches based on Gemini Suggestions:\n`;
        for (const suggestion of geminiOutput.followUpSuggestions) {
          aggregatedResults += `  - ${suggestion}:\n    ${await fetchDuckDuckGoResults(suggestion)}\n`;
        }
      }
    }

    return {results: aggregatedResults};
  }
);

async function fetchDuckDuckGoResults(query: string): Promise<string> {
  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_redirect=1&no_html=1&skip_disambig=1`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    return JSON.stringify(data, null, 2); // Format the JSON for readability
  } catch (error: any) {
    console.error('Error fetching DuckDuckGo results:', error);
    return `Error fetching DuckDuckGo results: ${error.message}`;
  }
}

