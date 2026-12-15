import { app } from './app.ts'

const port = Number(process.env.PORT ?? 3000)
await app.listen({ port, host: '0.0.0.0' })
console.log(`API on http://localhost:${port}`)
