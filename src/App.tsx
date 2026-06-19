import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import Dashboard from '@/pages/Dashboard';
import Quota from '@/pages/Quota';
import Records from '@/pages/Records';
import Approval from '@/pages/Approval';
import Distribution from '@/pages/Distribution';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/quota" element={<Quota />} />
          <Route path="/records" element={<Records />} />
          <Route path="/approval" element={<Approval />} />
          <Route path="/distribution" element={<Distribution />} />
        </Route>
      </Routes>
    </Router>
  );
}
