import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest"
import request from "supertest"
import express from "express"
import cookieParser from "cookie-parser"
import mongoose from "mongoose"
import { MongoMemoryServer } from "mongodb-memory-server"
import jwt from "jsonwebtoken"
import interviewRouter from "../routes/interview.route.js"
import Interview from "../models/interview.model.js"

process.env.JWT_SECRET = "test-jwt-secret"

const buildApp = () => {
  const app = express()
  app.use(express.json())
  app.use(cookieParser())
  app.use("/api/interview", interviewRouter)
  return app
}

const authCookie = (userId) => {
  const token = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "1h" })
  return `token=${token}`
}

const app = buildApp()
let mongod

beforeAll(async () => {
  mongod = await MongoMemoryServer.create()
  await mongoose.connect(mongod.getUri())
}, 60000)

afterAll(async () => {
  await mongoose.disconnect()
  await mongod.stop()
})

describe("GET /api/interview/get-interview", () => {
  const userId = new mongoose.Types.ObjectId()
  const otherUserId = new mongoose.Types.ObjectId()
  const cookie = authCookie(userId.toString())

  const combos = [
    ["HR", "completed"], ["HR", "completed"], ["HR", "Incompleted"],
    ["Technical", "completed"], ["Technical", "completed"], ["Technical", "Incompleted"],
    ["HR", "completed"], ["Technical", "Incompleted"], ["HR", "Incompleted"],
    ["Technical", "completed"], ["HR", "completed"], ["Technical", "completed"],
    ["HR", "Incompleted"], ["Technical", "completed"]
  ]

  beforeEach(async () => {
    await Interview.deleteMany({})

    await Interview.insertMany(
      combos.map(([mode, status], i) => ({
        userId,
        role: `Role ${i}`,
        experience: "2 years",
        mode,
        status
      }))
    )

    await Interview.create({
      userId: otherUserId,
      role: "Someone else's interview",
      experience: "5 years",
      mode: "HR",
      status: "completed"
    })
  })

  it("returns only the requesting user's interviews with default pagination", async () => {
    const res = await request(app).get("/api/interview/get-interview").set("Cookie", cookie)

    expect(res.status).toBe(200)
    expect(res.body.totalInterviews).toBe(14)
    expect(res.body.totalPages).toBe(3)
    expect(res.body.currentPage).toBe(1)
    expect(res.body.interviews).toHaveLength(6)
    expect(res.body.interviews.every((i) => i.role !== "Someone else's interview")).toBe(true)
  })

  it("paginates to later pages", async () => {
    const res = await request(app).get("/api/interview/get-interview?page=3").set("Cookie", cookie)

    expect(res.status).toBe(200)
    expect(res.body.currentPage).toBe(3)
    expect(res.body.interviews).toHaveLength(2)
  })

  it("filters by mode", async () => {
    const res = await request(app).get("/api/interview/get-interview?mode=HR").set("Cookie", cookie)

    expect(res.status).toBe(200)
    expect(res.body.totalInterviews).toBe(7)
    expect(res.body.interviews.every((i) => i.mode === "HR")).toBe(true)
  })

  it("filters by status", async () => {
    const res = await request(app).get("/api/interview/get-interview?status=Incompleted").set("Cookie", cookie)

    expect(res.status).toBe(200)
    expect(res.body.totalInterviews).toBe(5)
    expect(res.body.interviews.every((i) => i.status === "Incompleted")).toBe(true)
  })

  it("combines mode and status filters", async () => {
    const res = await request(app)
      .get("/api/interview/get-interview?mode=Technical&status=completed")
      .set("Cookie", cookie)

    expect(res.status).toBe(200)
    expect(res.body.totalInterviews).toBe(5)
    expect(res.body.interviews.every((i) => i.mode === "Technical" && i.status === "completed")).toBe(true)
  })

  it("rejects requests without a valid auth cookie", async () => {
    const res = await request(app).get("/api/interview/get-interview")

    expect(res.status).toBe(400)
  })
})
