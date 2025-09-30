'use server';

/**
 * @fileOverview A Genkit flow that acts as a smart research agent.
 * THIS FLOW IS CURRENTLY NOT USED DIRECTLY BY THE API.
 * The logic has been moved to the /api/search/route.ts to allow for
 * searches to work even without a Gemini API key.
 * This file is kept for future reference or more complex agentic workflows.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { geminiEnhancedSummarization, GeminiEnhancedSummarizationOutputSchema } from './gemini-enhanced-summarization';

const SearchResultSchema = z.object({
  Text: z.string(),
  FirstURL: z.string(),
});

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


export async function adaptiveSearchStrategy(
  input: AdaptiveSearchStrategyInput
): Promise<AdaptiveSearchStrategyOutput> {
  const initialResults = input.query ? await searchDuckDuckGo(input.query) : [];

  let oracleAnalysis: z.infer<typeof GeminiEnhancedSummarizationOutputSchema>;
  
  const hasContentToProcess = input.query || initialResults.length > 0 || input.photoDataUri || input.fileContent;

  if (hasContentToProcess) {
    const aggregatedResults = initialResults
      .map(r => `${r.Text} (${r.FirstURL})`)
      .join('\n');
    
    try {
      oracleAnalysis = await geminiEnhancedSummarization({ aggregatedResults, query: input.query || '', photoDataUri: input.photoDataUri, fileContent: input.fileContent });
    } catch (e: any) {
       console.error("Error during Gemini-enhanced processing:", e);
       throw new Error(e.message || "Failed to get response from Gemini.");
    }
  } else {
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

async function searchDuckDuckGo(query: string): Promise<z.infer<typeof SearchResultSchema>[]> {
  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&pretty=0&no_html=1&skip_disambig=1`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    if (!response.ok) {
      console.error(`DuckDuckGo API error! Status: ${response.status}`);
      return [];
    }

    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      console.error('DuckDuckGo did not return JSON. Response was:', await response.text());
      return [];
    }
    
    const data = await response.json();

    if (!data.Results || !Array.isArray(data.Results)) {
      if (data.AbstractText) {
         return [{ Text: data.AbstractText, FirstURL: data.AbstractURL || '#' }];
      }
      return [];
    }

    const results = data.Results.map((item: any) => ({
      Text: item.Text || 'No text available',
      FirstURL: item.FirstURL || '#',
    }));
      
    return results.slice(0, 5);
  } catch (error: any) {
    console.error('Error fetching or parsing DuckDuckGo results:', error);
    return [];
  }
}
