import cors from 'cors'
import express from 'express'
import { pingDB } from './config/db.js'
import { env } from './config/env.js'
import { databaseMiddleware } from './middleware/databaseMiddleware.js'

const app = express()

// The origin is an array on purpose. With a plain string, cors sends the header to every origin.
app.use(cors({
  origin: [env.CLIENT_URL],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Authorization', 'Content-Type'],
}))
app.use(express.json({ limit: '100kb' }))

app.use('/api', databaseMiddleware)

app.get('/api/health', async (req, res) => {
  await pingDB()
  res.json({ success: true, data: { status: 'ok' } })
})

export default app
