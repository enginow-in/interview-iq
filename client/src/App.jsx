import React, { useState, useEffect } from 'react'
import { Route, Routes, Navigate } from 'react-router-dom'
import Home from './pages/Home'
import Auth from './pages/auth'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { setUserData } from './redux/userSlice'
import InterviewPage from './pages/InterviewPage'
import InterviewHistory from './pages/InterviewHistory'
import Pricing from './pages/Pricing'
import InterviewReport from './pages/InterviewReport'

export const ServerUrl  = "http://localhost:8000"

function ProtectedRoute({ children, isChecking }) {
  const { userData } = useSelector((state) => state.user)

  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
      </div>
    )
  }

  if (!userData) {
    return <Navigate to="/auth" replace />
  }

  return children
}

function App() {
  const dispatch = useDispatch()
  const [isChecking, setIsChecking] = useState(true)

  useEffect(()=>{
    const getUser = async () => {
      try {
        const result = await axios.get(ServerUrl + "/api/user/current-user", {withCredentials:true})
        dispatch(setUserData(result.data))
      } catch (error) {
        console.log(error)
        dispatch(setUserData(null))
      } finally {
        setIsChecking(false)
      }
    }
    getUser()

  },[dispatch])

  return (
    <Routes>
      <Route path='/' element={<Home/>}/>
      <Route path='/auth' element={<Auth/>}/>
      <Route path='/interview' element={<ProtectedRoute isChecking={isChecking}><InterviewPage/></ProtectedRoute>}/>
      <Route path='/history' element={<ProtectedRoute isChecking={isChecking}><InterviewHistory/></ProtectedRoute>}/>
      <Route path='/pricing' element={<ProtectedRoute isChecking={isChecking}><Pricing/></ProtectedRoute>}/>
      <Route path='/report/:id' element={<ProtectedRoute isChecking={isChecking}><InterviewReport/></ProtectedRoute>}/>
    </Routes>
  )
}

export default App
