import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout/Layout.jsx";

import Overview from "./pages/Overview/Overview.jsx";
import Campaigns from "./pages/Campaigns/Campaigns.jsx";
import Search from "./pages/Search/Search.jsx";
import Time from "./pages/Time/Time.jsx";
import DeviceNetwork from "./pages/DeviceNetwork/DeviceNetwork.jsx";
import Optimisation from "./pages/Optimisation/Optimisation.jsx";

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to="/overview" replace />} />
        <Route path="/overview" element={<Overview />} />
        <Route path="/campaigns" element={<Campaigns />} />
        <Route path="/search" element={<Search />} />
        <Route path="/time" element={<Time />} />
        <Route path="/device-network" element={<DeviceNetwork />} />
        <Route path="/optimisation" element={<Optimisation />} />
        <Route path="*" element={<div style={{ padding: 24 }}>404</div>} />
      </Routes>
    </Layout>
  );
}
