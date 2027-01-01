import { Routes, Route, Navigate } from 'react-router'
import { lazy } from 'react'
import Layout from './components/layout/layout'
import { TeamProvider } from "@/contexts/TeamProvider";

import CharacterBuilderPage from '@/pages/createCharacterPage'
import HomePage from '@/pages/home'

// import MaintenancePage from './pages/maintenance'

const MaintenancePage = lazy(() => import('@/pages/maintenance'))
const TeamPage = lazy(() => import('@/pages/createTeamPage'))
const SavedCharactersPage = lazy(() => import('@/components/dataBank/savedCharacters'))
const DataBankPage = lazy(() => import('@/pages/dataBank'))
const CreateLightConePage = lazy(() => import('@/pages/createLightCone'))
const CreateRelicPage = lazy(() => import('@/pages/createRelicPage'))
const DamageCalculatorPage = lazy(() => import('@/pages/damageCalculatorPage'))
const CombatSimulatorPage = lazy(() => import('@/pages/combatSimulator'))
const SpeedCalculatorPage = lazy(() => import('@/pages/speedCalculatorPage'))
const SettingsPage = lazy(() => import('@/pages/settingsPage'))
const ChangelogPage = lazy(() => import('@/pages/changelogPage'))


function App() {

  return (
    <TeamProvider>
      <Routes>
        <Route path='/' element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path='create/charaters' element={<CharacterBuilderPage />} />
          <Route path='create/relics' element={<CreateRelicPage />} />
          <Route path='create/light-cones' element={<CreateLightConePage />} />
          <Route path='characters' element={<SavedCharactersPage />} />
          <Route path='data-bank' element={<DataBankPage />} />
          <Route path='light-cones' element={<Navigate to='/create/light-cones' replace />} />
          <Route path='relics' element={<Navigate to='/create/relics' replace />} />
          <Route path='build-calc' element={<MaintenancePage />} />
          <Route path='dmg-calc' element={<DamageCalculatorPage />} />
          <Route path='combat-sim' element={<CombatSimulatorPage />} />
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
