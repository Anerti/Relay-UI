import { NavLink } from 'react-router'
import { focusRing, heading } from '../../components/DashShell'
import { BASE } from './parts'

export default function Tabs() {
  const tab = ({ isActive }: { isActive: boolean }) =>
    `border-b-2 pb-1 transition-colors ${focusRing} ${isActive ? 'border-gold text-gold' : 'border-transparent text-stone-400 hover:text-stone-100'}`
  return (
    <nav aria-label="Security sections" className="mt-4">
      <ul className={`flex gap-6 ${heading}`}>
        <li>
          <NavLink to={BASE} end className={tab}>
            Overview
          </NavLink>
        </li>
        <li>
          <NavLink to={`${BASE}/hosts`} className={tab}>
            Hosts
          </NavLink>
        </li>
        <li>
          <NavLink to={`${BASE}/activity`} className={tab}>
            Activity
          </NavLink>
        </li>
      </ul>
    </nav>
  )
}
