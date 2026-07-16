import { describe, expect, it, vi } from 'vitest';

import { DiscourseClient, type FetchLike } from './client.js';

const secrets = {
  baseUrl: 'https://forum.example.com',
  apiKey: 'test-key',
  apiUsername: 'fastgpt-agent'
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' }
  });
}

describe('DiscourseClient', () => {
  it('builds authenticated topic-post requests and parses posts', async () => {
    const fetchMock = vi.fn<FetchLike>().mockResolvedValue(
      jsonResponse({ latest_posts: [{ id: 7, raw: 'hello' }], has_more: true })
    );
    const client = new DiscourseClient(secrets, fetchMock);

    const result = await client.listTopicPosts(42, 2);
    const [request, init] = fetchMock.mock.calls[0]!;
    const url = new URL(String(request));
    const headers = init?.headers as Record<string, string>;

    expect(url.pathname).toBe('/posts.json');
    expect(url.searchParams.get('topic_id')).toBe('42');
    expect(url.searchParams.get('page')).toBe('2');
    expect(headers.Accept).toBe('application/json');
    expect(headers['Api-Key']).toBe('test-key');
    expect(headers['Api-Username']).toBe('fastgpt-agent');
    expect(result).toEqual({ posts: [{ id: 7, raw: 'hello' }], moreResults: true });
  });

  it('encodes a slug/ID topic reference and limits search result groups', async () => {
    const fetchMock = vi.fn<FetchLike>().mockImplementation(async () =>
      jsonResponse({
        posts: [{ id: 1 }, { id: 2 }, { id: 3 }],
        topics: [{ id: 9 }, { id: 10 }],
        users: [{ username: 'one' }, { username: 'two' }],
        more_full_page_results: true
      })
    );
    const client = new DiscourseClient(secrets, fetchMock);

    await client.getTopic('hello world/99');
    const topicUrl = new URL(String(fetchMock.mock.calls[0]![0]));
    expect(topicUrl.pathname).toBe('/t/hello%20world/99.json');

    const result = await client.search('fastgpt api', 3, 2);
    const searchUrl = new URL(String(fetchMock.mock.calls[1]![0]));
    expect(searchUrl.pathname).toBe('/search.json');
    expect(searchUrl.searchParams.get('q')).toBe('fastgpt api');
    expect(searchUrl.searchParams.get('page')).toBe('3');
    expect(result.posts).toHaveLength(2);
    expect(result.topics).toHaveLength(2);
    expect(result.users).toHaveLength(2);
    expect(result.moreResults).toBe(true);
  });

  it('surfaces API errors without exposing credentials', async () => {
    const fetchMock = vi.fn<FetchLike>().mockResolvedValue(
      jsonResponse({ errors: ['API key rejected'] }, 403)
    );
    const client = new DiscourseClient({ ...secrets, apiKey: 'secret-value' }, fetchMock);

    await expect(client.getUserSummary('alice')).rejects.toThrow(
      'Discourse API request failed (403): API key rejected'
    );
    await expect(client.getUserSummary('alice')).rejects.not.toThrow('secret-value');
  });

  it('rejects invalid JSON from a successful response', async () => {
    const fetchMock = vi.fn<FetchLike>().mockResolvedValue(new Response('not-json', { status: 200 }));
    const client = new DiscourseClient(secrets, fetchMock);

    await expect(client.getTopic('42')).rejects.toThrow('Discourse API returned invalid JSON');
  });
});
