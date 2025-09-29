import { adaptiveSearchStrategy } from '@/ai/flows/adaptive-search-strategy';
import { getHealthyKeys } from '@/lib/key-store';
import { NextResponse } from 'next/server';

// Helper function to extract text from different file types
async function extractTextFromDataUri(dataUri: string): Promise<string | null> {
    try {
        const mimeType = dataUri.substring(dataUri.indexOf(':') + 1, dataUri.indexOf(';'));
        const base64Data = dataUri.substring(dataUri.indexOf(',') + 1);
        const buffer = Buffer.from(base64Data, 'base64');

        if (mimeType === 'application/pdf') {
            // Dynamically import pdf-parse
            const pdf = (await import('pdf-parse')).default;
            const data = await pdf(buffer);
            return data.text;
        } else if (mimeType.startsWith('text/')) {
            return buffer.toString('utf-8');
        } else if (mimeType.includes('document')) { // for .doc, .docx
            // Dynamically import mammoth
            const mammoth = (await import('mammoth')).default;
            const result = await mammoth.extractRawText({ buffer });
            return result.value;
        }
        // For image types, we don't extract text here. The URI is passed to the model directly.
        return null;
    } catch (error) {
        console.error('Error extracting text from file:', error);
        // Don't throw, just return null if extraction fails
        return null; 
    }
}


export async function POST(request: Request) {
  try {
    const { query, photoDataUri } = await request.json();
    if (!query && !photoDataUri) {
      return NextResponse.json({ error: 'Query or file upload is required.' }, { status: 400 });
    }

    const healthyKeys = getHealthyKeys();
    const useGemini = healthyKeys.length > 0;
    
    if (useGemini) {
      process.env.GEMINI_API_KEY = healthyKeys[Math.floor(Math.random() * healthyKeys.length)];
    }

    let fileContent: string | null = null;
    let imageUriForModel: string | undefined = undefined;

    if (photoDataUri) {
        const mimeType = photoDataUri.substring(photoDataUri.indexOf(':') + 1, photoDataUri.indexOf(';'));
        if (mimeType.startsWith('image/')) {
            imageUriForModel = photoDataUri;
        } else {
            // It's a document, try to extract text
            fileContent = await extractTextFromDataUri(photoDataUri);
        }
    }

    const result = await adaptiveSearchStrategy({ 
        query: query || '', 
        useGemini, 
        photoDataUri: imageUriForModel,
        fileContent: fileContent || undefined,
    });
    return NextResponse.json(result);
    
  } catch (error: any)
   {
    console.error('Search API error:', error);
    return NextResponse.json({ error: error.message || 'An unexpected error occurred during search.' }, { status: 500 });
  }
}
