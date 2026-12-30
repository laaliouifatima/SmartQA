import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'


// ============================================================
// 1. LAYOUT COMPONENTS
// ============================================================

import Sidebar from './components/Sidebar'


// ============================================================
// 2. APPLICATION PAGES
// ============================================================

import Overview from './pages/Overview'

import AIPlayground from './pages/AIPlayground'

import TestManagement from './pages/TestManagement'

import AIEvaluation from './pages/AIEvaluation'

import AISafety from './pages/AISafety'

import ExecutionHistory from './pages/ExecutionHistory'


// ============================================================
// 3. MAIN APPLICATION
// ============================================================

export default function App() {

  return (

    <BrowserRouter>

      <div className="min-h-screen bg-slate-50">


        {/* ================================================= */}
        {/* SIDEBAR                                           */}
        {/* ================================================= */}

        <Sidebar />


        {/* ================================================= */}
        {/* APPLICATION ROUTES                                */}
        {/* ================================================= */}

        <Routes>


          {/* Dashboard Overview */}

          <Route
            path="/"
            element={<Overview />}
          />


          {/* AI Playground */}

          <Route
            path="/playground"
            element={<AIPlayground />}
          />


          {/* Test Management */}

          <Route
            path="/test-management"
            element={<TestManagement />}
          />


          {/* DeepEval AI Evaluation */}

          <Route
            path="/ai-evaluation"
            element={<AIEvaluation />}
          />


          {/* AI Safety & Robustness */}

          <Route
            path="/ai-safety"
            element={<AISafety />}
          />


          {/* Execution History & Trend Analysis */}

          <Route
            path="/execution-history"
            element={<ExecutionHistory />}
          />


          {/* Redirect unknown routes to Overview */}

          <Route
            path="*"
            element={
              <Navigate
                to="/"
                replace
              />
            }
          />


        </Routes>

      </div>

    </BrowserRouter>

  )

}