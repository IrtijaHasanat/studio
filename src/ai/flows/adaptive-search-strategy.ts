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
import { geminiEnhancedSummarization } from './gemini-enhanced-summarization';

// Define schemas for tool input/output
const SearchResultSchema = z.object({
  Text: z.string(),
  FirstURL: z.string(),
});

// Define the tool for the AI to use
async function searchDuckDuckGo(query: string): Promise<z.infer<typeof SearchResultSchema>[]> {
  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_redirect=1&no_html=1&skip_disambig=1`;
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

// Define schemas for the main flow
const AdaptiveSearchStrategyInputSchema = z.object({
  query: z.string().describe("The user's research request or question."),
  useGemini: z.boolean().describe("Whether to use Gemini for summarization and suggestions."),
  photoDataUri: z.string().optional().describe("An optional photo of the subject, as a data URI."),
  fileContent: z.string().optional().describe("Text content extracted from an uploaded file."),
});
export type AdaptiveSearchStrategyInput = z.infer<typeof AdaptiveSearchStrategyInputSchema>;

const FollowUpSearchResultSchema = z.object({
  query: z.string(),
  results: z.array(SearchResultSchema),
});

const AdaptiveSearchStrategyOutputSchema = z.object({
  initialResults: z.array(SearchResultSchema).describe('The initial search results from DuckDuckGo.'),
  geminiSummary: z.string().describe('The Gemini-synthesized summary of the search results.'),
  followUpSearches: z.array(FollowUpSearchResultSchema).describe('A list of suggested follow-up searches and their results.'),
});
export type AdaptiveSearchStrategyOutput = z.infer<typeof AdaptiveSearchStrategyOutputSchema>;

// Define the main flow
export async function adaptiveSearchStrategy(
  input: AdaptiveSearchStrategyInput
): Promise<AdaptiveSearchStrategyOutput> {
  // Step 1: Perform the initial search only if there's a text query
  const initialResults = input.query ? await searchDuckDuckGo(input.query) : [];

  let geminiSummary = 'Gemini summarization was not available.';
  let followUpSearchSuggestions: string[] = [];
  
  // Step 2: If Gemini is available, and there is any content to process, get a summary.
  const hasContentToProcess = input.query || initialResults.length > 0 || input.photoDataUri || input.fileContent;

  if (input.useGemini && hasContentToProcess) {
    const aggregatedResults = initialResults
      .map(r => r.Text)
      .join('\n');
    
    try {
      const geminiResponse = await geminiEnhancedSummarization({ aggregatedResults, query: input.query, photoDataUri: input.photoDataUri, fileContent: input.fileContent });
      geminiSummary = geminiResponse.summary;
      followUpSearchSuggestions = geminiResponse.followUpSearches;
    } catch (e: any) {
       console.error("Error during Gemini-enhanced summarization:", e);
       geminiSummary = "An error occurred while generating the summary.";
       // Re-throw the error to be caught by the API route
       throw new Error(e.message || "Failed to get response from Gemini.");
    }

  } else if (input.useGemini && !hasContentToProcess) {
    geminiSummary = 'No initial search results, image, or file to summarize.';
  }


  // Step 3: Perform searches for the follow-up questions
  const followUpSearches = await Promise.all(
    followUpSearchSuggestions.map(async (suggestion) => {
      const results = await searchDuckDuckGo(suggestion);
      return { query: suggestion, results };
    })
  );

  return {
    initialResults,
    geminiSummary,
    followUpSearches,
  };
}
