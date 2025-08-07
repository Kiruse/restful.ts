const MetadataSymbol = Symbol('Restful');
export const BodyMorphSymbol = Symbol('Restful.BodyMorph');
export const QueryMorphSymbol = Symbol('Restful.QueryMorph');
export const HeaderMorphSymbol = Symbol('Restful.HeaderMorph');
export const ResultMorphSymbol = Symbol('Restful.ResultMorph');
/** `restful` creates a simple interface to your RESTful web API. */
export default function restful(request) {
    function createEndpoint(endpoint) {
        const target = async (method, ...args) => {
            let body, headers, opts;
            if (method === 'GET' || method === 'DELETE') {
                [opts] = args;
            }
            else {
                [body, opts] = args;
            }
            let query = {};
            if (opts?.query) {
                // FIXME: hackish workaround for TypeScript build error
                const q = opts.query;
                if (q instanceof URLSearchParams) {
                    for (const [key, value] of q) {
                        query[key] = value;
                    }
                }
                else {
                    query = q;
                }
            }
            query = target[QueryMorphSymbol] ? target[QueryMorphSymbol](endpoint, query) : query;
            headers = target[HeaderMorphSymbol] ? target[HeaderMorphSymbol](endpoint, opts?.headers) : opts?.headers;
            const result = await request({
                method,
                endpoint,
                body: target[BodyMorphSymbol] ? target[BodyMorphSymbol](endpoint, body) : body,
                ...opts,
                headers,
                query,
            });
            if (target[ResultMorphSymbol])
                return target[ResultMorphSymbol](endpoint, result);
            return result;
        };
        return new Proxy(target, {
            get(target, prop) {
                const meta = target[MetadataSymbol] ?? (target[MetadataSymbol] = {});
                if (prop in meta)
                    return meta[prop];
                if (typeof prop === 'symbol')
                    throw Error('Invalid path part type Symbol');
                return meta[prop] = createEndpoint([...endpoint, prop]);
            },
        });
    }
    ;
    const root = createEndpoint([]);
    root[MetadataSymbol] = { request };
    return root;
}
export { restful };
/** Create a slightly biased but commonly encountered implementation of a RESTful API.
 *
 * The bias includes:
 * - JSON request & response bodies
 * - Normalizing endpoint URLs to the form of `${baseUrl}/${endpoint}`
 * - Throws `RestError` on non-2xx responses. `RestError` consumes the response body as raw text.
 * - Returns JSON-parsed response bodies, not the intermittent `Response` object, but the `Response` object is available on the `RestError`
 */
restful.default = (options) => restful(createDefaultRequester(options));
/** Create a new Restful API with a different definition but reusing the given `api`'s requester.
 * Useful for when it's possible to reuse an existing API implementation but with different endpoints.
 * However, all morphers of the old API are lost.
 *
 * This can be used, for example, in the Cosmos blockchain ecosystem where the REST API is generally
 * the same except for minor variations in body or result shapes and the inclusion or omission of
 * some endpoints.
 */
restful.retarget = (api) => restful(api[MetadataSymbol].request);
restful.BodyMorphSymbol = BodyMorphSymbol;
restful.QueryMorphSymbol = QueryMorphSymbol;
restful.HeaderMorphSymbol = HeaderMorphSymbol;
restful.ResultMorphSymbol = ResultMorphSymbol;
restful.isResource = (value) => value instanceof RestResourcePathPart;
export function createDefaultRequester({ baseUrl: _baseUrl, headers: baseHeaders = {}, marshal = (value) => value, unmarshal = (value) => value, transformQuery = (query) => query, }) {
    return async function ({ method, endpoint, body, query, headers = {}, }) {
        query = query && marshal(transformQuery(query));
        const queryString = query
            ? '?' + Object.entries(query)
                .map(([key, value]) => `${key}=` + (Array.isArray(value)
                ? value.map(v => encodeURIComponent(v?.toString() ?? '')).join(',')
                : encodeURIComponent(value?.toString() ?? '')))
                .join('&')
            : '';
        const baseUrl = typeof _baseUrl === 'function' ? await _baseUrl() : _baseUrl;
        // using `toString()` here because some runtimes apparently don't actually have `query.size`
        const url = `${baseUrl.replace(/\/$/, '')}/${endpoint.join('/').replace(/^\//, '')}${queryString}`;
        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json',
                ...baseHeaders,
                ...headers,
            },
            body: body ? JSON.stringify(marshal(body)) : undefined,
        });
        if (!response.ok)
            throw new RestError(response, await response.text());
        return unmarshal(await response.json());
    };
}
export class RestError extends Error {
    constructor(response, body) {
        super(`${response.url} ${response.status} ${response.statusText}: ${body}`);
        this.response = response;
        this.body = body;
        this.name = 'RestError';
    }
}
export class RestResourcePathPart {
    constructor(value) {
        this.value = value;
    }
    toString() {
        return this.value;
    }
}
//# sourceMappingURL=index.js.map