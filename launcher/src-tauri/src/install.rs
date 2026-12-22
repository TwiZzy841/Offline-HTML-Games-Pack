use super::{error, Library, Outcome};
use sha2::{Digest, Sha256};
use std::{
    collections::BTreeMap,
    fs,
    io::{Read, Write},
    path::Path,
    sync::atomic::{AtomicBool, Ordering},
    time::Duration,
};
use tauri::{Emitter, Manager};

type Catalog = BTreeMap<String, (usize, u64, String)>;
static RUNNING: AtomicBool = AtomicBool::new(false);
static CANCEL: AtomicBool = AtomicBool::new(false);
// Only the main window can move a catalog entry to the front of the queue.
static NEXT: std::sync::Mutex<Option<String>> = std::sync::Mutex::new(None);

#[tauri::command]
pub fn prioritize(file: String, lib: tauri::State<'_, Library>) -> Outcome<()> {
    lib.contains(&file)?;
    let mut next = NEXT.lock().map_err(error)?;
    if !RUNNING.load(Ordering::Acquire) {
        return Err("File de téléchargement arrêtée".into());
    }
    *next = Some(file);
    Ok(())
}

struct Guard;
impl Drop for Guard {
    fn drop(&mut self) {
        if let Ok(mut next) = NEXT.lock() {
            *next = None;
        }
        RUNNING.store(false, Ordering::Release)
    }
}

#[tauri::command]
pub fn pause_install() {
    CANCEL.store(true, Ordering::Release)
}
fn check() -> Outcome<()> {
    if CANCEL.load(Ordering::Acquire) {
        Err("Téléchargements en pause".into())
    } else {
        Ok(())
    }
}

#[tauri::command]
pub async fn install(app: tauri::AppHandle, file: Option<String>) -> Outcome<()> {
    if RUNNING.swap(true, Ordering::AcqRel) {
        return Err("Téléchargement en cours".into());
    }
    CANCEL.store(false, Ordering::Release);
    tauri::async_runtime::spawn_blocking(move || {
        let _guard = Guard;
        run(app, file)
    })
    .await
    .map_err(error)?
}
fn run(app: tauri::AppHandle, file: Option<String>) -> Outcome<()> {
    let lib = app.state::<Library>();
    if let Some(name) = &file {
        lib.contains(name)?;
    }
    let folder = {
        let db = lib.db.lock().map_err(error)?;
        let dest = lib.folder(&db)?.unwrap_or(
            app.path()
                .app_local_data_dir()
                .map_err(error)?
                .join("offline"),
        );
        fs::create_dir_all(&dest).map_err(error)?;
        db.execute(
            "INSERT OR REPLACE INTO config VALUES(1,?1)",
            [dest.to_string_lossy()],
        )
        .map_err(error)?;
        dest
    };
    let manifest: Catalog = serde_json::from_str(include_str!("../packs.json")).map_err(error)?;
    let agent = ureq::Agent::config_builder()
        .tls_config(ureq::tls::TlsConfig::builder().root_certs(ureq::tls::RootCerts::PlatformVerifier).build())
        .timeout_connect(Some(Duration::from_secs(15)))
        .timeout_per_read(Some(Duration::from_secs(30)))
        .timeout_global(Some(Duration::from_secs(600)))
        .build()
        .new_agent();
    let mut names: Vec<_> = manifest
        .keys()
        .filter(|n| file.as_ref().is_none_or(|f| f == *n) && !folder.join(n).is_file())
        .collect();
    names.sort_by_key(|n| {
        (
            n.as_str() != "polytrack.html",
            manifest[*n].0,
            manifest[*n].1,
        )
    });
    let mut failures = 0;
    let mut consecutive = 0;
    let mut last = String::new();
    while !names.is_empty() {
        let priority = NEXT.lock().map_err(error)?.take();
        let pos = names.iter().position(|name| priority.as_ref() == Some(*name)).unwrap_or(0);
        let name = names.remove(pos);
        check()?;
        lib.contains(name)?;
        let (_, size, hash) = &manifest[name];
        let dest = folder.join(name);
        let progress = |s: String| {
            let _ = app.emit_to("main", "install-progress", s);
        };
        progress(format!("Connexion · {name}"));
        let mut result = Ok(());
        for root in ["https://raw.githubusercontent.com/TwiZzy841/Offline-HTML-Games-Pack/41e1c79ceef406a753145f819f594ba8d57a2fcc/offline/","https://raw.githubusercontent.com/TwiZzy841/Offline-HTML-Games-Pack/master/offline/"]{
    check()?;
    result=(||->Outcome<()>{
     let mut response=agent.get(format!("{root}{name}")).call().map_err(error)?;
     let mut body=response.body_mut().as_reader();
     save(&dest,&mut body,*size,hash,|n|progress(format!("{} · {} %",name,n*100/size)))
    })();
    if result.is_ok(){break}
   }
        check()?;
        match result {
            Ok(()) => {
                consecutive = 0;
                let _ = app.emit_to("main", "pack-ready", name);
            }
            Err(e) => {
                failures += 1;
                consecutive += 1;
                last = format!("{name} · {e}");
                if consecutive >= 3 {
                    break;
                }
            }
        }
    }
    if failures > 0 {
        Err(format!("Échec de téléchargement · {last}"))
    } else {
        Ok(())
    }
}

fn save(
    dest: &Path,
    source: &mut impl Read,
    size: u64,
    hash: &str,
    report: impl Fn(u64),
) -> Outcome<()> {
    let temp = dest.with_extension(format!("{}.partial", getrandom::u64().map_err(error)?));
    let mut out = fs::File::create_new(&temp).map_err(error)?;
    let result = (|| -> Outcome<()> {
        let mut digest = Sha256::new();
        let mut buf = vec![0; 131072];
        let mut count = 0;
        let mut tick = std::time::Instant::now();
        loop {
            check()?;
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
            if tick.elapsed().as_millis() > 250 {
                report(count);
                tick = std::time::Instant::now();
            }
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
