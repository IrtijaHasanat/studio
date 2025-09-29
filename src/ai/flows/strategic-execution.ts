'use server';

/**
 * @fileOverview A Genkit flow for generating a strategic trading execution plan.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { GeminiEnhancedSummarizationOutputSchema } from './gemini-enhanced-summarization';

// Define input schema for the strategic execution flow
const StrategicExecutionInputSchema = z.object({
  baseAnalysis: GeminiEnhancedSummarizationOutputSchema.describe("The initial analysis from the 'Oracle' protocol."),
  aggregatedResults: z.string().optional().describe('Additional context from web search results.'),
});
export type StrategicExecutionInput = z.infer<typeof StrategicExecutionInputSchema>;


// Define output schema for the strategic execution flow
export const StrategicExecutionOutputSchema = z.object({
  riskToRewardRatio: z.string().describe("The calculated risk-to-reward ratio for the trade (e.g., '2.5:1')."),
  positionSizingModel: z.string().describe('The recommended position sizing model (e.g., "Fixed 1% Risk per trade").'),
  entryStrategy: z.string().describe('The detailed strategy for entering the trade (e.g., "Scale-in with 3 orders at X, Y, Z").'),
  takeProfitStrategy: z.string().describe('The detailed strategy for taking profit (e.g., "Scale-out with 50% at Target 1, 50% at Target 2").'),
  stopLossStrategy: z.string().describe('The detailed strategy for the stop-loss (e.g., "Trailing stop-loss with X% deviation").'),
  alternativeStrategy: z.string().describe('An alternative strategy if market conditions are suboptimal (e.g., "Grid Trading").'),
});
export type StrategicExecutionOutput = z.infer<typeof StrategicExecutionOutputSchema>;

export async function strategicExecution(
  input: StrategicExecutionInput
): Promise<StrategicExecutionOutput> {
  return strategicExecutionFlow(input);
}


// Define the prompt for the strategic execution flow
const strategicExecutionPrompt = ai.definePrompt({
  name: 'strategicExecutionPrompt',
  input: {schema: StrategicExecutionInputSchema},
  output: {schema: StrategicExecutionOutputSchema},
  prompt: `SYSTEM COMMAND: INITIATE 'STRATEGIC EXECUTION' PROTOCOL.

You are a portfolio manager AI responsible for trade execution and risk management. Your task is to take a primary trade analysis and design an optimal execution plan.

BACKGROUND: The primary analysis has been completed:
[Thesis]: {{{baseAnalysis.thesis}}}
[Decision]: {{{baseAnalysis.decision}}}
[Confidence]: {{{baseAnalysis.confidence}}}
[Entry]: {{{baseAnalysis.entry}}}
[Target]: {{{baseAnalysis.target}}}
[Invalidation]: {{{baseAnalysis.invalidation}}}

{{#if aggregatedResults}}
ADDITIONAL CONTEXT:
{{{aggregatedResults}}}
{{/if}}

TASK: Based on the provided analysis, design the optimal trade execution and management plan. You must consider professional techniques like RRR, position sizing, scaling, and advanced stop-loss orders to maximize profit and minimize risk. Your plan must be comprehensive and actionable.

OUTPUT FORMAT (MANDATORY, NO OTHER TEXT):
[Risk-to-Reward Ratio]: (Calculate and provide the RRR based on Entry, Target, and Invalidation)
[Position Sizing Model]: (Recommend a specific model, e.g., "Fixed % Risk per trade," "Kelly Criterion")
[Entry Strategy]: (Detail the entry plan, e.g., "Single limit order," "Scale-in with 3 orders at X, Y, Z")
[Take-Profit Strategy]: (Detail the exit plan for profit, e.g., "Single target," "Scale-out with 50% at Target 1, 50% at Target 2")
[Stop-Loss Strategy]: (Detail the risk management plan, e.g., "Static stop-loss at Invalidation," "Trailing stop-loss with X% deviation")
[Alternative Strategy]: (If conditions are suboptimal, suggest an alternative like "Grid Trading" or "Range Trading" with its parameters)

EXECUTE.
  `,
});

// Define the main flow for strategic execution
const strategicExecutionFlow = ai.defineFlow(
  {
    name: 'strategicExecutionFlow',
    inputSchema: StrategicExecutionInputSchema,
    outputSchema: StrategicExecutionOutputSchema,
  },
  async input => {
    const {output} = await strategicExecutionPrompt(input);
    return output!;
  }
);
