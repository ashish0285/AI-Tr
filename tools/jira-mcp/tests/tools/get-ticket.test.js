const handler = require('../../src/tools/get-ticket.js');
const { getIssue } = require('../../src/services/jira-api.service.js');

jest.mock('../../src/services/jira-api.service.js');
jest.mock('../../src/utils/logger.js', () => ({
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
}));

describe('getJiraTicket Tool', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should fetch and format ticket successfully', async () => {
    const mockIssue = {
      key: 'PROJ-123',
      fields: {
        summary: 'Implement authentication',
        description: 'As a user, I want to log in',
        status: { name: 'In Progress' },
        statusCategory: { name: 'In Progress' },
        issuetype: { name: 'Story' },
        priority: { name: 'High' },
        assignee: {
          displayName: 'John Doe',
          emailAddress: 'john@example.com',
          active: true,
        },
        reporter: {
          displayName: 'Jane Smith',
          emailAddress: 'jane@example.com',
        },
        project: { key: 'PROJ', name: 'Auth Project' },
        created: '2025-03-20T10:00:00Z',
        updated: '2025-03-21T15:00:00Z',
        labels: ['frontend', 'backend'],
        components: [{ name: 'API' }, { name: 'UI' }],
        fixVersions: [{ name: '1.0.0' }],
        comment: { total: 3 },
        attachment: [{ filename: 'spec.pdf' }],
        customfield_10010: 'Acceptance:\n1. Login works\n2. Logout works',
      },
    };

    getIssue.mockResolvedValue(mockIssue);

    const result = await handler.handler({ ticketKey: 'PROJ-123' });

    expect(result.key).toBe('PROJ-123');
    expect(result.summary).toBe('Implement authentication');
    expect(result.status).toBe('In Progress');
    expect(result.priority).toBe('High');
    expect(result.assignee.displayName).toBe('John Doe');
    expect(result.labels).toEqual(['frontend', 'backend']);
    expect(result.components).toEqual(['API', 'UI']);
    expect(result.fixVersions).toEqual(['1.0.0']);
    expect(result.commentCount).toBe(3);
    expect(result.attachments).toHaveLength(1);
    expect(result.customFields['customfield_10010']).toContain('Acceptance');
  });

  it('should validate ticket key format', async () => {
    const invalidArgs = [
      { ticketKey: 'invalid' }, // Missing hyphen and number
      { ticketKey: '123-ABC' }, // Should start with letters
      { ticketKey: 'proj-123' }, // Should be uppercase
    ];

    for (const args of invalidArgs) {
      await expect(handler.handler(args)).rejects.toThrow('Validation error');
    }
  });

  it('should handle missing optional fields', async () => {
    const mockIssue = {
      key: 'PROJ-456',
      fields: {
        summary: 'Minimal issue',
        description: null,
        status: null,
        issuetype: null,
        priority: null,
      },
    };

    getIssue.mockResolvedValue(mockIssue);

    const result = await handler.handler({ ticketKey: 'PROJ-456' });

    expect(result.key).toBe('PROJ-456');
    expect(result.summary).toBe('Minimal issue');
    expect(result.status).toBe('Unknown');
    expect(result.issueType).toBe('Unknown');
    expect(result.priority).toBe('None');
  });

  it('should propagate JiraApiError', async () => {
    const error = new Error('Not found');
    error.status = 404;
    error.code = 'ISSUE_NOT_FOUND';
    getIssue.mockRejectedValue(error);

    await expect(handler.handler({ ticketKey: 'PROJ-999' })).rejects.toThrow('Not found');
  });

  it('should include toolDefinition', () => {
    expect(handler.toolDefinition).toBeDefined();
    expect(handler.toolDefinition.name).toBe('getJiraTicket');
    expect(handler.toolDefinition.description).toContain('Jira ticket');
    expect(handler.toolDefinition.inputSchema.properties.ticketKey).toBeDefined();
  });
});
