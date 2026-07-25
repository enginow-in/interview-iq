import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from "axios"
import { ServerUrl } from '../App'
import { FaArrowLeft } from 'react-icons/fa'
function InterviewHistory() {
    const [interviews, setInterviews] = useState([])
    const [mode, setMode] = useState('all')
    const [status, setStatus] = useState('all')
    const [page, setPage] = useState(1)
    const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1, totalInterviews: 0 })
    const navigate = useNavigate()

    useEffect(() => {
        const getMyInterviews = async () => {
            try {
                const result = await axios.get(ServerUrl + "/api/interview/get-interview", {
                    params: { page, limit: 10, mode, status },
                    withCredentials: true
                })

                setInterviews(result.data.interviews)
                setPagination(result.data)

            } catch (error) {
                console.log(error)
            }

        }

        getMyInterviews()

    }, [page, mode, status])

    const updateFilter = (setter) => (event) => {
        setter(event.target.value)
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

                <div className='mb-6 flex flex-wrap gap-4'>
                    <label className='flex flex-col gap-1 text-sm text-gray-600'>
                        Mode
                        <select value={mode} onChange={updateFilter(setMode)} className='rounded-lg border border-gray-200 bg-white px-4 py-2 shadow-sm'>
                            <option value='all'>All modes</option>
                            <option value='HR'>HR</option>
                            <option value='Technical'>Technical</option>
                        </select>
                    </label>
                    <label className='flex flex-col gap-1 text-sm text-gray-600'>
                        Status
                        <select value={status} onChange={updateFilter(setStatus)} className='rounded-lg border border-gray-200 bg-white px-4 py-2 shadow-sm'>
                            <option value='all'>All statuses</option>
                            <option value='completed'>Completed</option>
                            <option value='Incompleted'>Incomplete</option>
                        </select>
                    </label>
                </div>


                {interviews.length === 0 ?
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

                {pagination.totalInterviews > 0 && <div className='mt-8 flex items-center justify-between rounded-xl bg-white p-4 shadow'>
                    <button
                        disabled={pagination.currentPage <= 1}
                        onClick={() => setPage((currentPage) => currentPage - 1)}
                        className='rounded-lg bg-gray-100 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50'
                    >
                        Previous
                    </button>
                    <span className='text-sm text-gray-500'>
                        Page {pagination.currentPage} of {pagination.totalPages}
                    </span>
                    <button
                        disabled={pagination.currentPage >= pagination.totalPages}
                        onClick={() => setPage((currentPage) => currentPage + 1)}
                        className='rounded-lg bg-emerald-600 px-4 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-50'
                    >
                        Next
                    </button>
                </div>}
            </div>

        </div>
    )
}

export default InterviewHistory
