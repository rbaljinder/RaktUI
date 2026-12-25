"""Opens an app on this Windows desktop, uses it as a hand would, and takes pictures of the screen: desk.py FOLDER APP [WORD ...]"""
import ctypes, ctypes.wintypes, pathlib, subprocess, sys, time
from PIL import ImageGrab
u = ctypes.windll.user32
u.SetProcessDPIAware()
into = pathlib.Path(sys.argv[1]); into.mkdir(exist_ok=True)

def windows(pid):
    out = []
    @ctypes.WINFUNCTYPE(ctypes.c_bool, ctypes.wintypes.HWND, ctypes.wintypes.LPARAM)
    def one(h, _):
        p = ctypes.wintypes.DWORD()
        u.GetWindowThreadProcessId(h, ctypes.byref(p))
        if p.value == pid and u.IsWindowVisible(h): out.append(h)
        return True
    u.EnumWindows(one, 0)
    return out

def shot(name):
    ImageGrab.grab().save(into / f"{name}.png")

def key(*codes):
    for c in codes: u.keybd_event(c, 0, 0, 0)
    for c in reversed(codes): u.keybd_event(c, 0, 2, 0)

def press(x, y):
    u.SetCursorPos(x, y); time.sleep(0.2)
    u.mouse_event(2, 0, 0, 0, 0); time.sleep(0.05); u.mouse_event(4, 0, 0, 0, 0)

def paste(words):
    subprocess.run(["powershell", "-NoProfile", "-Command", f"Set-Clipboard -Value '{words}'"], check=True)
    key(0x11, 0x56)

# A window that hands over a file to whoever drags it out of there.
GIVER = r"""
Add-Type -AssemblyName System.Windows.Forms
$f = New-Object Windows.Forms.Form; $f.Text = 'Files'; $f.TopMost = $true; $f.StartPosition = 'Manual'; $f.Left = 20; $f.Top = 540; $f.Width = 200; $f.Height = 160
$l = New-Object Windows.Forms.Label; $l.Text = 'drag me'; $l.Dock = 'Fill'; $f.Controls.Add($l)
$l.Add_MouseDown({ $c = New-Object Collections.Specialized.StringCollection; [void]$c.Add($env:GIVEN); [void]$c.Add($env:GIVEN2)
  $d = New-Object Windows.Forms.DataObject; $d.SetFileDropList($c); $r = $l.DoDragDrop($d, 'Copy'); [IO.File]::WriteAllText($env:GIVEN_SAID, "$r") })
[void]$f.ShowDialog()
"""

files = sys.argv[2] == "files"
if files: del sys.argv[2]
begun = time.time()
app = subprocess.Popen(sys.argv[2:])
while time.time() - begun < 40 and not windows(app.pid) and app.poll() is None: time.sleep(0.05)
found = windows(app.pid)
print("screen", u.GetSystemMetrics(0), u.GetSystemMetrics(1), "window after", round(time.time() - begun, 2), "s", found, "ended" if app.poll() is not None else "")
if not found: sys.exit(1)
h = found[0]
u.SetForegroundWindow(h)
u.MoveWindow(h, 0, 0, u.GetSystemMetrics(0), u.GetSystemMetrics(1) - 40, True)
time.sleep(4)
r = ctypes.wintypes.RECT(); u.GetWindowRect(h, ctypes.byref(r)); print("at", r.left, r.top, r.right, r.bottom)
o = ctypes.wintypes.POINT(0, 0); u.ClientToScreen(h, ctypes.byref(o)); print("inside from", o.x, o.y, "dpi", u.GetDpiForWindow(h))
if files:
    room = pathlib.Path.home() / "given"; room.mkdir(exist_ok=True)
    one, two, three = room / "Blutgruppen März.csv", room / "rota.pdf", room / "drives.csv"
    one.write_text("a,b\n1,2\n"); two.write_bytes(b"x" * 48000); three.write_text("c\n")
    c = ctypes.wintypes.RECT(); u.GetClientRect(h, ctypes.byref(c)); mid = o.x + c.right // 2
    press(mid, o.y + c.bottom * 396 // 700); time.sleep(5); shot("files-1-dialog")
    paste(str(one)); time.sleep(1); key(0x0D); time.sleep(3); shot("files-2-chosen")
    said = room / "said.txt"
    import os
    giver = subprocess.Popen(["powershell", "-NoProfile", "-STA", "-Command", GIVER], env={**os.environ, "GIVEN": str(two), "GIVEN2": str(three), "GIVEN_SAID": str(said)})
    time.sleep(8)
    u.SetCursorPos(100, 640); time.sleep(0.5); u.mouse_event(2, 0, 0, 0, 0); time.sleep(0.5)
    for i in range(41): u.SetCursorPos(100 + (mid - 100) * i // 40, 640 + (o.y + c.bottom * 330 // 700 - 640) * i // 40); u.mouse_event(1, 1, 0, 0, 0); time.sleep(0.03)
    time.sleep(1); shot("files-3-held")
    u.mouse_event(4, 0, 0, 0, 0); time.sleep(2); shot("files-4-dropped")
    print("the drag said", said.read_text() if said.exists() else "nothing")
    giver.kill()
    print("closing", "ended" if app.poll() is not None else "alive"); app.kill(); sys.exit(0)
shot("desk-1-open")
key(0x11, 0x4B); time.sleep(2); shot("desk-2-search")
for c in "DON": key(ord(c)); time.sleep(0.1)
time.sleep(1.5); shot("desk-3-typed")
key(0x0D); time.sleep(2.5); shot("desk-4-page")
u.SetCursorPos(o.x + 600, o.y + 450); time.sleep(0.3)
for _ in range(6): u.mouse_event(0x0800, 0, 0, ctypes.c_ulong(-120 & 0xFFFFFFFF), 0); time.sleep(0.1)
time.sleep(1.5); shot("desk-5-turned")
if app.poll() is not None: print("ended", app.returncode); sys.exit(1)
u.PostMessageW(h, 0x0010, 0, 0)
try: print("closed with", app.wait(10))
except subprocess.TimeoutExpired: print("would not close"); app.kill(); sys.exit(1)
