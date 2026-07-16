import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import axios from "axios"
import { ServerUrl } from '../App';
import Step3Report from '../components/Step3Report';

function SharedReport() {
  const {id} = useParams()
  const [report,setReport] = useState(null);
  const [error, setError] = useState("");
   
  useEffect(()=>{
    const fetchSharedReport = async () => {
      try {
        const result = await axios.get(ServerUrl + "/api/interview/shared/" + id)
        setReport(result.data)
      } catch (error) {
        setError("This report is either private or does not exist.")
      }
    }

    fetchSharedReport()
  },[id])


  if (error) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <p className="text-red-500 font-semibold text-lg">{error}</p>
        </div>
      )
  }

  if (!report) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500 text-lg">
          Loading Public Report...
        </p>
      </div>
    );
  }

  return (
      <div>
          <div className="bg-emerald-600 text-white text-center py-2 text-sm font-medium shadow-md">
              You are viewing a shared public report.
          </div>
          <Step3Report report={report}/>
      </div>
  )
}

export default SharedReport
