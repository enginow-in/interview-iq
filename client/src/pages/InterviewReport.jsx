import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import axios from "axios"
import { ServerUrl } from '../App';
import Step3Report from '../components/Step3Report';

function InterviewReport() {
  const {id} = useParams()
  const [report,setReport] = useState(null);
  const [isPublic, setIsPublic] = useState(false);
  const [copied, setCopied] = useState(false);
   
  useEffect(()=>{
    const fetchReport = async () => {
      try {
        const result = await axios.get(ServerUrl + "/api/interview/report/" + id , {withCredentials:true})
        setReport(result.data)
        setIsPublic(result.data.isPublic)
      } catch (error) {
        console.log(error)
      }
    }

    fetchReport()
  },[id])

  const togglePublic = async () => {
    try {
       const res = await axios.patch(ServerUrl + "/api/interview/toggle-public/" + id, {}, {withCredentials:true})
       setIsPublic(res.data.isPublic)
    } catch (error) {
       console.log(error)
    }
  }

  const handleCopy = () => {
      navigator.clipboard.writeText(`${window.location.origin}/shared/${id}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
  }


    if (!report) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500 text-lg">
          Loading Report...
        </p>
      </div>
    );
  }

  return (
    <div className="relative pb-10 bg-gray-50 min-h-screen">
      <div className="w-[90vw] lg:w-[70vw] max-w-[90%] mx-auto pt-6 flex justify-end">
         <div className="bg-white p-4 rounded-xl shadow-md border border-gray-100 flex flex-col items-end gap-2">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-gray-700">Enable Public Sharing</span>
              <button 
                onClick={togglePublic} 
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${isPublic ? 'bg-emerald-600' : 'bg-gray-200'}`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isPublic ? 'translate-x-6' : 'translate-x-1'}`}/>
              </button>
            </div>
            {isPublic && (
              <div className="flex items-center gap-2 mt-2">
                <input type="text" readOnly value={`${window.location.origin}/shared/${id}`} className="text-xs p-1.5 border border-gray-200 rounded-md bg-gray-50 text-gray-600 w-56 outline-none"/>
                <button onClick={handleCopy} className="text-xs bg-emerald-100 text-emerald-700 px-3 py-1.5 rounded-md font-medium hover:bg-emerald-200 transition-colors">
                  {copied ? "Copied!" : "Copy Link"}
                </button>
              </div>
            )}
         </div>
      </div>
      <div className="-mt-10">
        <Step3Report report={report}/>
      </div>
    </div>
  )
}

export default InterviewReport
