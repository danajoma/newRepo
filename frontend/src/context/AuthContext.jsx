
import { createContext, useContext, useEffect, useState } from 'react'

// بنعمل Context عشان نخلي معلومات الـ login متاحة لباقي التطبيق
const AuthContext = createContext()

// الـ Provider مسؤول عن معرفة اليوزر وتوفير بياناته للتطبيق
export function AuthProvider({ children }) {

  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // بنجيب الـ token اللي انحفظ وقت الـ login
  const token = localStorage.getItem('token')

  // أول ما التطبيق يشتغل، بنتأكد مين اليوزر الحالي
  useEffect(() => {

    const getCurrentUser = async () => {

      // إذا ما في token، معناها ما في user مسجل دخول
      if (!token) {
        setLoading(false)
        return
      }

      try {

        // بنطلب بيانات اليوزر من الـ backend باستخدام الـ token
        const response = await fetch('http://localhost:3000/auth/me', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        const data = await response.json()

        // إذا الـ token مش صالح، بنحذفه
        if (!response.ok) {
          localStorage.removeItem('token')
          setUser(null)
          return
        }

        // إذا كل شيء تمام، بنحفظ بيانات اليوزر
        setUser(data.user)

      } catch (error) {
        console.error('Failed to get current user')
        setUser(null)

      } finally {
        setLoading(false)
      }
    }

    getCurrentUser()

  }, [token])


  // هاي بتشتغل لما المستخدم يعمل Logout
  const logout = () => {
    localStorage.removeItem('token')
    setUser(null)
  }


  // بنوفر user و loading و logout للـ children مثل App
  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}



export function useAuth() {
  return useContext(AuthContext)
}