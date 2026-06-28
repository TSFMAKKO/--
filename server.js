import express from 'express'
import sqlite3 from 'sqlite3'
import { promisify } from 'util'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const app = express()
const port = process.env.PORT || 3000
const dbPath = path.join(__dirname, 'logistics.db')

const sampleShipments = [
  {
    tracking: 'PRO360123456',
    service: '冷鏈貨運',
    stage: '運送中',
    origin: '高雄市仁武區',
    destination: '台北市內湖區',
    current: '台中轉運中心',
    updated: '3 分鐘前',
    progress: 2,
  },
  {
    tracking: 'PRO360234567',
    service: '宅配貨運',
    stage: '已揀貨',
    origin: '高雄市楠梓區',
    destination: '台南市東區',
    current: '高雄倉儲中心',
    updated: '15 分鐘前',
    progress: 1,
  },
  {
    tracking: 'PRO360345678',
    service: '急件專送',
    stage: '已送達',
    origin: '屏東市',
    destination: '桃園市中壢區',
    current: '已送達收件人',
    updated: '1 小時前',
    progress: 3,
  },
]

const openDatabase = () => {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, (err) => {
      if (err) return reject(err)
      resolve(db)
    })
  })
}

const initializeDatabase = async (db) => {
  const run = promisify(db.run.bind(db))
  await run(`
    CREATE TABLE IF NOT EXISTS shipment (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tracking TEXT UNIQUE,
      service TEXT,
      stage TEXT,
      origin TEXT,
      destination TEXT,
      current TEXT,
      updated TEXT,
      progress INTEGER
    )
  `)

  const row = await promisify(db.get.bind(db))('SELECT COUNT(*) as count FROM shipment')
  if (row.count === 0) {
    const statement = await new Promise((resolve, reject) => {
      db.prepare(
        `INSERT INTO shipment (tracking, service, stage, origin, destination, current, updated, progress)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        function (err) {
          if (err) return reject(err)
          resolve(this)
        }
      )
    })

    for (const shipment of sampleShipments) {
      await promisify(statement.run.bind(statement))(
        shipment.tracking,
        shipment.service,
        shipment.stage,
        shipment.origin,
        shipment.destination,
        shipment.current,
        shipment.updated,
        shipment.progress
      )
    }
    await promisify(statement.finalize.bind(statement))()
  }
}

const initialize = async () => {
  const db = await openDatabase()
  await initializeDatabase(db)
  const dbAll = promisify(db.all.bind(db))
  const dbGet = promisify(db.get.bind(db))

  app.use(express.json())
  app.use(express.static(path.join(__dirname, 'public')))

  app.get('/api/shipments', async (req, res) => {
    try {
      const query = (req.query.q || '').toString().trim().toLowerCase()
      const status = (req.query.status || '全部').toString().trim()
      const conditions = []
      const params = []

      if (status !== '全部') {
        conditions.push('stage = ?')
        params.push(status)
      }

      if (query) {
        conditions.push('LOWER(tracking) LIKE ?')
        params.push(`%${query}%`)
      }

      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
      const shipments = await dbAll(`SELECT * FROM shipment ${where} ORDER BY id`, params)
      res.json({ data: shipments })
    } catch (error) {
      res.status(500).json({ error: error.message })
    }
  })

  app.get('/api/shipments/:tracking', async (req, res) => {
    try {
      const tracking = req.params.tracking.trim().toLowerCase()
      const shipment = await dbGet('SELECT * FROM shipment WHERE LOWER(tracking) = ?', tracking)
      if (!shipment) {
        return res.status(404).json({ error: '查無此單號' })
      }
      res.json({ data: shipment })
    } catch (error) {
      res.status(500).json({ error: error.message })
    }
  })

  app.listen(port, () => {
    console.log(`Express server running at http://localhost:${port}`)
  })
}

initialize().catch((error) => {
  console.error('Database initialization failed:', error)
  process.exit(1)
})
