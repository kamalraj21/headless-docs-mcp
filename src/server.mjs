#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { ListToolsRequestSchema, CallToolRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { loadDocs, searchDocs } from './content.mjs';

const server = new Server(
  { name: 'headless-docs', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

const TOOLS = [
  {
    name: 'list_docs',
    description: 'List every documentation topic with its slug, title, and summary.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'get_doc',
    description: 'Return the full Markdown for a single topic by its slug.',
    inputSchema: {
      type: 'object',
      properties: { slug: { type: 'string', description: 'The topic slug, e.g. "authentication".' } },
      required: ['slug'],
      additionalProperties: false,
    },
  },
  {
    name: 'search_docs',
    description: 'Full-text search across all topics. Returns matching topics, best match first.',
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string', description: 'Search terms, e.g. "rate limit 429".' } },
      required: ['query'],
      additionalProperties: false,
    },
  },
];

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args = {} } = req.params;

  if (name === 'list_docs') {
    const rows = loadDocs().map(d => `- ${d.slug}: ${d.title} — ${d.summary}`).join('\n');
    return { content: [{ type: 'text', text: rows || 'No documents found.' }] };
  }

  if (name === 'get_doc') {
    const doc = loadDocs().find(d => d.slug === args.slug);
    if (!doc) return { content: [{ type: 'text', text: `No topic with slug "${args.slug}".` }], isError: true };
    return { content: [{ type: 'text', text: doc.body }] };
  }

  if (name === 'search_docs') {
    const hits = searchDocs(String(args.query || ''));
    if (!hits.length) return { content: [{ type: 'text', text: `No topics match "${args.query}".` }] };
    const rows = hits.map(d => `- ${d.slug}: ${d.title} — ${d.summary}`).join('\n');
    return { content: [{ type: 'text', text: rows }] };
  }

  return { content: [{ type: 'text', text: `Unknown tool: ${name}` }], isError: true };
});

const transport = new StdioServerTransport();
await server.connect(transport);
console.error('headless-docs MCP server running on stdio');
