const {
  getIssue,
  searchIssues,
  getComments,
  getAttachments,
  getTransitions,
  checkConnection,
  JiraApiError,
} = require('../src/services/jira-api.service.js');

// Mock logger
jest.mock('../src/utils/logger.js', () => ({
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
}));

// Mock axios with a simple structure
const mockGet = jest.fn();
const mockPut = jest.fn();

jest.mock('axios', () => ({
  create: jest.fn(() => ({
    get: mockGet,
    put: mockPut,
    interceptors: {
      request: { use: jest.fn() },
      response: { use: jest.fn() },
    },
  })),
}));

// Mock Redis cache
jest.mock('../src/utils/redis.js', () => ({
  getRedisClient: () => null,
  cacheGet: jest.fn().mockResolvedValue(null),
  cacheSet: jest.fn().mockResolvedValue(true),
  cacheDel: jest.fn().mockResolvedValue(true),
  cacheInvalidatePattern: jest.fn().mockResolvedValue(true),
}));

describe('Jira API Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.JIRA_BASE_URL = 'https://test.atlassian.net';
    process.env.JIRA_USERNAME = 'test@example.com';
    process.env.JIRA_API_TOKEN = 'test_token';
  });

  describe('checkConnection', () => {
    it('should successfully connect to Jira', async () => {
      mockGet.mockResolvedValue({ data: { version: '8.5.0' } });

      const result = await checkConnection();

      expect(result.success).toBe(true);
      expect(result.version).toBe('8.5.0');
    });

    it('should fail on network error', async () => {
      mockGet.mockRejectedValue(new Error('Network error'));

      await expect(checkConnection()).rejects.toThrow('Network error');
    });
  });

  describe('getIssue', () => {
    it('should fetch issue with default fields', async () => {
      const mockIssue = {
        key: 'PROJ-123',
        fields: {
          summary: 'Test issue',
          description: 'Test description',
          status: { name: 'In Progress' },
          assignee: { displayName: 'John Doe', emailAddress: 'john@example.com' },
          priority: { name: 'High' },
          issuetype: { name: 'Story' },
          project: { key: 'PROJ', name: 'Test Project' },
          created: '2025-03-20T10:00:00Z',
          updated: '2025-03-21T15:00:00Z',
        },
      };

      mockGet.mockResolvedValue({ data: mockIssue });

      const result = await getIssue('PROJ-123');

      expect(result.key).toBe('PROJ-123');
      expect(result.fields.summary).toBe('Test issue');
    });

    it('should throw error on 404', async () => {
      const error = new Error('Not found');
      error.response = { status: 404, data: { message: 'Issue not found' } };

      mockGet.mockRejectedValue(error);

      await expect(getIssue('PROJ-999')).rejects.toThrow('Issue PROJ-999 not found');
    });

    it('should allow custom fields array', async () => {
      const mockIssue = {
        key: 'PROJ-123',
        fields: {
          summary: 'Test',
          customfield_10010: 5,
        },
      };

      mockGet.mockResolvedValue({ data: mockIssue });

      const result = await getIssue('PROJ-123', ['summary', 'customfield_10010']);

      expect(result.fields.customfield_10010).toBe(5);
    });
  });

  describe('searchIssues', () => {
    it('should search issues with JQL', async () => {
      const mockResponse = {
        total: 2,
        startAt: 0,
        maxResults: 50,
        issues: [
          {
            key: 'PROJ-1',
            fields: { summary: 'First issue', status: { name: 'Open' } },
          },
          {
            key: 'PROJ-2',
            fields: { summary: 'Second issue', status: { name: 'In Progress' } },
          },
        ],
      };

      mockGet.mockResolvedValue({ data: mockResponse });

      const result = await searchIssues('project = PROJ');

      expect(result.total).toBe(2);
      expect(result.issues).toHaveLength(2);
    });

    it('should respect maxResults limit (capped at 100)', async () => {
      mockGet.mockResolvedValue({
        data: { total: 100, startAt: 0, maxResults: 100, issues: [] },
      });

      await searchIssues('project = PROJ', 150);

      expect(mockGet).toHaveBeenCalledWith(
        '/search',
        expect.objectContaining({
          params: expect.objectContaining({
            maxResults: 100,
          }),
        })
      );
    });
  });

  describe('getComments', () => {
    it('should fetch comments for an issue', async () => {
      const mockResponse = {
        comments: [
          {
            author: { displayName: 'Jane', emailAddress: 'jane@example.com' },
            body: { content: [{ content: [{ text: 'Looks good to me!' }] }] },
            created: '2025-03-21T09:15:00Z',
            updated: '2025-03-21T09:15:00Z',
          },
        ],
        total: 1,
      };

      mockGet.mockResolvedValue({ data: mockResponse });

      const result = await getComments('PROJ-123');

      expect(result.total).toBe(1);
      expect(result.comments[0].author.displayName).toBe('Jane');
    });
  });

  describe('getAttachments', () => {
    it('should fetch attachments from issue', async () => {
      const mockIssue = {
        fields: {
          attachment: [
            {
              id: '10001',
              filename: 'design.pdf',
              size: 102400,
              content: 'https://jira.example.com/attachment/10001',
              author: { displayName: 'John' },
              created: '2025-03-20T10:00:00Z',
              mimeType: 'application/pdf',
            },
          ],
        },
      };

      mockGet.mockResolvedValue({ data: mockIssue });

      const result = await getAttachments('PROJ-123');

      expect(result.total).toBe(1);
      expect(result.attachments[0].filename).toBe('design.pdf');
    });

    it('should handle no attachments', async () => {
      const mockIssue = {
        fields: {
          attachment: [],
        },
      };

      mockGet.mockResolvedValue({ data: mockIssue });

      const result = await getAttachments('PROJ-123');

      expect(result.total).toBe(0);
      expect(result.attachments).toEqual([]);
    });
  });

  describe('getTransitions', () => {
    it('should fetch available transitions', async () => {
      const mockResponse = {
        transitions: [
          { id: '31', name: 'In Progress', to: { name: 'In Progress' } },
          { id: '41', name: 'Review', to: { name: 'In Review' } },
        ],
      };

      mockGet.mockResolvedValue({ data: mockResponse });

      const result = await getTransitions('PROJ-123');

      expect(result.total).toBe(2);
      expect(result.transitions[0].name).toBe('In Progress');
    });
  });

  describe('JiraApiError', () => {
    it('should format error correctly', () => {
      const error = new JiraApiError('Test error', 404, 'NOT_FOUND', { key: 'PROJ-123' });

      expect(error.message).toBe('Test error');
      expect(error.status).toBe(404);
      expect(error.code).toBe('NOT_FOUND');
      expect(error.details).toEqual({ key: 'PROJ-123' });
    });
  });
});
