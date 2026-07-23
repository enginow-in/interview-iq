import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from "axios"
import { ServerUrl } from '../App'
import { FaArrowLeft, FaChevronLeft, FaChevronRight } from 'react-icons/fa'

const PAGE_SIZE = 6

function InterviewHistory() {
    const [interviews, setInterviews] = useState([])
    const [loading, setLoading] = useState(true)
    const [page, setPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [mode, setMode] = useState("all")
    const [status, setStatus] = useState("all")
    const navigate = useNavigate()

    useEffect(() => {
        const getMyInterviews = async () => {
            setLoading(true)
            try {
                const result = await axios.get(ServerUrl + "/api/interview/get-interview", {
                    withCredentials: true,
                    params: { page, limit: PAGE_SIZE, mode, status }
                })

                setInterviews(result.data.interviews)
                setTotalPages(result.data.totalPages)

            } catch (error) {
                console.log(error)
            } finally {
                setLoading(false)
            }

        }

        getMyInterviews()

    }, [page, mode, status])

    const handleFilterChange = (setter) => (e) => {
        setter(e.target.value)
        setPage(1)
    }


    return (
        <div className='min-h-screen bg-linear-to-br from-gray-50 to-emerald-50 py-10' >
            <div className='w-[90vw] lg:w-[70vw] max-w-[90%] mx-auto'>

                <div className='mb-10 w-full flex items-start gap-4 flex-wrap'>
                    <button
                        onClick={() => navigate("/")}
                        className='mt-1 p-3 rounded-full bg-white shadow hover:shadow-md transition'><FaArrowLeft className='text-gray-600' /></button>

                    <div>
                        <h1 className='text-3xl font-bold flex-nowrap text-gray-800'>
                            Interview History
                        </h1>
                        <p className='text-gray-500 mt-2'>
                            Track your past interviews and performance reports
                        </p>

                    </div>
                </div>

                <div className='mb-6 flex flex-wrap items-center gap-4'>
                    <div className='flex items-center gap-2'>
                        <label htmlFor="mode-filter" className='text-sm text-gray-500'>Mode</label>
                        <select
                            id="mode-filter"
                            value={mode}
                            onChange={handleFilterChange(setMode)}
                            className='px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm text-gray-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-400'
                        >
                            <option value="all">All Modes</option>
                            <option value="HR">HR</option>
                            <option value="Technical">Technical</option>
                        </select>
                    </div>

                    <div className='flex items-center gap-2'>
                        <label htmlFor="status-filter" className='text-sm text-gray-500'>Status</label>
                        <select
                            id="status-filter"
                            value={status}
                            onChange={handleFilterChange(setStatus)}
                            className='px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm text-gray-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-400'
                        >
                            <option value="all">All Statuses</option>
                            <option value="completed">Completed</option>
                            <option value="Incompleted">Incomplete</option>
                        </select>
                    </div>
                </div>


                {loading ?
                    <div className='bg-white p-10 rounded-2xl shadow text-center'>
                        <p className='text-gray-500'>Loading interviews...</p>
                    </div>

                    : interviews.length === 0 ?
                    <div className='bg-white p-10 rounded-2xl shadow text-center'>
                        <p className='text-gray-500'>
                            No interviews found. Start your first interview.
                        </p>

                    </div>

                    :

                    <div className='grid gap-6'>
                        {interviews.map((item, index) => (
                            <div key={index}
                            onClick={()=>navigate(`/report/${item._id}`)}
                             className='bg-white p-6 rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer border border-gray-100'>
                                <div className='flex flex-col md:flex-row md:items-center md:justify-between gap-4'>
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-800">
                                            {item.role}
                                        </h3>

                                        <p className="text-gray-500 text-sm mt-1">
                                            {item.experience} • {item.mode}
                                        </p>

                                        <p className="text-xs text-gray-400 mt-2">
                                            {new Date(item.createdAt).toLocaleDateString()}
                                        </p>
                                    </div>

                                    <div className='flex items-center gap-6'>

                                        {/* SCORE */}
                                        <div className="text-right">
                                            <p className="text-xl font-bold text-emerald-600">
                                                {item.finalScore || 0}/10
                                            </p>
                                            <p className="text-xs text-gray-400">
                                                Overall Score
                                            </p>
                                        </div>

                                        {/* STATUS BADGE */}
                                        <span
                                            className={`px-4 py-1 rounded-full text-xs font-medium ${item.status === "completed"
                                                    ? "bg-emerald-100 text-emerald-700"
                                                    : "bg-yellow-100 text-yellow-700"
                                                }`}
                                        >
                                            {item.status}
                                        </span>


                                    </div>
                                </div>

                            </div>

                        ))
                        }

                    </div>
                }

                {!loading && totalPages > 1 &&
                    <div className='mt-8 flex items-center justify-center gap-4'>
                        <button
                            onClick={() => setPage((p) => Math.max(p - 1, 1))}
                            disabled={page === 1}
                            aria-label="Previous page"
                            className='p-3 rounded-full bg-white shadow hover:shadow-md transition disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:shadow'
                        >
                            <FaChevronLeft className='text-gray-600' />
                        </button>

                        <span className='text-sm text-gray-600'>
                            Page {page} of {totalPages}
                        </span>

                        <button
                            onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                            disabled={page === totalPages}
                            aria-label="Next page"
                            className='p-3 rounded-full bg-white shadow hover:shadow-md transition disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:shadow'
                        >
                            <FaChevronRight className='text-gray-600' />
                        </button>
                    </div>
                }
            </div>

        </div>
    )
}

export default InterviewHistory
