"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiKeyManager } from "@/components/api-key-manager";
import { Loader2, Search } from "lucide-react";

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

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setAgentResponse(null);
    setError(null);
    
    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });

      const data = await response.json();
      if (!response.ok) {
        // Use the error message from the JSON response if available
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
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2 mb-4">
            <Input
              className="flex-1 p-3 h-12 text-base bg-input"
              placeholder="Ask me to research anything..."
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
              <span className="ml-2">{loading ? "Researching..." : "Search"}</span>
            </Button>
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
              <pre className="p-4 rounded-lg bg-background/70 whitespace-pre-wrap font-mono text-sm leading-relaxed">
                {JSON.stringify(agentResponse, null, 2)}
              </pre>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
