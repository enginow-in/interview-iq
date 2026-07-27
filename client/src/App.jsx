import React, { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { useEffect } from 'react'
import axios from 'axios'
import { useDispatch } from 'react-redux'
import { setUserData } from './redux/userSlice'

// Routes are split so a visitor downloads the screen they asked for rather
// than the whole application. Statically importing all six put the interview
// runner, the pricing page and the report dashboard into the landing page's
// chunk.
const Home = lazy(() => import('./pages/Home'))
const Auth = lazy(() => import('./pages/auth'))
const InterviewPage = lazy(() => import('./pages/InterviewPage'))
const InterviewHistory = lazy(() => import('./pages/InterviewHistory'))
const Pricing = lazy(() => import('./pages/Pricing'))
const InterviewReport = lazy(() => import('./pages/InterviewReport'))

const RouteFallback = () => (
  <div className='min-h-screen flex items-center justify-center bg-[#f3f3f3]'>
    <p className='text-gray-500 text-lg'>Loading...</p>
  </div>
)

export const ServerUrl  = "http://localhost:8000"

function App() {

  const dispatch = useDispatch()
  useEffect(()=>{
    const getUser = async () => {
      try {
        const result = await axios.get(ServerUrl + "/api/user/current-user", {withCredentials:true})
        dispatch(setUserData(result.data))
      } catch (error) {
        console.log(error)
        dispatch(setUserData(null))
      }
    }
    getUser()

  },[dispatch])
  return (
    <Suspense fallback={<RouteFallback/>}>
    <Routes>
      <Route path='/' element={<Home/>}/>
      <Route path='/auth' element={<Auth/>}/>
      <Route path='/interview' element={<InterviewPage/>}/>
      <Route path='/history' element={<InterviewHistory/>}/>
      <Route path='/pricing' element={<Pricing/>}/>
      <Route path='/report/:id' element={<InterviewReport/>}/>



    </Routes>
    </Suspense>
  )
}

export default App
