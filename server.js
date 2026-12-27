import app from './src/app.js'

const DEFAULT_PORT = 5000
const port = process.env.PORT || DEFAULT_PORT

app.listen(port, (error) => {
  if (error) throw error
  console.log(`CaterPro API is running on port ${port}`)
})

export default app
