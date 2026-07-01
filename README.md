# headless-docs-mcp

A small, working reference implementation of a **headless documentation** pattern:
documentation lives as Markdown in Git (the CMS), publishes to a static site with
one click, and is served to AI agents over the **Model Context Protocol (MCP)**.

The idea: a modern developer portal has two audiences. Human engineers read the
published site. AI coding agents need the same knowledge as structured, queryable
content, not HTML they have to scrape. This repo treats Git as the single source of
truth and delivers to both.

## Architecture

```mermaid
flowchart LR
  A[Markdown in Git<br/>content/*.md] --> B{One-click publish<br/>GitHub Actions}
  B --> C[Static site<br/>GitHub Pages]
  A --> D[MCP server<br/>src/server.mjs]
  D --> E[AI agent<br/>Claude Desktop / Cline]
  C --> F[Human readers]
```

One source of content. Two delivery paths: a static site for people, an MCP server
for agents. Change a Markdown file, and both update from the same commit.

## What is here

| Path | Purpose |
|---|---|
| `content/*.md` | The docs. Markdown + YAML frontmatter. The headless CMS. |
| `src/server.mjs` | MCP server (stdio) exposing `list_docs`, `get_doc`, `search_docs`. |
| `src/content.mjs` | Shared loader and search over the Markdown, no runtime deps. |
| `scripts/build.mjs` | Builds the static site and a machine-readable `llms.txt`. |
| `.github/workflows/publish.yml` | One-click publish (manual dispatch) or auto on merge. |

## Quickstart

```bash
npm install

# Publish path: build the static site + llms.txt into dist/
npm run build

# Agent path: run the MCP server (stdio)
npm start
```

### Connect the MCP server to a client

Claude Desktop (`claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "headless-docs": {
      "command": "node",
      "args": ["/absolute/path/to/headless-docs-mcp/src/server.mjs"]
    }
  }
}
```

Then ask the agent things like *"search the docs for how to handle a 429"* or
*"get the authentication topic"*, and it calls the tools instead of guessing.

## Why the content is structured this way

Each topic carries frontmatter (`title`, `slug`, `summary`, `tags`, `audience`) and
a short **Rules for agents** section written as explicit constraints, not prose. That
is the difference between content a human skims and content an agent can act on
without hallucinating: deterministic rules, one topic per file, stable slugs.

## One-click publishing

`publish.yml` runs from the Actions tab (`workflow_dispatch`) or automatically when
`content/` changes on `main`. It builds the site and deploys to GitHub Pages. Editing
docs is a pull request; shipping them is one click or one merge.
