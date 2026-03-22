const handler = require('../../src/tools/get-comments.js');
const { getComments } = require('../../src/services/jira-api.service.js');

jest.mock('../../src/services/jira-api.service.js');
jest.mock('../../src/utils/logger.js', () => ({
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
}));

describe('getJiraComments Tool', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should fetch and format comments', async () => {
    const mockResponse = {
      total: 2,
      comments: [
        {
          author: {
            displayName: 'Jane Smith',
            emailAddress: 'jane@example.com',
          },
          body: {
            content: [{ content: [{ text: 'Looks good to me!' }] }],
          },
          created: '2025-03-21T09:15:00Z',
          updated: '2025-03-21T09:15:00Z',
        },
        {
          author: {
            displayName: 'John Doe',
          },
          body: {
            plainText: 'Can we add validation?',
          },
          created: '2025-03-21T10:00:00Z',
        },
      ],
    };

    getComments.mockResolvedValue(mockResponse);

    const result = await handler.handler({ ticketKey: 'PROJ-123' });

    expect(result.ticketKey).toBe('PROJ-123');
    expect(result.total).toBe(2);
    expect(result.comments).toHaveLength(2);
    expect(result.comments[0].author).toBe('Jane Smith');
    expect(result.comments[0].email).toBe('jane@example.com');
    expect(result.comments[0].body).toBe('Looks good to me!');
    expect(result.comments[1].author).toBe('John Doe');
    expect(result.comments[1].email).toBeUndefined();
  });

  it('should validate ticket key format', async () => {
    await expect(handler.handler({ ticketKey: 'invalid' })).rejects.toThrow('Validation error');
    await expect(handler.handler({ ticketKey: 'proj-123' })).rejects.toThrow('Validation error');
  });

  it('should handle no comments', async () => {
    getComments.mockResolvedValue({ total: 0, comments: [] });

    const result = await handler.handler({ ticketKey: 'PROJ-123' });

    expect(result.total).toBe(0);
    expect(result.comments).toEqual([]);
  });

  it('should propagate JiraApiError', async () => {
    const error = new Error('Issue not found');
    error.status = 404;
    error.code = 'ISSUE_NOT_FOUND';
    getComments.mockRejectedValue(error);

    await expect(handler.handler({ ticketKey: 'PROJ-999' })).rejects.toThrow('Issue not found');
  });

  it('should include toolDefinition', () => {
    expect(handler.toolDefinition).toBeDefined();
    expect(handler.toolDefinition.name).toBe('getJiraComments');
    expect(handler.toolDefinition.inputSchema.properties.ticketKey).toBeDefined();
  });
});
