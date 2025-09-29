# **App Name**: Gemini-Powered Web Navigator

## Core Features:

- Smart Search Orchestration: Combines DuckDuckGo, Wikipedia, Common Crawl, RSS Feeds, and optional polite scraping based on availability and content relevance, automatically adjusting search strategies to maximize data retrieval.
- Gemini API Key Management: Enables dynamic addition and management of multiple Gemini API keys via a top-right 'Gmail-style' interface. Includes automatic key rotation, health checks, and rate limit handling for seamless operation. If an active Gemini API is set in backend, then incorporate gemini as a tool for reasing about how and where it could use that tool inside its processing steps.
- Plain Text Results Display: Presents aggregated search results and Gemini summaries in a single, uncluttered plain text box, removing all extraneous UI elements to ensure ease of reading and focus on content.
- Gemini-Enhanced Summarization: Uses Gemini to synthesize summaries of aggregated search results and suggest follow-up searches to refine and expand initial queries. The suggested URLs from the LLM do not have to actually exist.
- Adaptive Search Strategy: Automatically adapts web search strategies (DuckDuckGo, scraping, etc.) based on initial Gemini-suggested recommendations, dynamically switching methods for maximal data coverage.
- Health Monitoring and Recovery: Continually monitors Gemini API keys and attempts to restore connections after errors occur. When errors subside the Gemini APIs will be tried in each summarization iteration.

## Style Guidelines:

- Background color: Light grayish-blue (#F0F4F8) for a clean and calm backdrop.
- Primary color: Strong blue (#3F51B5) to convey trust and intelligence.
- Accent color: Soft orange (#FFAB40) to draw attention to important interactive elements.
- Font pairing: 'Inter' (sans-serif) for both headings and body text, providing a modern and readable experience.
- Clean and minimal layout featuring a top-right panel for Gemini API key management.
- Use simple, geometric icons for API key status indicators (e.g., checkmark for healthy, cross for error).
- Subtle loading animations to provide feedback during search aggregation and Gemini processing.