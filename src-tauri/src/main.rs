// Prevents additional console window on Windows in release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::path::Path;
use std::time::UNIX_EPOCH;

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

fn modified_ms(path: &Path) -> Result<u64, String> {
    let meta = std::fs::metadata(path).map_err(|e| format!("File unavailable: {}", e))?;
    let modified = meta.modified().map_err(|e| format!("Cannot read timestamp: {}", e))?;
    let duration = modified
        .duration_since(UNIX_EPOCH)
        .map_err(|e| format!("Invalid timestamp: {}", e))?;
    Ok(duration.as_millis() as u64)
}

#[tauri::command]
fn get_file_mtime(path: String) -> Result<u64, String> {
    modified_ms(Path::new(&path))
}

#[tauri::command]
fn read_linked_file(path: String) -> Result<serde_json::Value, String> {
    let p = Path::new(&path);
    let mtime = modified_ms(p)?;
    let bytes = std::fs::read(p).map_err(|e| format!("Cannot read file: {}", e))?;
    let name = p
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("statement")
        .to_string();

    Ok(serde_json::json!({
        "path": path,
        "name": name,
        "modifiedMs": mtime,
        "bytes": bytes
    }))
}

#[tauri::command]
fn pick_statement_file() -> Result<Option<String>, String> {
    #[cfg(target_os = "windows")]
    {
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        let script = r#"
Add-Type -AssemblyName System.Windows.Forms
$dlg = New-Object System.Windows.Forms.OpenFileDialog
$dlg.Title = 'Link Statement File (Auto-Updates on Save)'
$dlg.Filter = 'Statement Files (*.xlsx;*.xls;*.csv;*.tsv;*.txt)|*.xlsx;*.xls;*.csv;*.tsv;*.txt|All Files (*.*)|*.*'
if ($dlg.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) {
    [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
    Write-Output $dlg.FileName
}
"#;
        let output = std::process::Command::new("powershell")
            .args(["-NoProfile", "-STA", "-Command", script])
            .creation_flags(CREATE_NO_WINDOW)
            .output()
            .map_err(|e| format!("Failed to open file dialog: {}", e))?;

        if !output.status.success() {
            return Err("File dialog failed".to_string());
        }

        let selected = String::from_utf8_lossy(&output.stdout).trim().to_string();
        if selected.is_empty() {
            return Ok(None);
        }
        return Ok(Some(selected));
    }

    #[cfg(not(target_os = "windows"))]
    {
        Err("Native file picker is only implemented for Windows".to_string())
    }
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .invoke_handler(tauri::generate_handler![
            get_file_mtime,
            read_linked_file,
            pick_statement_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running OnePage application");
}
