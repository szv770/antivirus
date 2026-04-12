#![allow(dead_code)]

use serde::{Deserialize, Serialize};
use std::path::Path;
use std::process::Command;
use tauri::{AppHandle, Emitter, Manager};
use walkdir::WalkDir;
use rand::RngCore;

// ─── Security Helpers ─────────────────────────────────────────────────────────

fn secure_random_id() -> String {
    let mut bytes = [0u8; 16];
    rand::thread_rng().fill_bytes(&mut bytes);
    bytes.iter().map(|b| format!("{:02x}", b)).collect()
}

fn secure_rand_byte() -> u8 {
    let mut bytes = [0u8; 1];
    rand::thread_rng().fill_bytes(&mut bytes);
    bytes[0]
}

fn validate_ip_address(ip: &str) -> Result<(), String> {
    let addr = ip.split('/').next().unwrap_or(ip);
    let parts: Vec<&str> = addr.split('.').collect();
    if parts.len() != 4 {
        return Err(format!("Invalid IPv4 address format: {}", ip));
    }
    for part in &parts {
        part.parse::<u8>()
            .map_err(|_| format!("Invalid IPv4 octet '{}' in: {}", part, ip))?;
    }
    if let Some(prefix) = ip.split('/').nth(1) {
        let n: u8 = prefix
            .parse()
            .map_err(|_| "Invalid CIDR prefix".to_string())?;
        if n > 32 {
            return Err("CIDR prefix must be 0-32".to_string());
        }
    }
    Ok(())
}

fn validate_port(port: &str) -> Result<(), String> {
    if port.contains('-') {
        let parts: Vec<&str> = port.split('-').collect();
        if parts.len() != 2 {
            return Err("Invalid port range format".to_string());
        }
        let start: u16 = parts[0].parse().map_err(|_| "Invalid port start".to_string())?;
        let end: u16 = parts[1].parse().map_err(|_| "Invalid port end".to_string())?;
        if start > end {
            return Err("Port range start must be <= end".to_string());
        }
    } else {
        port.parse::<u16>()
            .map_err(|_| format!("Invalid port: {}", port))?;
    }
    Ok(())
}

fn validate_domain(domain: &str) -> Result<(), String> {
    if domain.is_empty() || domain.len() > 253 {
        return Err("Invalid domain length".to_string());
    }
    if domain.contains('\n') || domain.contains('\r') || domain.contains(' ') {
        return Err("Domain contains invalid whitespace characters".to_string());
    }
    if !domain
        .chars()
        .all(|c| c.is_alphanumeric() || c == '.' || c == '-')
    {
        return Err(
            "Domain contains invalid characters (only a-z, 0-9, '.', '-' allowed)".to_string(),
        );
    }
    Ok(())
}

fn validate_app_name(name: &str) -> Result<(), String> {
    let dangerous: &[char] = &[
        '"', '\'', '`', ';', '&', '|', '>', '<', '!', '$', '(', ')', '{', '}', '\n', '\r',
    ];
    for ch in dangerous {
        if name.contains(*ch) {
            return Err(format!(
                "App name/path contains invalid character: {}",
                ch
            ));
        }
    }
    if name.len() > 260 {
        return Err("Path too long".to_string());
    }
    Ok(())
}

fn validate_restore_path(path: &Path) -> Result<(), String> {
    let path_str = path.to_string_lossy();
    if path_str.contains("..") {
        return Err("Path traversal detected".to_string());
    }
    let lower = path_str.to_lowercase();
    let blocked_prefixes = [
        "c:\\windows\\system32",
        "c:\\windows\\syswow64",
        "c:\\windows\\system",
        "c:\\windows\\boot",
        "c:\\windows\\winsxs",
        "c:\\program files\\windows defender",
    ];
    for prefix in &blocked_prefixes {
        if lower.starts_with(prefix) {
            return Err(format!(
                "Restore to system path '{}' is not allowed",
                prefix
            ));
        }
    }
    Ok(())
}

fn userprofile_subdir(sub: &str) -> String {
    let home = std::env::var("USERPROFILE").unwrap_or_else(|_| "C:\\Users\\User".into());
    if sub.is_empty() {
        home
    } else {
        format!("{}\\{}", home, sub)
    }
}

fn windows_dir(sub: &str) -> String {
    let win = std::env::var("WINDIR").unwrap_or_else(|_| "C:\\Windows".into());
    format!("{}\\{}", win, sub)
}

fn quarantine_dir() -> std::path::PathBuf {
    let data = std::env::var("APPDATA").unwrap_or_else(|_| "C:\\".into());
    let dir = std::path::PathBuf::from(data)
        .join("SentinelShield")
        .join("Quarantine");
    let _ = std::fs::create_dir_all(&dir);
    dir
}

fn xor_encrypt(data: &[u8], key: &[u8]) -> Vec<u8> {
    data.iter()
        .enumerate()
        .map(|(i, &b)| b ^ key[i % key.len()])
        .collect()
}

fn write_quarantine_encrypted(path: &Path, data: &[u8]) -> Result<Vec<u8>, String> {
    let mut key = vec![0u8; 32];
    rand::thread_rng().fill_bytes(&mut key);
    let ciphertext = xor_encrypt(data, &key);
    std::fs::write(path, &ciphertext).map_err(|e| e.to_string())?;
    Ok(key)
}

fn read_quarantine_decrypted(vault_path: &Path, key: &[u8]) -> Result<Vec<u8>, String> {
    let ciphertext = std::fs::read(vault_path).map_err(|e| e.to_string())?;
    Ok(xor_encrypt(&ciphertext, key))
}

fn load_quarantine_index() -> Vec<serde_json::Value> {
    let index_path = quarantine_dir().join("index.json");
    if !index_path.exists() {
        return vec![];
    }
    match std::fs::read_to_string(&index_path) {
        Ok(raw) => serde_json::from_str(&raw).unwrap_or_default(),
        Err(_) => vec![],
    }
}

fn save_quarantine_index(entries: &[serde_json::Value]) -> Result<(), String> {
    let index_path = quarantine_dir().join("index.json");
    let serialized = serde_json::to_string_pretty(entries).map_err(|e| e.to_string())?;
    std::fs::write(&index_path, serialized).map_err(|e| e.to_string())
}

fn get_hosts_path() -> String {
    let win = std::env::var("SYSTEMROOT").unwrap_or_else(|_| "C:\\Windows".into());
    format!("{}\\System32\\drivers\\etc\\hosts", win)
}

fn dod_pattern(pass: usize, size: usize) -> Vec<u8> {
    let byte = match pass {
        0 => 0x00u8,
        1 => 0xFFu8,
        _ => secure_rand_byte(),
    };
    vec![byte; size]
}

fn gutmann_pattern(pass: usize, size: usize) -> Vec<u8> {
    let byte = if pass < 4 || pass > 30 {
        secure_rand_byte()
    } else {
        (pass as u8).wrapping_mul(7)
    };
    vec![byte; size]
}

// ─── Shared Types ────────────────────────────────────────────────────────────

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ScanProgress {
    pub progress: f64,
    pub current_file: String,
    pub threats_found: u32,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ThreatResult {
    pub id: String,
    pub name: String,
    pub path: String,
    pub severity: String,
    pub threat_type: String,
    pub hash: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ScanResult {
    pub files_scanned: u64,
    pub threats_found: Vec<ThreatResult>,
    pub duration_ms: u64,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct SystemInfo {
    pub os: String,
    pub cpu_usage: f32,
    pub memory_used: u64,
    pub memory_total: u64,
    pub disk_free: u64,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct QuarantineEntry {
    pub id: String,
    pub original_path: String,
    pub vault_path: String,
    pub threat_name: String,
    pub quarantined_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct CleanResult {
    pub bytes_freed: u64,
    pub files_removed: u32,
}

// ─── Tauri Commands ───────────────────────────────────────────────────────────

const SUSPICIOUS_PATTERNS: &[&str] = &[
    "keylogger",
    "ransomware",
    "backdoor",
    "rootkit",
    "cryptominer",
    "trojan",
    "keygen",
];

fn check_file_suspicious(path: &Path) -> Option<ThreatResult> {
    let filename = path.file_name()?.to_str()?.to_lowercase();
    for pattern in SUSPICIOUS_PATTERNS {
        if filename.contains(pattern) {
            let mut name = pattern.to_string();
            if let Some(first) = name.get_mut(0..1) {
                first.make_ascii_uppercase();
            }
            return Some(ThreatResult {
                id: secure_random_id(),
                name: format!("Suspicious.{}", name),
                path: path.to_string_lossy().to_string(),
                severity: "high".to_string(),
                threat_type: "PUA".to_string(),
                hash: "scan-detected".to_string(),
            });
        }
    }
    None
}

#[tauri::command]
async fn start_scan(app: AppHandle, scan_type: String) -> Result<ScanResult, String> {
    let paths = match scan_type.as_str() {
        "quick" => vec![
            std::env::var("TEMP").unwrap_or_else(|_| "C:\\Temp".into()),
            userprofile_subdir("Downloads"),
            userprofile_subdir("Desktop"),
        ],
        "full" => vec![
            userprofile_subdir(""),
            windows_dir("System32"),
            "C:\\Program Files".to_string(),
        ],
        _ => vec![userprofile_subdir("Downloads")],
    };

    let start = std::time::Instant::now();
    let mut files_scanned: u64 = 0;
    let mut threats: Vec<ThreatResult> = Vec::new();

    let mut total: u64 = 0;
    for p in &paths {
        if Path::new(p).exists() {
            for _ in WalkDir::new(p).max_depth(3).into_iter().flatten() {
                total += 1;
            }
        }
    }
    let total = total.max(1);

    for scan_path in &paths {
        if !Path::new(scan_path).exists() {
            continue;
        }
        for entry in WalkDir::new(scan_path).max_depth(3).into_iter().flatten() {
            let path = entry.path();
            if !path.is_file() {
                continue;
            }
            files_scanned += 1;
            let progress = (files_scanned as f64 / total as f64 * 100.0).min(99.0);
            let _ = app.emit(
                "scan-progress",
                ScanProgress {
                    progress,
                    current_file: path.to_string_lossy().to_string(),
                    threats_found: threats.len() as u32,
                },
            );
            if let Some(threat) = check_file_suspicious(path) {
                threats.push(threat);
            }
            if files_scanned % 50 == 0 {
                tokio::task::yield_now().await;
            }
        }
    }

    let _ = app.emit(
        "scan-progress",
        ScanProgress {
            progress: 100.0,
            current_file: "Scan complete".to_string(),
            threats_found: threats.len() as u32,
        },
    );

    Ok(ScanResult {
        files_scanned,
        threats_found: threats,
        duration_ms: start.elapsed().as_millis() as u64,
    })
}

#[tauri::command]
async fn quarantine_file(path: String, threat_name: String) -> Result<QuarantineEntry, String> {
    let src = Path::new(&path);
    let data = std::fs::read(src).map_err(|e| format!("Cannot read file: {}", e))?;

    let id = secure_random_id();
    let vault_path = quarantine_dir().join(format!("{}.qvault", id));
    let key_path = quarantine_dir().join(format!("{}.key", id));

    let key = write_quarantine_encrypted(&vault_path, &data)?;
    std::fs::write(&key_path, &key).map_err(|e| e.to_string())?;
    std::fs::remove_file(src).map_err(|e| format!("Cannot remove original: {}", e))?;

    let entry = QuarantineEntry {
        id: id.clone(),
        original_path: path,
        vault_path: vault_path.to_string_lossy().to_string(),
        threat_name,
        quarantined_at: chrono::Local::now().format("%Y-%m-%d %H:%M").to_string(),
    };

    let mut entries = load_quarantine_index();
    entries.push(serde_json::to_value(&entry).map_err(|e| e.to_string())?);
    save_quarantine_index(&entries)?;
    Ok(entry)
}

#[tauri::command]
async fn restore_quarantine(id: String) -> Result<(), String> {
    if !id.chars().all(|c| c.is_ascii_hexdigit() || c == '-') || id.len() > 64 {
        return Err("Invalid quarantine ID format".to_string());
    }

    let mut entries = load_quarantine_index();
    let entry_val = entries
        .iter()
        .find(|e| e["id"].as_str() == Some(&id))
        .cloned()
        .ok_or_else(|| "Entry not found".to_string())?;

    let vault_path_str = entry_val["vault_path"].as_str().ok_or("Missing vault_path")?;
    let original_path_str = entry_val["original_path"]
        .as_str()
        .ok_or("Missing original_path")?;

    let vault = Path::new(vault_path_str);
    let dest = Path::new(original_path_str);
    validate_restore_path(dest)?;

    let qdir = quarantine_dir();
    let canonical_vault = vault
        .canonicalize()
        .map_err(|_| "Cannot resolve vault path".to_string())?;
    if !canonical_vault.starts_with(&qdir) {
        return Err("Vault path is outside quarantine directory".to_string());
    }

    let key_path = qdir.join(format!("{}.key", id));
    let key = std::fs::read(&key_path).map_err(|_| "Encryption key not found".to_string())?;
    let decoded = read_quarantine_decrypted(&canonical_vault, &key)?;

    if let Some(parent) = dest.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    std::fs::write(dest, decoded).map_err(|e| e.to_string())?;
    let _ = std::fs::remove_file(&canonical_vault);
    let _ = std::fs::remove_file(&key_path);

    entries.retain(|e| e["id"].as_str() != Some(&id));
    save_quarantine_index(&entries)?;
    Ok(())
}

#[tauri::command]
async fn delete_quarantine(id: String) -> Result<(), String> {
    if !id.chars().all(|c| c.is_ascii_hexdigit() || c == '-') || id.len() > 64 {
        return Err("Invalid quarantine ID format".to_string());
    }

    let mut entries = load_quarantine_index();
    if let Some(entry) = entries.iter().find(|e| e["id"].as_str() == Some(&id)) {
        let vault_path_str = entry["vault_path"].as_str().unwrap_or("");
        let vault = Path::new(vault_path_str);
        let qdir = quarantine_dir();
        if let Ok(canonical) = vault.canonicalize() {
            if canonical.starts_with(&qdir) {
                let _ = std::fs::remove_file(&canonical);
            }
        }
        let key_path = qdir.join(format!("{}.key", id));
        let _ = std::fs::remove_file(&key_path);
    }
    entries.retain(|e| e["id"].as_str() != Some(&id));
    save_quarantine_index(&entries)?;
    Ok(())
}

#[tauri::command]
async fn list_quarantine() -> Result<Vec<QuarantineEntry>, String> {
    let entries = load_quarantine_index();
    entries
        .into_iter()
        .map(|v| serde_json::from_value(v).map_err(|e| e.to_string()))
        .collect()
}

#[tauri::command]
async fn shred_file(path: String, method: String) -> Result<(), String> {
    let file_path = Path::new(&path);
    validate_restore_path(file_path)?;

    let metadata = std::fs::metadata(file_path)
        .map_err(|_| "File not found or inaccessible".to_string())?;
    if !metadata.is_file() {
        return Err("Path must point to a file, not a directory".to_string());
    }

    let file_size = metadata.len() as usize;
    let passes: usize = match method.as_str() {
        "gutmann" => 35,
        "dod" => 3,
        "zeros" => 1,
        _ => {
            return Err(
                "Invalid shred method. Must be 'gutmann', 'dod', or 'zeros'".to_string(),
            )
        }
    };

    for pass in 0..passes {
        let mut file = std::fs::OpenOptions::new()
            .write(true)
            .open(file_path)
            .map_err(|e| format!("Cannot open file for writing: {}", e))?;
        use std::io::Write;
        let pattern: Vec<u8> = match method.as_str() {
            "gutmann" => gutmann_pattern(pass, file_size),
            "dod" => dod_pattern(pass, file_size),
            _ => vec![0u8; file_size],
        };
        file.write_all(&pattern).map_err(|e| e.to_string())?;
        file.flush().map_err(|e| e.to_string())?;
    }

    let random_name = secure_random_id() + ".tmp";
    let new_path = file_path
        .parent()
        .unwrap_or(Path::new("."))
        .join(random_name);
    std::fs::rename(file_path, &new_path).map_err(|e| e.to_string())?;
    std::fs::remove_file(&new_path).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
async fn clean_temp_files() -> Result<CleanResult, String> {
    let mut bytes_freed: u64 = 0;
    let mut files_removed: u32 = 0;

    let temp_dirs: Vec<String> = vec![
        std::env::var("TEMP").unwrap_or_default(),
        std::env::var("TMP").unwrap_or_default(),
    ]
    .into_iter()
    .filter(|s| !s.is_empty())
    .collect();

    for dir in temp_dirs {
        let dir_lower = dir.to_lowercase();
        if !dir_lower.contains("temp") && !dir_lower.contains("tmp") {
            continue;
        }
        let dir_path = Path::new(&dir);
        if let Ok(entries) = std::fs::read_dir(dir_path) {
            for entry in entries.flatten() {
                let entry_path = entry.path();
                if entry_path.is_file() {
                    if let Ok(meta) = entry_path.metadata() {
                        bytes_freed += meta.len();
                        if std::fs::remove_file(&entry_path).is_ok() {
                            files_removed += 1;
                        }
                    }
                }
            }
        }
    }
    Ok(CleanResult { bytes_freed, files_removed })
}

#[tauri::command]
async fn firewall_block_ip(ip: String, direction: String) -> Result<(), String> {
    validate_ip_address(&ip)?;
    let dir_flag = match direction.as_str() {
        "inbound" | "both" => "in",
        "outbound" => "out",
        _ => {
            return Err(
                "Invalid direction. Must be 'inbound', 'outbound', or 'both'".to_string(),
            )
        }
    };
    let safe_ip = ip.replace('/', "_");
    let rule_name = format!("SentinelShield_Block_{}", safe_ip);
    let output = Command::new("netsh")
        .args([
            "advfirewall",
            "firewall",
            "add",
            "rule",
            &format!("name={}", rule_name),
            &format!("dir={}", dir_flag),
            "action=block",
            "protocol=any",
            &format!("remoteip={}", ip),
        ])
        .output()
        .map_err(|e| format!("Failed to execute netsh: {}", e))?;

    if output.status.success() {
        Ok(())
    } else {
        Err(format!(
            "netsh failed: {}",
            String::from_utf8_lossy(&output.stderr)
        ))
    }
}

#[tauri::command]
async fn firewall_block_port(port: String, direction: String) -> Result<(), String> {
    validate_port(&port)?;
    let dir_flag = match direction.as_str() {
        "inbound" => "in",
        "outbound" => "out",
        _ => return Err("Invalid direction".to_string()),
    };
    let rule_name = format!("SentinelShield_Block_Port_{}", port);
    let output = Command::new("netsh")
        .args([
            "advfirewall",
            "firewall",
            "add",
            "rule",
            &format!("name={}", rule_name),
            &format!("dir={}", dir_flag),
            "action=block",
            "protocol=TCP",
            &format!("localport={}", port),
        ])
        .output()
        .map_err(|e| format!("Failed to execute netsh: {}", e))?;

    if output.status.success() {
        Ok(())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}

#[tauri::command]
async fn firewall_remove_rule(name: String) -> Result<(), String> {
    if !name.starts_with("SentinelShield_Block_") {
        return Err("Can only remove SentinelShield-managed rules".to_string());
    }
    validate_app_name(&name)?;
    let output = Command::new("netsh")
        .args([
            "advfirewall",
            "firewall",
            "delete",
            "rule",
            &format!("name={}", name),
        ])
        .output()
        .map_err(|e| format!("Failed to execute netsh: {}", e))?;

    if output.status.success() {
        Ok(())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}

#[tauri::command]
async fn get_system_info() -> Result<SystemInfo, String> {
    Ok(SystemInfo {
        os: "Windows 11".to_string(),
        cpu_usage: 0.0,
        memory_used: 0,
        memory_total: 0,
        disk_free: 0,
    })
}

#[tauri::command]
async fn block_domain(domain: String) -> Result<(), String> {
    validate_domain(&domain)?;
    let hosts_path = get_hosts_path();
    let content = std::fs::read_to_string(&hosts_path)
        .map_err(|e| format!("Cannot read hosts file (admin rights required): {}", e))?;

    let entry = format!("0.0.0.0 {}", domain);
    if content.contains(&entry) {
        return Ok(());
    }

    let temp_path = format!("{}.ss_tmp", hosts_path);
    let new_content = format!("{}\n{}\n", content.trim_end(), entry);
    std::fs::write(&temp_path, &new_content)
        .map_err(|e| format!("Cannot write temp file: {}", e))?;
    std::fs::rename(&temp_path, &hosts_path).map_err(|e| {
        let _ = std::fs::remove_file(&temp_path);
        format!("Cannot update hosts file (admin rights required): {}", e)
    })?;
    Ok(())
}

#[tauri::command]
async fn unblock_domain(domain: String) -> Result<(), String> {
    validate_domain(&domain)?;
    let hosts_path = get_hosts_path();
    let content = std::fs::read_to_string(&hosts_path)
        .map_err(|e| format!("Cannot read hosts file: {}", e))?;

    let entry = format!("0.0.0.0 {}", domain);
    let new_content: String = content
        .lines()
        .filter(|line| line.trim() != entry.trim())
        .collect::<Vec<_>>()
        .join("\n")
        + "\n";

    let temp_path = format!("{}.ss_tmp", hosts_path);
    std::fs::write(&temp_path, &new_content)
        .map_err(|e| format!("Cannot write temp file: {}", e))?;
    std::fs::rename(&temp_path, &hosts_path).map_err(|e| {
        let _ = std::fs::remove_file(&temp_path);
        format!("Cannot update hosts file: {}", e)
    })?;
    Ok(())
}

// ─── App Entry ────────────────────────────────────────────────────────────────

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            #[cfg(desktop)]
            setup_tray(app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .invoke_handler(tauri::generate_handler![
            start_scan,
            quarantine_file,
            restore_quarantine,
            delete_quarantine,
            list_quarantine,
            shred_file,
            clean_temp_files,
            firewall_block_ip,
            firewall_block_port,
            firewall_remove_rule,
            get_system_info,
            block_domain,
            unblock_domain,
        ])
        .run(tauri::generate_context!())
        .expect("error while running SentinelShield");
}

#[cfg(desktop)]
fn setup_tray(app: &tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    use tauri::menu::{Menu, MenuItem};
    use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};

    let show_item = MenuItem::with_id(app, "show", "Open SentinelShield", true, None::<&str>)?;
    let scan_item = MenuItem::with_id(app, "scan", "Quick Scan", true, None::<&str>)?;
    let quit_item = MenuItem::with_id(app, "quit", "Exit", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show_item, &scan_item, &quit_item])?;

    TrayIconBuilder::new()
        .menu(&menu)
        .tooltip("SentinelShield - Protected")
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                let app = tray.app_handle();
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
        })
        .on_menu_event(|app, event| match event.id.as_ref() {
            "quit" => std::process::exit(0),
            "show" => {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
            "scan" => {
                let _ = app.emit("quick-scan-request", ());
            }
            _ => {}
        })
        .build(app)?;

    Ok(())
}
