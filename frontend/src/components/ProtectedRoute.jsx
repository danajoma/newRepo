import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function ProtectedRoute() {
  const { user, loading } = useAuth()

  // لسه بنجيب بيانات المستخدم
  if (loading) {
    return <div>Loading...</div>
  }

  // مش مسجل دخول
  if (!user) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

export default ProtectedRoute