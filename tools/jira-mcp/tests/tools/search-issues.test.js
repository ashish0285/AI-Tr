const handler = require('../../src/tools/search-issues.js');
const { searchIssues } = require('../../src/services/jira-api.service.js');

jest.mock('../../src/services/jira-api.service.js');
jest.mock('../../src/utils/logger.js', () => ({
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
}));

describe('searchJiraIssues Tool', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should search and format results', async () => {
    const mockResult = {
      total: 150,
      startAt: 0,
      maxResults: 50,
      issues: [
        {
          key: 'PROJ-1',
          fields: {
            summary: 'First issue',
            status: { name: 'In Progress' },
            priority: { name: 'High' },
            issuetype: { name: 'Story' },
            assignee: { displayName: 'John' },
            project: { key: 'PROJ' },
            updated: '2025-03-21T10:00:00Z',
          },
        },
      ],
    };

    searchIssues.mockResolvedValue(mockResult);

    const result = await handler.handler({
      jql: 'project = PROJ AND status = "In Progress"',
    });

    expect(result.total).toBe(150);
    expect(result.returnedCount).toBe(1);
    expect(result.issues[0].key).toBe('PROJ-1');
    expect(result.issues[0].status).toBe('In Progress');
  });

  it('should validate JQL parameter', async () => {
    await expect(handler.handler({})).rejects.toThrow('Validation error');
    await expect(handler.handler({ jql: '' })).rejects.toThrow('Validation error');
  });

  it('should pass maxResults to service (capping handled by service)', async () => {
    searchIssues.mockResolvedValue({ total: 0, issues: [] });

    await handler.handler({ jql: 'project = PROJ', maxResults: 200 });

    expect(searchIssues).toHaveBeenCalledWith(
      'project = PROJ',
      200, // value passed to service (capping inside service)
      0
    );
  });

  it('should default maxResults to 50 and startAt to 0', async () => {
    searchIssues.mockResolvedValue({ total: 0, issues: [] });

    await handler.handler({ jql: 'project = PROJ' });

    expect(searchIssues).toHaveBeenCalledWith('project = PROJ', 50, 0);
  });

  it('should handle empty results', async () => {
    searchIssues.mockResolvedValue({ total: 0, startAt: 0, maxResults: 50, issues: [] });

    const result = await handler.handler({ jql: 'project = PROJ' });

    expect(result.total).toBe(0);
    expect(result.issues).toEqual([]);
  });

  it('should include toolDefinition', () => {
    expect(handler.toolDefinition).toBeDefined();
    expect(handler.toolDefinition.name).toBe('searchJiraIssues');
    expect(handler.toolDefinition.inputSchema.required).toContain('jql');
  });
});
