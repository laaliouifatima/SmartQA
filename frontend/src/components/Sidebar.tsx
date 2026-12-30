import { useEffect } from 'react'

import {
  Link,
  useLocation,
} from 'react-router-dom'

import {
  BrainCircuit,
  LayoutDashboard,
  ClipboardList,
  Activity,
  ShieldCheck,
  Bot,
  ListChecks,
  History,
} from 'lucide-react'


// ============================================================
// 1. CONFIGURATION DU MENU
// ============================================================

const menuItems = [

  {
    name: 'Overview',
    icon: LayoutDashboard,
    href: '/',
    testId: 'nav-overview',
  },

  {
    name: 'AI Playground',
    icon: Bot,
    href: '/playground',
    testId: 'nav-playground',
  },

  {
    name: 'Test Management',
    icon: ListChecks,
    href: '/test-management',
    testId: 'nav-test-management',
  },

  {
    name: 'AI Evaluation',
    icon: BrainCircuit,
    href: '/ai-evaluation',
    testId: 'nav-ai-evaluation',
  },

  {
    name: 'Quality Metrics',
    icon: Activity,
    href: '/#metrics',
    testId: 'nav-metrics',
  },

  {
    name: 'Test Results',
    icon: ClipboardList,
    href: '/#results',
    testId: 'nav-results',
  },

  {
    name: 'AI Safety',
    icon: ShieldCheck,
    href: '/ai-safety',
    testId: 'nav-ai-safety',
  },

  {
    name: 'Execution History',
    icon: History,
    href: '/execution-history',
    testId: 'nav-execution-history',
  },

]


// ============================================================
// 2. SIDEBAR COMPONENT
// ============================================================

export default function Sidebar() {

  const location = useLocation()


  // ==========================================================
  // 3. GESTION DE LA NAVIGATION
  // ==========================================================

  useEffect(() => {

    // Retour en haut lors du changement de page

    if (!location.hash) {

      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      })

      return

    }

    // Navigation vers une section du dashboard

    const sectionId = location.hash.substring(1)

    const scrollToSection = () => {

      const element = document.getElementById(
        sectionId
      )

      if (element) {

        element.scrollIntoView({

          behavior: 'smooth',

          block: 'start',

        })

        return true

      }

      return false

    }

    // Vérifier si la section existe déjà

    if (scrollToSection()) {

      return

    }

    // Attendre le chargement des données du dashboard

    const observer = new MutationObserver(() => {

      if (scrollToSection()) {

        observer.disconnect()

      }

    })

    observer.observe(document.body, {

      childList: true,

      subtree: true,

    })

    return () => {

      observer.disconnect()

    }

  }, [

    location.pathname,

    location.hash,

    location.key,

  ])


  // ==========================================================
  // 4. VERIFICATION DU MENU ACTIF
  // ==========================================================

  const isActive = (href: string) => {

    const currentPath =
      location.pathname + location.hash

    return currentPath === href

  }


  // ==========================================================
  // 5. INTERFACE SIDEBAR
  // ==========================================================

  return (

    <aside
      data-testid="sidebar"
      className="
        flex
        flex-col
        bg-slate-950
        text-white
        lg:fixed
        lg:inset-y-0
        lg:left-0
        lg:z-40
        lg:w-64
        lg:overflow-y-auto
      "
    >


      {/* ================================================== */}
      {/* LOGO ET NOM DE L'APPLICATION                       */}
      {/* ================================================== */}

      <Link
        to="/"
        data-testid="sidebar-logo"
        className="flex items-center gap-3 px-6 py-8"
      >

        <div
          className="
            rounded-xl
            bg-gradient-to-br
            from-indigo-500
            to-violet-600
            p-2.5
            shadow-lg
            shadow-indigo-900/30
          "
        >

          <BrainCircuit size={27} />

        </div>

        <div>

          <h1 className="text-xl font-bold tracking-tight">

            SmartQA AI

          </h1>

          <p className="mt-0.5 text-xs text-slate-400">

            AI Testing Platform

          </p>

        </div>

      </Link>


      {/* ================================================== */}
      {/* SEPARATEUR                                         */}
      {/* ================================================== */}

      <div
        className="
          mx-6
          mb-6
          border-t
          border-slate-800
        "
      />


      {/* ================================================== */}
      {/* WORKSPACE TITLE                                    */}
      {/* ================================================== */}

      <div className="px-6 pb-4">

        <p
          className="
            text-xs
            font-semibold
            tracking-widest
            text-slate-500
          "
        >

          WORKSPACE

        </p>

      </div>


      {/* ================================================== */}
      {/* NAVIGATION MENU                                    */}
      {/* ================================================== */}

      <nav
        aria-label="Main navigation"
        data-testid="sidebar-navigation"
        className="
          flex
          flex-wrap
          gap-2
          px-4
          pb-5
          lg:flex-col
        "
      >

        {menuItems.map((item) => {

          const Icon = item.icon

          const active = isActive(item.href)

          return (

            <Link
              key={item.name}

              to={item.href}

              data-testid={item.testId}

              aria-current={
                active ? 'page' : undefined
              }

              className={`
                group
                flex
                items-center
                justify-between
                rounded-xl
                px-4
                py-3.5
                text-sm
                font-medium
                transition-all
                duration-200
                ${
                  active
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/30'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }
              `}
            >


              {/* MENU ICON AND NAME */}

              <div className="flex items-center gap-3">

                <Icon
                  size={20}

                  className={`
                    shrink-0
                    transition-transform
                    duration-200
                    group-hover:scale-110
                    ${
                      active
                        ? 'text-white'
                        : 'text-slate-400 group-hover:text-indigo-400'
                    }
                  `}
                />

                <span>

                  {item.name}

                </span>

              </div>


              {/* ACTIVE MENU INDICATOR */}

              {active && (

                <span
                  className="
                    h-2
                    w-2
                    shrink-0
                    rounded-full
                    bg-white
                  "
                />

              )}

            </Link>

          )

        })}

      </nav>


      {/* ================================================== */}
      {/* PROJECT INFORMATION                                */}
      {/* ================================================== */}

      <div className="mt-auto hidden p-5 lg:block">

        <div
          data-testid="sidebar-project-card"
          className="
            rounded-2xl
            border
            border-slate-800
            bg-slate-900
            p-5
          "
        >


          {/* PROJECT ICON */}

          <div
            className="
              mb-4
              flex
              items-center
              justify-between
            "
          >

            <div
              className="
                rounded-xl
                bg-indigo-500/15
                p-2.5
              "
            >

              <ShieldCheck
                size={23}
                className="text-indigo-400"
              />

            </div>


            {/* RAG BADGE */}

            <span
              className="
                rounded-full
                bg-indigo-500/15
                px-2.5
                py-1
                text-xs
                font-medium
                text-indigo-300
              "
            >

              RAG

            </span>

          </div>


          {/* PROJECT NAME */}

          <p className="text-sm font-semibold text-white">

            FinTrust Bank

          </p>

          <p className="mt-1 text-xs text-slate-400">

            AI Evaluation Project

          </p>


          {/* ================================================== */}
          {/* TECHNOLOGIES                                       */}
          {/* ================================================== */}

          <div className="mt-4 flex flex-wrap gap-2">


            {/* DEEPEVAL */}

            <span
              className="
                rounded-md
                bg-violet-500/15
                px-2
                py-1
                text-xs
                text-violet-300
              "
            >

              DeepEval

            </span>


            {/* GEMINI */}

            <span
              className="
                rounded-md
                bg-blue-500/15
                px-2
                py-1
                text-xs
                text-blue-300
              "
            >

              Gemini

            </span>


            {/* LANGCHAIN */}

            <span
              className="
                rounded-md
                bg-emerald-500/15
                px-2
                py-1
                text-xs
                text-emerald-300
              "
            >

              LangChain

            </span>


            {/* SQLITE */}

            <span
              className="
                rounded-md
                bg-amber-500/15
                px-2
                py-1
                text-xs
                text-amber-300
              "
            >

              SQLite

            </span>

          </div>


          {/* PROJECT FOOTER */}

          <div
            className="
              mt-4
              border-t
              border-slate-800
              pt-3
            "
          >

            <p className="text-xs text-slate-500">

              Powered by Gemini

            </p>

          </div>

        </div>


        {/* ================================================== */}
        {/* USER PROFILE                                       */}
        {/* ================================================== */}

        <div
          data-testid="sidebar-user-profile"
          className="
            mt-6
            border-t
            border-slate-800
            pt-5
          "
        >

          <div className="flex items-center gap-3">


            {/* USER AVATAR */}

            <div
              className="
                flex
                h-11
                w-11
                shrink-0
                items-center
                justify-center
                rounded-full
                bg-gradient-to-br
                from-indigo-500
                to-violet-600
                text-sm
                font-bold
                text-white
              "
            >

              FL

            </div>


            {/* USER INFORMATION */}

            <div>

              <p className="text-sm font-semibold text-white">

                Fatima Zahrae

              </p>

              <p className="mt-1 text-xs text-slate-400">

                AI QA Engineer

              </p>

            </div>

          </div>

        </div>


        {/* ================================================== */}
        {/* APPLICATION VERSION                                */}
        {/* ================================================== */}

        <div className="mt-6 text-center">

          <p className="text-xs text-slate-500">

            SmartQA AI v4.0.0

          </p>

        </div>

      </div>

    </aside>

  )

}