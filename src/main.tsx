import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import RequireAuth from './components/RequireAuth.tsx'
import Dashboard from './pages/Dashboard.tsx'
import ErrorPage, { RouteError } from './pages/ErrorPage.tsx'
import Landing from './pages/Landing.tsx'
import Login from './pages/Login.tsx'
import Register from './pages/Register.tsx'
import Verify from './pages/Verify.tsx'
import './index.css'

const queryClient = new QueryClient()
const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    children: [
      { path: '/', element: <Landing /> },
      { path: '/register', element: <Register /> },
      { path: '/login', element: <Login /> },
      { path: '/verify/:flow/:token', element: <Verify /> },
      { element: <RequireAuth />, children: [{ path: '/dashboard/:view?/:sub?/:id?/:log?', element: <Dashboard /> }] },
      { path: '*', element: <ErrorPage code={404} /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
