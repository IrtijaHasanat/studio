"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiKeyManager } from "@/components/api-key-manager";
import { Loader2, Search, Upload, X, File, Image as ImageIcon, AlertTriangle, ChevronsRight, Target, ShieldX, Waypoints, Workflow, Repeat, Ratio } from "lucide-react";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { StrategicExecutionOutput } from "@/ai/flows/strategic-execution";

type SearchResultItem = {
  Text: string;
  FirstURL: string;
};

type OracleResponse = {
  thesis: string;
  decision: string;
  confidence: string;
  entry: string;
  target: string;
  invalidation: string;
  summary?: string;
}

type AgentResponse = {
  initialResults: SearchResultItem[];
  oracleAnalysis: OracleResponse;
  executionPlan?: StrategicExecutionOutput;
};

const OracleResultDisplay = ({ result, plan }: { result: OracleResponse, plan?: StrategicExecutionOutput }) => {
  const isTradeDecision = result.decision && ['LONG', 'SHORT', 'STAND ASIDE'].includes(result.decision.toUpperCase());

  if (!isTradeDecision && result.summary) {
    return (
        <div className="p-4 rounded-lg bg-background/70 whitespace-pre-wrap text-sm leading-relaxed">
            {result.summary}
        </div>
    );
  }
    
  let decisionColor = "text-foreground";
  if (result.decision?.toUpperCase() === 'LONG') decisionColor = "text-green-500";
  if (result.decision?.toUpperCase() === 'SHORT') decisionColor = "text-red-500";
  if (result.decision?.toUpperCase() === 'STAND ASIDE') decisionColor = "text-yellow-500";

  return (
    <div className="space-y-6">
        <Alert variant="destructive" className="border-yellow-500/50 text-yellow-600 dark:border-yellow-500 [&>svg]:text-yellow-500">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Trading Is Risky</AlertTitle>
            <AlertDescription>
                This is a simulated AI analysis and not financial advice. Trading involves substantial risk, and you could lose your capital. Do your own research.
            </AlertDescription>
        </Alert>
        
        <Card>
            <CardHeader>
                <CardTitle className="text-xl">Trade Idea</CardTitle>
                <CardDescription>The core analysis from the Oracle protocol.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                    <Card className="pt-4">
                        <CardHeader className="p-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">Decision</CardTitle>
                        </CardHeader>
                        <CardContent className="p-2">
                            <p className={`text-2xl font-bold ${decisionColor}`}>{result.decision || 'N/A'}</p>
                        </CardContent>
                    </Card>
                    <Card className="pt-4">
                        <CardHeader className="p-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">Confidence</CardTitle>
                        </CardHeader>
                        <CardContent className="p-2">
                            <p className="text-2xl font-bold">{result.confidence || 'N/A'}</p>
                        </CardContent>
                    </Card>
                    <Card className="pt-4">
                        <CardHeader className="p-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">Entry</CardTitle>
                        </CardHeader>
                        <CardContent className="p-2">
                            <p className="text-lg font-semibold">{result.entry || 'N/A'}</p>
                        </CardContent>
                    </Card>
                </div>
                 <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Thesis</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground">{result.thesis || 'No thesis provided.'}</p>
                    </CardContent>
                </Card>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card>
                        <CardHeader className="flex flex-row items-center gap-2 space-y-0">
                           <Target className="h-5 w-5 text-green-500"/>
                           <CardTitle className="text-lg text-green-500">Target</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-muted-foreground font-mono">{result.target || 'N/A'}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center gap-2 space-y-0">
                            <ShieldX className="h-5 w-5 text-red-500"/>
                            <CardTitle className="text-lg text-red-500">Invalidation</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-muted-foreground font-mono">{result.invalidation || 'N/A'}</p>
                        </CardContent>
                    </Card>
                </div>
            </CardContent>
        </Card>

        {plan && (
            <Card>
                <CardHeader>
                    <CardTitle className="text-xl">Execution & Risk Plan</CardTitle>
                    <CardDescription>A detailed plan for trade management from the Strategy protocol.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                       <Card>
                           <CardHeader className="flex flex-row items-center gap-2 space-y-0">
                               <Ratio className="h-5 w-5 text-primary"/>
                               <CardTitle className="text-md">Risk/Reward</CardTitle>
                           </CardHeader>
                           <CardContent><p className="font-semibold">{plan.riskToRewardRatio}</p></CardContent>
                       </Card>
                       <Card>
                           <CardHeader className="flex flex-row items-center gap-2 space-y-0">
                               <Waypoints className="h-5 w-5 text-primary"/>
                               <CardTitle className="text-md">Position Sizing</CardTitle>
                           </CardHeader>
                           <CardContent><p className="text-sm">{plan.positionSizingModel}</p></CardContent>
                       </Card>
                   </div>
                   <Card>
                       <CardHeader className="flex flex-row items-center gap-2 space-y-0">
                           <ChevronsRight className="h-5 w-5 text-primary"/>
                           <CardTitle className="text-md">Entry Strategy</CardTitle>
                       </CardHeader>
                       <CardContent><p className="text-sm">{plan.entryStrategy}</p></CardContent>
                   </Card>
                   <Card>
                       <CardHeader className="flex flex-row items-center gap-2 space-y-0">
                           <Target className="h-5 w-5 text-green-500"/>
                           <CardTitle className="text-md">Take-Profit Strategy</CardTitle>
                       </CardHeader>
                       <CardContent><p className="text-sm">{plan.takeProfitStrategy}</p></CardContent>
                   </Card>
                   <Card>
                       <CardHeader className="flex flex-row items-center gap-2 space-y-0">
                            <ShieldX className="h-5 w-5 text-red-500"/>
                           <CardTitle className="text-md">Stop-Loss Strategy</CardTitle>
                       </CardHeader>
                       <CardContent><p className="text-sm">{plan.stopLossStrategy}</p></CardContent>
                   </Card>
                   <Card>
                       <CardHeader className="flex flex-row items-center gap-2 space-y-0">
                           <Repeat className="h-5 w-5 text-yellow-500"/>
                           <CardTitle className="text-md">Alternative Strategy</CardTitle>
                       </CardHeader>
                       <CardContent><p className="text-sm">{plan.alternativeStrategy}</p></CardContent>
                   </Card>
                </CardContent>
            </Card>
        )}
    </div>
  );
};


export function SearchContainer() {
  const [query, setQuery] = useState("");
  const [agentResponse, setAgentResponse] = useState<AgentResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileDataUri, setFileDataUri] = useState<string | null>(null);
  const [filePreview, setFilePreview] = useState<{type: 'image' | 'file', content: string, name: string} | null>(null);


  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUri = e.target?.result as string;
        setFileDataUri(dataUri);
        if (file.type.startsWith("image/")) {
          setFilePreview({ type: 'image', content: dataUri, name: file.name });
        } else {
          setFilePreview({ type: 'file', content: file.type, name: file.name });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const clearFile = () => {
    setFileDataUri(null);
    setFilePreview(null);
    const fileInput = document.getElementById('file-upload') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() && !fileDataUri) return;

    setLoading(true);
    setAgentResponse(null);
    setError(null);
    
    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, photoDataUri: fileDataUri }),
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
          <h1 className="text-3xl font-bold mb-2 text-foreground font-headline">
            Gemini-Powered Web Navigator
          </h1>
          <p className="text-muted-foreground mb-6">
            Your smart assistant for deep web exploration. Powered by Gemini.
          </p>

          <div className="relative mb-4">
            {filePreview && (
                <div className="absolute -top-11 left-0 flex items-center gap-2 rounded-t-lg bg-secondary/50 p-2 text-sm">
                    {filePreview.type === 'image' ? <ImageIcon className="h-4 w-4 text-muted-foreground"/> : <File className="h-4 w-4 text-muted-foreground"/>}
                    <span className="text-muted-foreground font-medium truncate max-w-xs">{filePreview.name}</span>
                    <Button
                        type="button"
                        variant="ghost" 
                        size="icon" 
                        className="h-6 w-6 rounded-full"
                        onClick={clearFile}
                        aria-label="Remove file"
                    >
                      <X className="h-4 w-4"/>
                    </Button>
                </div>
            )}
            <form onSubmit={handleSearch} className="flex flex-col gap-2">
                <div className="relative flex items-center w-full">
                    <input 
                        type="file" 
                        id="file-upload" 
                        className="hidden" 
                        onChange={handleFileChange}
                        accept="image/*,application/pdf,text/plain,.doc,.docx"
                    />
                    <Button 
                        type="button" 
                        variant="ghost"
                        size="icon"
                        className="absolute left-2 h-8 w-8 rounded-full"
                        onClick={() => document.getElementById('file-upload')?.click()}
                        disabled={loading}
                        aria-label="Upload file"
                    >
                        <Upload className="h-5 w-5 text-muted-foreground"/>
                    </Button>

                    <Input
                        className="flex-1 p-3 h-14 text-base bg-input rounded-full pl-12 pr-28"
                        placeholder="Ask me to research anything..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        disabled={loading}
                    />
                    <Button
                        type="submit"
                        className="absolute right-2 px-4 py-2 h-10 text-base font-semibold rounded-full"
                        disabled={loading || (!query.trim() && !fileDataUri)}
                    >
                        {loading ? <Loader2 className="animate-spin" /> : <Search />}
                    </Button>
                </div>
            </form>
          </div>
          

          <div className="min-h-[450px] bg-secondary/20 border-dashed rounded-lg p-4">
            {!agentResponse && !loading && !error && (
                 <div className="flex justify-center items-center h-full text-muted-foreground">
                    <p>Results will appear here.</p>
                 </div>
            )}
            {loading && (
              <div className="flex justify-center items-center h-full text-muted-foreground">
                <Loader2 className="animate-spin h-8 w-8 mr-4" />
                <p>Researching and synthesizing answer...</p>
              </div>
            )}
            {error && (
              <Alert variant="destructive" className="h-full">
                  <AlertTitle>Search Failed</AlertTitle>
                  <AlertDescription>
                    <p>An error occurred during your search:</p>
                    <pre className="mt-2 whitespace-pre-wrap font-mono text-xs">
                        {error}
                    </pre>
                  </AlertDescription>
              </Alert>
            )}
            {agentResponse && !loading && (
              <Tabs defaultValue="summary" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="summary">Gemini Analysis</TabsTrigger>
                    <TabsTrigger value="initial-results">Web Results</TabsTrigger>
                </TabsList>
                <TabsContent value="summary">
                    <ScrollArea className="h-[550px] p-1">
                       <OracleResultDisplay result={agentResponse.oracleAnalysis} plan={agentResponse.executionPlan} />
                    </ScrollArea>
                </TabsContent>
                <TabsContent value="initial-results">
                    <ScrollArea className="h-[550px] p-1">
                      {agentResponse.initialResults.length > 0 ? (
                        <ul className="space-y-3 p-4">
                          {agentResponse.initialResults.map((result, index) => (
                            <li key={index} className="p-4 bg-background/50 rounded-lg border">
                              <a href={result.FirstURL} target="_blank" rel="noopener noreferrer" className="font-medium hover:underline text-primary text-sm">{result.FirstURL}</a>
                              <p className="text-sm text-foreground mt-1">{result.Text}</p>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-muted-foreground p-4 text-center">No initial web results found.</p>
                      )}
                    </ScrollArea>
                </TabsContent>
              </Tabs>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
