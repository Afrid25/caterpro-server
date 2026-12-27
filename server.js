import app from './src/app.js'
import { env } from './src/config/env.js'

app.listen(env.PORT, (error) => {
  if (error) throw error
  console.log(`CaterPro API is running on port ${env.PORT}`)
})

export default app
