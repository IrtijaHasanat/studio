"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiKeyManager } from "@/components/api-key-manager";
import { Loader2, Search } from "lucide-react";

type SearchResultItem = {
  Text: string;
  FirstURL: string;
};

type ParsedResults = {
  duckDuckGo: SearchResultItem[];
  geminiSummary: string;
  followUpSearches: {
    suggestion: string;
    results: SearchResultItem[];
  }[];
};

function parseResults(resultsText: string): ParsedResults | null {
  if (!resultsText.trim() || resultsText.startsWith("An error") || resultsText.startsWith("No healthy")) {
    return null;
  }

  try {
    const duckDuckGoMatch = resultsText.match(/DuckDuckGo Results:\n(\[[\s\S]*?\])/);
    const geminiSummaryMatch = resultsText.match(/Gemini Summary:\n([\s\S]*?)\n\nFollow-up Searches/);

    const followUpRegex = /  - (.*?):\n    (\[[\s\S]*?\])/g;
    let followUpMatch;
    const followUpSearches = [];
    while ((followUpMatch = followUpRegex.exec(resultsText)) !== null) {
      followUpSearches.push({
        suggestion: followUpMatch[1],
        results: JSON.parse(followUpMatch[2]),
      });
    }

    return {
      duckDuckGo: duckDuckGoMatch ? JSON.parse(duckDuckGoMatch[1]) : [],
      geminiSummary: geminiSummaryMatch ? geminiSummaryMatch[1].trim() : "No summary available.",
      followUpSearches: followUpSearches,
    };
  } catch (e) {
    console.error("Error parsing search results:", e);
    return null;
  }
}


export function SearchContainer() {
  const [query, setQuery] = useState("");
  const [resultsText, setResultsText] = useState("");
  const [loading, setLoading] = useState(false);

  const parsedResults = parseResults(resultsText);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setResultsText("Aggregating results and consulting with Gemini...");
    
    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Search failed');
      }
      
      setResultsText(data.results);
    } catch (error: any) {
      setResultsText(`An error occurred during your search:\n\n${error.message}`);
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
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2 mb-4">
            <Input
              className="flex-1 p-3 h-12 text-base bg-input"
              placeholder="Search anything..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={loading}
            />
            <Button
              type="submit"
              className="px-6 py-3 h-12 text-base font-semibold"
              disabled={loading}
            >
              {loading ? <Loader2 className="animate-spin" /> : <Search />}
              {loading ? "Searching..." : "Search"}
            </Button>
          </form>

          <Card className="min-h-[400px] bg-secondary/20 border-dashed">
            <CardContent className="p-4">
              {!resultsText && (
                 <div className="flex justify-center items-center h-96 text-muted-foreground">
                    <p>Results will appear here.</p>
                 </div>
              )}
              {loading && (
                <div className="flex justify-center items-center h-96 text-muted-foreground">
                  <Loader2 className="animate-spin h-8 w-8 mr-4" />
                  <p>Aggregating results...</p>
                </div>
              )}
              {!loading && resultsText && !parsedResults && (
                <div className="p-4 rounded-lg min-h-[360px] bg-background/70 whitespace-pre-wrap overflow-auto font-code text-sm leading-relaxed">
                  {resultsText}
                </div>
              )}
              {!loading && parsedResults && (
                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Gemini Summary</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-base leading-relaxed">{parsedResults.geminiSummary}</p>
                    </CardContent>
                  </Card>
                  
                  {parsedResults.followUpSearches.length > 0 && (
                     <Card>
                        <CardHeader>
                          <CardTitle className="text-lg">Follow-up Searches</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {parsedResults.followUpSearches.map((item, index) => (
                            <div key={index}>
                                <h3 className="font-semibold text-primary">{item.suggestion}</h3>
                                {item.results.length > 0 ? (
                                <ul className="list-disc pl-5 mt-2 space-y-1 text-sm">
                                  {item.results.filter(r => r.Text).map((res, rIndex) => (
                                    <li key={rIndex}>
                                      <a href={res.FirstURL} target="_blank" rel="noopener noreferrer" className="text-foreground hover:underline">{res.Text}</a>
                                    </li>
                                  ))}
                                </ul>
                                ) : (
                                  <p className="text-muted-foreground text-sm mt-1">No instant results found.</p>
                                )}
                            </div>
                          ))}
                        </CardContent>
                      </Card>
                  )}

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Initial Web Results</CardTitle>
                    </CardHeader>
                    <CardContent>
                       {parsedResults.duckDuckGo.length > 0 ? (
                          <ul className="list-disc pl-5 space-y-1 text-sm">
                            {parsedResults.duckDuckGo.filter(r => r.Text).map((res, index) => (
                              <li key={index}>
                                <a href={res.FirstURL} target="_blank" rel="noopener noreferrer" className="text-foreground hover:underline">{res.Text}</a>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-muted-foreground">No initial web results found.</p>
                        )}
                    </CardContent>
                  </Card>
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
