import React from 'react'
import { useEffect, useState } from 'react'
import axios from 'axios'
import { ServerUrl } from '../App'
import Step1SetUp from '../components/Step1SetUp'
import Step2Interview from '../components/Step2Interview'
import Step3Report from '../components/Step3Report'

function InterviewPage() {
    const [step,setStep] = useState(1)
    const [interviewData,setInterviewData] = useState(null)
    const [startIndex,setStartIndex] = useState(0)

    // An unfinished interview is a paid resource that outlives this component's
    // state, so it is looked up on mount instead of being assumed not to exist.
    const [activeInterview,setActiveInterview] = useState(null)
    const [checkingActive,setCheckingActive] = useState(true)
    const [resumeError,setResumeError] = useState("")
    const [busy,setBusy] = useState(false)

    useEffect(()=>{
        const checkActiveInterview = async () => {
            try {
                const result = await axios.get(ServerUrl + "/api/interview/active", {withCredentials:true})
                if(result.data?.activeInterview){
                    setActiveInterview(result.data.activeInterview)
                }
            } catch (error) {
                console.log(error)
            } finally {
                setCheckingActive(false)
            }
        }

        checkActiveInterview()
    },[])

    const handleResume = async () => {
        if(busy) return;
        setBusy(true)
        setResumeError("")

        try {
            // Every question was already answered, so the only step left is
            // scoring the interview.
            if(activeInterview.allAnswered){
                const result = await axios.post(ServerUrl + "/api/interview/finish",
                    {interviewId: activeInterview.interviewId},
                    {withCredentials:true})

                setInterviewData(result.data)
                setStep(3)
            } else {
                setInterviewData({
                    interviewId: activeInterview.interviewId,
                    questions: activeInterview.questions,
                    userName: activeInterview.userName
                })
                setStartIndex(activeInterview.resumeIndex)
                setStep(2)
            }

            setActiveInterview(null)
        } catch (error) {
            console.log(error)
            setResumeError("Could not resume the interview. Please try again.")
        } finally {
            setBusy(false)
        }
    }

    const handleDiscard = async () => {
        if(busy) return;
        setBusy(true)
        setResumeError("")

        try {
            await axios.post(ServerUrl + "/api/interview/discard", {}, {withCredentials:true})
            setActiveInterview(null)
        } catch (error) {
            console.log(error)
            setResumeError("Could not discard the interview. Please try again.")
        } finally {
            setBusy(false)
        }
    }

  return (
    <div className='min-h-screen bg-gray-50'>
        {step===1 && checkingActive && (
            <div className='min-h-screen flex items-center justify-center'>
                <p className='text-gray-500 text-lg'>
                    Checking for an interview in progress...
                </p>
            </div>
        )}

        {step===1 && !checkingActive && activeInterview && (
            <div className='min-h-screen flex items-center justify-center px-4'>
                <div className='w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-gray-200 p-8'>
                    <h2 className='text-2xl font-bold text-gray-800 mb-2'>
                        You have an interview in progress
                    </h2>

                    <p className='text-gray-500 mb-6'>
                        Your answers so far have been saved. Pick up where you left off,
                        or discard this attempt and start a new one.
                    </p>

                    <div className='bg-gray-50 border border-gray-200 rounded-xl p-5 mb-6 space-y-2'>
                        <p className='text-gray-800 font-semibold'>
                            {activeInterview.role}
                        </p>
                        <p className='text-gray-500 text-sm'>
                            {activeInterview.experience} • {activeInterview.mode}
                        </p>
                        <p className='text-sm text-emerald-600 font-medium'>
                            {activeInterview.answeredCount} of {activeInterview.totalQuestions} questions answered
                        </p>
                        <p className='text-xs text-gray-400'>
                            Started {new Date(activeInterview.createdAt).toLocaleString()}
                        </p>
                    </div>

                    {resumeError && (
                        <p className='mb-4 text-sm text-red-600'>{resumeError}</p>
                    )}

                    <div className='flex flex-col sm:flex-row gap-3'>
                        <button
                            onClick={handleResume}
                            disabled={busy}
                            className='flex-1 bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-3 rounded-xl font-semibold shadow-md hover:opacity-90 transition disabled:opacity-60'>
                            {busy
                                ? "Please wait..."
                                : activeInterview.allAnswered
                                    ? "View Report"
                                    : "Resume Interview"}
                        </button>

                        <button
                            onClick={handleDiscard}
                            disabled={busy}
                            className='flex-1 border border-gray-300 text-gray-700 py-3 rounded-xl font-semibold hover:bg-gray-50 transition disabled:opacity-60'>
                            Discard & Start New
                        </button>
                    </div>

                    <p className='text-xs text-gray-400 mt-4 text-center'>
                        Discarding does not refund the credits already spent on this interview.
                    </p>
                </div>
            </div>
        )}

        {step===1 && !checkingActive && !activeInterview && (
            <Step1SetUp onStart={(data)=>{
                setInterviewData(data);
                setStartIndex(0);
            setStep(2)}}/>
        )}

         {step===2 && (
            <Step2Interview interviewData={interviewData}
            startIndex={startIndex}
            onFinish={(report)=>{setInterviewData(report);
                setStep(3)
            }}
            />
        )}

          {step===3 && (
            <Step3Report report={interviewData}/>
        )}


    </div>
  )
}

export default InterviewPage
