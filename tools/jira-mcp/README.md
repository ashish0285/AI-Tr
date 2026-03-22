# Jira MCP Server

A **Model Context Protocol (MCP)** server that connects Claude Desktop to your Jira instance, enabling AI-powered feature development directly from Jira tickets.

## What is MCP?

MCP (Model Context Protocol) allows Claude Desktop to connect to external data sources and tools. This server acts as a bridge between Claude and your Jira instance, exposing Jira data as tools Claude can call.

## What Can You Do?

Once connected, you can ask Claude:

- *"Fetch ticket PROJ-123 and help me implement the feature"*
- *"Search for all open tickets in project ABC"*
- *"What are the acceptance criteria for PROJ-456?"*
- *"Show me the comments and attachments for this ticket"*

Claude will automatically call the MCP server to get live Jira data and use it to generate code, write tests, create documentation, etc.

## Complete Workflow: Implementing a Jira Ticket

This section shows you how to go from a Jira ticket (like **PRJ-12**) to fully implemented code using Claude Desktop + the Jira MCP server.

### Step 1: Connect to the MCP Server

Ensure you've configured Claude Desktop as described in the [Quick Start](#quick-start) section. The MCP server should be listed under available tools.

### Step 2: Fetch Ticket Details

In Claude Desktop, simply ask:

> "Fetch ticket PRJ-123 and show me all the details."

Claude will call `getJiraTicket` and display:

```
Key: PRJ-123
Summary: Implement user authentication with JWT
Description: As a user, I want to log in with email/password...
Status: In Progress
Assignee: John Doe
Priority: High
Acceptance Criteria:
1. Login returns JWT tokens (access: 15min, refresh: 7d)
2. Refresh token endpoint rotates tokens
3. Rate limiting: 20 attempts/min
4. Passwords hashed with bcrypt
Custom Fields:
- Story Points: 8
- Technical Notes: Use Redis for refresh token blacklisting
```

### Step 3: Analyze the Requirements

Claude will read the ticket and identify:

- **What needs to be built**: Authentication endpoints (register, login, refresh)
- **Tech stack**: Node.js, Express, PostgreSQL, Redis, JWT, bcrypt
- **Existing patterns**: Look at similar services in `services/auth-service/` for code style, error handling, logging conventions
- **Dependencies**: Need to add `bcryptjs`, `jsonwebtoken`, `ioredis`

### Step 4: Ask Claude to Generate Code

Now ask Claude to scaffold the implementation:

> "Based on ticket PRJ-123, create an Express.js authentication service with:
> - POST /auth/register (email, password, name)
> - POST /auth/login (email, password)
> - POST /auth/refresh (refresh token)
> Use PostgreSQL with Sequelize, bcrypt for password hashing, JWT for tokens, and Redis for refresh token storage.
> Follow the patterns from our existing auth-service."

Claude will use the ticket details (acceptance criteria, story points, technical notes) to generate:

- `src/models/User.js` (Sequelize model)
- `src/controllers/auth.controller.js` (register, login, refresh)
- `src/routes/auth.routes.js`
- `src/services/jwt.service.js`
- `src/config/db.js`
- Tests: `tests/auth.test.js`
- Dockerfile
- Environment variable list

### Step 5: Review and Iterate

Claude will present code. You can request changes:

> "Add rate limiting (20 req/min) on the login endpoint."
> "Make sure refresh tokens are stored in Redis with 7-day TTL."
> "Add input validation with Joi for email and password."

Claude will modify the code accordingly.

### Step 6: Save Files and Run

Once you approve the code:

1. Save all generated files to `services/auth-service/` (or a new service folder)
2. Run `npm install` to add dependencies (bcryptjs, jsonwebtoken, etc.)
3. Update `.env` with `JWT_SECRET`, `JWT_REFRESH_SECRET`, `REDIS_URL`
4. Test locally: `npm test` and `npm start`
5. Check logs with `docker compose logs -f auth-service`

### Step 7: Update Jira Ticket

After implementation is complete, ask Claude to update the ticket:

> "Move ticket PRJ-123 to 'In Review' and add a comment: 'Implementation complete. Tests added. Ready for code review.'"

(Note: This requires write access to Jira and the `updateJiraTicket` tool, which can be added later.)

## Example: Full Conversation with Claude

**You**: I need to implement ticket PROJ-12.

**Claude**: (calls `getJiraTicket('PROJ-12')`)

**Claude**: I've fetched ticket **PROJ-12**:
- **Summary**: Add user profile picture upload
- **Description**: Users can upload a profile picture (max 5MB, PNG/JPEG). Store in S3 and save URL in users table.
- **Acceptance Criteria**:
  1. Upload endpoint validates file type and size
  2. Generate unique filename (UUID)
  3. Upload to S3 bucket `ecommerce-profile-pics`
  4. Save S3 URL to user.profile_picture field
  5. Return the public URL

This requires adding to the existing `user-service`. Should I proceed to:
1. Add S3 configuration?
2. Create the upload endpoint?
3. Write tests?

**You**: Yes, generate the code for the upload endpoint following the existing service patterns.

**Claude**: (generates code based on patterns from `user-service/src/controllers/*.js`)

---

With this workflow, you can go from Jira ticket to implementation in minutes.

## Quick Start

### 1. Get Jira API Credentials

**Jira Cloud** (most common):
1. Go to https://id.atlassian.com/manage-profile/security/api-tokens
2. Click **Create API token**
3. Copy the token (you won't see it again)
4. Note your Jira URL: `https://your-org.atlassian.net`

**Jira Server/Data Center** (on-premise):
- Use your Jira username and password (or personal access token if configured)
- Note your Jira URL: `https://jira.yourcompany.com`

### 2. Configure Environment

Create a `.env` file in `tools/jira-mcp/`:

```bash
cp tools/jira-mcp/.env.example tools/jira-mcp/.env
```

Edit `.env` with your credentials:

```bash
# Required: Your Jira instance URL
JIRA_BASE_URL=https://your-org.atlassian.net

# For Jira Cloud: your email address
JIRA_USERNAME=your.email@example.com

# API token (Jira Cloud) or password (Jira Server)
JIRA_API_TOKEN=your_api_token_here

# Optional: Default project key for searches
JIRA_PROJECT_KEY=PROJ

# Optional: Redis for caching (improves performance)
REDIS_URL=redis://localhost:6379

# Logging level (debug, info, warn, error)
LOG_LEVEL=info
```

### 3. Test the Connection

Start the MCP server directly:

```bash
cd tools/jira-mcp
npm start
```

You should see:
```
[2025-03-22T10:30:00Z] INFO: Connecting to Jira at https://your-org.atlassian.net
[2025-03-22T10:30:01Z] INFO: Successfully connected to Jira
[2025-03-22T10:30:01Z] INFO: Jira MCP Server listening on stdio
```

If you see an error, check:
- ✅ API token is correct (generate a new one if unsure)
- ✅ JIRA_BASE_URL doesn't have trailing slash
- ✅ Network connectivity to Jira

### 4. Connect to Claude Desktop

Edit your Claude Desktop configuration file:

**macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
**Windows**: `%APPDATA%\Claude\claude_desktop_config.json`
**Linux**: `~/.config/Claude/claude_desktop_config.json`

Add the Jira MCP server:

```json
{
  "mcpServers": {
    "jira": {
      "command": "node",
      "args": ["/absolute/path/to/AI-tr/tools/jira-mcp/src/server.js"],
      "env": {
        "JIRA_BASE_URL": "https://your-org.atlassian.net",
        "JIRA_USERNAME": "your.email@example.com",
        "JIRA_API_TOKEN": "your_api_token_here",
        "LOG_LEVEL": "info"
      }
    }
  }
}
```

**Important**:
- Use absolute paths (e.g., `/Users/ashishmishra/AI-tr/tools/jira-mcp/src/server.js`)
- You can omit `env` here if you set `.env` file - Claude will inherit environment from shell

Restart Claude Desktop.

### 5. Verify Connection

In Claude Desktop, ask:

> "What tools do you have available?"

Claude should list `jira` server tools like:
- `getJiraTicket`
- `searchJiraIssues`
- `getJiraComments`
- `getJiraAttachments`
- `getJiraTransitions`

Then test:

> "Fetch ticket details for PROJ-123"

Claude will call the MCP server and display the ticket.

## Available Tools

### getJiraTicket

**Description**: Fetch full details of a Jira ticket including description, acceptance criteria, custom fields, and metadata.

**Parameters**:
```json
{
  "ticketKey": "PROJ-123",         // Required: Issue key (e.g., PROJ-123, ABC-456)
  "fields": ["summary", "description", "customfield_10010"]  // Optional: Specific fields to fetch
}
```

**Returns**:
```json
{
  "key": "PROJ-123",
  "summary": "Implement user authentication",
  "description": "As a user, I want to log in with email/password...",
  "status": "In Progress",
  "assignee": { "displayName": "John Doe", "email": "john@example.com" },
  "priority": "High",
  "created": "2025-03-20T10:00:00Z",
  "updated": "2025-03-21T15:30:00Z",
  "customfield_10010": "Acceptance criteria:\n1. User can log in\n2. Password reset works...",
  "issueType": "Story",
  "project": { "key": "PROJ", "name": "Project Name" }
}
```

**Usage example**:
> "Get the full details for PROJ-123 including description and acceptance criteria"

---

### searchJiraIssues

**Description**: Search for issues using JQL (Jira Query Language).

**Parameters**:
```json
{
  "jql": "project = PROJ AND status = 'In Progress'",  // Required: JQL query
  "maxResults": 50,     // Optional: Max issues to return (default: 50, max: 100)
  "startAt": 0          // Optional: Pagination offset (default: 0)
}
```

**Returns**:
```json
{
  "total": 150,
  "issues": [
    { "key": "PROJ-123", "summary": "...", "status": "..." },
    { "key": "PROJ-124", "summary": "...", "status": "..." }
  ]
}
```

**Usage example**:
> "Search for all open stories in project PROJ with JQL: project = PROJ AND issuetype = Story AND status NOT IN (Done, Closed)"

---

### getJiraComments

**Description**: Retrieve all comments on a ticket, including author, timestamps, and content.

**Parameters**:
```json
{
  "ticketKey": "PROJ-123"  // Required: Issue key
}
```

**Returns**:
```json
{
  "comments": [
    {
      "author": "Jane Smith",
      "email": "jane@example.com",
      "body": "This looks good, but we need to add validation.",
      "created": "2025-03-21T09:15:00Z",
      "updated": "2025-03-21T09:15:00Z"
    }
  ]
}
```

**Usage example**:
> "Show me all comments on PROJ-123 to understand the discussion"

---

### getJiraAttachments

**Description**: List all files attached to a ticket with download links.

**Parameters**:
```json
{
  "ticketKey": "PROJ-123"  // Required: Issue key
}
```

**Returns**:
```json
{
  "attachments": [
    {
      "filename": "wireframe.pdf",
      "size": 245678,
      "contentUrl": "https://jira.example.com/attachments/12345",
      "author": "John Doe",
      "created": "2025-03-20T14:30:00Z"
    }
  ]
}
```

**Note**: Actual file download requires additional Jira API call with authentication.

**Usage example**:
> "What attachments are on PROJ-123? Are there any design mockups?"

---

### getJiraTransitions

**Description**: Get all possible status transitions for a ticket (what statuses it can move to next).

**Parameters**:
```json
{
  "ticketKey": "PROJ-123"  // Required: Issue key
}
```

**Returns**:
```json
{
  "transitions": [
    { "id": "31", "name": "In Progress", "to": { "status": "In Progress" } },
    { "id": "41", "name": "In Review", "to": { "status": "In Review" } },
    { "id": "51", "name": "Done", "to": { "status": "Done" } }
  ]
}
```

**Usage example**:
> "What status transitions are available for PROJ-123?"

---

## Advanced Usage

### Using Custom Fields

Jira instances have custom fields with IDs like `customfield_10010`. To fetch them:

1. First, discover available fields:
   ```bash
   # Get all fields (temporary debugging)
   curl -u email:api_token https://your-org.atlassian.net/rest/api/3/field
   ```

2. Include them in `fields` parameter of `getJiraTicket`:
   ```json
   {
     "ticketKey": "PROJ-123",
     "fields": ["summary", "description", "customfield_10010", "customfield_10011"]
   }
   ```

### JQL Tips

**Common JQL queries**:

```jql
# All open issues in a project
project = PROJ AND status NOT IN (Closed, Done, Cancelled)

# Issues assigned to you
assignee = currentUser()

# Issues created this week
created >= -7d

# Stories with high priority
priority = High AND issuetype = Story

# Issues with acceptance criteria
text ~ "acceptance criteria"
```

**Combine conditions**:
```jql
project = PROJ AND (status = "In Progress" OR status = "Review") AND priority in (High, Critical)
```

**Sort results**:
```jql
project = PROJ ORDER BY priority DESC, created ASC
```

### Performance: Caching

If you set `REDIS_URL`, the MCP server caches:

- Project field metadata (Jira field definitions)
- Issue type configurations
- User data (display names, avatars)

This reduces API calls by ~70% for repeated operations.

**Cache TTL**:
- Field metadata: 1 hour
- Issue data: Not cached (stale data risk)

To clear Redis cache:
```bash
redis-cli FLUSHDB
```

### Logging & Debugging

Set `LOG_LEVEL=debug` in `.env` to see detailed logs:

```bash
LOG_LEVEL=debug npm start
```

Logs show:
- Jira API requests (URLs, payloads)
- Response status codes
- Retry attempts
- Tool invocations from Claude

Logs are written to stdout (visible in terminal). For Claude Desktop, check Claude's logs:

**macOS Console App**: Search for "Claude"
**Windows Event Viewer**: Application logs
**Linux**: `journalctl` or `~/.config/Claude/logs/`

## Development

### Project Structure

```
tools/jira-mcp/
├── src/
│   ├── server.js              # MCP server entry point
│   ├── config/
│   │   ├── env.js             # Environment validation
│   │   └── jira.js            # Jira client configuration
│   ├── services/
│   │   └── jira-api.service.js  # Axios client, retry logic
│   ├── tools/
│   │   ├── get-ticket.js
│   │   ├── search-issues.js
│   │   ├── get-comments.js
│   │   ├── get-attachments.js
│   │   ├── get-transitions.js
│   │   └── index.js           # Tool registration
│   └── utils/
│       ├── logger.js          # Winston logger
│       └── redis.js           # Redis client
├── tests/
│   └── ...
├── package.json
├── .env.example
└── README.md                  # This file
```

### Running in Development

```bash
cd tools/jira-mcp
npm install
npm run dev   # Uses nodemon, auto-restarts on file changes
```

### Testing

```bash
npm test
```

Tests use mocked Jira API responses. No real API calls are made during tests.

To test with real Jira API:

```bash
# Set env for integration test
export JIRA_BASE_URL=https://your-org.atlassian.net
export JIRA_USERNAME=your.email@example.com
export JIRA_API_TOKEN=your_token
npm test -- --testPathPattern=integration
```

### Using MCP Inspector

The MCP Inspector is a GUI tool for testing MCP servers without Claude Desktop:

```bash
npx @modelcontextprotocol/inspector node src/server.js
```

Open the displayed URL in your browser to:
- See available tools
- Call tools with manual parameters
- View responses and errors

## Troubleshooting

### "Connection refused" or "Server not listening"

- Ensure the MCP server is running (`npm start`)
- Check Claude Desktop config points to correct path
- Restart Claude Desktop after config changes

### "401 Unauthorized" from Jira

- API token may be expired or incorrect
- For Jira Cloud: verify you're using email (not username) and API token
- For Jira Server: verify username/password; may need API token instead
- Generate a new API token from Atlassian account

### "404 Not Found" when fetching ticket

- Verify ticket key format: `PROJ-123` (uppercase letters + numbers)
- Ensure the project key is correct
- Check Jira permissions: your account must have "Browse Projects" permission

### "429 Too Many Requests" (Rate Limit)

Jira Cloud API rate limits:
- 100 requests per minute per user (standard)
- 3000 requests per hour per user (burst)

The MCP server implements retry logic with exponential backoff, but you may still hit limits during heavy usage.

**Solutions**:
- Set `REDIS_URL` to enable caching (reduces duplicate API calls)
- Wait a minute and retry
- Contact Jira admin to increase rate limits

### Claude doesn't show Jira tools

- Check Claude Desktop logs for MCP connection errors
- Verify MCP server starts without errors in standalone mode (`npm start`)
- Ensure `mcpServers` key is in correct config file (check path)
- Restart Claude Desktop completely

### "Error: Invalid JQL" in search

- JQL syntax errors: check quotes, operators, field names
- Use Jira's native JQL validator in web UI first
- Escape special characters: `summary ~ "text with \"quotes\""`

### MCP server crashes on startup

Common causes:
- Missing `.env` file or required variables
- Invalid JIRA_BASE_URL (should be full URL with https://)
- Network unreachable (Jira instance down or VPN required)

Check logs with `LOG_LEVEL=debug` for details.

## Security Considerations

- **Never commit `.env`** - it contains secrets. The file is in `.gitignore`.
- **API tokens** have same permissions as your Jira user. Use a service account with minimal browse permissions if possible.
- **Token rotation**: Periodically regenerate API tokens (e.g., every 90 days)
- **Claude Desktop config** contains API tokens in plain text. Secure your system accordingly.
- The MCP server runs with the credentials you provide - it can access all Jira data your user can.

## Performance Tips

1. **Enable Redis caching** (`REDIS_URL`): Reduces API calls for metadata by ~70%
2. **Use field filtering**: When calling `getJiraTicket`, specify only needed fields instead of all:
   ```json
   { "ticketKey": "PROJ-123", "fields": ["summary", "description"] }
   ```
3. **Paginate searches**: Use `startAt` and `maxResults` to fetch in chunks for large result sets
4. **Avoid polling**: Don't repeatedly call `getJiraTicket` in loops; cache results in Claude's context

## Claude Prompt Examples

### Generate feature code from ticket

> "I have ticket PROJ-123. Fetch its details and create a React component for the requested feature with TypeScript."

### Write tests from acceptance criteria

> "Get acceptance criteria from PROJ-123 and write Jest test cases covering all scenarios."

### Create documentation

> "Based on PROJ-123's description and comments, write a README.md for this feature."

### Plan implementation

> "PROJ-123 is assigned to me. Fetch the ticket, analyze dependencies, and create a step-by-step implementation plan."

### Review progress

> "Search for all tickets in project PROJ with status = 'In Review' and summarize what needs my attention."

## API Reference

### Jira REST API v3 Endpoints Used

| Endpoint | Used For |
|----------|----------|
| `GET /rest/api/3/issue/{key}` | Fetch ticket details |
| `GET /rest/api/3/issue/{key}/comment` | Fetch comments |
| `GET /rest/api/3/issue/{key}/attachment` | Fetch attachments |
| `GET /rest/api/3/issue/{key}/transitions` | Fetch available transitions |
| `GET /rest/api/3/search` | JQL search |
| `GET /rest/api/3/field` | Discover custom fields (cached) |
| `GET /rest/api/3/serverInfo` | Connection health check |

Rate limits vary by Jira plan. See Atlassian documentation for details.

## Customization

### Adding Custom Fields to Output

If your Jira instance has custom fields (e.g., "Story Points", "Business Value"), they'll be included in the `fields` object with their API names (e.g., `customfield_10010`).

To make them more readable, you can modify `src/tools/get-ticket.js` to rename fields based on your Jira's field configuration.

### Extending with New Tools

To add a new MCP tool (e.g., `createJiraTicket`, `addComment`):

1. Create `src/tools/create-ticket.js`:
   ```javascript
   exports.handler = async ({ args }) => {
     // Validate args with Joi
     // Call jiraApi.createIssue(...)
     // Return result
   };
   ```

2. Register in `src/tools/index.js`:
   ```javascript
   {
     name: 'createJiraTicket',
     description: 'Create a new Jira ticket',
     inputSchema: { ... }
   }
   ```

3. Add handler in `src/server.js`:
   ```javascript
   case 'createJiraTicket':
     result = await createTicket.handler({ args });
     break;
   ```

## Docker Deployment

Build the Docker image:

```bash
cd tools/jira-mcp
docker build -t jira-mcp:latest .
```

Run:

```bash
docker run -i --rm \
  -e JIRA_BASE_URL=https://your-org.atlassian.net \
  -e JIRA_USERNAME=your.email@example.com \
  -e JIRA_API_TOKEN=your_token \
  jira-mcp:latest
```

**Note**: MCP uses stdio, so use `-i` (interactive) flag to keep stdin/stdout open.

For Claude Desktop Docker configuration:

```json
{
  "mcpServers": {
    "jira": {
      "command": "docker",
      "args": ["run", "-i", "--rm", "jira-mcp:latest"],
      "env": { ... }
    }
  }
}
```

## Support & Contributing

This is a standalone tool within the AI-tr monorepo. For issues:

1. Check troubleshooting section above
2. Enable `LOG_LEVEL=debug` and examine logs
3. Verify Jira API access with curl:
   ```bash
   curl -u email:api_token https://your-org.atlassian.net/rest/api/3/issue/PROJ-123
   ```
4. Open an issue in the repository with:
   - Jira instance type (Cloud/Server/Data Center)
   - Error logs (debug level)
   - Steps to reproduce

## License

Same as project license (see LICENSE file).
