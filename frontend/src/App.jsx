
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./App.css";
import Home from "./home";
import { AppearanceProvider } from "./context/AppearanceContext.jsx";
import AIChatAssistant from "./components/AIChatAssistant";
import AnalyticsDashboard from "./components/AnalyticsDashboard";
import MembersManagement from "./components/MembersManagement";
import BackToTop from "./components/BackToTop";

function App() {
  return (
    <AppearanceProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/analytics" element={<AnalyticsDashboard />} />
          <Route path="/members" element={<MembersManagement />} />
        </Routes>
        <AIChatAssistant />
        <BackToTop />
      </BrowserRouter>
    </AppearanceProvider>
  );
}

export default App;
