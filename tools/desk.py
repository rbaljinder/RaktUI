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
