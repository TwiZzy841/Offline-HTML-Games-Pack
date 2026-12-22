use super::{error, Library, Outcome};
use sha2::{Digest, Sha256};
use std::{
    collections::BTreeMap,
    fs,
    io::{Read, Write},
    path::Path,
    process::Command,
    sync::atomic::{AtomicBool, Ordering},
};
use tauri::{Emitter, Manager};

const PACKS: [&str; 5] = [
    "arcade-lite-v1.0.0",
    "arcade-pack-1.0-1",
    "arcade-pack-1.0-2",
    "arcade-pack-1.0-3",
    "arcade-pack-1.0-4",
];
static RUNNING: AtomicBool = AtomicBool::new(false);
static CANCEL: AtomicBool = AtomicBool::new(false);
struct Guard;
impl Drop for Guard {
    fn drop(&mut self) {
        RUNNING.store(false, Ordering::Release)
    }
}

#[tauri::command]
pub fn pause_install() {
    CANCEL.store(true, Ordering::Release)
}
fn check() -> Outcome<()> {
    if CANCEL.load(Ordering::Acquire) {
        Err("Installation en pause".into())
    } else {
        Ok(())
    }
}

#[tauri::command]
pub async fn install(app: tauri::AppHandle) -> Outcome<()> {
    if RUNNING.swap(true, Ordering::AcqRel) {
        return Err("Installation déjà en cours".into());
    }
    CANCEL.store(false, Ordering::Release);
    tauri::async_runtime::spawn_blocking(move || {
        let _guard = Guard;
        run(app)
    })
    .await
    .map_err(error)?
}
fn run(app: tauri::AppHandle) -> Outcome<()> {
    let lib = app.state::<Library>();
    let base = app.path().app_local_data_dir().map_err(error)?;
    let folder = {
        let db = lib.db.lock().map_err(error)?;
        let dest = lib.folder(&db)?.unwrap_or_else(|| base.join("offline"));
        fs::create_dir_all(&dest).map_err(error)?;
        db.execute(
            "INSERT OR REPLACE INTO config VALUES(1,?1)",
            [dest.to_string_lossy()],
        )
        .map_err(error)?;
        dest
    };
    let manifest: BTreeMap<String, (usize, u64, String)> =
        serde_json::from_str(include_str!("../packs.json")).map_err(error)?;
    let progress = |s: String| {
        let _ = app.emit_to("main", "install-progress", s);
    };
    let cache = base.join("packs");
    fs::create_dir_all(&cache).map_err(error)?;
    for (idx, tag) in PACKS.iter().enumerate() {
        check()?;
        let missing: Vec<_> = manifest
            .iter()
            .filter(|(name, (pack, _, _))| *pack == idx && !folder.join(name).is_file())
            .collect();
        if missing.is_empty() {
            continue;
        }
        let label = format!("Pack {}/5", idx + 1);
        let archive = cache.join(format!("{tag}.zip"));
        let url = format!(
            "https://github.com/TwiZzy841/Offline-HTML-Games-Pack/archive/refs/tags/{tag}.zip"
        );
        if !archive.is_file() {
            let part = archive.with_extension("part");
            if part.is_symlink() {
                return Err("Cache invalide".into());
            }
            #[cfg(not(windows))]
            let mut curl = Command::new("curl");
            #[cfg(windows)]
            let mut curl;
            #[cfg(windows)]
            {
                use std::os::windows::process::CommandExt;
                curl = Command::new(
                    std::path::PathBuf::from(
                        std::env::var_os("SystemRoot").ok_or("Windows introuvable")?,
                    )
                    .join("System32/curl.exe"),
                );
                curl.creation_flags(0x08000000);
            }
            let mut child = curl
                .args([
                    "-q",
                    "--fail",
                    "--silent",
                    "--location",
                    "--proto",
                    "=https",
                    "--proto-redir",
                    "=https",
                    "--retry",
                    "2",
                    "--connect-timeout",
                    "30",
                    "--speed-limit",
                    "1024",
                    "--speed-time",
                    "90",
                    "--output",
                ])
                .arg(&part)
                .arg(&url)
                .spawn()
                .map_err(|e| format!("Téléchargement impossible (curl) : {e}"))?;
            loop {
                if check().is_err() {
                    let _ = child.kill();
                    let _ = child.wait();
                    let _ = fs::remove_file(&part);
                    return Err("Installation en pause".into());
                }
                if let Some(status) = child.try_wait().map_err(error)? {
                    if !status.success() {
                        let _ = fs::remove_file(&part);
                        return Err(format!("{label} · Échec du téléchargement GitHub ({status}). Vérifie la connexion et l’espace disponible."));
                    }
                    break;
                }
                progress(format!(
                    "{label} · Téléchargement GitHub · {} Mo",
                    part.metadata().map(|m| m.len() / 1000000).unwrap_or(0)
                ));
                std::thread::sleep(std::time::Duration::from_millis(500));
            }
            fs::rename(part, &archive).map_err(error)?;
        }
        let result = (|| -> Outcome<()> {
            let mut zip =
                zip::ZipArchive::new(fs::File::open(&archive).map_err(error)?).map_err(error)?;
            let root = zip
                .by_index(0)
                .map_err(error)?
                .name()
                .split('/')
                .next()
                .unwrap_or("")
                .to_string();
            for (n, (name, (_, size, hash))) in missing.iter().enumerate() {
                check()?;
                lib.contains(name)?;
                progress(format!(
                    "{label} · Installation {}/{} · {name}",
                    n + 1,
                    missing.len()
                ));
                let mut entry = zip
                    .by_name(&format!("{root}/offline/{name}"))
                    .map_err(error)?;
                if entry.size() != *size {
                    return Err(format!("Taille incorrecte pour {name}"));
                }
                save(&folder.join(name), &mut entry, *size, hash)?;
            }
            Ok(())
        })();
        if !CANCEL.load(Ordering::Acquire) {
            let _ = fs::remove_file(archive);
        }
        result?;
        let _ = app.emit_to("main", "pack-ready", idx);
    }
    Ok(())
}

fn save(dest: &Path, source: &mut impl Read, size: u64, hash: &str) -> Outcome<()> {
    let temp = dest.with_extension(format!("{}.partial", std::process::id()));
    let mut out = fs::File::create_new(&temp).map_err(error)?;
    let result = (|| -> Outcome<()> {
        let mut digest = Sha256::new();
        let mut buf = vec![0; 131072];
        let mut count = 0;
        loop {
            let n = source.read(&mut buf).map_err(error)?;
            if n == 0 {
                break;
            }
            count += n as u64;
            if count > size {
                return Err("Fichier trop volumineux".into());
            }
            digest.update(&buf[..n]);
            out.write_all(&buf[..n]).map_err(error)?;
        }
        if count != size
            || digest
                .finalize()
                .iter()
                .map(|b| format!("{b:02x}"))
                .collect::<String>()
                != hash
        {
            return Err("Échec du contrôle SHA-256".into());
        }
        out.sync_all().map_err(error)?;
        drop(out);
        if dest.exists() {
            return Err("Le fichier existe déjà".into());
        }
        fs::rename(&temp, dest).map_err(error)
    })();
    if result.is_err() {
        let _ = fs::remove_file(temp);
    }
    result
}
