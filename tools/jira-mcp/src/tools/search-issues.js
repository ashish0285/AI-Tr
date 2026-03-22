const Joi = require('joi');
const { searchIssues } = require('../services/jira-api.service.js');
const logger = require('../utils/logger.js');

// Input validation schema
const schema = Joi.object({
  jql: Joi.string()
    .required()
    .min(1)
    .description('Jira Query Language (JQL) query string'),
  maxResults: Joi.number()
    .integer()
    .min(1)
    .default(50)
    .description('Maximum number of issues to return (capped at 100 on server)'),
  startAt: Joi.number()
    .integer()
    .min(0)
    .default(0)
    .description('Pagination offset'),
});

/**
 * Search for Jira issues using JQL
 * @param {Object} args - Tool arguments
 * @param {string} args.jql - JQL query (e.g., "project = PROJ AND status = 'In Progress'")
 * @param {number} [args.maxResults=50] - Max issues to return (capped at 100)
 * @param {number} [args.startAt=0] - Starting offset for pagination
 * @returns {Promise<Object>} Search results with total count and issues
 */
exports.handler = async (args) => {
  // Validate input
  const { error, value } = schema.validate(args);
  if (error) {
    logger.warn('Invalid searchJiraIssues arguments', { error: error.details });
    throw new Error(`Validation error: ${error.details[0].message}`);
  }

  const { jql, maxResults, startAt } = value;

  logger.info('Searching Jira issues', { jql, maxResults, startAt });

  try {
    const result = await searchIssues(jql, maxResults, startAt);

    // Format the response for Claude
    const formattedResults = {
      total: result.total,
      startAt: result.startAt,
      maxResults: result.maxResults,
      returnedCount: result.issues.length,
      issues: result.issues.map((issue) => ({
        key: issue.key,
        summary: issue.fields.summary,
        status: issue.fields.status?.name,
        priority: issue.fields.priority?.name,
        issueType: issue.fields.issuetype?.name,
        assignee: issue.fields.assignee
          ? issue.fields.assignee.displayName
          : null,
        project: issue.fields.project?.key,
        updated: issue.fields.updated,
      })),
    };

    logger.info('Search completed', {
      total: result.total,
      returned: result.issues.length,
    });

    return formattedResults;
  } catch (error) {
    logger.error('Failed to search issues', {
      jql,
      error: error.message,
    });
    throw error;
  }
};

// Tool metadata for MCP server registration
exports.toolDefinition = {
  name: 'searchJiraIssues',
  description: 'Search for Jira issues using JQL (Jira Query Language). Returns matching issues with key, summary, status, assignee, and other metadata. Useful for finding relevant tickets before fetching full details.',
  inputSchema: {
    type: 'object',
    properties: {
      jql: {
        type: 'string',
        description: 'JQL query string (e.g., "project = PROJ AND status = \'In Progress\' AND priority = High")',
        examples: [
          'project = PROJ AND status = "In Progress"',
          'assignee = currentUser() AND created >= -7d',
          'project = PROJ AND issuetype = Story AND labels = "frontend"',
        ],
      },
      maxResults: {
        type: 'number',
        description: 'Maximum number of issues to return (1-100, default 50)',
        default: 50,
      },
      startAt: {
        type: 'number',
        description: 'Pagination offset (default 0)',
        default: 0,
      },
    },
    required: ['jql'],
  },
};
