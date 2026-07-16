import { DiscourseClient } from './client.js';
import type {
  DiscourseSecrets,
  GetTopicInput,
  GetTopicOutput,
  GetUserSummaryInput,
  GetUserSummaryOutput,
  ListTopicPostsInput,
  ListTopicPostsOutput,
  SearchInput,
  SearchOutput
} from './schemas.js';

type WithSecrets<T> = T & DiscourseSecrets;

function client(input: DiscourseSecrets): DiscourseClient {
  return new DiscourseClient(input);
}

export async function getTopic(input: WithSecrets<GetTopicInput>): Promise<GetTopicOutput> {
  const topic = await client(input).getTopic(input.topic);
  return { success: true, topic };
}

export async function listTopicPosts(input: WithSecrets<ListTopicPostsInput>): Promise<ListTopicPostsOutput> {
  const result = await client(input).listTopicPosts(input.topicId, input.page);
  return { success: true, ...result, total: result.posts.length };
}

export async function search(input: WithSecrets<SearchInput>): Promise<SearchOutput> {
  const result = await client(input).search(input.query, input.page, input.limit);
  return { success: true, ...result };
}

export async function getUserSummary(input: WithSecrets<GetUserSummaryInput>): Promise<GetUserSummaryOutput> {
  const summary = await client(input).getUserSummary(input.username);
  return { success: true, summary };
}
