use thiserror::Error;

/// 统一结果类型
pub type Result<T> = std::result::Result<T, AppError>;

/// 应用统一错误类型
#[derive(Debug, Error)]
pub enum AppError {
    /// IO 读写错误
    #[error("IO error: {0}")]
    Io(#[from] std::io::Error),

    /// JSON 序列化 / 反序列化错误
    #[error("Serde JSON error: {0}")]
    SerdeJson(#[from] serde_json::Error),

    /// 时间解析错误
    #[error("Chrono parse error: {0}")]
    ChronoParse(#[from] chrono::ParseError),

    /// UUID 解析或生成错误
    #[error("UUID error: {0}")]
    Uuid(String),

    /// Tauri 运行时错误
    #[error("Tauri error: {0}")]
    Tauri(#[from] tauri::Error),

    /// 配置 / 存储相关错误
    #[error("Storage error: {0}")]
    Storage(String),

    /// 计时器运行状态错误
    #[error("Timer error: {0}")]
    Timer(String),

    /// 未找到资源
    #[error("Not found: {0}")]
    NotFound(&'static str),

    /// 非法输入
    #[error("Invalid input: {0}")]
    InvalidInput(String),

    /// 其他未分类错误
    #[error("Unknown error: {0}")]
    Other(String),
}