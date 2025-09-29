'use server';

/**
 * @fileOverview A Genkit flow for generating a strategic trade execution plan.
 *
 * - strategicExecution - A function that handles the execution plan process.
 * - StrategicExecutionInput - The input type for the strategicExecution function.
 * - StrategicExecutionOutput - The return type for the strategicExecution function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import type { GeminiEnhancedSummarizationOutput } from './gemini-enhanced-summarization';

const StrategicExecutionInputSchema = z.object({
  baseAnalysis: z.string().describe('The initial trade analysis from the Oracle protocol, formatted as a string.'),
});
export type StrategicExecutionInput = z.infer<typeof StrategicExecutionInputSchema>;

export const StrategicExecutionOutputSchema = z.object({
  riskRewardRatio: z.string().describe('The calculated risk-to-reward ratio for the trade.'),
  positionSizing: z.string().describe('The recommended position sizing model (e.g., "Fixed % Risk per trade," "Kelly Criterion").'),
  entryStrategy: z.string().describe('The recommended entry strategy (e.g., "Single limit order," "Scale-in with 3 orders at X, Y, Z").'),
  takeProfitStrategy: z.string().describe('The recommended take-profit strategy (e.g., "Single target," "Scale-out with 50% at Target 1, 50% at Target 2").'),
  stopLossStrategy: z.string().describe('The recommended stop-loss strategy (e.g., "Static stop-loss," "Trailing stop-loss with X% deviation").'),
  alternativeStrategy: z.string().describe('An alternative strategy if conditions are suboptimal (e.g., "Grid Trading" or "Range Trading" with its parameters).'),
});
export type StrategicExecutionOutput = z.infer<typeof StrategicExecutionOutputSchema>;

export async function strategicExecution(
  input: StrategicExecutionInput
): Promise<StrategicExecutionOutput> {
  return strategicExecutionFlow(input);
}

const strategicExecutionPrompt = ai.definePrompt({
  name: 'strategicExecutionPrompt',
  input: {schema: StrategicExecutionInputSchema},
  output: {schema: StrategicExecutionOutputSchema},
  prompt: `
SYSTEM COMMAND: INITIATE 'STRATEGIC EXECUTION' PROTOCOL.

BACKGROUND: The primary analysis has been completed.
{{{baseAnalysis}}}

TASK: Based on the provided analysis, design the optimal trade execution and management plan. You must consider professional techniques to maximize profit and minimize risk. Your plan must be comprehensive and actionable. You are a world-class trading algorithm designer.

OUTPUT FORMAT (MANDATORY, NO OTHER TEXT):
[Risk-to-Reward Ratio]: (Calculate this based on the Entry, Target, and Invalidation points. e.g., 2.5:1)
[Position Sizing Model]: (e.g., "Fixed 1% Risk per trade," "Kelly Criterion based on 80% confidence")
[Entry Strategy]: (e.g., "Single limit order at Entry price," "Scale-in with 3 orders at Entry, Entry -0.5%, and Entry -1%")
[Take-Profit Strategy]: (e.g., "Single target at Target price," "Scale-out with 50% at Target 1, 50% at Target 2")
[Stop-Loss Strategy]: (e.g., "Static stop-loss at Invalidation price," "Trailing stop-loss with 1.5% deviation activated after price hits Target 1")
[Alternative Strategy]: (If conditions are suboptimal or ranging, suggest an alternative like "Grid Trading between X and Y" or "Range Trading with tight stops")

EXECUTE.
  `,
});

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
