type Field = 'string' | 'integer' | 'object'

export const body = (properties: Record<string, Field>) => ({
  body: {
    type: 'object',
    required: Object.keys(properties),
    properties: Object.fromEntries(Object.entries(properties).map(([name, type]) => [name, { type }])),
  },
})
