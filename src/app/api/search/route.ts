import { adaptiveSearchStrategy } from '@/ai/flows/adaptive-search-strategy';
import { getHealthyKeys } from '@/lib/key-store';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { query } = await request.json();
    if (!query || typeof query !== 'string') {
      return NextResponse.json({ error: 'Query is required.' }, { status: 400 });
    }

    const healthyKeys = getHealthyKeys();
    
    if (healthyKeys.length === 0) {
      return NextResponse.json({ 
        response: "I'm sorry, but there are no healthy Gemini API keys available at the moment. I can only perform web searches. Please add a valid API key to enable my full capabilities.",
        sources: []
      }, { status: 200 });
    }
      
    // Use a random healthy key for this request
    process.env.GEMINI_API_KEY = healthyKeys[Math.floor(Math.random() * healthyKeys.length)];

    const result = await adaptiveSearchStrategy({ query });
    return NextResponse.json(result);
    
  } catch (error: any) {
    console.error('Search API error:', error);
    const message = error.message?.includes('API key') 
      ? 'An issue occurred with the Gemini API.' 
      : (error.message || 'An unexpected error occurred during search.');
    return NextResponse.json({ 
      response: `An error occurred during your search:\n\n${message}`,
      sources: []
    }, { status: 500 });
  }
}
