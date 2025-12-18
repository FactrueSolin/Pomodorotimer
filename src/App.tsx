import React, { useState } from "react";
import "./App.css";
import Layout from "./components/Layout";
import TimerPage from "./components/Timer";
import SettingsPage from "./components/Settings";
import HistoryPage from "./components/History";
import type { PageKey } from "./types";

const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<PageKey>("timer");

  let content: React.ReactNode;
  switch (currentPage) {
    case "settings":
      content = <SettingsPage />;
      break;
    case "history":
      content = <HistoryPage />;
      break;
    case "timer":
    default:
      content = <TimerPage />;
      break;
  }

  return (
    <Layout current={currentPage} onChange={setCurrentPage}>
      {content}
    </Layout>
  );
};

export default App;
