# @kiruse/restful

Type-safe RESTful API client abstraction with morphing support.

## Installation

```bash
npm install @kiruse/restful
```

## Usage

### Basic API Definition

```typescript
import restful, { RestMethods, RestError } from '@kiruse/restful';

interface User {
  uid: string;
  username: string;
}

type MyApi = {
  // Simple endpoint - call with method name
  greet(method: 'GET'): Promise<string>;

  // Using RestMethods helper for cleaner definitions
  users: RestMethods<{
    get(): User[];
    post(body: Omit<User, 'uid'>): User;
  }>;

  // Nested paths
  v2: {
    users: RestMethods<{
      get(): User[];
    }>;
  };

  // Dynamic path segments - user[42] becomes /users/42
  user: RestMethods<{
    post(body: Omit<User, 'uid'>): User;
  }> & {
    [uid: string]: RestMethods<{
      get(): User;
      patch(body: Partial<User>): User;
      delete(): boolean;
    }>;
  };
};

const api = restful.default<MyApi>({
  baseUrl: 'https://api.example.com',
});

// Simple GET
await api.greet('GET'); // Promise<string>

// List users
await api.users('GET'); // Promise<User[]>

// Create user
await api.users('POST', { username: 'alice' }); // Promise<User>

// Get specific user
await api.user['42']('GET'); // Promise<User>

// Update user
await api.user['42']('PATCH', { username: 'alice Updated' }); // Promise<User>

// Delete user
await api.user['42']('DELETE'); // Promise<boolean>

// Error handling
try {
  await api.user['999']('GET');
} catch (err) {
  if (err instanceof RestError) {
    console.log(err.response.status, err.body);
  }
}
```

### API Definition Styles

**Method + Object style:**
```typescript
type Api = {
  users: {
    get(): Promise<User[]>;
  };
  posts: {
    get(): Promise<Post[]>;
    post(body: CreatePost): Promise<Post>;
  };
};
```

**RestMethods helper style:**
```typescript
type Api = {
  users: RestMethods<{
    get(): User[];
    post(body: CreateUser): User;
  }>;
};
```

### Morphing

Transform requests/responses without changing your API definition:

```typescript
import restful, { BodyMorphSymbol, QueryMorphSymbol, HeaderMorphSymbol, ResultMorphSymbol } from '@kiruse/restful';

type Api = {
  users: RestMethods<{
    get(): User[];
  }>;
};

const api = restful.default<Api>({ baseUrl: 'https://api.example.com' });

// Transform response - unwrap nested data
api.users[ResultMorphSymbol] = (endpoint, result) => {
  return result.data; // Response is { data: User[], meta: {...} }
};

// Add default query params
api.users[QueryMorphSymbol] = (endpoint, query) => ({
  ...query,
  include: 'profile,settings',
});

// Transform request body
api.users[BodyMorphSymbol] = (endpoint, body) => ({
  ...body,
  _client: 'my-app',
});

// Add headers
api.users[HeaderMorphSymbol] = (endpoint, headers) => ({
  ...headers,
  'X-Client-Version': '1.0.0',
});
```

### Custom Requester

Use a custom HTTP client:

```typescript
import restful from '@kiruse/restful';

const api = restful<MyApi>(async (options) => {
  // options: { method, endpoint, body, query, headers, signal }
  const response = await axios({
    url: `https://api.example.com/${options.endpoint.join('/')}`,
    method: options.method,
    data: options.body,
    params: options.query,
    headers: options.headers,
    signal: options.signal,
  });
  return response.data;
});
```

### Configuration

`restful.default` options:

```typescript
restful.default<MyApi>({
  baseUrl: 'https://api.example.com',
  
  // Default headers for all requests
  headers: {
    'Authorization': 'Bearer token',
  },

  // Transform body before sending (called before JSON.stringify)
  marshal: (body) => /* transform body */,

  // Transform response after JSON.parse
  unmarshal: (response) => /* transform response */,

  // Transform query parameters
  transformQuery: (query) => /* transform query */,
});
```

## Types

### RestMethods

Helper type for defining REST endpoints:

```typescript
type UsersApi = RestMethods<{
  get(): User[];                    // GET - no body
  get(query: { limit: number }): User[]; // GET with query
  post(body: CreateUser): User;     // POST with body
  put(body: UpdateUser): User;      // PUT with body
  patch(body: Partial<User>): User; // PATCH with body
  delete(): void;                   // DELETE
}>;
```

### RestError

Thrown on non-2xx responses:

```typescript
try {
  await api.users('GET');
} catch (err) {
  if (err instanceof RestError) {
    err.response; // Fetch Response object
    err.body;     // Raw response body as string
  }
}
```

## License

ISC
