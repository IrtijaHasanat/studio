"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { ApiKeyManager } from "@/components/api-key-manager";
import { Loader2 } from "lucide-react";

export function SearchContainer() {
  const [query, setQuery] = useState("");
  const [resultsText, setResultsText] = useState("");
  const [loading, setLoading] = useState(false);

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

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'Search failed');
      }

      const data = await response.json();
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

        <main className="bg-card text-card-foreground rounded-2xl p-6 shadow-lg">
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
              className="px-6 py-3 h-12 text-base font-semibold bg-primary text-primary-foreground hover:bg-primary/90"
              disabled={loading}
            >
              {loading ? <Loader2 className="animate-spin mr-2" /> : null}
              {loading ? "Searching..." : "Search"}
            </Button>
          </form>

          <Card className="min-h-[400px] bg-secondary/20">
            <CardContent className="p-4">
              <div className="p-4 rounded-lg min-h-[360px] bg-background/70 whitespace-pre-wrap overflow-auto font-code text-sm leading-relaxed">
                {resultsText || "Results will appear here."}
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
