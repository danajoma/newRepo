import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import Input from '../components/Input'


function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const navigate = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()

    const response = await fetch('http://localhost:3000/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },

      
      body: JSON.stringify({
        email: email,
        password: password,
      }),
    })

    const data = await response.json()

if (response.ok) {
  localStorage.setItem('token', data.token)

  console.log('Login successful')
   navigate('/dashboard')
} 

else {
  console.log(data.message)
}
  }

  return (
    <div>
      <h1>Login</h1>

      <form onSubmit={handleLogin}>
        <div>
          <label>Email</label>

         <Input
  type="email"
  placeholder="Enter your email"
  value={email}
  onChange={(e) => setEmail(e.target.value)}
/>
        </div>

        <div>
          <label>Password</label>

          <Input
  type="password"
  placeholder="Enter your password"
  value={password}
  onChange={(e) => setPassword(e.target.value)}
/>
        </div>

        <Button type="submit">
  Login
</Button>
      </form>
    </div>
  )
}

export default Login