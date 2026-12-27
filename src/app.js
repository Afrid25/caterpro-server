import 'dotenv/config'
import cors from 'cors'
import express from 'express'

const app = express()

// The origin is an array on purpose. With a plain string, cors sends the header to every origin.
app.use(cors({
  origin: [process.env.CLIENT_URL],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Authorization', 'Content-Type'],
}))
app.use(express.json({ limit: '100kb' }))

app.get('/api/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok' } })
})

export default app
