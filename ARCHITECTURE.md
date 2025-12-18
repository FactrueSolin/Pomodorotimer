# 番茄钟应用架构设计文档

## 目录
1. [项目概述](#项目概述)
2. [技术栈](#技术栈)
3. [系统架构总览](#系统架构总览)
4. [前端架构设计](#前端架构设计)
5. [后端架构设计](#后端架构设计)
6. [前后端通信设计](#前后端通信设计)
7. [数据模型设计](#数据模型设计)
8. [文件结构设计](#文件结构设计)

---

## 项目概述

这是一个基于 Tauri 框架的番茄钟（Pomodoro Timer）桌面应用，主要功能包括：
- 番茄钟计时功能（可配置专注时间、短休息、长休息、轮次数量）
- 计时器状态管理（开始、暂停、重置、跳过）
- 轮次结束时的系统通知
- 专注时间日志记录与历史查看

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端框架 | React 19 + TypeScript |
| 构建工具 | Vite 7 |
| 桌面框架 | Tauri 2.0 |
| 后端语言 | Rust |
| 包管理 | pnpm（前端）/ Cargo（后端）|
| 数据存储 | JSON 文件（本地持久化）|

---

## 系统架构总览

```mermaid
flowchart TB
    subgraph Frontend[前端 - React + TypeScript]
        UI[UI 组件层]
        Hooks[自定义 Hooks]
        Store[状态管理]
        API[Tauri API 调用层]
    end
    
    subgraph Backend[后端 - Rust]
        Commands[Tauri Commands]
        Timer[计时器模块]
        Settings[设置模块]
        Logger[日志模块]
        Notifier[通知模块]
        Storage[存储模块]
    end
    
    subgraph System[系统层]
        FS[文件系统]
        OS[操作系统通知]
    end
    
    UI --> Hooks
    Hooks --> Store
    Hooks --> API
    API -->|invoke| Commands
    Commands --> Timer
    Commands --> Settings
    Commands --> Logger
    Commands --> Notifier
    Timer --> Notifier
    Settings --> Storage
    Logger --> Storage
    Storage --> FS
    Notifier --> OS
```

### 数据流图

```mermaid
flowchart LR
    subgraph User[用户操作]
        Start[开始计时]
        Pause[暂停]
        Reset[重置]
        Skip[跳过]
        Config[配置设置]
        ViewLog[查看日志]
    end
    
    subgraph Frontend[前端处理]
        Action[Action 分发]
        State[状态更新]
        Render[UI 渲染]
    end
    
    subgraph Backend[后端处理]
        TimerLogic[计时逻辑]
        Persist[数据持久化]
        Notify[发送通知]
    end
    
    Start --> Action
    Pause --> Action
    Reset --> Action
    Skip --> Action
    Config --> Action
    ViewLog --> Action
    
    Action -->|invoke| TimerLogic
    Action -->|invoke| Persist
    TimerLogic -->|event| State
    TimerLogic --> Notify
    Persist --> State
    State --> Render
```

---

## 前端架构设计

### 组件树结构

```
App
├── Layout
│   ├── Header
│   │   └── Navigation
│   └── Main
│       ├── TimerPage（主页面）
│       │   ├── TimerDisplay
│       │   │   ├── CircularProgress
│       │   │   ├── TimeText
│       │   │   └── PhaseIndicator
│       │   ├── TimerControls
│       │   │   ├── StartPauseButton
│       │   │   ├── ResetButton
│       │   │   └── SkipButton
│       │   └── SessionInfo
│       │       ├── CurrentRound
│       │       └── TotalRounds
│       ├── SettingsPage（设置页面）
│       │   ├── TimerSettings
│       │   │   ├── FocusDurationInput
│       │   │   ├── ShortBreakInput
│       │   │   ├── LongBreakInput
│       │   │   └── RoundsInput
│       │   └── SaveButton
│       └── HistoryPage（历史记录页面）
│           ├── DateFilter
│           ├── LogList
│           │   └── LogItem
│           └── Statistics
└── NotificationHandler（全局通知处理）
```

### 组件职责说明

| 组件 | 职责 |
|------|------|
| `App` | 应用根组件，提供全局状态和路由 |
| `Layout` | 布局容器，包含导航和主内容区 |
| `Header` | 顶部导航栏 |
| `Navigation` | 页面导航链接 |
| `TimerPage` | 计时器主页面容器 |
| `TimerDisplay` | 计时器显示区域 |
| `CircularProgress` | 环形进度条 |
| `TimeText` | 剩余时间文本显示 |
| `PhaseIndicator` | 当前阶段指示器（专注/短休息/长休息）|
| `TimerControls` | 计时器控制按钮组 |
| `StartPauseButton` | 开始/暂停切换按钮 |
| `ResetButton` | 重置按钮 |
| `SkipButton` | 跳过当前阶段按钮 |
| `SessionInfo` | 当前会话信息显示 |
| `SettingsPage` | 设置页面容器 |
| `TimerSettings` | 计时器相关设置表单 |
| `HistoryPage` | 历史记录页面容器 |
| `LogList` | 日志列表 |
| `LogItem` | 单条日志项 |
| `Statistics` | 统计信息展示 |
| `NotificationHandler` | 处理后端通知事件 |

### 状态管理方案

采用 **React Context + useReducer** 的轻量级状态管理方案：

```mermaid
flowchart TB
    subgraph Contexts[Context 层]
        TimerContext[TimerContext]
        SettingsContext[SettingsContext]
    end
    
    subgraph State[状态结构]
        TimerState[Timer State]
        SettingsState[Settings State]
    end
    
    subgraph Actions[Actions]
        TimerActions[Timer Actions]
        SettingsActions[Settings Actions]
    end
    
    TimerContext --> TimerState
    SettingsContext --> SettingsState
    TimerActions --> TimerContext
    SettingsActions --> SettingsContext
```

### TypeScript 类型定义

```typescript
// ============ 计时器相关类型 ============

/** 计时器阶段 */
type TimerPhase = 'focus' | 'shortBreak' | 'longBreak';

/** 计时器状态 */
type TimerStatus = 'idle' | 'running' | 'paused';

/** 计时器状态接口 */
interface TimerState {
  /** 当前阶段 */
  phase: TimerPhase;
  /** 计时器状态 */
  status: TimerStatus;
  /** 剩余时间（秒） */
  remainingSeconds: number;
  /** 总时间（秒） */
  totalSeconds: number;
  /** 当前轮次 */
  currentRound: number;
  /** 总轮次 */
  totalRounds: number;
}

/** 计时器动作类型 */
type TimerAction =
  | { type: 'START' }
  | { type: 'PAUSE' }
  | { type: 'RESET' }
  | { type: 'SKIP' }
  | { type: 'TICK'; payload: { remainingSeconds: number } }
  | { type: 'PHASE_COMPLETE'; payload: { nextPhase: TimerPhase; nextRound: number } }
  | { type: 'SYNC'; payload: TimerState };

// ============ 设置相关类型 ============

/** 应用设置接口 */
interface Settings {
  /** 专注时间（分钟） */
  focusDuration: number;
  /** 短休息时间（分钟） */
  shortBreakDuration: number;
  /** 长休息时间（分钟） */
  longBreakDuration: number;
  /** 长休息前的轮次数 */
  roundsBeforeLongBreak: number;
}

/** 默认设置 */
const DEFAULT_SETTINGS: Settings = {
  focusDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  roundsBeforeLongBreak: 4,
};

// ============ 日志相关类型 ============

/** 专注日志条目 */
interface FocusLog {
  /** 唯一标识 */
  id: string;
  /** 开始时间（ISO 8601 格式） */
  startTime: string;
  /** 结束时间（ISO 8601 格式） */
  endTime: string;
  /** 专注时长（秒） */
  duration: number;
  /** 是否完成 */
  completed: boolean;
}

/** 日志查询参数 */
interface LogQueryParams {
  /** 开始日期 */
  startDate?: string;
  /** 结束日期 */
  endDate?: string;
  /** 分页 - 页码 */
  page?: number;
  /** 分页 - 每页数量 */
  pageSize?: number;
}

/** 日志查询结果 */
interface LogQueryResult {
  /** 日志列表 */
  logs: FocusLog[];
  /** 总数 */
  total: number;
}

/** 统计数据 */
interface Statistics {
  /** 今日专注时长（秒） */
  todayFocusTime: number;
  /** 今日完成轮次 */
  todayCompletedRounds: number;
  /** 本周专注时长（秒） */
  weekFocusTime: number;
  /** 本周完成轮次 */
  weekCompletedRounds: number;
}
```

### 自定义 Hooks

| Hook | 职责 |
|------|------|
| `useTimer` | 管理计时器状态，提供控制方法 |
| `useSettings` | 管理设置状态，提供读取和保存方法 |
| `useLogs` | 管理日志数据，提供查询和统计方法 |
| `useTauriEvent` | 封装 Tauri 事件监听 |

### 页面路由设计

采用简单的条件渲染或轻量路由方案：

| 路径 | 页面 | 说明 |
|------|------|------|
| `/` | TimerPage | 计时器主页面 |
| `/settings` | SettingsPage | 设置页面 |
| `/history` | HistoryPage | 历史记录页面 |

---

## 后端架构设计

### Rust 模块结构

```
src-tauri/src/
├── main.rs              # 应用入口
├── lib.rs               # 库入口，注册命令和插件
├── commands/            # Tauri 命令模块
│   ├── mod.rs           # 模块导出
│   ├── timer.rs         # 计时器相关命令
│   ├── settings.rs      # 设置相关命令
│   └── logs.rs          # 日志相关命令
├── timer/               # 计时器核心逻辑
│   ├── mod.rs           # 模块导出
│   ├── state.rs         # 计时器状态管理
│   └── manager.rs       # 计时器管理器
├── models/              # 数据模型
│   ├── mod.rs           # 模块导出
│   ├── settings.rs      # 设置模型
│   ├── log.rs           # 日志模型
│   └── timer.rs         # 计时器状态模型
├── storage/             # 数据持久化
│   ├── mod.rs           # 模块导出
│   ├── settings.rs      # 设置存储
│   └── logs.rs          # 日志存储
├── notification/        # 系统通知
│   ├── mod.rs           # 模块导出
│   └── notifier.rs      # 通知发送器
└── error.rs             # 错误类型定义
```

### 模块职责说明

| 模块 | 职责 |
|------|------|
| `commands` | 定义所有 Tauri 命令，作为前后端通信的入口 |
| `timer` | 计时器核心逻辑，包括状态管理和计时控制 |
| `models` | 数据结构定义，用于序列化/反序列化 |
| `storage` | 数据持久化，负责读写本地文件 |
| `notification` | 系统通知功能封装 |
| `error` | 统一错误类型定义 |

### 核心模块设计

#### 计时器状态机

```mermaid
stateDiagram-v2
    [*] --> Idle: 初始化
    Idle --> Running: START
    Running --> Paused: PAUSE
    Paused --> Running: RESUME
    Running --> Idle: RESET
    Paused --> Idle: RESET
    Running --> PhaseComplete: 时间到
    PhaseComplete --> Running: 自动开始下一阶段
    PhaseComplete --> Idle: 所有轮次完成
```

#### 计时器管理器

```rust
// 计时器管理器伪代码结构
pub struct TimerManager {
    state: Arc<Mutex<TimerState>>,
    settings: Arc<Mutex<Settings>>,
    app_handle: AppHandle,
}

impl TimerManager {
    pub fn new(app_handle: AppHandle) -> Self;
    pub fn start(&self) -> Result<(), Error>;
    pub fn pause(&self) -> Result<(), Error>;
    pub fn reset(&self) -> Result<(), Error>;
    pub fn skip(&self) -> Result<(), Error>;
    pub fn get_state(&self) -> TimerState;
    fn tick(&self);  // 内部计时方法
    fn on_phase_complete(&self);  // 阶段完成处理
    fn emit_state_update(&self);  // 发送状态更新事件
}
```

---

## 前后端通信设计

### Tauri Commands（invoke 调用）

| 命令名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| `timer_start` | 无 | `Result<TimerState, Error>` | 开始计时 |
| `timer_pause` | 无 | `Result<TimerState, Error>` | 暂停计时 |
| `timer_reset` | 无 | `Result<TimerState, Error>` | 重置计时器 |
| `timer_skip` | 无 | `Result<TimerState, Error>` | 跳过当前阶段 |
| `timer_get_state` | 无 | `Result<TimerState, Error>` | 获取当前状态 |
| `settings_get` | 无 | `Result<Settings, Error>` | 获取设置 |
| `settings_save` | `Settings` | `Result<(), Error>` | 保存设置 |
| `logs_query` | `LogQueryParams` | `Result<LogQueryResult, Error>` | 查询日志 |
| `logs_get_statistics` | 无 | `Result<Statistics, Error>` | 获取统计数据 |

### Tauri Events（事件通信）

| 事件名 | 数据 | 方向 | 说明 |
|--------|------|------|------|
| `timer:state-update` | `TimerState` | 后端 → 前端 | 计时器状态更新 |
| `timer:phase-complete` | `{ phase: TimerPhase, round: number }` | 后端 → 前端 | 阶段完成通知 |
| `timer:session-complete` | `{ totalFocusTime: number }` | 后端 → 前端 | 整个会话完成 |

### 通信流程图

```mermaid
sequenceDiagram
    participant UI as 前端 UI
    participant Hook as useTimer Hook
    participant Tauri as Tauri API
    participant Cmd as Rust Commands
    participant TM as TimerManager
    participant Notif as Notifier
    
    UI->>Hook: 点击开始按钮
    Hook->>Tauri: invoke timer_start
    Tauri->>Cmd: timer_start
    Cmd->>TM: start
    TM-->>Cmd: TimerState
    Cmd-->>Tauri: Result
    Tauri-->>Hook: TimerState
    Hook-->>UI: 更新显示
    
    loop 每秒
        TM->>TM: tick
        TM->>Tauri: emit timer:state-update
        Tauri->>Hook: 事件监听
        Hook-->>UI: 更新显示
    end
    
    TM->>TM: 时间到
    TM->>Notif: 发送通知
    Notif->>OS: 系统通知
    TM->>Tauri: emit timer:phase-complete
    Tauri->>Hook: 事件监听
    Hook-->>UI: 显示阶段完成
```

---

## 数据模型设计

### Rust 数据结构

```rust
// ============ 计时器相关 ============

use serde::{Deserialize, Serialize};

/// 计时器阶段
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum TimerPhase {
    Focus,
    ShortBreak,
    LongBreak,
}

/// 计时器状态
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum TimerStatus {
    Idle,
    Running,
    Paused,
}

/// 计时器状态
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimerState {
    pub phase: TimerPhase,
    pub status: TimerStatus,
    pub remaining_seconds: u32,
    pub total_seconds: u32,
    pub current_round: u32,
    pub total_rounds: u32,
}

// ============ 设置相关 ============

/// 应用设置
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Settings {
    /// 专注时间（分钟）
    pub focus_duration: u32,
    /// 短休息时间（分钟）
    pub short_break_duration: u32,
    /// 长休息时间（分钟）
    pub long_break_duration: u32,
    /// 长休息前的轮次数
    pub rounds_before_long_break: u32,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            focus_duration: 25,
            short_break_duration: 5,
            long_break_duration: 15,
            rounds_before_long_break: 4,
        }
    }
}

// ============ 日志相关 ============

/// 专注日志条目
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FocusLog {
    pub id: String,
    pub start_time: String,  // ISO 8601 格式
    pub end_time: String,    // ISO 8601 格式
    pub duration: u32,       // 秒
    pub completed: bool,
}

/// 日志查询参数
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LogQueryParams {
    pub start_date: Option<String>,
    pub end_date: Option<String>,
    pub page: Option<u32>,
    pub page_size: Option<u32>,
}

/// 日志查询结果
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LogQueryResult {
    pub logs: Vec<FocusLog>,
    pub total: u32,
}

/// 统计数据
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Statistics {
    pub today_focus_time: u32,
    pub today_completed_rounds: u32,
    pub week_focus_time: u32,
    pub week_completed_rounds: u32,
}
```

### 数据持久化方案

采用 **JSON 文件存储**，存储位置使用 Tauri 的应用数据目录：

```
{app_data_dir}/
├── settings.json    # 用户设置
└── logs/
    └── {year}-{month}.json  # 按月份分割的日志文件
```

#### 设置文件结构 (settings.json)

```json
{
  "focusDuration": 25,
  "shortBreakDuration": 5,
  "longBreakDuration": 15,
  "roundsBeforeLongBreak": 4
}
```

#### 日志文件结构 (logs/2024-01.json)

```json
{
  "logs": [
    {
      "id": "uuid-v4-string",
      "startTime": "2024-01-15T09:00:00Z",
      "endTime": "2024-01-15T09:25:00Z",
      "duration": 1500,
      "completed": true
    }
  ]
}
```

### 存储模块设计

```mermaid
classDiagram
    class StorageManager {
        -app_handle: AppHandle
        +new(app_handle: AppHandle) StorageManager
        +get_data_dir() PathBuf
    }
    
    class SettingsStorage {
        -storage: StorageManager
        +load() Result~Settings~
        +save(settings: Settings) Result~()~
    }
    
    class LogsStorage {
        -storage: StorageManager
        +add_log(log: FocusLog) Result~()~
        +query(params: LogQueryParams) Result~LogQueryResult~
        +get_statistics() Result~Statistics~
        -get_log_file_path(year: u32, month: u32) PathBuf
    }
    
    StorageManager <|-- SettingsStorage
    StorageManager <|-- LogsStorage
```

---

## 文件结构设计

### 完整项目结构

```
worktime/
├── .gitignore
├── .vscode/
├── index.html
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
├── vite.config.ts
├── README.md
├── ARCHITECTURE.md
│
├── public/
│   ├── tauri.svg
│   └── vite.svg
│
├── src/                          # 前端源码
│   ├── main.tsx                  # 应用入口
│   ├── App.tsx                   # 根组件
│   ├── App.css                   # 全局样式
│   │
│   ├── components/               # 通用组件
│   │   ├── Layout/
│   │   │   ├── index.tsx
│   │   │   ├── Header.tsx
│   │   │   ├── Navigation.tsx
│   │   │   └── Layout.css
│   │   └── common/
│   │       ├── Button.tsx
│   │       ├── Input.tsx
│   │       └── Card.tsx
│   │
│   ├── pages/                    # 页面组件
│   │   ├── Timer/
│   │   │   ├── index.tsx
│   │   │   ├── TimerDisplay.tsx
│   │   │   ├── TimerControls.tsx
│   │   │   ├── SessionInfo.tsx
│   │   │   ├── CircularProgress.tsx
│   │   │   └── Timer.css
│   │   ├── Settings/
│   │   │   ├── index.tsx
│   │   │   ├── TimerSettings.tsx
│   │   │   └── Settings.css
│   │   └── History/
│   │       ├── index.tsx
│   │       ├── LogList.tsx
│   │       ├── LogItem.tsx
│   │       ├── Statistics.tsx
│   │       ├── DateFilter.tsx
│   │       └── History.css
│   │
│   ├── hooks/                    # 自定义 Hooks
│   │   ├── useTimer.ts
│   │   ├── useSettings.ts
│   │   ├── useLogs.ts
│   │   └── useTauriEvent.ts
│   │
│   ├── contexts/                 # React Context
│   │   ├── TimerContext.tsx
│   │   └── SettingsContext.tsx
│   │
│   ├── services/                 # Tauri API 调用封装
│   │   ├── timer.ts
│   │   ├── settings.ts
│   │   └── logs.ts
│   │
│   ├── types/                    # TypeScript 类型定义
│   │   ├── timer.ts
│   │   ├── settings.ts
│   │   └── logs.ts
│   │
│   ├── utils/                    # 工具函数
│   │   ├── time.ts               # 时间格式化
│   │   └── constants.ts          # 常量定义
│   │
│   └── assets/                   # 静态资源
│       └── react.svg
│
└── src-tauri/                    # 后端源码
    ├── .gitignore
    ├── build.rs
    ├── Cargo.toml
    ├── Cargo.lock
    ├── tauri.conf.json
    │
    ├── capabilities/
    │   └── default.json
    │
    ├── icons/                    # 应用图标
    │   └── ...
    │
    └── src/
        ├── main.rs               # 应用入口
        ├── lib.rs                # 库入口
        ├── error.rs              # 错误类型
        │
        ├── commands/             # Tauri 命令
        │   ├── mod.rs
        │   ├── timer.rs
        │   ├── settings.rs
        │   └── logs.rs
        │
        ├── timer/                # 计时器模块
        │   ├── mod.rs
        │   ├── state.rs
        │   └── manager.rs
        │
        ├── models/               # 数据模型
        │   ├── mod.rs
        │   ├── timer.rs
        │   ├── settings.rs
        │   └── log.rs
        │
        ├── storage/              # 数据存储
        │   ├── mod.rs
        │   ├── settings.rs
        │   └── logs.rs
        │
        └── notification/         # 系统通知
            ├── mod.rs
            └── notifier.rs
```

### 需要添加的依赖

#### 前端依赖 (package.json)

```json
{
  "dependencies": {
    "react": "^19.1.0",
    "react-dom": "^19.1.0",
    "@tauri-apps/api": "^2",
    "@tauri-apps/plugin-opener": "^2",
    "@tauri-apps/plugin-notification": "^2"
  },
  "devDependencies": {
    "@types/react": "^19.1.8",
    "@types/react-dom": "^19.1.6",
    "@vitejs/plugin-react": "^4.6.0",
    "typescript": "~5.8.3",
    "vite": "^7.0.4",
    "@tauri-apps/cli": "^2"
  }
}
```

#### 后端依赖 (Cargo.toml)

```toml
[dependencies]
tauri = { version = "2", features = [] }
tauri-plugin-opener = "2"
tauri-plugin-notification = "2"
serde = { version = "1", features = ["derive"] }
serde_json = "1"
chrono = { version = "0.4", features = ["serde"] }
uuid = { version = "1", features = ["v4", "serde"] }
tokio = { version = "1", features = ["sync", "time"] }
thiserror = "1"
```

---

## 附录：实现注意事项

### 计时器实现要点

1. **后端计时器**：使用 Rust 的 `tokio` 异步运行时实现精确计时
2. **状态同步**：通过 Tauri 事件机制实时同步计时器状态到前端
3. **持久化时机**：
   - 设置变更时立即保存
   - 专注阶段完成时记录日志
   - 应用关闭时保存当前状态（可选）

### 通知实现要点

1. 使用 `tauri-plugin-notification` 插件
2. 需要在 `tauri.conf.json` 中配置通知权限
3. 不同阶段使用不同的通知标题和内容

### 前端状态管理要点

1. 使用 `useReducer` 管理复杂的计时器状态
2. 通过 `useTauriEvent` Hook 监听后端事件
3. 初始化时从后端加载设置和计时器状态

### 错误处理

1. 后端使用 `thiserror` 定义统一的错误类型
2. 前端使用 try-catch 捕获 invoke 调用错误
3. 提供用户友好的错误提示

---

## 版本历史

| 版本 | 日期 | 说明 |
|------|------|------|
| 1.0 | 2024-12-18 | 初始架构设计 |