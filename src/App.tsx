import { Routes, Route, Navigate } from 'react-router'
import { lazy } from 'react'
import Layout from './components/layout/layout'
import { TeamProvider } from "@/contexts/TeamProvider";

import CharacterBuilderPage from '@/pages/createCharacterPage'

// import MaintenancePage from './pages/maintenance'

const MaintenancePage = lazy(() => import('@/pages/maintenance'))
const TeamPage = lazy(() => import('@/pages/teamPage'))
const SavedCharactersPage = lazy(() => import('@/components/dataBank/savedCharacters'))
const DataBankPage = lazy(() => import('@/pages/dataBank'))
const CreateLightConePage = lazy(() => import('@/pages/createLightCone'))
const CreateRelicPage = lazy(() => import('@/pages/createRelicPage'))
const DamageCalculatorPage = lazy(() => import('@/pages/damageCalculatorPage'))
const SpeedCalculatorPage = lazy(() => import('@/pages/speedCalculatorPage'))
const SettingsPage = lazy(() => import('@/pages/settingsPage'))
const ChangelogPage = lazy(() => import('@/pages/changelogPage'))


function App() {

  return (
    <TeamProvider>
      <Routes>
        <Route path='/' element={<Layout />}>
          <Route index element={<CharacterBuilderPage />} />
          <Route path='characters' element={<SavedCharactersPage />} />
          <Route path='data-bank' element={<DataBankPage />} />
          <Route path='light-cones' element={<CreateLightConePage />} />
          <Route path='relics' element={<CreateRelicPage />} />
          <Route path='build-calc' element={<MaintenancePage />} />
          <Route path='dmg-calc' element={<DamageCalculatorPage />} />
          <Route path='speed-calc' element={<SpeedCalculatorPage />} />
          <Route path='teams' element={<TeamPage />} />
          <Route path='settings' element={<SettingsPage />} />
          <Route path='changelog' element={<ChangelogPage />} />
          <Route path='*' element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </TeamProvider>
  )
}

export default App
