// RaktUI: files dropped on the window, chosen in Windows' dialog, or saved. A dialog runs on a thread of its own, so the app goes on
// drawing under it. Part of shell_win.c. comdlg32 and shell32 are loaded when they are first asked for, as nothing else here needs them.
#include <ole2.h>
#include <commdlg.h>
#include <shellapi.h>
#include "../ui_files.h"

// --- Dropped ---------------------------------------------------------------------------------

typedef struct FilesTarget {
    IDropTarget iface;
    LONG        refs;
    HWND        hwnd;
    bool        files;
    POINT       at;
} FilesTarget;

static const GUID files_iid_target = { 0x00000122u, 0u, 0u, { 0xC0u, 0u, 0u, 0u, 0u, 0u, 0u, 0x46u } };

static HRESULT STDMETHODCALLTYPE files_query(IDropTarget *me, REFIID riid, void **out) {
    if (!out) return E_POINTER;
    *out = NULL;
    if (!IsEqualIID(riid, &IID_IUnknown) && !IsEqualIID(riid, &files_iid_target)) return E_NOINTERFACE;
    *out = me;
    (void)InterlockedIncrement(&((FilesTarget *)me)->refs);
    return S_OK;
}
static ULONG STDMETHODCALLTYPE files_addref(IDropTarget *me) { return (ULONG)InterlockedIncrement(&((FilesTarget *)me)->refs); }
static ULONG STDMETHODCALLTYPE files_release(IDropTarget *me) {
    LONG left = InterlockedDecrement(&((FilesTarget *)me)->refs);
    if (left == 0) free(me);
    return (ULONG)left;
}

static FORMATETC files_format(void) { return (FORMATETC){ .cfFormat = CF_HDROP, .dwAspect = DVASPECT_CONTENT, .lindex = -1, .tymed = TYMED_HGLOBAL }; }

// Tells the app where the files are, and answers whether it takes them there. OLE asks again and again while the pointer rests, so the
// app's answer for a place is heard soon after it is reached.
static DWORD files_tell(FilesTarget *me, uint32_t phase, POINTL on) {
    UiHostBorrow b __attribute__((cleanup(ui_host_borrow_end))) = { &g_shells, 0uLL, NULL };
    WinShell *s = borrow_shell_for_hwnd(me->hwnd, &b.handle);
    b.ptr = s;
    if (!s) return DROPEFFECT_NONE;
    POINT at = { on.x, on.y };
    (void)ScreenToClient(me->hwnd, &at);
    bool moved = phase != UI_FILES_OVER || at.x != me->at.x || at.y != me->at.y;
    me->at = phase == UI_FILES_OVER ? at : (POINT){ LONG_MIN, LONG_MIN };
    if (phase != UI_FILES_OVER) s->files_welcome = false;
    if (moved) {
        double es = (double)effective_scale(s);
        (void)push_event_shell(s, (HostEvent){
            .kind = UI_EV_FILES,
            .mods = phase,
            .a = clamp_fp16((double)at.x / es),
            .b = clamp_fp16((double)at.y / es),
            .t_ns = mono_ns(),
        });
    }
    return s->files_welcome ? DROPEFFECT_COPY : DROPEFFECT_NONE;
}

static HRESULT STDMETHODCALLTYPE files_enter(IDropTarget *iface, IDataObject *data, DWORD keys, POINTL on, DWORD *effect) {
    FilesTarget *me = (FilesTarget *)iface;
    FORMATETC want = files_format();
    (void)keys;
    me->files = data && data->lpVtbl->QueryGetData(data, &want) == S_OK;
    me->at = (POINT){ LONG_MIN, LONG_MIN };
    DWORD said = me->files ? files_tell(me, UI_FILES_OVER, on) : DROPEFFECT_NONE;
    if (effect) *effect &= said;
    return S_OK;
}
static HRESULT STDMETHODCALLTYPE files_held(IDropTarget *iface, DWORD keys, POINTL on, DWORD *effect) {
    FilesTarget *me = (FilesTarget *)iface;
    (void)keys;
    DWORD said = me->files ? files_tell(me, UI_FILES_OVER, on) : DROPEFFECT_NONE;
    if (effect) *effect &= said;
    return S_OK;
}
static HRESULT STDMETHODCALLTYPE files_leave(IDropTarget *iface) {
    FilesTarget *me = (FilesTarget *)iface;
    if (me->files) (void)files_tell(me, UI_FILES_OUT, (POINTL){ 0, 0 });
    me->files = false;
    return S_OK;
}

static void files_add_wide(UiFilesDraft *d, const wchar_t *path) {
    int n = WideCharToMultiByte(CP_UTF8, 0, path, -1, NULL, 0, NULL, NULL);
    char *said = n > 1 ? (char *)malloc((size_t)n) : NULL;
    if (said && WideCharToMultiByte(CP_UTF8, 0, path, -1, said, n, NULL, NULL) == n) ui_files_add(d, said);
    free(said);
}

static uint64_t files_host(HWND hwnd) {
    UiHostBorrow b __attribute__((cleanup(ui_host_borrow_end))) = { &g_shells, 0uLL, NULL };
    b.ptr = borrow_shell_for_hwnd(hwnd, &b.handle);
    return b.handle;
}

static HRESULT STDMETHODCALLTYPE files_drop(IDropTarget *iface, IDataObject *data, DWORD keys, POINTL on, DWORD *effect) {
    FilesTarget *me = (FilesTarget *)iface;
    (void)keys;
    UiFilesDraft d = {0};
    FORMATETC want = files_format();
    STGMEDIUM got = {0};
    HMODULE shell = me->files ? LoadLibraryW(L"shell32.dll") : NULL;
    typedef UINT (WINAPI *QueryFn)(HDROP, UINT, LPWSTR, UINT);
    QueryFn query = shell ? (QueryFn)(void *)GetProcAddress(shell, "DragQueryFileW") : NULL;
    if (query && data && data->lpVtbl->GetData(data, &want, &got) == S_OK) {
        HDROP all = (HDROP)got.hGlobal;
        UINT many = query(all, 0xFFFFFFFFu, NULL, 0u);
        for (UINT i = 0u; i < many; i++) {
            UINT n = query(all, i, NULL, 0u);
            wchar_t *path = (wchar_t *)calloc((size_t)n + 1u, sizeof(wchar_t));
            if (path && query(all, i, path, n + 1u) == n) files_add_wide(&d, path);
            free(path);
        }
        ReleaseStgMedium(&got);
    }
    bool any = ui_files_hold(files_host(me->hwnd), &d);
    if (me->files) (void)files_tell(me, any ? UI_FILES_DROPPED : UI_FILES_OUT, on);
    me->files = false;
    if (effect) *effect &= any ? DROPEFFECT_COPY : DROPEFFECT_NONE;
    return S_OK;
}

static const IDropTargetVtbl files_vtbl = {
    .QueryInterface = files_query, .AddRef = files_addref, .Release = files_release,
    .DragEnter = files_enter, .DragOver = files_held, .DragLeave = files_leave, .Drop = files_drop,
};

static void files_watch(WinShell *s) {
    if (!s->hwnd || s->ignores_mouse || s->files_ole) return;
    if (FAILED(OleInitialize(NULL))) return;
    FilesTarget *t = (FilesTarget *)calloc(1u, sizeof *t);
    if (t) {
        *t = (FilesTarget){ .iface = { (IDropTargetVtbl *)&files_vtbl }, .refs = 1, .hwnd = s->hwnd };
        s->files_ole = RegisterDragDrop(s->hwnd, &t->iface) == S_OK;
        (void)files_release(&t->iface);
    }
    if (!s->files_ole) OleUninitialize();
}

static void files_unwatch(WinShell *s) {
    if (s->files_ole) {
        (void)RevokeDragDrop(s->hwnd);
        OleUninitialize();
        s->files_ole = false;
    }
    if (s->self_handle) ui_files_forget(s->self_handle);
}

// --- Chosen and saved ------------------------------------------------------------------------

#define FILES_SAID 65536u

typedef struct FilesAsk {
    uint64_t host;
    HWND     owner;
    wchar_t  filter[2200];
    wchar_t  ending[64];
    wchar_t  said[FILES_SAID];
    uint8_t *bytes;
    uint64_t len;
    bool     save, many;
} FilesAsk;

// One dialog at a time, whichever window it is for.
static volatile LONG files_asking;

static void files_free(FilesAsk *ask) {
    free(ask->bytes);
    free(ask);
}

static bool files_write(const wchar_t *path, DWORD how, const uint8_t *bytes, uint64_t len) {
    HANDLE f = CreateFileW(path, GENERIC_WRITE, 0u, NULL, how, FILE_ATTRIBUTE_NORMAL, NULL);
    bool whole = f != INVALID_HANDLE_VALUE;
    while (whole && len > 0uLL) {
        DWORD part = len > 0x10000000uLL ? 0x10000000u : (DWORD)len, wrote = 0u;
        whole = WriteFile(f, bytes, part, &wrote, NULL) && wrote == part;
        bytes += part;
        len -= part;
    }
    DWORD why = whole ? 0u : GetLastError();
    if (f != INVALID_HANDLE_VALUE && !CloseHandle(f)) whole = false;
    if (!whole) fprintf(stderr, "ui windows: could not write %ls: error %lu\n", path, (unsigned long)why);
    return whole;
}

static DWORD WINAPI files_wait(void *arg) {
    FilesAsk *ask = (FilesAsk *)arg;
    HRESULT com = CoInitializeEx(NULL, COINIT_APARTMENTTHREADED | COINIT_DISABLE_OLE1DDE);
    HMODULE dialogs = LoadLibraryW(L"comdlg32.dll");
    typedef BOOL (WINAPI *AskFn)(LPOPENFILENAMEW);
    AskFn show = dialogs ? (AskFn)(void *)GetProcAddress(dialogs, ask->save ? "GetSaveFileNameW" : "GetOpenFileNameW") : NULL;
    // The dialog leaves the app in the folder it was in last.
    wchar_t home[MAX_PATH + 1u] = { 0 };
    DWORD at = GetCurrentDirectoryW(MAX_PATH, home);
    OPENFILENAMEW o = {
        .lStructSize = sizeof o,
        .hwndOwner = ask->owner,
        .lpstrFilter = ask->filter[0] ? ask->filter : NULL,
        .lpstrFile = ask->said,
        .nMaxFile = FILES_SAID,
        .lpstrDefExt = ask->ending[0] ? ask->ending : NULL,
        .Flags = OFN_EXPLORER | OFN_NOCHANGEDIR | OFN_HIDEREADONLY | OFN_PATHMUSTEXIST |
            (ask->save ? OFN_OVERWRITEPROMPT : OFN_FILEMUSTEXIST) | (ask->many ? OFN_ALLOWMULTISELECT : 0u),
    };
    bool yes = show && show(&o);
    if (at > 0u && at < MAX_PATH) (void)SetCurrentDirectoryW(home);
    if (yes && ask->save) (void)files_write(ask->said, CREATE_ALWAYS, ask->bytes, ask->len);
    if (yes && !ask->save) {
        // One file is a path. Several are their folder and then each name, with a zero after every one.
        UiFilesDraft d = {0};
        const wchar_t *name = ask->said + wcslen(ask->said) + 1u;
        if (!ask->many || *name == 0) files_add_wide(&d, ask->said);
        for (; ask->many && *name; name += wcslen(name) + 1u) {
            size_t n = wcslen(ask->said) + wcslen(name) + 2u;
            wchar_t *path = (wchar_t *)calloc(n, sizeof(wchar_t));
            size_t folder = wcslen(ask->said);
            if (path) (void)swprintf(path, n, folder > 0u && ask->said[folder - 1u] == L'\\' ? L"%ls%ls" : L"%ls\\%ls", ask->said, name);
            if (path) files_add_wide(&d, path);
            free(path);
        }
        BORROW_SHELL(s, ask->host);
        if (s && !ui_shell_core_is_closing(&s->core) && ui_files_hold(ask->host, &d)) {
            (void)push_event_shell(s, (HostEvent){ .kind = UI_EV_FILES, .mods = UI_FILES_CHOSEN, .t_ns = mono_ns() });
            signal_wake(s);
        }
        free(d.bytes);
    }
    if (SUCCEEDED(com)) CoUninitialize();
    files_free(ask);
    (void)InterlockedExchange(&files_asking, 0);
    return 0u;
}

// Takes `ask` over.
static uint64_t files_begin(FilesAsk *ask) {
    if (InterlockedExchange(&files_asking, 1) != 0) { files_free(ask); return 0uLL; }
    HANDLE on = CreateThread(NULL, 0u, files_wait, ask, 0u, NULL);
    if (!on) {
        files_free(ask);
        (void)InterlockedExchange(&files_asking, 0);
        return 0uLL;
    }
    CloseHandle(on);
    return 1uLL;
}

static FilesAsk *files_ask(uint64_t host) {
    BORROW_SHELL(s, host);
    FilesAsk *ask = s && !s->headless && s->hwnd ? (FilesAsk *)calloc(1u, sizeof *ask) : NULL;
    if (ask) { ask->host = host; ask->owner = s->hwnd; }
    return ask;
}

uint64_t blood_ui_choose_files(uint64_t host, const uint8_t *kinds, uint64_t len, uint64_t flags) {
    if (len > 512uLL || (len > 0uLL && !kinds)) return 0uLL;
    FilesAsk *ask = files_ask(host);
    if (!ask) return 0uLL;
    ask->many = (flags & 1uLL) != 0uLL;
    // "*.csv;*.xlsx", as what is shown and as what is meant, with a zero after each and one at the end.
    wchar_t all[1080];
    size_t n = 0u;
    for (uint64_t i = 0uLL; i < len;) {
        uint64_t end = i;
        while (end < len && kinds[end] != '\n') end++;
        if (end > i && n + (end - i) + 4u < 1080u) {
            if (n) all[n++] = L';';
            all[n++] = L'*';
            all[n++] = L'.';
            for (uint64_t c = i; c < end; c++) all[n++] = (wchar_t)kinds[c];
        }
        i = end + 1uLL;
    }
    if (n) {
        memcpy(ask->filter, all, n * sizeof(wchar_t));
        memcpy(ask->filter + n + 1u, all, n * sizeof(wchar_t));
    }
    return files_begin(ask);
}

uint64_t blood_ui_save_file(uint64_t host, const uint8_t *name, uint64_t name_len, const uint8_t *bytes, uint64_t len) {
    if (!name || name_len == 0uLL || name_len > 255uLL || (len > 0uLL && !bytes)) return 0uLL;
    wchar_t called[256];
    int n = MultiByteToWideChar(CP_UTF8, 0, (const char *)name, (int)name_len, called, 255);
    if (n <= 0) return 0uLL;
    called[n] = 0;
    // A name is no path.
    for (int i = 0; i < n; i++) if (called[i] < 32u || wcschr(L"<>:\"/\\|?*", called[i])) called[i] = L'-';
    // Pages to print are no file of the reader's: they go to the system's folder for such things, which is theirs alone, and are opened.
    static const wchar_t pages[] = L".print.html";
    size_t tail = sizeof pages / sizeof *pages - 1u;
    if ((size_t)n > tail && wcscmp(called + (size_t)n - tail, pages) == 0) {
        wchar_t temp[MAX_PATH + 1u], path[MAX_PATH + 340u];
        DWORD got = GetTempPathW(MAX_PATH + 1u, temp);
        if (got == 0u || got > MAX_PATH) return 0uLL;
        called[(size_t)n - tail] = 0;
        (void)swprintf(path, sizeof path / sizeof *path, L"%ls%ls-%lu-%llu.html", temp, called, (unsigned long)GetCurrentProcessId(), (unsigned long long)mono_ns());
        if (!files_write(path, CREATE_NEW, bytes, len)) return 0uLL;
        char said[4 * (MAX_PATH + 340u)];
        int m = WideCharToMultiByte(CP_UTF8, 0, path, -1, said, (int)sizeof said, NULL, NULL);
        return m > 1 ? blood_ui_open_address(host, (const uint8_t *)said, (uint64_t)(m - 1)) : 0uLL;
    }
    FilesAsk *ask = files_ask(host);
    uint8_t *own = ask ? (uint8_t *)malloc((size_t)len + 1u) : NULL;
    if (!own) { free(ask); return 0uLL; }
    if (len) memcpy(own, bytes, (size_t)len);
    ask->bytes = own;
    ask->len = len;
    ask->save = true;
    wcscpy(ask->said, called);
    const wchar_t *dot = wcsrchr(called, L'.');
    if (dot && dot[1] && wcslen(dot + 1) < 64u) {
        wcscpy(ask->ending, dot + 1);
        size_t k = (size_t)swprintf(ask->filter, 80u, L"*.%ls", dot + 1);
        (void)swprintf(ask->filter + k + 1u, 80u, L"*.%ls", dot + 1);
    }
    return files_begin(ask);
}

uint64_t blood_ui_files_take(uint64_t host, uint8_t *out, uint64_t cap) { return ui_files_take(host, out, cap); }

uint64_t blood_ui_files_welcome(uint64_t host, uint64_t yes) {
    BORROW_SHELL(s, host);
    if (!s) return 0uLL;
    s->files_welcome = yes != 0uLL;
    return 1uLL;
}
