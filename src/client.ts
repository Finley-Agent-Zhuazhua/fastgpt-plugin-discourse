import type { DiscourseSecrets } from './schemas.js';

export type FetchLike = (input: string | URL, init?: RequestInit) => Promise<Response>;

type JsonObject = Record<string, unknown>;

function asObject(value: unknown): JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
  return value as JsonObject;
}

function asRecords(value: unknown): JsonObject[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is JsonObject => typeof item === 'object' && item !== null && !Array.isArray(item));
}

function errorMessage(body: unknown, fallback: string): string {
  const object = asObject(body);
  const errors = object.errors;
  if (Array.isArray(errors)) {
    const message = errors.filter((item): item is string => typeof item === 'string').join('; ');
    if (message) return message;
  }
  if (typeof object.error === 'string' && object.error) return object.error;
  return fallback;
}

function topicPath(topic: string): string {
  const parts = topic.split('/');
  if (parts.length > 2 || parts.some((part) => !part || part === '.' || part === '..')) {
    throw new Error('topic must be a topic ID, slug, or slug/ID reference');
  }
  return `/t/${parts.map((part) => encodeURIComponent(part)).join('/')}.json`;
}

export class DiscourseClient {
  private readonly baseUrl: URL;
  private readonly secrets: DiscourseSecrets;
  private readonly fetchImpl: FetchLike;

  constructor(secrets: DiscourseSecrets, fetchImpl: FetchLike = globalThis.fetch) {
    this.baseUrl = new URL(secrets.baseUrl.endsWith('/') ? secrets.baseUrl : `${secrets.baseUrl}/`);
    this.secrets = secrets;
    this.fetchImpl = fetchImpl;
  }

  private url(path: string, params?: Record<string, string>): URL {
    const url = new URL(path.replace(/^\/+/, ''), this.baseUrl);
    for (const [key, value] of Object.entries(params ?? {})) url.searchParams.set(key, value);
    return url;
  }

  private async request(path: string, params?: Record<string, string>): Promise<JsonObject> {
    const response = await this.fetchImpl(this.url(path, params), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'Api-Key': this.secrets.apiKey,
        'Api-Username': this.secrets.apiUsername
      }
    });

    const text = await response.text();
    let body: unknown = {};
    if (text.trim()) {
      try {
        body = JSON.parse(text) as unknown;
      } catch {
        if (response.ok) throw new Error('Discourse API returned invalid JSON');
      }
    }

    if (!response.ok) {
      throw new Error(`Discourse API request failed (${response.status}): ${errorMessage(body, response.statusText || 'unknown error')}`);
    }
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new Error('Discourse API returned an unexpected response');
    }
    return body as JsonObject;
  }

  async getTopic(topic: string): Promise<JsonObject> {
    return this.request(topicPath(topic));
  }

  async listTopicPosts(topicId: number, page: number): Promise<{ posts: JsonObject[]; moreResults: boolean }> {
    const body = await this.request('/posts.json', {
      topic_id: String(topicId),
      page: String(page)
    });
    const stream = asObject(body.post_stream);
    const posts = asRecords(body.latest_posts ?? stream.posts ?? body.posts);
    return {
      posts,
      moreResults: body.has_more === true || body.more_full_page_results === true || stream.more_posts === true
    };
  }

  async search(query: string, page: number, limit: number): Promise<{
    posts: JsonObject[];
    topics: JsonObject[];
    users: JsonObject[];
    moreResults: boolean;
  }> {
    const body = await this.request('/search.json', { q: query, page: String(page) });
    return {
      posts: asRecords(body.posts).slice(0, limit),
      topics: asRecords(body.topics).slice(0, limit),
      users: asRecords(body.users).slice(0, limit),
      moreResults: body.more_full_page_results === true
    };
  }

  async getUserSummary(username: string): Promise<JsonObject> {
    return this.request(`/u/${encodeURIComponent(username)}/summary.json`);
  }
}
