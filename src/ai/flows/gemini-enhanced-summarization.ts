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
  query: z.string().describe("The original user query. This may be a short question or a large block of text to be analyzed."),
  photoDataUri: z.string().optional().describe("An optional photo of the subject, as a data URI."),
  fileContent: z.string().optional().describe("Text content extracted from an uploaded file."),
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
  prompt: `You are an expert summarizer and research query refiner.
  Your task is to analyze the provided information and produce a concise summary and suggest relevant follow-up searches.
  The information may include a user's text query, a collection of web search results, an image, and/or content from an uploaded file.
  
  If the "User Query" is a long piece of text, treat it as the primary document to be analyzed and summarized.

  User Query: {{{query}}}

  {{#if photoDataUri}}
  Image:
  {{media url=photoDataUri}}
  {{/if}}

  {{#if fileContent}}
  Uploaded File Content:
  {{{fileContent}}}
  {{/if}}

  {{#if aggregatedResults}}
  Aggregated Web Search Results:
  {{{aggregatedResults}}}
  {{/if}}

  Based on all the available information, generate a comprehensive summary. Then, suggest a few insightful follow-up search queries that would help the user explore the topic further.
  `,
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
