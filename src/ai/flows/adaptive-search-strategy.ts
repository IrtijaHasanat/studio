'use server';

/**
 * @fileOverview A Genkit flow that acts as a smart research agent.
 *
 * - adaptiveSearchStrategy - A function that orchestrates the research process.
 * - AdaptiveSearchStrategyInput - The input type for the adaptiveSearchStrategy function.
 * - AdaptiveSearchStrategyOutput - The return type for the adaptiveSearchStrategy function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

// Define schemas for tool input/output
const SearchDuckDuckGoInputSchema = z.object({
  query: z.string().describe('The search query for DuckDuckGo.'),
});

const SearchResultSchema = z.object({
  Text: z.string(),
  FirstURL: z.string(),
});

const SearchDuckDuckGoOutputSchema = z.array(SearchResultSchema);

// Define the tool for the AI to use
const searchDuckDuckGo = ai.defineTool(
  {
    name: 'searchDuckDuckGo',
    description: 'Provides a list of search results from DuckDuckGo for a given query. Use this to find information on the web.',
    inputSchema: SearchDuckDuckGoInputSchema,
    outputSchema: SearchDuckDuckGoOutputSchema,
  },
  async input => {
    try {
      const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(input.query)}&format=json&no_redirect=1&no_html=1&skip_disambig=1`;
      const response = await fetch(url);
      if (!response.ok) {
        console.error(`DuckDuckGo API error! status: ${response.status}`);
        return [];
      }
      const data = await response.json();
      const relevantInfo = (data.RelatedTopics || [])
        .map((t: any) => ({
          Text: t.Text,
          FirstURL: t.FirstURL,
        }))
        .filter((t: any) => t.Text && t.FirstURL);
      return relevantInfo.slice(0, 5);
    } catch (error: any) {
      console.error('Error fetching DuckDuckGo results:', error);
      return [];
    }
  }
);


// Define schemas for the main flow
const AdaptiveSearchStrategyInputSchema = z.object({
  query: z.string().describe('The user\'s research request or question.'),
});
export type AdaptiveSearchStrategyInput = z.infer<typeof AdaptiveSearchStrategyInputSchema>;

const AdaptiveSearchStrategyOutputSchema = z.object({
  response: z.string().describe('A comprehensive, synthesized answer to the user\'s query, written in a conversational and helpful tone.'),
  sources: z.array(SearchResultSchema).describe('A list of the web sources used to generate the response.'),
});
export type AdaptiveSearchStrategyOutput = z.infer<typeof AdaptiveSearchStrategyOutputSchema>;


// Define the main prompt for the research agent
const researchAgentPrompt = ai.definePrompt({
  name: 'researchAgentPrompt',
  tools: [searchDuckDuckGo],
  input: {schema: AdaptiveSearchStrategyInputSchema},
  output: {schema: z.object({ response: z.string() }) },
  prompt: `You are a Smart Research Agent. Your goal is to provide a comprehensive, well-structured, and easy-to-understand answer to the user's request.

  Here is the user's query: "{{query}}"

  Follow these steps:
  1.  **Understand the Query**: First, understand the user's core question or request.
  2.  **Formulate a Plan**: Think about what information you need to answer the query. If the query requires current information or details from the web, decide on the search queries you will use.
  3.  **Use Tools**: If you need to search, use the 'searchDuckDuckGo' tool. You can use it multiple times if needed to gather enough information.
  4.  **Synthesize the Answer**: Once you have the information from your search results (or if you didn't need to search), synthesize it into a single, helpful response. Address the user directly. Do not just list the search results.
  5.  **List Sources**: Compile a list of the sources you used from the tool's output. Only include sources you actually used to formulate your answer.

  Provide the final output in the required JSON format.`,
});


// Define the main flow
export async function adaptiveSearchStrategy(input: AdaptiveSearchStrategyInput): Promise<AdaptiveSearchStrategyOutput> {
  const llmResponse = await researchAgentPrompt(input);
  const output = llmResponse.output;

  if (!output) {
    throw new Error('The AI failed to generate a response.');
  }

  // Extract sources used by the model
  const sources: z.infer<typeof SearchResultSchema>[] = [];
  for (const action of llmResponse.actions) {
    if (action.tool === 'searchDuckDuckGo' && action.output) {
        sources.push(...(action.output as z.infer<typeof SearchDuckDuckGoOutputSchema>));
    }
  }

  return {
    response: output.response,
    sources: sources,
  };
}
