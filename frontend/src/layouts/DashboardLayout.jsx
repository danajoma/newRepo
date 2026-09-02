import { Outlet } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Sidebar from '../components/Sidebar'
import { useAuth } from '../context/AuthContext'

function DashboardLayout() {

  // Destructuring + Custom Hook
  // بنجيب اليوزر الحالي من AuthContext
  const { user } = useAuth()

  // Optional Chaining (?.) + Strict Equality (===)
  // بنفحص إذا اليوزر Admin
  const isAdmin = user?.role === 'ADMIN'

  return (
    // Ternary Operator (? :) + className
    <div
      className={
        isAdmin
          ? 'dashboard-layout admin-layout'
          : 'dashboard-layout'
      }
    >

      <Navbar />

      <div className="dashboard-content">

        <Sidebar />

        <main
          // Ternary Operator (? :) + className
          className={
            isAdmin
              ? 'main-content admin-main-content'
              : 'main-content'
          }
        >

          {/* Outlet: هون بتظهر الصفحة الحالية */}
          <Outlet />

        </main>

      </div>
    </div>
  )
}

export default DashboardLayout