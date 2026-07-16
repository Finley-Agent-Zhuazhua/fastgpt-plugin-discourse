import {
  createToolHandler,
  defineToolSet,
  type SecretSchemaMetaType
} from '@fastgpt-plugin/sdk-factory';
import z from 'zod';

import { getTopic, getUserSummary, listTopicPosts, search } from './src/operations.js';
import {
  getTopicInputSchema,
  getTopicOutputSchema,
  getUserSummaryInputSchema,
  getUserSummaryOutputSchema,
  listTopicPostsInputSchema,
  listTopicPostsOutputSchema,
  searchInputSchema,
  searchOutputSchema,
  secretSchema,
  type DiscourseSecrets
} from './src/schemas.js';

function requireSecrets(secrets: DiscourseSecrets | undefined): DiscourseSecrets {
  const parsed = secretSchema.safeParse(secrets);
  if (!parsed.success) throw new Error('Discourse baseUrl, apiKey, and apiUsername secrets are required');
  return parsed.data;
}

const getTopicHandler = createToolHandler({
  inputSchema: getTopicInputSchema,
  outputSchema: getTopicOutputSchema,
  secretSchema,
  handler: async (input, ctx) => getTopic({ ...input, ...requireSecrets(ctx.secrets) })
});

const listTopicPostsHandler = createToolHandler({
  inputSchema: listTopicPostsInputSchema,
  outputSchema: listTopicPostsOutputSchema,
  secretSchema,
  handler: async (input, ctx) => listTopicPosts({ ...input, ...requireSecrets(ctx.secrets) })
});

const searchHandler = createToolHandler({
  inputSchema: searchInputSchema,
  outputSchema: searchOutputSchema,
  secretSchema,
  handler: async (input, ctx) => search({ ...input, ...requireSecrets(ctx.secrets) })
});

const getUserSummaryHandler = createToolHandler({
  inputSchema: getUserSummaryInputSchema,
  outputSchema: getUserSummaryOutputSchema,
  secretSchema,
  handler: async (input, ctx) => getUserSummary({ ...input, ...requireSecrets(ctx.secrets) })
});

export default defineToolSet({
  manifest: {
    pluginId: 'discourse',
    name: { en: 'Discourse', 'zh-CN': 'Discourse' },
    description: {
      en: 'Read Discourse topics, posts, search results, and public user activity.',
      'zh-CN': '读取 Discourse 论坛主题、帖子、搜索结果和用户公开活动。'
    },
    version: '0.1.0',
    versionDescription: {
      en: 'Initial read-only Discourse API tools.',
      'zh-CN': '初始只读 Discourse API 工具。'
    },
    toolDescription: 'Use a Discourse API key to inspect forum content. The plugin never writes topics, posts, or users.',
    tutorialUrl: 'https://docs.discourse.org/',
    tags: ['tools', 'communication'],
    permission: []
  },
  secretSchema,
  children: [
    {
      id: 'getTopic',
      name: { en: 'Get Topic', 'zh-CN': '读取主题' },
      description: {
        en: 'Read a Discourse topic by ID, slug, or slug/ID reference.',
        'zh-CN': '按主题 ID、slug 或 slug/ID 读取 Discourse 主题。'
      },
      handler: getTopicHandler
    },
    {
      id: 'listTopicPosts',
      name: { en: 'List Topic Posts', 'zh-CN': '列出主题帖子' },
      description: {
        en: 'Read a page of posts from a Discourse topic.',
        'zh-CN': '分页读取 Discourse 主题中的帖子。'
      },
      handler: listTopicPostsHandler
    },
    {
      id: 'search',
      name: { en: 'Search Discourse', 'zh-CN': '搜索 Discourse' },
      description: {
        en: 'Search Discourse posts, topics, and users.',
        'zh-CN': '搜索 Discourse 帖子、主题和用户。'
      },
      handler: searchHandler
    },
    {
      id: 'getUserSummary',
      name: { en: 'Get User Summary', 'zh-CN': '读取用户概览' },
      description: {
        en: 'Read public activity statistics for a Discourse user.',
        'zh-CN': '读取 Discourse 用户的公开活动统计。'
      },
      handler: getUserSummaryHandler
    }
  ]
});
