import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';
import {getHealthyKeys} from '@/lib/key-store';

export const ai = genkit({
  plugins: [
    googleAI({
      apiKey: async () => {
        const keys = getHealthyKeys();
        if (keys.length > 0) {
          // Use a random healthy key
          return keys[Math.floor(Math.random() * keys.length)];
        }
        // This will cause an error if no keys are available, which is the desired behavior.
        return undefined;
      },
    }),
  ],
  model: 'googleai/gemini-2.5-flash',
});
