import React from 'react'
import { useSelector } from 'react-redux'
import { Navigate, Outlet, useLocation } from 'react-router-dom'

function ProtectedRoute({ children }) {
  const { userData, loading } = useSelector((state) => state.user)
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f3f3] flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-black"></div>
      </div>
    )
  }

  if (!userData) {
    return <Navigate to="/auth" state={{ from: location }} replace />
  }

  return children ? children : <Outlet />
}

export default ProtectedRoute
