import React, { type ReactNode } from "react";
import type { PageKey } from "../../types";
import Navigation from "./Navigation";

interface LayoutProps {
  current: PageKey;
  onChange: (page: PageKey) => void;
  children: ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ current, onChange, children }) => {
  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-header__title">WorkTime 番茄钟</h1>
        <Navigation current={current} onChange={onChange} />
      </header>
      <main className="app-main">{children}</main>
    </div>
  );
};

export default Layout;
