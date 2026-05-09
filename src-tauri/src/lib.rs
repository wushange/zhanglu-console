use serde::Serialize;
use sha2::{Digest, Sha256};

#[derive(Serialize)]
pub struct LicenseResult {
    pub machine_id: String,
    pub license_key: String,
}

#[tauri::command]
fn generate_license(machine_id: String) -> LicenseResult {
    let secret = "meifabao-2026!";
    let input = format!("{}{}", machine_id, secret);
    let mut hasher = Sha256::new();
    hasher.update(input.as_bytes());
    let hex = format!("{:X}", hasher.finalize());
    LicenseResult {
        license_key: hex[..12].to_string(),
        machine_id,
    }
}

#[tauri::command]
fn ping_server(host: String) -> Result<String, String> {
    let result = std::process::Command::new("ping")
        .arg("-c")
        .arg("1")
        .arg("-t")
        .arg("5")
        .arg(&host)
        .output()
        .map_err(|e| format!("ping 失败: {}", e))?;

    if result.status.success() {
        let output = String::from_utf8_lossy(&result.stdout);
        for line in output.lines() {
            if line.contains("time=") || line.contains("time<") {
                return Ok(line.trim().to_string());
            }
        }
        Ok("连通".to_string())
    } else {
        Err("ping 不通".to_string())
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![generate_license, ping_server])
        .run(tauri::generate_context!())
        .expect("error running tauri app");
}
