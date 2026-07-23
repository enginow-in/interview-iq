import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import axios from "axios"
import InterviewHistory from "./InterviewHistory"

vi.mock("axios")

const page = (interviews, currentPage, totalPages, totalInterviews) => ({
  data: { interviews, currentPage, totalPages, totalInterviews }
})

const item = (overrides = {}) => ({
  _id: "1",
  role: "Frontend Developer",
  experience: "2 years",
  mode: "HR",
  finalScore: 8,
  status: "completed",
  createdAt: new Date().toISOString(),
  ...overrides
})

const renderHistory = () => render(<InterviewHistory />, { wrapper: MemoryRouter })

describe("InterviewHistory", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("shows the empty state when there are no interviews", async () => {
    axios.get.mockResolvedValueOnce(page([], 1, 1, 0))

    renderHistory()

    expect(await screen.findByText(/no interviews found/i)).toBeInTheDocument()
  })

  it("renders interviews returned from the API", async () => {
    axios.get.mockResolvedValueOnce(page([item()], 1, 1, 1))

    renderHistory()

    expect(await screen.findByText("Frontend Developer")).toBeInTheDocument()
  })

  it("resets to page 1 and refetches when the mode filter changes", async () => {
    const user = userEvent.setup()
    axios.get.mockResolvedValue(page([], 1, 1, 0))

    renderHistory()
    await waitFor(() => expect(axios.get).toHaveBeenCalledTimes(1))

    await user.selectOptions(screen.getByLabelText(/mode/i), "HR")
    await waitFor(() => expect(axios.get).toHaveBeenCalledTimes(2))

    const [, secondCallConfig] = axios.get.mock.calls[1]
    expect(secondCallConfig.params).toMatchObject({ page: 1, mode: "HR" })
  })

  it("does not render pagination controls when there is only one page", async () => {
    axios.get.mockResolvedValueOnce(page([item()], 1, 1, 1))

    renderHistory()
    await screen.findByText("Frontend Developer")

    expect(screen.queryByLabelText(/next page/i)).not.toBeInTheDocument()
  })

  it("advances to the next page when Next is clicked", async () => {
    const user = userEvent.setup()
    axios.get
      .mockResolvedValueOnce(page([item({ _id: "1", role: "Page One Item" })], 1, 2, 7))
      .mockResolvedValueOnce(page([item({ _id: "2", role: "Page Two Item" })], 2, 2, 7))

    renderHistory()
    await screen.findByText("Page One Item")

    const nextButton = screen.getByLabelText(/next page/i)
    expect(screen.getByLabelText(/previous page/i)).toBeDisabled()

    await user.click(nextButton)

    expect(await screen.findByText("Page Two Item")).toBeInTheDocument()
    const [, secondCallConfig] = axios.get.mock.calls[1]
    expect(secondCallConfig.params).toMatchObject({ page: 2 })
  })
})
