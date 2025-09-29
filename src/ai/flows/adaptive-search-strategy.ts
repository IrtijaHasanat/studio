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
import { geminiEnhancedSummarization, GeminiEnhancedSummarizationOutputSchema, type GeminiEnhancedSummarizationOutput } from './gemini-enhanced-summarization';
import { strategicExecution, StrategicExecutionOutputSchema, type StrategicExecutionOutput } from './strategic-execution';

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
  photoDataUri: z.string().optional().describe("An optional photo of the subject, as a data URI."),
  fileContent: z.string().optional().describe("Text content extracted from an uploaded file."),
});
export type AdaptiveSearchStrategyInput = z.infer<typeof AdaptiveSearchStrategyInputSchema>;

const AdaptiveSearchStrategyOutputSchema = z.object({
  initialResults: z.array(SearchResultSchema).describe('The initial search results from DuckDuckGo.'),
  oracleAnalysis: GeminiEnhancedSummarizationOutputSchema.describe('The initial trade analysis from the Oracle protocol.'),
  executionPlan: StrategicExecutionOutputSchema.describe('The detailed execution plan for the trade.'),
});
export type AdaptiveSearchStrategyOutput = z.infer<typeof AdaptiveSearchStrategyOutputSchema>;


// Define the main flow
export async function adaptiveSearchStrategy(
  input: AdaptiveSearchStrategyInput
): Promise<AdaptiveSearchStrategyOutput> {
  // Step 1: Perform the initial search only if there's a text query
  const initialResults = input.query ? await searchDuckDuckGo(input.query) : [];

  let oracleAnalysis: GeminiEnhancedSummarizationOutput;
  let executionPlan: StrategicExecutionOutput;
  
  // Step 2: Get the initial analysis from the Oracle
  const hasContentToProcess = input.query || initialResults.length > 0 || input.photoDataUri || input.fileContent;

  if (hasContentToProcess) {
    const aggregatedResults = initialResults
      .map(r => r.Text)
      .join('\n');
    
    try {
      oracleAnalysis = await geminiEnhancedSummarization({ aggregatedResults, query: input.query || '', photoDataUri: input.photoDataUri, fileContent: input.fileContent });

      // Step 3: Get the execution plan based on the Oracle's analysis
      const analysisAsString = `
        [Thesis]: ${oracleAnalysis.thesis}
        [Decision]: ${oracleAnalysis.decision}
        [Confidence]: ${oracleAnalysis.confidence}
        [Entry]: ${oracleAnalysis.entry}
        [Target]: ${oracleAnalysis.target}
        [Invalidation]: ${oracleAnalysis.invalidation}
      `;
      executionPlan = await strategicExecution({ baseAnalysis: analysisAsString });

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
    executionPlan = {
        riskRewardRatio: 'N/A',
        positionSizing: 'N/A',
        entryStrategy: 'N/A',
        takeProfitStrategy: 'N/A',
        stopLossStrategy: 'N/A',
        alternativeStrategy: 'N/A',
    };
  }

  return {
    initialResults,
    oracleAnalysis,
    executionPlan,
  };
}
