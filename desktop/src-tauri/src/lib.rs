use std::net::{SocketAddr, TcpStream};
use std::path::PathBuf;
use std::process::{Child, Command};
use std::sync::Mutex;
use std::time::Duration;

use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager, PhysicalPosition, RunEvent, WindowEvent};

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

const BACKEND_ADDR: &str = "127.0.0.1:8765";
const RUN_KEY_PATH: &str = r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run";
const RUN_VALUE_NAME: &str = "TRACE";

struct BackendState(Mutex<Option<Child>>);

fn is_backend_running() -> bool {
    let Ok(addr) = BACKEND_ADDR.parse::<SocketAddr>() else {
        return false;
    };
    TcpStream::connect_timeout(&addr, Duration::from_millis(250)).is_ok()
}

fn find_backend_dir() -> Option<PathBuf> {
    let mut candidates: Vec<PathBuf> = Vec::new();

    if let Ok(exe) = std::env::current_exe() {
        let mut cur = exe.parent();
        for _ in 0..6 {
            if let Some(dir) = cur {
                candidates.push(dir.join("backend"));
                cur = dir.parent();
            } else {
                break;
            }
        }
    }

    if let Ok(cwd) = std::env::current_dir() {
        candidates.push(cwd.join("backend"));
        if let Some(parent) = cwd.parent() {
            candidates.push(parent.join("backend"));
            if let Some(grand) = parent.parent() {
                candidates.push(grand.join("backend"));
            }
        }
    }

    // Fallback to known workspace location for installed builds
    candidates.push(PathBuf::from(r"d:\Screen Time\backend"));

    candidates
        .into_iter()
        .find(|p| p.join("app").join("main.py").exists())
}

fn spawn_local_backend() -> Option<Child> {
    if is_backend_running() {
        return None;
    }

    let backend_dir = find_backend_dir()?;
    let venv_python = backend_dir.join(".venv").join("Scripts").join("python.exe");
    let python_exe = if venv_python.exists() {
        venv_python
    } else {
        PathBuf::from("python")
    };

    let launcher = backend_dir.join("run_backend.py");
    let mut cmd = Command::new(python_exe);
    cmd.current_dir(&backend_dir);

    if launcher.exists() {
        cmd.arg(&launcher);
    } else {
        cmd.args([
            "-m",
            "uvicorn",
            "app.main:app",
            "--host",
            "127.0.0.1",
            "--port",
            "8765",
        ]);
    }

    #[cfg(target_os = "windows")]
    cmd.creation_flags(CREATE_NO_WINDOW);

    cmd.spawn().ok()
}

fn stop_local_backend(app: &AppHandle) {
    if let Some(state) = app.try_state::<BackendState>() {
        if let Ok(mut guard) = state.0.lock() {
            if let Some(mut child) = guard.take() {
                let _ = child.kill();
                let _ = child.wait();
            }
        }
    }
}

fn show_and_focus(app: &AppHandle, label: &str) {
    if let Some(window) = app.get_webview_window(label) {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

fn position_widget_top_right(app: &AppHandle) {
    if let Some(widget) = app.get_webview_window("widget") {
        let _ = widget.set_shadow(false);
        let _ = widget.set_always_on_top(false);
        let _ = widget.set_always_on_bottom(true);
        if let Ok(Some(monitor)) = widget.primary_monitor() {
            let mon_pos = monitor.position();
            let mon_size = monitor.size();
            let scale = monitor.scale_factor();
            let win_w = (328.0 * scale) as i32;
            let margin_x = (20.0 * scale) as i32;
            let margin_y = (28.0 * scale) as i32;
            let x = mon_pos.x + mon_size.width as i32 - win_w - margin_x;
            let y = mon_pos.y + margin_y;
            let _ = widget.set_position(PhysicalPosition::new(x.max(0), y.max(0)));
        }
    }
}

#[tauri::command]
fn open_dashboard(app: AppHandle) {
    show_and_focus(&app, "dashboard");
}

#[tauri::command]
fn show_widget(app: AppHandle) {
    show_and_focus(&app, "widget");
}

#[tauri::command]
fn get_autostart() -> bool {
    #[cfg(target_os = "windows")]
    {
        let mut cmd = Command::new("reg");
        cmd.args(["query", RUN_KEY_PATH, "/v", RUN_VALUE_NAME]);
        cmd.creation_flags(CREATE_NO_WINDOW);
        return cmd.output().map(|o| o.status.success()).unwrap_or(false);
    }
    #[cfg(not(target_os = "windows"))]
    {
        false
    }
}

#[tauri::command]
fn set_autostart(enabled: bool) -> Result<bool, String> {
    #[cfg(target_os = "windows")]
    {
        let mut cmd = Command::new("reg");
        cmd.creation_flags(CREATE_NO_WINDOW);
        if enabled {
            let exe = std::env::current_exe().map_err(|e| e.to_string())?;
            let value = format!("\"{}\"", exe.to_string_lossy());
            cmd.args([
                "add",
                RUN_KEY_PATH,
                "/v",
                RUN_VALUE_NAME,
                "/t",
                "REG_SZ",
                "/d",
                &value,
                "/f",
            ]);
        } else {
            cmd.args(["delete", RUN_KEY_PATH, "/v", RUN_VALUE_NAME, "/f"]);
        }

        let output = cmd.output().map_err(|e| e.to_string())?;
        if enabled && !output.status.success() {
            return Err(String::from_utf8_lossy(&output.stderr).trim().to_string());
        }
        return Ok(get_autostart());
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = enabled;
        Ok(false)
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let backend_child = spawn_local_backend();

    let app = tauri::Builder::default()
        .manage(BackendState(Mutex::new(backend_child)))
        .invoke_handler(tauri::generate_handler![
            open_dashboard,
            show_widget,
            get_autostart,
            set_autostart
        ])
        .setup(|app| {
            position_widget_top_right(app.handle());

            let show_widget_item =
                MenuItem::with_id(app, "show_widget", "Show Widget", true, None::<&str>)?;
            let open_dashboard_item =
                MenuItem::with_id(app, "open_dashboard", "Open Dashboard", true, None::<&str>)?;
            let separator = PredefinedMenuItem::separator(app)?;
            let quit_item = MenuItem::with_id(app, "quit", "Quit TRACE", true, None::<&str>)?;

            let menu = Menu::with_items(
                app,
                &[
                    &show_widget_item,
                    &open_dashboard_item,
                    &separator,
                    &quit_item,
                ],
            )?;

            let mut tray = TrayIconBuilder::new()
                .menu(&menu)
                .tooltip("TRACE – Local Screen Time")
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show_widget" => show_and_focus(app, "widget"),
                    "open_dashboard" => show_and_focus(app, "dashboard"),
                    "quit" => {
                        stop_local_backend(app);
                        app.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        show_and_focus(tray.app_handle(), "widget");
                    }
                });

            if let Some(icon) = app.default_window_icon() {
                tray = tray.icon(icon.clone());
            }

            let _ = tray.build(app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                // Keep TRACE running permanently in the background / system tray
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .build(tauri::generate_context!())
        .expect("error while building TRACE desktop application");

    app.run(|app_handle, event| {
        if matches!(event, RunEvent::Exit) {
            stop_local_backend(app_handle);
        }
    });
}
