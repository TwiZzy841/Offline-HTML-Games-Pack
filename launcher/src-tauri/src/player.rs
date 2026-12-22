// The game runs in a native Wry webview on its own loopback origin. No filesystem
// paths come from HTTP. Only the selected catalogue entry can be served.
use super::{error, Outcome};
use std::{
    io::{BufRead, BufReader, Read, Write},
    net::{TcpListener, TcpStream},
    path::{Path, PathBuf},
    sync::{mpsc, Mutex},
    time::Duration,
};

#[derive(Default)]
pub struct Player(Mutex<Option<mpsc::Sender<()>>>);

impl Player {
    pub fn close(&self) -> Outcome<()> {
        self.0.lock().map_err(error)?.take();
        Ok(())
    }

    pub fn start(&self, path: PathBuf, index: usize) -> Outcome<String> {
        let mut active = self.0.lock().map_err(error)?;
        active.take();
        // Keep localStorage separate and stable across sessions for each game.
        let port = 27000 + index as u16;
        let listener = TcpListener::bind(("127.0.0.1", port))
            .or_else(|_| TcpListener::bind(("127.0.0.1", 0)))
            .map_err(error)?;
        let port = listener.local_addr().map_err(error)?.port();
        listener.set_nonblocking(true).map_err(error)?;
        let mut random = [0u8; 16];
        getrandom::fill(&mut random).map_err(error)?;
        let route = format!("/{:032x}/index.html", u128::from_le_bytes(random));
        let url = format!("http://127.0.0.1:{port}{route}");
        let (tx, rx) = mpsc::channel::<()>();
        std::thread::Builder::new()
            .spawn(move || loop {
                match listener.accept() {
                    Ok((socket, _)) => {
                        let route = route.clone();
                        let path = path.clone();
                        std::thread::spawn(move || {
                            let _ = serve(socket, &route, port, &path);
                        });
                    }
                    Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => {}
                    Err(_) => break,
                }
                if !matches!(
                    rx.recv_timeout(Duration::from_millis(25)),
                    Err(mpsc::RecvTimeoutError::Timeout)
                ) {
                    break;
                }
            })
            .map_err(error)?;
        *active = Some(tx);
        Ok(url)
    }
}

fn serve(mut stream: TcpStream, route: &str, port: u16, path: &Path) -> std::io::Result<()> {
    stream.set_nonblocking(false)?;
    stream.set_read_timeout(Some(Duration::from_secs(2)))?;
    stream.set_write_timeout(Some(Duration::from_secs(20)))?;
    let mut lines = BufReader::new((&stream).take(16384)).lines();
    let request = lines.next().transpose()?.unwrap_or_default();
    let mut host = false;
    for line in lines {
        let line = line?;
        if line.is_empty() {
            break;
        }
        if line.eq_ignore_ascii_case(&format!("Host: 127.0.0.1:{port}")) {
            host = true
        }
    }
    let file = if host && request == format!("GET {route} HTTP/1.1") && !path.is_symlink() {
        std::fs::File::open(path).ok()
    } else {
        None
    };
    let Some(mut file) = file else {
        return stream.write_all(
            b"HTTP/1.1 404 Not Found\r\nConnection: close\r\nContent-Length: 0\r\n\r\n",
        );
    };
    write!(stream,"HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\nCache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nContent-Security-Policy: frame-ancestors 'none'\r\n\r\n",file.metadata()?.len())?;
    std::io::copy(&mut file, &mut stream)?;
    Ok(())
}

use tauri::{Manager, Webview, WebviewUrl, WebviewWindowBuilder};

pub fn show(main: &Webview, url: &str, file: &str) -> Outcome<()> {
    if main.get_webview_window("game").is_some() {
        return Err("Ferme la partie ouverte avant de continuer.".into());
    }
    let target: tauri::Url = url.parse().map_err(error)?;
    let initial = target.clone();
    let game = WebviewWindowBuilder::new(main.app_handle(), "game", WebviewUrl::External(target))
        .title(format!(
            "Arcade  •  {file}  —  Fermer pour revenir à la bibliothèque"
        ))
        .inner_size(1280., 800.)
        .maximized(true)
        .resizable(true)
        .on_navigation(move |url| {
            url.as_str().split('#').next() == initial.as_str().split('#').next()
                || url.as_str() == "about:blank"
        })
        .on_new_window(|_, _| tauri::webview::NewWindowResponse::Deny)
        .build()
        .map_err(error)?;
    let _ = game.set_focus();
    Ok(())
}
#[tauri::command]
pub fn game_active(webview: Webview) -> bool {
    webview.get_webview_window("game").is_some()
}
