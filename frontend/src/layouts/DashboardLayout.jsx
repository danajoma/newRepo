import { Outlet } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Sidebar from '../components/Sidebar'

function DashboardLayout() {
  return (
     <div className="dashboard-layout">
      <header>
        <Navbar />
      </header>

      <div className="dashboard-content">
        <aside>
          <Sidebar />
        </aside>

        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default DashboardLayout