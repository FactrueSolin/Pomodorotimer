import React from "react";
import type { PageKey } from "../../types";

interface NavigationProps {
  current: PageKey;
  onChange: (page: PageKey) => void;
}

const Navigation: React.FC<NavigationProps> = ({ current, onChange }) => {
  const makeClass = (page: PageKey) =>
    page === current ? "nav__item nav__item--active" : "nav__item";

  return (
    <nav className="nav">
      <button
        type="button"
        className={makeClass("timer")}
        onClick={() => onChange("timer")}
      >
        计时器
      </button>
      <button
        type="button"
        className={makeClass("settings")}
        onClick={() => onChange("settings")}
      >
        设置
      </button>
      <button
        type="button"
        className={makeClass("history")}
        onClick={() => onChange("history")}
      >
        历史
      </button>
    </nav>
  );
};

export default Navigation;
