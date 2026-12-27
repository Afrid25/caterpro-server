import cors from 'cors'
import express from 'express'
import { pingDB } from './config/db.js'
import { env } from './config/env.js'
import { databaseMiddleware } from './middleware/databaseMiddleware.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import { securityHeaders } from './middleware/securityHeaders.js'
import { assistantRouter } from './module/assistant/route.js'
import { bookingRouter } from './module/booking/route.js'
import { categoryRouter } from './module/category/route.js'
import { managerRouter } from './module/manager/route.js'
import { notificationRouter } from './module/notification/route.js'
import { packageRouter } from './module/package/route.js'
import { paymentRouter } from './module/payment/route.js'
import { reviewRouter } from './module/review/route.js'
import { settingsRouter } from './module/settings/route.js'
import { statsRouter } from './module/stats/route.js'
import { userRouter } from './module/user/route.js'
import { wishlistRouter } from './module/wishlist/route.js'
import { sendSuccess } from './utils/sendSuccess.js'

const app = express()

app.disable('x-powered-by')
app.use(securityHeaders)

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
  sendSuccess(res, { status: 'ok' })
})

app.use('/api/users', userRouter)
app.use('/api/managers', managerRouter)
app.use('/api/categories', categoryRouter)
app.use('/api/packages', packageRouter)
app.use('/api/bookings', bookingRouter)
app.use('/api/payments', paymentRouter)
app.use('/api/reviews', reviewRouter)
app.use('/api/notifications', notificationRouter)
app.use('/api/settings', settingsRouter)
app.use('/api/stats', statsRouter)
app.use('/api/wishlist', wishlistRouter)
app.use('/api/assistant', assistantRouter)

app.use(notFoundHandler)
app.use(errorHandler)

export default app
