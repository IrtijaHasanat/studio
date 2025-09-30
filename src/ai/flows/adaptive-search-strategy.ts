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
import { geminiEnhancedSummarization, GeminiEnhancedSummarizationOutputSchema } from './gemini-enhanced-summarization';

// Define schemas for tool input/output
const SearchResultSchema = z.object({
  Text: z.string(),
  FirstURL: z.string(),
});

// Define schemas for the main flow
const AdaptiveSearchStrategyInputSchema = z.object({
  query: z.string().describe("The user's research request or question."),
  photoDataUri: z.string().optional().describe("An optional photo of the subject, as a data URI."),
  fileContent: z.string().optional().describe("Text content extracted from an uploaded file."),
});
export type AdaptiveSearchStrategyInput = z.infer<typeof AdaptiveSearchStrategyInputSchema>;

const AdaptiveSearchStrategyOutputSchema = z.object({
  initialResults: z.array(SearchResultSchema).describe('The initial search results from DuckDuckGo.'),
  oracleAnalysis: GeminiEnhancedSummarizationOutputSchema.describe('The initial trade analysis from the Oracle protocol.'),
});
export type AdaptiveSearchStrategyOutput = z.infer<typeof AdaptiveSearchStrategyOutputSchema>;


// Define the main flow
export async function adaptiveSearchStrategy(
  input: AdaptiveSearchStrategyInput
): Promise<AdaptiveSearchStrategyOutput> {
  // Step 1: Perform the initial search only if there's a text query
  const initialResults = input.query ? await searchDuckDuckGo(input.query) : [];

  let oracleAnalysis: z.infer<typeof GeminiEnhancedSummarizationOutputSchema>;
  
  // Step 2: Get the initial analysis from the Oracle
  const hasContentToProcess = input.query || initialResults.length > 0 || input.photoDataUri || input.fileContent;

  if (hasContentToProcess) {
    const aggregatedResults = initialResults
      .map(r => r.Text)
      .join('\n');
    
    try {
      oracleAnalysis = await geminiEnhancedSummarization({ aggregatedResults, query: input.query || '', photoDataUri: input.photoDataUri, fileContent: input.fileContent });
    } catch (e: any) {
       console.error("Error during Gemini-enhanced processing:", e);
       // Re-throw the error to be caught by the API route
       throw new Error(e.message || "Failed to get response from Gemini.");
    }
  } else {
    // This case should ideally not be hit if checks are done in the API route
    oracleAnalysis = {
        thesis: 'N/A',
        decision: 'N/A',
        confidence: 'N/A',
        entry: 'N/A',
        target: 'N/A',
        invalidation: 'N/A',
        summary: 'No initial search results, image, or file to summarize.',
    };
  }
  
  return {
    initialResults,
    oracleAnalysis,
  };
}

// Define the tool for the AI to use
async function searchDuckDuckGo(query: string): Promise<z.infer<typeof SearchResultSchema>[]> {
  try {
    const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    if (!response.ok) {
      console.error(`DuckDuckGo scraping error! status: ${response.status}`);
      return [];
    }

    const text = await response.text();
    
    // Basic regex to find search result links and titles from the HTML
    // This is fragile but avoids needing a full parsing library.
    const resultsRegex = /<a class="result__a" href="([^"]+)">([^<]+)<\/a>/g;
    const results = [];
    let match;
    while ((match = resultsRegex.exec(text)) !== null) {
      // The href is often a redirect, let's clean it.
      const rawUrl = match[1];
      const decodedUrl = decodeURIComponent(rawUrl);
      const urlParams = new URLSearchParams(decodedUrl.substring(decodedUrl.indexOf('?')));
      const finalUrl = urlParams.get('uddg') || rawUrl;

      results.push({
        Text: match[2].trim(),
        FirstURL: finalUrl
      });
    }
      
    return results.slice(0, 5); // Return top 5 results
  } catch (error: any) {
    console.error('Error fetching or parsing DuckDuckGo results:', error);
    return []; // Return empty on any error
  }
}
