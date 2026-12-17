// Path parameters of the content routes. Ids are plain slugs: no slashes, so they cannot reach another collection.

const slug = { type: 'string', pattern: '^[A-Za-z0-9_-]{1,100}$' };

export const slugSchema = { params: { type: 'object', required: ['slug'], properties: { slug } } };
export const formSchema = { params: { type: 'object', required: ['form'], properties: { form: slug } } };
export const phaseSchema = { params: { type: 'object', required: ['phase'], properties: { phase: { type: 'integer', minimum: 1, maximum: 99 } } } };
