const Joi = require('joi');
const { getIssue } = require('../services/jira-api.service.js');
const logger = require('../utils/logger.js');

// Input validation schema
const schema = Joi.object({
  ticketKey: Joi.string()
    .required()
    .pattern(/^[A-Z][A-Z0-9]+-\d+$/)
    .messages({
      'string.pattern.base': 'Invalid issue key format. Expected format: PROJ-123',
    }),
  fields: Joi.array().items(Joi.string()),
});

/**
 * Get complete details of a Jira ticket
 * @param {Object} args - Tool arguments
 * @param {string} args.ticketKey - Issue key (e.g., PROJ-123)
 * @param {string[]} [args.fields] - Optional array of specific field names to fetch
 * @returns {Promise<Object>} Formatted ticket data
 */
exports.handler = async (args) => {
  // Validate input
  const { error, value } = schema.validate(args);
  if (error) {
    logger.warn('Invalid getJiraTicket arguments', { error: error.details });
    throw new Error(`Validation error: ${error.details[0].message}`);
  }

  const { ticketKey, fields } = value;

  logger.info('Fetching Jira ticket', { ticketKey, fields });

  try {
    const issue = await getIssue(ticketKey, fields);

    // Transform to clean, user-friendly format
    const formattedTicket = {
      key: issue.key,
      summary: issue.fields.summary || '',
      description: issue.fields.description || '',
      status: issue.fields.status?.name || 'Unknown',
      statusCategory: issue.fields.status?.statusCategory?.name || '',
      issueType: issue.fields.issuetype?.name || 'Unknown',
      priority: issue.fields.priority?.name || 'None',
      assignee: issue.fields.assignee
        ? {
            displayName: issue.fields.assignee.displayName,
            email: issue.fields.assignee.emailAddress,
            active: issue.fields.assignee.active,
          }
        : null,
      reporter: issue.fields.reporter
        ? {
            displayName: issue.fields.reporter.displayName,
            email: issue.fields.reporter.emailAddress,
          }
        : null,
      project: issue.fields.project
        ? {
            key: issue.fields.project.key,
            name: issue.fields.project.name,
          }
        : null,
      created: issue.fields.created,
      updated: issue.fields.updated,
      resolution: issue.fields.resolution
        ? {
            name: issue.fields.resolution.name,
            description: issue.fields.resolution.description,
          }
        : null,
      labels: issue.fields.labels || [],
      components: issue.fields.components?.map((c) => c.name) || [],
      fixVersions: issue.fields.fixVersions?.map((v) => v.name) || [],
      customFields: {}, // Will be populated with any custom fields present
    };

    // Include all other fields that aren't standard
    const standardFields = new Set([
      'summary', 'description', 'status', 'issuetype', 'priority',
      'assignee', 'reporter', 'project', 'created', 'updated',
      'resolution', 'labels', 'components', 'fixVersions', 'attachment',
    ]);

    Object.keys(issue.fields).forEach((fieldKey) => {
      if (!standardFields.has(fieldKey) && issue.fields[fieldKey] !== null) {
        // This is likely a custom field - include it verbatim
        formattedTicket.customFields[fieldKey] = issue.fields[fieldKey];
      }
    });

    // Include attachments if present
    if (issue.fields.attachment && issue.fields.attachment.length > 0) {
      formattedTicket.attachments = issue.fields.attachment.map((a) => ({
        filename: a.filename,
        size: a.size,
        contentUrl: a.content,
        author: a.author?.displayName,
        created: a.created,
      }));
    }

    // Include comment count
    if (issue.fields.comment && issue.fields.comment.total) {
      formattedTicket.commentCount = issue.fields.comment.total;
    }

    // Include external links (if any)
    if (issue.fields.issuelinks && issue.fields.issuelinks.length > 0) {
      formattedTicket.linkedIssues = issue.fields.issuelinks.map((link) => {
        if (link.outwardIssue) {
          return {
            key: link.outwardIssue.key,
            summary: link.outwardIssue.fields?.summary,
            type: link.type?.name,
            direction: 'outward',
          };
        }
        if (link.inwardIssue) {
          return {
            key: link.inwardIssue.key,
            summary: link.inwardIssue.fields?.summary,
            type: link.type?.name,
            direction: 'inward',
          };
        }
        return null;
      }).filter(Boolean);
    }

    logger.info('Successfully fetched ticket', {
      ticketKey,
      status: formattedTicket.status,
      commentCount: formattedTicket.commentCount,
    });

    return formattedTicket;
  } catch (error) {
    logger.error('Failed to fetch ticket', {
      ticketKey,
      error: error.message,
    });
    throw error;
  }
};

// Tool metadata for MCP server registration
exports.toolDefinition = {
  name: 'getJiraTicket',
  description: 'Fetch complete details of a Jira ticket including description, acceptance criteria, status, assignee, priority, and custom fields. Use this to understand what needs to be built.',
  inputSchema: {
    type: 'object',
    properties: {
      ticketKey: {
        type: 'string',
        description: 'Issue key in format PROJECT-123 (e.g., PROJ-123)',
        examples: ['PROJ-123', 'ABC-456'],
      },
      fields: {
        type: 'array',
        items: { type: 'string' },
        description: 'Optional: array of specific field names to fetch (e.g., ["summary", "description", "customfield_10010"]). If omitted, returns most commonly used fields.',
        default: ['all'],
      },
    },
    required: ['ticketKey'],
  },
};
