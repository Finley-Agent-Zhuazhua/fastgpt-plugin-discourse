import type {
  InputSchemaMetaType,
  OutputSchemaMetaType,
  SecretSchemaMetaType
} from '@fastgpt-plugin/sdk-factory';
import z from 'zod';

const inputText = (title: string, description: string, max = 256) =>
  z.string().trim().min(1).max(max).meta({
    title,
    description,
    toolDescription: description
  } satisfies InputSchemaMetaType);

const page = z.number().int().min(1).max(1000).default(1).meta({
  title: 'Page',
  description: 'Page number for the Discourse API request.',
  toolDescription: 'Page number.'
} satisfies InputSchemaMetaType);

export const secretSchema = z.object({
  baseUrl: z.string().url().refine((value) => {
    const url = new URL(value);
    return (url.protocol === 'https:' || url.protocol === 'http:') && !url.search && !url.hash;
  }, 'must be an HTTP(S) Discourse site URL without query parameters').meta({
    title: 'Discourse site URL',
    description: 'Base URL of the Discourse site, for example https://forum.example.com.',
    isSecret: false
  } satisfies SecretSchemaMetaType),
  apiKey: z.string().trim().min(1).max(4096).meta({
    title: 'Discourse API key',
    description: 'API key issued by the Discourse administrator.',
    isSecret: true
  } satisfies SecretSchemaMetaType),
  apiUsername: z.string().trim().min(1).max(150).regex(/^[a-zA-Z0-9_.-]+$/, 'must be a Discourse username').meta({
    title: 'Discourse API username',
    description: 'Username used with the Discourse API key.',
    isSecret: false
  } satisfies SecretSchemaMetaType)
});

export const getTopicInputSchema = z.object({
  topic: inputText('Topic', 'Topic ID, slug, or slug/ID reference.', 200)
});

export const listTopicPostsInputSchema = z.object({
  topicId: z.number().int().positive().max(2_147_483_647).meta({
    title: 'Topic ID',
    description: 'Numeric Discourse topic ID.',
    toolDescription: 'Numeric topic ID.'
  } satisfies InputSchemaMetaType),
  page
});

export const searchInputSchema = z.object({
  query: inputText('Search query', 'Words or filters understood by Discourse search.', 500),
  page,
  limit: z.number().int().min(1).max(50).default(20).meta({
    title: 'Result limit',
    description: 'Maximum results to return from each result group.',
    toolDescription: 'Maximum results per result group.'
  } satisfies InputSchemaMetaType)
});

export const getUserSummaryInputSchema = z.object({
  username: z.string().trim().min(1).max(150).regex(/^[a-zA-Z0-9_.-]+$/, 'must be a Discourse username').meta({
    title: 'Username',
    description: 'Discourse username whose public activity summary should be read.',
    toolDescription: 'Discourse username.'
  } satisfies InputSchemaMetaType)
});

const objectRecord = z.record(z.string(), z.unknown());
const success = z.literal(true).meta({ title: 'Success' } satisfies OutputSchemaMetaType);
const records = z.array(objectRecord);

export const getTopicOutputSchema = z.object({
  success,
  topic: objectRecord.meta({ title: 'Topic' } satisfies OutputSchemaMetaType)
});

export const listTopicPostsOutputSchema = z.object({
  success,
  posts: records.meta({ title: 'Posts' } satisfies OutputSchemaMetaType),
  total: z.number().int().nonnegative().meta({ title: 'Total posts' } satisfies OutputSchemaMetaType),
  moreResults: z.boolean().meta({ title: 'More results' } satisfies OutputSchemaMetaType)
});

export const searchOutputSchema = z.object({
  success,
  posts: records.meta({ title: 'Matching posts' } satisfies OutputSchemaMetaType),
  topics: records.meta({ title: 'Matching topics' } satisfies OutputSchemaMetaType),
  users: records.meta({ title: 'Matching users' } satisfies OutputSchemaMetaType),
  moreResults: z.boolean().meta({ title: 'More results' } satisfies OutputSchemaMetaType)
});

export const getUserSummaryOutputSchema = z.object({
  success,
  summary: objectRecord.meta({ title: 'User summary' } satisfies OutputSchemaMetaType)
});

export type DiscourseSecrets = z.output<typeof secretSchema>;
export type GetTopicInput = z.output<typeof getTopicInputSchema>;
export type ListTopicPostsInput = z.output<typeof listTopicPostsInputSchema>;
export type SearchInput = z.output<typeof searchInputSchema>;
export type GetUserSummaryInput = z.output<typeof getUserSummaryInputSchema>;
export type GetTopicOutput = z.output<typeof getTopicOutputSchema>;
export type ListTopicPostsOutput = z.output<typeof listTopicPostsOutputSchema>;
export type SearchOutput = z.output<typeof searchOutputSchema>;
export type GetUserSummaryOutput = z.output<typeof getUserSummaryOutputSchema>;
