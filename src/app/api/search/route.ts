
import { geminiEnhancedSummarization } from '@/ai/flows/gemini-enhanced-summarization';
import { getHealthyKeys } from '@/lib/key-store';
import { NextResponse } from 'next/server';
import mammoth from 'mammoth';
import pdf from 'pdf-parse';


// This function is now self-contained and can be called independently.
async function searchDuckDuckGo(query: string): Promise<{ Text: string; FirstURL: string; }[]> {
  if (!query) return [];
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
      const text = await response.text();
      console.error('DuckDuckGo did not return JSON. Response was:', text);
      // Try to find an abstract in the HTML-like response as a last resort
      const match = text.match(/<div class="[a-zA-Z0-9_]+">([^<]+)<\/div>/);
      if (match && match[1]) {
          return [{Text: match[1], FirstURL: '#'}];
      }
      return [];
    }
    
    const data = await response.json();

    if (data.AbstractText) {
        return [{ Text: data.AbstractText, FirstURL: data.AbstractURL || '#' }];
    }

    if (!data.Results || !Array.isArray(data.Results)) {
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

async function extractTextFromDataUri(dataUri: string): Promise<string | null> {
    try {
        const mimeType = dataUri.substring(dataUri.indexOf(':') + 1, dataUri.indexOf(';'));
        const base64Data = dataUri.substring(dataUri.indexOf(',') + 1);
        const buffer = Buffer.from(base64Data, 'base64');

        if (mimeType === 'application/pdf') {
            const data = await pdf(buffer);
            return data.text;
        } else if (mimeType.startsWith('text/')) {
            return buffer.toString('utf-8');
        } else if (mimeType.includes('document')) {
            const result = await mammoth.extractRawText({ buffer });
            return result.value;
        }
        return null;
    } catch (error) {
        console.error('Error extracting text from file:', error);
        return null; 
    }
}

export async function POST(request: Request) {
  try {
    const { query, photoDataUri } = await request.json();
    if (!query && !photoDataUri) {
      return NextResponse.json({ error: 'Query or file upload is required.' }, { status: 400 });
    }

    // 1. Always perform the public web search first.
    const initialResults = await searchDuckDuckGo(query || '');

    let fileContent: string | null = null;
    let imageUriForModel: string | undefined = undefined;

    if (photoDataUri) {
        const mimeType = photoDataUri.substring(photoDataUri.indexOf(':') + 1, photoDataUri.indexOf(';'));
        if (mimeType.startsWith('image/')) {
            imageUriForModel = photoDataUri;
        } else {
            fileContent = await extractTextFromDataUri(photoDataUri);
        }
    }
    
    // 2. Check for healthy keys and conditionally run Gemini analysis.
    const healthyKeys = getHealthyKeys();
    let oracleAnalysis;

    if (healthyKeys.length > 0) {
      // A key is available, so we can safely use Genkit.
      process.env.GEMINI_API_KEY = healthyKeys[Math.floor(Math.random() * healthyKeys.length)];
      
      const aggregatedResults = initialResults
        .map(r => `${r.Text} (${r.FirstURL})`)
        .join('\n');
      
      try {
        // Call Gemini for summarization.
        oracleAnalysis = await geminiEnhancedSummarization({
          aggregatedResults,
          query: query || '',
          photoDataUri: imageUriForModel,
          fileContent: fileContent || undefined,
        });
      } catch (e: any) {
        console.error("Error during Gemini processing:", e);
        // If Gemini fails, create a fallback summary.
        oracleAnalysis = {
          summary: `Could not process with Gemini. Here are the raw web results:\n\n${aggregatedResults}`,
          thesis: 'N/A', decision: 'N/A', confidence: 'N/A', entry: 'N/A', target: 'N/A', invalidation: 'N/A'
        };
      }
    } else {
      // No healthy keys. Create a simple summary from web results.
      const aggregatedResults = initialResults
        .map(r => `${r.Text} (${r.FirstURL})`)
        .join('\n');
      
      let summaryText = 'No healthy Gemini API key available. Displaying public web results.\n\n';
      if(fileContent) summaryText += `File Content:\n${fileContent}\n\n`;
      if(aggregatedResults) summaryText += `Web Results:\n${aggregatedResults}`;
      if(!fileContent && !aggregatedResults) summaryText = "No query provided, no file uploaded, and no web results found.";


      oracleAnalysis = {
        summary: summaryText,
        thesis: 'N/A', decision: 'N/A', confidence: 'N/A', entry: 'N/A', target: 'N/A', invalidation: 'N/A'
      };
    }

    return NextResponse.json({
      initialResults,
      oracleAnalysis,
    });
    
  } catch (error: any) {
    console.error('Search API error:', error);
    // This is the final safety net.
    return NextResponse.json({ error: error.message || 'An unexpected error occurred during search.' }, { status: 500 });
  }
}
