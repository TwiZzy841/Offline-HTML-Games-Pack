#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use rusqlite::{Connection, OptionalExtension};
use serde::{Deserialize, Serialize};
use std::{
    collections::BTreeSet,
    path::{Path, PathBuf},
    sync::Mutex,
};
use tauri::{Manager, State};
mod install;
mod player;
use player::Player;

type Outcome<T> = Result<T, String>;
fn error(e: impl std::fmt::Display) -> String {
    e.to_string()
}

#[derive(Deserialize)]
struct Game {
    file: String,
}

struct Library {
    db: Mutex<Connection>,
    files: BTreeSet<String>,
}

#[derive(Serialize)]
struct Snapshot {
    folder: Option<PathBuf>,
    installed: Vec<String>,
    favorites: Vec<String>,
    recent: Vec<String>,
}

impl Library {
    fn folder(&self, db: &Connection) -> Outcome<Option<PathBuf>> {
        let saved: Option<String> = db
            .query_row("SELECT folder FROM config WHERE id=1", [], |row| row.get(0))
            .optional()
            .map_err(error)?;
        let local = std::env::current_exe()
            .ok()
            .and_then(|p| p.parent().map(|d| d.join("offline")));
        let saved = saved.map(PathBuf::from).filter(|p| p.is_dir());
        if let Some(p) = local.filter(|p| p.is_dir() && !self.scan(p).is_empty()) {
            if self.scan(&p).len() == self.files.len()
                || saved.as_ref().is_none_or(|d| self.scan(d).is_empty())
            {
                return Ok(Some(p));
            }
        }
        if saved.is_some() {
            return Ok(saved);
        }
        Ok(None)
    }
    fn contains(&self, file: &str) -> Outcome<()> {
        if self.files.contains(file)
            && Path::new(file).file_name().and_then(|n| n.to_str()) == Some(file)
            && (file.ends_with(".html") || file.ends_with(".htm"))
        {
            Ok(())
        } else {
            Err("Jeu inconnu".into())
        }
    }
    fn scan(&self, path: &Path) -> Vec<String> {
        std::fs::read_dir(path)
            .into_iter()
            .flatten()
            .flatten()
            .filter(|e| e.file_type().is_ok_and(|t| t.is_file()))
            .filter_map(|e| e.file_name().into_string().ok())
            .filter(|f| self.contains(f).is_ok())
            .collect()
    }
}

fn list(db: &Connection, sql: &str) -> Outcome<Vec<String>> {
    let mut stmt = db.prepare(sql).map_err(error)?;
    let rows = stmt.query_map([], |r| r.get(0)).map_err(error)?;
    rows.collect::<Result<_, _>>().map_err(error)
}

#[tauri::command]
fn status(lib: State<Library>) -> Outcome<Snapshot> {
    let db = lib.db.lock().map_err(error)?;
    let folder = lib.folder(&db)?;
    Ok(Snapshot {
        installed: folder.as_ref().map(|p| lib.scan(p)).unwrap_or_default(),
        folder,
        favorites: list(&db, "SELECT file FROM favorites ORDER BY rowid DESC")?,
        recent: list(&db, "SELECT file FROM history ORDER BY rowid DESC")?,
    })
}

#[tauri::command]
async fn choose_folder(lib: State<'_, Library>) -> Outcome<Option<Snapshot>> {
    let Some(dir) = rfd::AsyncFileDialog::new()
        .set_title("Choisir le dossier des jeux")
        .pick_folder()
        .await
    else {
        return Ok(None);
    };
    let mut path = dir.path().to_owned();
    if path.join("offline").is_dir() {
        path.push("offline")
    }
    if lib.scan(&path).is_empty() {
        return Err("Aucun jeu du catalogue trouvé dans ce dossier.".into());
    }
    lib.db
        .lock()
        .map_err(error)?
        .execute(
            "INSERT OR REPLACE INTO config VALUES(1,?1)",
            [path.to_string_lossy()],
        )
        .map_err(error)?;
    status(lib).map(Some)
}

#[tauri::command]
fn favorite(file: String, enabled: bool, lib: State<Library>) -> Outcome<()> {
    lib.contains(&file)?;
    let sql = if enabled {
        "INSERT OR IGNORE INTO favorites VALUES (?1)"
    } else {
        "DELETE FROM favorites WHERE file=?1"
    };
    lib.db
        .lock()
        .map_err(error)?
        .execute(sql, [file])
        .map_err(error)?;
    Ok(())
}

#[tauri::command]
async fn launch(
    direct: bool,
    webview: tauri::Webview,
    file: String,
    lib: State<'_, Library>,
    player: State<'_, Player>,
) -> Outcome<String> {
    lib.contains(&file)?;
    let db = lib.db.lock().map_err(error)?;
    let dir = lib
        .folder(&db)?
        .ok_or("Choisis le dossier des jeux dans les réglages.")?;
    let path = dir.join(&file);
    if !path.is_file()
        || path.is_symlink()
        || path.canonicalize().map_err(error)?.parent()
            != Some(dir.canonicalize().map_err(error)?.as_path())
    {
        return Err("Fichier absent. Vérifie le dossier des jeux.".into());
    }
    let index = lib
        .files
        .iter()
        .position(|f| f == &file)
        .ok_or("Jeu inconnu")?;
    drop(db);
    let url = if direct {
        tauri::Url::from_file_path(&path)
            .map_err(|_| "Chemin local incorrect")?
            .to_string()
    } else {
        player.start(path, index)?
    };
    if let Err(e) = player::show(&webview, &url, &file) {
        let _ = player.close();
        return Err(e);
    }
    let db = lib.db.lock().map_err(error)?;
    db.execute("INSERT OR REPLACE INTO history VALUES (?1)", [file])
        .map_err(error)?;
    Ok(url)
}

#[tauri::command]
async fn close_game(webview: tauri::Webview, player: State<'_, Player>) -> Outcome<()> {
    if let Some(game) = webview.get_webview("game") {
        game.window().close().map_err(error)?;
    }
    let _ = webview.window().set_fullscreen(false);
    let _ = webview.set_focus();
    player.close()
}

#[derive(Serialize)]
struct Backup {
    id: i64,
    name: String,
    saved: i64,
}

#[tauri::command]
fn backups(file: String, lib: State<Library>) -> Outcome<Vec<Backup>> {
    lib.contains(&file)?;
    let db = lib.db.lock().map_err(error)?;
    let mut stmt = db
        .prepare("SELECT id,name,saved FROM backups WHERE file=?1 ORDER BY id DESC")
        .map_err(error)?;
    let rows = stmt
        .query_map([file], |r| {
            Ok(Backup {
                id: r.get(0)?,
                name: r.get(1)?,
                saved: r.get(2)?,
            })
        })
        .map_err(error)?;
    rows.collect::<Result<_, _>>().map_err(error)
}

#[tauri::command]
async fn import_save(file: String, lib: State<'_, Library>) -> Outcome<bool> {
    use std::io::Read;
    lib.contains(&file)?;
    let Some(source) = rfd::AsyncFileDialog::new()
        .set_title("Archiver la sauvegarde du jeu")
        .pick_file()
        .await
    else {
        return Ok(false);
    };
    let handle = std::fs::File::open(source.path()).map_err(error)?;
    if !handle.metadata().map_err(error)?.is_file() {
        return Err("Choisis un fichier de sauvegarde.".into());
    }
    const LIMIT: u64 = 64 * 1024 * 1024;
    let mut data = Vec::new();
    handle
        .take(LIMIT + 1)
        .read_to_end(&mut data)
        .map_err(error)?;
    if data.len() as u64 > LIMIT {
        return Err("La sauvegarde dépasse 64 Mio.".into());
    }
    lib.db
        .lock()
        .map_err(error)?
        .execute(
            "INSERT INTO backups(file,name,data) VALUES (?1,?2,?3)",
            rusqlite::params![file, source.file_name(), data],
        )
        .map_err(error)?;
    Ok(true)
}

#[tauri::command]
async fn export_save(file: String, id: i64, lib: State<'_, Library>) -> Outcome<bool> {
    use std::io::Write;
    lib.contains(&file)?;
    let (name, data): (String, Vec<u8>) = lib
        .db
        .lock()
        .map_err(error)?
        .query_row(
            "SELECT name,data FROM backups WHERE id=?1 AND file=?2",
            rusqlite::params![id, file],
            |row| Ok((row.get(0)?, row.get(1)?)),
        )
        .map_err(error)?;
    let Some(dest) = rfd::AsyncFileDialog::new()
        .set_title("Exporter une copie")
        .set_file_name(name)
        .save_file()
        .await
    else {
        return Ok(false);
    };
    let mut out = std::fs::File::create_new(dest.path()).map_err(|e| {
        if e.kind() == std::io::ErrorKind::AlreadyExists {
            "Choisis un nouveau nom pour préserver le fichier existant.".to_owned()
        } else {
            error(e)
        }
    })?;
    out.write_all(&data).map_err(error)?;
    Ok(true)
}

fn main() {
    let _ = rustls::crypto::ring::default_provider().install_default();
    tauri::Builder::default()
        .on_window_event(|w,e|{if matches!(e,tauri::WindowEvent::Destroyed){
            if w.label()=="game"{
                let _=w.state::<Player>().close();
                if let Some(main)=w.get_webview_window("main"){let _=main.set_focus();}
            }else if w.label()=="main"{if let Some(game)=w.get_webview_window("game"){let _=game.close();}}
        }})
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            let db = Connection::open(dir.join("arcade.sqlite3"))?;
            db.execute_batch(
                "CREATE TABLE IF NOT EXISTS config(id INTEGER PRIMARY KEY,folder TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS favorites(file TEXT PRIMARY KEY);
            CREATE TABLE IF NOT EXISTS history(file TEXT PRIMARY KEY);
            CREATE TABLE IF NOT EXISTS backups(id INTEGER PRIMARY KEY, file TEXT NOT NULL, name TEXT NOT NULL, saved INTEGER NOT NULL DEFAULT (unixepoch()), data BLOB NOT NULL);",
            )?;
            let games: Vec<Game> = serde_json::from_str(include_str!("../../src/games.json"))?;
            app.manage(Player::default());
            app.manage(Library {
                db: Mutex::new(db),
                files: games.into_iter().map(|g| g.file).collect(),
            });
            Ok(())
        })
        .invoke_handler({let handler:Box<dyn Fn(tauri::ipc::Invoke)->bool+Send+Sync>=Box::new(tauri::generate_handler![install::install,install::prioritize,install::pause_install,player::game_active,
            status,
            choose_folder,
            favorite,
            backups,
            import_save,
            export_save,
            close_game, launch
        ]); move |invoke:tauri::ipc::Invoke| { if invoke.message.webview().label()!="main" {return false;} handler(invoke) }})
        .run(tauri::generate_context!())
        .expect("Démarrage impossible");
}
