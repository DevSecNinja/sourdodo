import { NavLink, Route, Routes } from 'react-router-dom';
import IdentityBar from './components/IdentityBar';
import Starters from './pages/Starters';
import StarterDetail from './pages/StarterDetail';
import PlanBake from './pages/PlanBake';
import Recipes from './pages/Recipes';
import Logbook from './pages/Logbook';
import Settings from './pages/Settings';

const navItems = [
  { to: '/', label: 'Starters', icon: '🫙', end: true },
  { to: '/plan', label: 'Plan', icon: '🗓️', end: false },
  { to: '/recipes', label: 'Recipes', icon: '📖', end: false },
  { to: '/logbook', label: 'Logbook', icon: '🍞', end: false },
  { to: '/settings', label: 'Backup', icon: '⚙️', end: false },
];

export default function App() {
  return (
    <>
      <main className="app">
        <IdentityBar />
        <Routes>
          <Route path="/" element={<Starters />} />
          <Route path="/starters/:id" element={<StarterDetail />} />
          <Route path="/plan" element={<PlanBake />} />
          <Route path="/recipes" element={<Recipes />} />
          <Route path="/logbook" element={<Logbook />} />
          <Route path="/settings" element={<Settings />} />
          <Route
            path="*"
            element={
              <div className="empty">
                <p>Page not found.</p>
                <NavLink to="/" className="btn btn-secondary">
                  Go to Starters
                </NavLink>
              </div>
            }
          />
        </Routes>
      </main>

      <nav className="nav" aria-label="Primary">
        {navItems.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end}>
            <span className="nav-icon" aria-hidden="true">
              {item.icon}
            </span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}
