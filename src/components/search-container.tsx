"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiKeyManager } from "@/components/api-key-manager";
import { Loader2, Search, Upload, X } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import Image from "next/image";

type SearchResultItem = {
  Text: string;
  FirstURL: string;
};

type FollowUpSearchResult = {
  query: string;
  results: SearchResultItem[];
}

type AgentResponse = {
  initialResults: SearchResultItem[];
  geminiSummary: string;
  followUpSearches: FollowUpSearchResult[];
};

export function SearchContainer() {
  const [query, setQuery] = useState("");
  const [agentResponse, setAgentResponse] = useState<AgentResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageDataUri, setImageDataUri] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUri = e.target?.result as string;
        setImageDataUri(dataUri);
        if (file.type.startsWith("image/")) {
          setImagePreview(dataUri);
        } else {
          setImagePreview(null);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const clearImage = () => {
    setImageDataUri(null);
    setImagePreview(null);
    const fileInput = document.getElementById('file-upload') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() && !imageDataUri) return;

    setLoading(true);
    setAgentResponse(null);
    setError(null);
    
    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, photoDataUri: imageDataUri }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || `Request failed with status ${response.status}`);
      }
      
      setAgentResponse(data);
    } catch (error: any) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 md:p-8">
      <div className="relative max-w-5xl mx-auto">
        <ApiKeyManager />

        <main className="bg-card text-card-foreground rounded-2xl p-6 shadow-2xl shadow-primary/10">
          <h1 className="text-3xl font-bold mb-4 text-foreground font-headline">
            Gemini-Powered Web Navigator
          </h1>
          <p className="text-muted-foreground mb-6">
            Your smart assistant for deep web exploration. The backend orchestrates public APIs and Gemini for comprehensive results.
          </p>
          <form onSubmit={handleSearch} className="flex flex-col gap-2 mb-4">
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                className="flex-1 p-3 h-12 text-base bg-input"
                placeholder="Ask me to research anything, with or without an image..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                disabled={loading}
              />
              <input 
                type="file" 
                id="file-upload" 
                className="hidden" 
                onChange={handleFileChange}
                accept="image/*"
              />
              <Button 
                type="button" 
                variant="outline"
                className="h-12"
                onClick={() => document.getElementById('file-upload')?.click()}
                disabled={loading}
              >
                <Upload className="mr-2 h-4 w-4"/>
                Upload Image
              </Button>
              <Button
                type="submit"
                className="px-6 py-3 h-12 text-base font-semibold"
                disabled={loading}
              >
                {loading ? <Loader2 className="animate-spin" /> : <Search />}
                <span className="ml-2">{loading ? "Researching..." : "Search"}</span>
              </Button>
            </div>
             {imagePreview && (
              <div className="relative w-32 h-32 mt-2">
                <Image src={imagePreview} alt="Image preview" layout="fill" objectFit="cover" className="rounded-md" />
                <Button 
                  type="button"
                  variant="destructive" 
                  size="icon" 
                  className="absolute top-1 right-1 h-6 w-6"
                  onClick={clearImage}
                >
                  <X className="h-4 w-4"/>
                </Button>
              </div>
            )}
          </form>

          <div className="min-h-[400px] bg-secondary/20 border-dashed rounded-lg p-4">
            {!agentResponse && !loading && !error && (
                 <div className="flex justify-center items-center h-96 text-muted-foreground">
                    <p>Results will appear here.</p>
                 </div>
            )}
            {loading && (
              <div className="flex justify-center items-center h-96 text-muted-foreground">
                <Loader2 className="animate-spin h-8 w-8 mr-4" />
                <p>Researching and synthesizing answer...</p>
              </div>
            )}
            {error && (
              <div className="p-4 rounded-lg min-h-[360px] bg-background/70 whitespace-pre-wrap font-mono text-sm leading-relaxed text-destructive">
                {error}
              </div>
            )}
            {agentResponse && !loading && (
                <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold mb-3">Gemini Summary</h2>
                  <div className="p-4 rounded-lg bg-background/70 whitespace-pre-wrap text-sm leading-relaxed">
                    {agentResponse.geminiSummary}
                  </div>
                </div>

                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="follow-up">
                    <AccordionTrigger className="text-xl font-semibold">Follow-up Searches</AccordionTrigger>
                    <AccordionContent>
                      {agentResponse.followUpSearches.length > 0 ? (
                        <ul className="space-y-4 pl-4 pt-2">
                          {agentResponse.followUpSearches.map((search, index) => (
                            <li key={index}>
                              <h4 className="font-medium">{search.query}</h4>
                              {search.results.length > 0 ? (
                                <ul className="list-disc pl-5 mt-1 space-y-1 text-sm text-muted-foreground">
                                  {search.results.map((res, i) => (
                                    <li key={i}>
                                      <a href={res.FirstURL} target="_blank" rel="noopener noreferrer" className="hover:underline">{res.Text}</a>
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="text-sm text-muted-foreground italic mt-1">No instant results found.</p>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-muted-foreground p-4">No follow-up suggestions from Gemini.</p>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="initial-results">
                    <AccordionTrigger className="text-xl font-semibold">Initial Web Results</AccordionTrigger>
                    <AccordionContent>
                      {agentResponse.initialResults.length > 0 ? (
                        <ul className="space-y-2 pt-2">
                          {agentResponse.initialResults.map((result, index) => (
                            <li key={index} className="p-3 bg-background/50 rounded-md">
                              <a href={result.FirstURL} target="_blank" rel="noopener noreferrer" className="font-medium hover:underline">{result.FirstURL}</a>
                              <p className="text-sm text-muted-foreground mt-1">{result.Text}</p>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-muted-foreground p-4">No initial web results found.</p>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
