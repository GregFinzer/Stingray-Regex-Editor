use serde::{Deserialize, Serialize};
use std::{
    fs, io,
    path::{Path, PathBuf},
};
use tempfile::NamedTempFile;

const DIRECTORY: &str = "StingrayRegexEditor";

fn data_root(fallback: fn() -> Option<PathBuf>) -> Option<PathBuf> {
    #[cfg(windows)]
    if let Some(path) = std::env::var_os("STINGRAY_PORTABLE_DATA").filter(|p| !p.is_empty()) {
        return Some(PathBuf::from(path));
    }
    Some(fallback()?.join(DIRECTORY))
}

pub(crate) fn webview_dir() -> Option<PathBuf> {
    Some(data_root(dirs::cache_dir)?.join("WebView"))
}

pub(crate) fn log_dir() -> Option<PathBuf> {
    Some(data_root(dirs::data_local_dir)?.join("Logs"))
}

pub(crate) fn settings_path() -> Option<PathBuf> {
    Some(data_root(dirs::config_dir)?.join("settings.json"))
}

#[derive(Debug, Default, Clone, Copy, Serialize, Deserialize, PartialEq, Eq, Hash)]
pub(crate) enum Theme {
    #[default]
    Blue,
    Dark,
    Silver,
}

impl Theme {
    pub fn name(self) -> &'static str {
        match self {
            Self::Blue => "Blue",
            Self::Dark => "Dark",
            Self::Silver => "Silver",
        }
    }
}

#[derive(Debug, Default, Serialize, Deserialize, PartialEq, Eq, Hash)]
pub(crate) struct Preferences {
    pub theme: Theme,
}

impl Preferences {
    /// # Errors
    /// Reports unreadable, malformed or infeasible saved settings.
    pub fn load(path: &Path) -> io::Result<Self> {
        let file = match fs::File::open(path) {
            Err(error) if error.kind() == io::ErrorKind::NotFound => return Ok(Self::default()),
            result => result?,
        };
        Ok(serde_json::from_reader(file)?)
    }

    /// # Errors
    /// Returns the I/O error if atomic replacement fails.
    pub fn save(&self, path: &Path) -> io::Result<()> {
        let parent = path.parent().ok_or(io::ErrorKind::InvalidInput)?;
        fs::create_dir_all(parent)?;
        let mut file = NamedTempFile::new_in(parent)?;
        serde_json::to_writer_pretty(&mut file, self)?;
        file.as_file().sync_all()?;
        file.persist(path)?;
        Ok(())
    }
}

/// Write to a sibling file so a full disk cannot truncate an existing project.
///
/// # Errors
/// Returns the underlying I/O error if writing or replacing the file fails.
pub(crate) fn write_file(path: &Path, text: &str) -> io::Result<()> {
    use std::io::Write;
    let mut temp = NamedTempFile::new_in(path.parent().ok_or(io::ErrorKind::InvalidInput)?)?;
    temp.write_all(text.as_bytes())?;
    temp.as_file().sync_all()?;
    temp.persist(path)?;
    Ok(())
}
