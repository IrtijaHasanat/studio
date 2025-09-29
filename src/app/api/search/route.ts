import { adaptiveSearchStrategy } from '@/ai/flows/adaptive-search-strategy';
import { getHealthyKeys } from '@/lib/key-store';
import { NextResponse } from 'next/server';

async function fetchDuckDuckGoResults(query: string): Promise<string> {
  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_redirect=1&no_html=1&skip_disambig=1`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    // Return a subset of information for brevity in the plain text display
    const relevantInfo = (data.RelatedTopics || []).map((t: any) => ({
      Text: t.Text,
      FirstURL: t.FirstURL,
    })).slice(0, 5); // Limit to first 5 results
    
    return JSON.stringify(relevantInfo, null, 2);
  } catch (error: any) {
    console.error('Error fetching DuckDuckGo results:', error);
    return `Error fetching DuckDuckGo results: ${error.message}`;
  }
}

export async function POST(request: Request) {
  try {
    const { query } = await request.json();
    if (!query || typeof query !== 'string') {
      return NextResponse.json({ error: 'Query is required.' }, { status: 400 });
    }

    const healthyKeys = getHealthyKeys();
    
    if (healthyKeys.length > 0) {
        // Use a random healthy key for this request
        process.env.GEMINI_API_KEY = healthyKeys[Math.floor(Math.random() * healthyKeys.length)];

        const result = await adaptiveSearchStrategy({ query });
        return NextResponse.json(result);
    } else {
        // Fallback to only DuckDuckGo if no keys are healthy
        const duckDuckGoResults = await fetchDuckDuckGoResults(query);
        return NextResponse.json({ results: `No healthy Gemini API keys available. Showing public search results only:\n\n${duckDuckGoResults}` });
    }
    
  } catch (error: any) {
    console.error('Search API error:', error);
    // Sanitize the error message for the client
    const message = error.message?.includes('API key') 
      ? 'An issue occurred with the Gemini API.' 
      : (error.message || 'An unexpected error occurred during search.');
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
