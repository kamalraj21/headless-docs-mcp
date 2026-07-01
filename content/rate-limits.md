---
title: Rate limits
slug: rate-limits
summary: Request quotas, the 429 response, and how to back off correctly.
audience: [human, agent]
tags: [rate-limits, quotas, 429]
updated: 2026-06-01
---

# Rate limits

Every project is limited to 600 requests per minute per API key. The limit is a
rolling 60-second window.

## Reading the headers

| Header | Meaning |
|---|---|
| `X-RateLimit-Limit` | Requests allowed in the window |
| `X-RateLimit-Remaining` | Requests left in the current window |
| `X-RateLimit-Reset` | Unix seconds until the window resets |

## Handling 429

On a `429 Too Many Requests`, read `Retry-After` (seconds) and wait that long
before retrying. Use exponential backoff with jitter for repeated 429s.

## Rules for agents

- Do not retry a 429 immediately; honor `Retry-After`.
- Batch reads where an endpoint offers a list variant instead of N single calls.
