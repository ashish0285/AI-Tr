const axios = require('axios');
const logger = require('../utils/logger.js');
const { cacheGet, cacheSet } = require('../utils/redis.js');

// Custom error class for Jira API errors
class JiraApiError extends Error {
  constructor(message, status, code, details = null) {
    super(message);
    this.name = 'JiraApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// Create axios instance with Jira authentication
const createJiraClient = () => {
  const baseURL = process.env.JIRA_BASE_URL?.replace(/\/$/, ''); // Remove trailing slash
  if (!baseURL) {
    throw new Error('JIRA_BASE_URL environment variable is required');
  }

  // For Jira Cloud, use email as username; for Server, use username
  const username = process.env.JIRA_USERNAME;
  const password = process.env.JIRA_API_TOKEN;

  if (!username || !password) {
    throw new Error('JIRA_USERNAME and JIRA_API_TOKEN environment variables are required');
  }

  const client = axios.create({
    baseURL: `${baseURL}/rest/api/3`,
    timeout: 30000,
    auth: {
      username,
      password,
    },
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
    },
  });

  // Request interceptor for logging
  client.interceptors.request.use(
    (config) => {
      logger.debug('Jira API request', {
        method: config.method?.toUpperCase(),
        url: config.url,
        params: config.params,
      });
      return config;
    },
    (error) => Promise.reject(error)
  );

  // Response interceptor for error handling
  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const { response, config } = error;

      if (!response) {
        // Network error or request setup error
        logger.error('Jira API request failed (no response)', {
          error: error.message,
          config: config?.url,
        });
        throw new JiraApiError(
          `Network error: ${error.message}`,
          0,
          'NETWORK_ERROR',
          error.message
        );
      }

      const { status, data } = response;

      // Handle rate limiting (429)
      if (status === 429) {
        const retryAfter = response.headers['retry-after']
          ? parseInt(response.headers['retry-after'], 10)
          : 60;

        logger.warn('Jira API rate limit hit', {
          retryAfter,
          url: config.url,
        });

        throw new JiraApiError(
          `Rate limited. Retry after ${retryAfter}s`,
          status,
          'RATE_LIMITED',
          { retryAfter }
        );
      }

      // Handle client errors (4xx) except 404 (which may be expected)
      if (status >= 400 && status < 500 && status !== 404) {
        logger.error('Jira API client error', {
          status,
          error: data?.errorMessages || data?.message || 'Unknown error',
          url: config.url,
        });

        throw new JiraApiError(
          data?.errorMessages?.[0] || data?.message || 'Client error',
          status,
          data?.errorCodes?.[0] || 'CLIENT_ERROR',
          data
        );
      }

      // Handle server errors (5xx) with retry
      if (status >= 500) {
        logger.error('Jira API server error', {
          status,
          url: config.url,
        });

        throw new JiraApiError(
          data?.message || 'Jira server error',
          status,
          'SERVER_ERROR',
          data
        );
      }

      // Unexpected error
      logger.error('Unexpected Jira API error', {
        status,
        data,
        config: config?.url,
      });

      throw new JiraApiError(
        'Unexpected error from Jira API',
        status,
        'UNKNOWN_ERROR',
        data
      );
    }
  );

  return client;
};

// Retry wrapper for Jira API calls
exports.retryApiCall = async (apiCall, maxRetries = 3, delayMs = 1000) => {
  let lastError;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const result = await apiCall();
      return result;
    } catch (error) {
      lastError = error;

      // Determine HTTP status from either error.status or error.response.status
      const status = error.status || error.response?.status;

      // Don't retry on 4xx errors (except 429 rate limiting)
      if (status >= 400 && status < 500 && error.code !== 'RATE_LIMITED') {
        throw error;
      }

      // Exponential backoff: 1s, 2s, 4s
      const waitTime = delayMs * Math.pow(2, attempt);
      logger.warn('API call failed, retrying', {
        attempt: attempt + 1,
        maxRetries,
        waitTime,
        error: error.message,
        status,
      });

      if (attempt < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
    }
  }

  throw lastError;
};

// Health check: verify connection to Jira
exports.checkConnection = async () => {
  const client = createJiraClient();

  try {
    const response = await exports.retryApiCall(() =>
      client.get('/serverInfo')
    );

    logger.info('Jira connection verified', {
      version: response.data.version,
      baseUrl: process.env.JIRA_BASE_URL,
    });

    return {
      success: true,
      version: response.data.version,
      baseUrl: process.env.JIRA_BASE_URL,
    };
  } catch (error) {
    logger.error('Jira connection failed', { error: error.message });
    throw error;
  }
};

// Fetch all available fields (cached for 1 hour)
exports.getJiraFields = async () => {
  const cacheKey = 'jira:fields';
  const cached = await cacheGet(cacheKey);

  if (cached) {
    logger.debug('Using cached Jira fields');
    return cached;
  }

  const client = createJiraClient();

  try {
    const response = await exports.retryApiCall(() =>
      client.get('/field')
    );

    const fields = response.data;

    // Cache for 1 hour
    await cacheSet(cacheKey, fields, 3600);

    logger.debug('Fetched and cached Jira fields', { count: fields.length });
    return fields;
  } catch (error) {
    logger.error('Failed to fetch Jira fields', { error: error.message });
    throw error;
  }
};

// Get a single issue by key
exports.getIssue = async (issueKey, fields = null) => {
  const client = createJiraClient();

  // Default fields to return (most commonly used)
  const defaultFields = [
    'summary',
    'description',
    'status',
    'assignee',
    'reporter',
    'priority',
    'issuetype',
    'project',
    'created',
    'updated',
    'labels',
    'components',
    'fixVersions',
    'customfield_10010', // Story Points (common)
  ];

  const fieldsParam = fields || defaultFields;

  try {
    const response = await exports.retryApiCall(() =>
      client.get(`/issue/${encodeURIComponent(issueKey)}`, {
        params: { fields: fieldsParam.join(',') },
      })
    );

    return response.data;
  } catch (error) {
    const status = error.status || error.response?.status;
    if (status === 404) {
      logger.warn('Issue not found', { issueKey });
      throw new JiraApiError(
        `Issue ${issueKey} not found`,
        404,
        'ISSUE_NOT_FOUND',
        { issueKey }
      );
    }

    logger.error('Failed to fetch issue', {
      issueKey,
      error: error.message,
    });
    throw error;
  }
};

// Search issues using JQL
exports.searchIssues = async (jql, maxResults = 50, startAt = 0) => {
  const client = createJiraClient();

  try {
    const response = await exports.retryApiCall(() =>
      client.get('/search', {
        params: {
          jql,
          maxResults: Math.min(maxResults, 100), // Cap at 100
          startAt,
          fields: 'summary,status,assignee,priority,issuetype,project,updated',
        },
      })
    );

    return {
      total: response.data.total,
      startAt: response.data.startAt,
      maxResults: response.data.maxResults,
      issues: response.data.issues,
    };
  } catch (error) {
    logger.error('Failed to search issues', {
      jql,
      error: error.message,
    });
    throw error;
  }
};

// Get comments for an issue
exports.getComments = async (issueKey) => {
  const client = createJiraClient();

  try {
    const response = await exports.retryApiCall(() =>
      client.get(`/issue/${encodeURIComponent(issueKey)}/comment`)
    );

    return {
      comments: response.data.comments || [],
      total: response.data.total || response.data.comments?.length || 0,
    };
  } catch (error) {
    const status = error.status || error.response?.status;
    if (status === 404) {
      logger.warn('Issue not found when fetching comments', { issueKey });
      throw new JiraApiError(
        `Issue ${issueKey} not found`,
        404,
        'ISSUE_NOT_FOUND',
        { issueKey }
      );
    }

    logger.error('Failed to fetch comments', {
      issueKey,
      error: error.message,
    });
    throw error;
  }
};

// Get attachments for an issue (metadata only, not file content)
exports.getAttachments = async (issueKey) => {
  const client = createJiraClient();

  try {
    // Attachments are included in the issue fetch, but we can fetch them separately
    // to get complete metadata without fetching all issue fields
    const issue = await exports.getIssue(issueKey, ['attachment']);

    return {
      attachments: issue.fields.attachment || [],
      total: issue.fields.attachment?.length || 0,
    };
  } catch (error) {
    const status = error.status || error.response?.status;
    if (status === 404) {
      logger.warn('Issue not found when fetching attachments', { issueKey });
      throw new JiraApiError(
        `Issue ${issueKey} not found`,
        404,
        'ISSUE_NOT_FOUND',
        { issueKey }
      );
    }

    logger.error('Failed to fetch attachments', {
      issueKey,
      error: error.message,
    });
    throw error;
  }
};

// Get available transitions for an issue
exports.getTransitions = async (issueKey) => {
  const client = createJiraClient();

  try {
    const response = await exports.retryApiCall(() =>
      client.get(`/issue/${encodeURIComponent(issueKey)}/transitions`)
    );

    return {
      transitions: response.data.transitions || [],
      total: response.data.transitions?.length || 0,
    };
  } catch (error) {
    const status = error.status || error.response?.status;
    if (status === 404) {
      logger.warn('Issue not found when fetching transitions', { issueKey });
      throw new JiraApiError(
        `Issue ${issueKey} not found`,
        404,
        'ISSUE_NOT_FOUND',
        { issueKey }
      );
    }

    logger.error('Failed to fetch transitions', {
      issueKey,
      error: error.message,
    });
    throw error;
  }
};

// Update issue fields (write operation - optional)
exports.updateIssue = async (issueKey, fields) => {
  const client = createJiraClient();

  try {
    const response = await exports.retryApiCall(() =>
      client.put(`/issue/${encodeURIComponent(issueKey)}`, {
        update: Object.entries(fields).map(([field, value]) => ({
          [field]: [{ set: value }],
        })),
      })
    );

    logger.info('Issue updated successfully', { issueKey });
    return response.data;
  } catch (error) {
    logger.error('Failed to update issue', {
      issueKey,
      error: error.message,
    });
    throw error;
  }
};

module.exports = {
  checkConnection: exports.checkConnection,
  getJiraFields: exports.getJiraFields,
  getIssue: exports.getIssue,
  searchIssues: exports.searchIssues,
  getComments: exports.getComments,
  getAttachments: exports.getAttachments,
  getTransitions: exports.getTransitions,
  updateIssue: exports.updateIssue,
  JiraApiError,
};
