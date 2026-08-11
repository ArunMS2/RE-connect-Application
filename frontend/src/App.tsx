import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './api/auth';
import Login from './pages/Login';
import TodaysBeat from './pages/TodaysBeat';
import PreVisitBrief from './pages/PreVisitBrief';
import OutletInfo from './pages/OutletInfo';
import OutletSearch from './pages/OutletSearch';
import Profile from './pages/Profile';
import VisitFlow from './pages/visit/VisitFlow';
import StartVisit from './pages/visit/StartVisit';
import VisitSummaryPage from './pages/visit/VisitSummaryPage';
import VisitCompleteness from './pages/visit/VisitCompleteness';
import VisitComplete from './pages/visit/VisitComplete';
import VisitDetails from './pages/visit/VisitDetails';
import MyVisits from './pages/MyVisits';
import Dashboard from './pages/manager/Dashboard';
import OutletsList from './pages/manager/OutletsList';
import Outlet360 from './pages/manager/Outlet360';
import VisitDetail from './pages/manager/VisitDetail';
import BdmsList from './pages/manager/BdmsList';
import VisitsList from './pages/manager/VisitsList';
import Reports from './pages/manager/Reports';

function RequireBdm({ children }: { children: JSX.Element }) {
  const { role } = useAuth();
  if (role !== 'bdm') return <Navigate to="/login" replace />;
  return children;
}

function RequireManager({ children }: { children: JSX.Element }) {
  const { role } = useAuth();
  if (role !== 'manager') return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const { role } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route path="/beat" element={<RequireBdm><TodaysBeat /></RequireBdm>} />
      <Route path="/search" element={<RequireBdm><OutletSearch /></RequireBdm>} />
      <Route path="/profile" element={<RequireBdm><Profile /></RequireBdm>} />
      <Route path="/brief/:outletCode" element={<RequireBdm><PreVisitBrief /></RequireBdm>} />
      <Route path="/outlet/:code" element={<RequireBdm><OutletInfo /></RequireBdm>} />
      <Route path="/visit/start/:outletCode" element={<RequireBdm><StartVisit /></RequireBdm>} />
      <Route path="/visit/:id/steps" element={<RequireBdm><VisitFlow /></RequireBdm>} />
      <Route path="/visit/:id/summary" element={<RequireBdm><VisitSummaryPage /></RequireBdm>} />
      <Route path="/visit/:id/completeness" element={<RequireBdm><VisitCompleteness /></RequireBdm>} />
      <Route path="/visit/:id/complete" element={<RequireBdm><VisitComplete /></RequireBdm>} />
      <Route path="/visit/:id/details" element={<RequireBdm><VisitDetails /></RequireBdm>} />
      <Route path="/my-visits" element={<RequireBdm><MyVisits /></RequireBdm>} />

      <Route path="/manager/dashboard" element={<RequireManager><Dashboard /></RequireManager>} />
      <Route path="/manager/outlets" element={<RequireManager><OutletsList /></RequireManager>} />
      <Route path="/manager/outlets/:code" element={<RequireManager><Outlet360 /></RequireManager>} />
      <Route path="/manager/visits" element={<RequireManager><VisitsList /></RequireManager>} />
      <Route path="/manager/visits/:id" element={<RequireManager><VisitDetail /></RequireManager>} />
      <Route path="/manager/bdms" element={<RequireManager><BdmsList /></RequireManager>} />
      <Route path="/manager/reports" element={<RequireManager><Reports /></RequireManager>} />

      <Route path="*" element={<Navigate to={role === 'manager' ? '/manager/dashboard' : role === 'bdm' ? '/beat' : '/login'} replace />} />
    </Routes>
  );
}
