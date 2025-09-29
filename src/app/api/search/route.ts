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
    const useGemini = healthyKeys.length > 0;

    const result = await adaptiveSearchStrategy({
      query,
      useGemini,
      geminiKeys: healthyKeys,
    });
    
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Search API error:', error);
    return NextResponse.json({ error: error.message || 'An unexpected error occurred during search.' }, { status: 500 });
  }
}
