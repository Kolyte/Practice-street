// Keeps tutor rooms in the server's memory. Used when there's no DATABASE_URL,
// so tutor mode still works with zero setup. Everything is lost when the server stops.
export function createMemoryStore() {
  const rooms = new Map() // code -> { tutorKey, createdAt, learners: Map(id -> Set(lessons)) }

  return {
    name: 'memory (no database)',
    async createRoom(code, tutorKey) {
      if (rooms.has(code)) return false
      rooms.set(code, { tutorKey, createdAt: Date.now(), learners: new Map() })
      return true
    },
    async getTutorKey(code) {
      return rooms.get(code)?.tutorKey ?? null
    },
    async join(code, learnerId) {
      const room = rooms.get(code)
      if (room && !room.learners.has(learnerId)) room.learners.set(learnerId, new Set())
    },
    async setProgress(code, learnerId, lessonIds) {
      await this.join(code, learnerId)
      const done = rooms.get(code)?.learners.get(learnerId)
      lessonIds.forEach((l) => done?.add(l))
    },
    async summary(code) {
      const room = rooms.get(code)
      const finished = {}
      for (const done of room.learners.values()) for (const l of done) finished[l] = (finished[l] ?? 0) + 1
      return { learners: room.learners.size, finished }
    },
    async deleteRoom(code) {
      rooms.delete(code)
    },
    async deleteOldRooms(hours) {
      for (const [code, room] of rooms) if (Date.now() - room.createdAt > hours * 3600_000) rooms.delete(code)
    },
  }
}
