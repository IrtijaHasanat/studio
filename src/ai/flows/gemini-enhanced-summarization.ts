'use server';

/**
 * @fileOverview A Genkit flow for Gemini-enhanced summarization of search results, including follow-up search suggestions.
 *
 * - geminiEnhancedSummarization - A function that handles the summarization process.
 * - GeminiEnhancedSummarizationInput - The input type for the geminiEnhancedSummarization function.
 * - GeminiEnhancedSummarizationOutput - The return type for the geminiEnhancedSummarization function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GeminiEnhancedSummarizationInputSchema = z.object({
  aggregatedResults: z
    .string()
    .describe('The aggregated search results to summarize.'),
});
export type GeminiEnhancedSummarizationInput = z.infer<typeof GeminiEnhancedSummarizationInputSchema>;

const GeminiEnhancedSummarizationOutputSchema = z.object({
  summary: z.string().describe('The Gemini-synthesized summary of the search results.'),
  followUpSearches: z.array(z.string()).describe('Suggested follow-up searches to refine the query.'),
});
export type GeminiEnhancedSummarizationOutput = z.infer<typeof GeminiEnhancedSummarizationOutputSchema>;

export async function geminiEnhancedSummarization(
  input: GeminiEnhancedSummarizationInput
): Promise<GeminiEnhancedSummarizationOutput> {
  return geminiEnhancedSummarizationFlow(input);
}

const geminiEnhancedSummarizationPrompt = ai.definePrompt({
  name: 'geminiEnhancedSummarizationPrompt',
  input: {schema: GeminiEnhancedSummarizationInputSchema},
  output: {schema: GeminiEnhancedSummarizationOutputSchema},
  prompt: `You are an expert summarizer and search query refiner.
  Given the following aggregated search results, create a concise summary and suggest follow-up searches to refine the query.

  Aggregated Search Results:
  {{aggregatedResults}}

  Summary:
  {{summary}}

  Follow-up Searches: {{followUpSearches}}`,
});

const geminiEnhancedSummarizationFlow = ai.defineFlow(
  {
    name: 'geminiEnhancedSummarizationFlow',
    inputSchema: GeminiEnhancedSummarizationInputSchema,
    outputSchema: GeminiEnhancedSummarizationOutputSchema,
  },
  async input => {
    const {output} = await geminiEnhancedSummarizationPrompt(input);
    return output!;
  }
);
