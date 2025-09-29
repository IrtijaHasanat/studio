import { adaptiveSearchStrategy } from '@/ai/flows/adaptive-search-strategy';
import { getHealthyKeys } from '@/lib/key-store';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { query, photoDataUri } = await request.json();
    if (!query && !photoDataUri) {
      return NextResponse.json({ error: 'Query or image is required.' }, { status: 400 });
    }

    const healthyKeys = getHealthyKeys();
    const useGemini = healthyKeys.length > 0;
    
    if (useGemini) {
      process.env.GEMINI_API_KEY = healthyKeys[Math.floor(Math.random() * healthyKeys.length)];
    }

    const result = await adaptiveSearchStrategy({ query: query || '', useGemini, photoDataUri });
    return NextResponse.json(result);
    
  } catch (error: any)
   {
    console.error('Search API error:', error);
    return NextResponse.json({ error: error.message || 'An unexpected error occurred during search.' }, { status: 500 });
  }
}
