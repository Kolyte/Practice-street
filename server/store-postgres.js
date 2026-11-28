// Saves tutor rooms in PostgreSQL. Used when DATABASE_URL is set in .env.
import pg from 'pg'
import { readFile } from 'node:fs/promises'

export async function createPostgresStore(url) {
  const pool = new pg.Pool({ connectionString: url })
  // Create the tables if they aren't there yet
  await pool.query(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'))

  return {
    name: 'PostgreSQL',

    async createRoom(code, tutorKey) {
      const res = await pool.query(
        'INSERT INTO rooms (code, tutor_key) VALUES ($1, $2) ON CONFLICT DO NOTHING', [code, tutorKey])
      return res.rowCount === 1 // false means that code is already taken
    },

    async getTutorKey(code) {
      const res = await pool.query('SELECT tutor_key FROM rooms WHERE code = $1', [code])
      return res.rows[0]?.tutor_key ?? null
    },

    async join(code, learnerId) {
      await pool.query(
        'INSERT INTO learners (room_code, learner_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [code, learnerId])
    },

    async setProgress(code, learnerId, lessonIds) {
      await this.join(code, learnerId)
      for (const lesson of lessonIds) {
        await pool.query(
          'INSERT INTO completions (room_code, learner_id, lesson_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
          [code, learnerId, lesson])
      }
    },

    async summary(code) {
      const learners = await pool.query('SELECT count(*)::int AS n FROM learners WHERE room_code = $1', [code])
      const lessons = await pool.query(
        'SELECT lesson_id, count(*)::int AS n FROM completions WHERE room_code = $1 GROUP BY lesson_id', [code])
      return {
        learners: learners.rows[0].n,
        finished: Object.fromEntries(lessons.rows.map((r) => [r.lesson_id, r.n])),
      }
    },

    async deleteRoom(code) {
      await pool.query('DELETE FROM rooms WHERE code = $1', [code])
    },

    async deleteOldRooms(hours) {
      await pool.query(`DELETE FROM rooms WHERE created_at < now() - make_interval(hours => $1)`, [hours])
    },
  }
}
