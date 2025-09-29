"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle, XCircle, Plus, RefreshCw, KeyRound } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";

type ApiKeyStatus = {
  masked: string;
  healthy: boolean;
  lastError: string | null;
  lastChecked: string;
};

export function ApiKeyManager() {
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [geminiKeys, setGeminiKeys] = useState<ApiKeyStatus[]>([]);
  const { toast } = useToast();

  const refreshKeys = async () => {
    try {
      const resp = await fetch('/api/keys');
      if (!resp.ok) throw new Error('Failed to fetch keys');
      const data = await resp.json();
      setGeminiKeys(data);
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Error refreshing keys",
        description: err.message,
      });
    }
  };
  
  const testKeys = async () => {
    try {
      const resp = await fetch('/api/keys/test', { method: 'POST' });
      if (!resp.ok) throw new Error('Failed to test keys');
      await refreshKeys();
      toast({
        title: "Health Check Complete",
        description: "All API keys have been re-tested.",
      });
    } catch (err: any) {
        toast({
            variant: "destructive",
            title: "Error testing keys",
            description: err.message,
        });
    }
  }

  const addApiKey = async () => {
    if (!apiKeyInput.trim()) {
      toast({
        variant: "destructive",
        title: "Input Error",
        description: "API key cannot be empty.",
      });
      return;
    }
    try {
      const resp = await fetch('/api/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: apiKeyInput.trim() }),
      });
      if (!resp.ok) {
        const data = await resp.json();
        throw new Error(data.error || 'Failed to add key');
      }
      setApiKeyInput('');
      await refreshKeys();
      toast({
        title: "API Key Added",
        description: "The new Gemini API key has been saved.",
      });
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Error Adding Key",
        description: err.message,
      });
    }
  };

  useEffect(() => {
    refreshKeys();
    const interval = setInterval(refreshKeys, 60000); // refresh every minute
    return () => clearInterval(interval);
  }, []);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="absolute top-4 right-4 z-10 bg-accent/80 hover:bg-accent rounded-full h-12 w-12 p-0 shadow-lg border-2 border-accent-foreground/20"
          aria-label="Manage API Keys"
        >
          <KeyRound className="h-6 w-6 text-accent-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 mr-4">
        <div className="grid gap-4">
          <div className="space-y-2">
            <h4 className="font-medium leading-none">Gemini API Keys</h4>
            <p className="text-sm text-muted-foreground">
              Add keys to enable Gemini-enhanced search. The backend will rotate them automatically.
            </p>
          </div>
          <Separator />
          <div className="flex gap-2">
            <Input
              placeholder="Enter API key"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              className="h-9"
              type="password"
            />
            <Button onClick={addApiKey} size="icon" className="h-9 w-9 flex-shrink-0" aria-label="Add API Key">
                <Plus className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex justify-end">
            <Button onClick={testKeys} variant="ghost" size="sm" className="text-muted-foreground">
                <RefreshCw className="mr-2 h-4 w-4" />
                Test All
            </Button>
          </div>
          <div className="max-h-40 overflow-auto space-y-2 pr-2">
            {geminiKeys.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">No keys added.</p>
            )}
            {geminiKeys.map((k, idx) => (
              <div key={idx} className="flex justify-between items-center text-xs p-2 rounded-md border" >
                <div className="flex items-center gap-2">
                  {k.healthy ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-500" />
                  )}
                  <span className="font-mono">{k.masked}</span>
                </div>
                <span className={`font-medium ${k.healthy ? 'text-green-600' : 'text-red-600'}`}>
                    {k.healthy ? 'Healthy' : 'Error'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
