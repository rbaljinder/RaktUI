// RaktUI: files dropped on the window, chosen in the desktop's dialog, or saved. Linux has no dialog of its own to call: this runs the
// one the desktop brings, kdialog on KDE and zenity elsewhere, and waits for it on a thread. Part of shell_linux.c.
#include <poll.h>
#include <spawn.h>
#include "../ui_files.h"

extern char **environ;

// A pipe that no other program this one starts is handed.
UI_LINUX_INTERNAL bool ui_linux_files_pipe(int fds[2]) {
    if (pipe(fds) != 0) return false;
    (void)fcntl(fds[0], F_SETFD, FD_CLOEXEC);
    (void)fcntl(fds[1], F_SETFD, FD_CLOEXEC);
    return true;
}

// --- Dropped ---------------------------------------------------------------------------------

UI_LINUX_INTERNAL void ui_linux_files(LinuxShell *s, uint32_t phase, double x_pt, double y_pt) {
    int32_t x = clamp_fp16(x_pt), y = clamp_fp16(y_pt);
    if (phase == UI_FILES_OVER) {
        if (s->files_over && s->files_x == x && s->files_y == y) return;
    } else {
        s->files_welcome = false;
    }
    s->files_over = phase == UI_FILES_OVER;
    s->files_x = x;
    s->files_y = y;
    push(s, (HostEvent){ .kind = UI_EV_FILES, .mods = phase, .a = x, .b = y, .t_ns = mono_ns() });
}

static int files_hex(char c) {
    if (c >= '0' && c <= '9') return c - '0';
    c = (char)(c | 32);
    return c >= 'a' && c <= 'f' ? c - 'a' + 10 : -1;
}

// `uris` as text/uri-list has them, one a line. Overwrites them as it goes.
static void files_from_uris(UiFilesDraft *d, char *uris) {
    char *rest = NULL;
    for (char *line = strtok_r(uris, "\r\n", &rest); line; line = strtok_r(NULL, "\r\n", &rest)) {
        if (strncmp(line, "file://", 7) != 0) continue;
        char *from = strchr(line + 7, '/');
        if (!from) continue;
        char *to = from;
        for (char *c = from; *c; c++) {
            int hi = c[0] == '%' ? files_hex(c[1]) : -1, lo = hi >= 0 ? files_hex(c[2]) : -1;
            if (lo >= 0) { *to++ = (char)(hi * 16 + lo); c += 2; } else { *to++ = *c; }
        }
        *to = 0;
        ui_files_add(d, from);
    }
}

UI_LINUX_INTERNAL bool ui_linux_files_dropped(LinuxShell *s, char *uris, double x_pt, double y_pt) {
    UiFilesDraft d = {0};
    if (uris) files_from_uris(&d, uris);
    bool any = ui_files_hold((uint64_t)(uintptr_t)s, &d);
    ui_linux_files(s, any ? UI_FILES_DROPPED : UI_FILES_OUT, x_pt, y_pt);
    return any;
}

// --- Chosen and saved ------------------------------------------------------------------------

#define FILES_WORDS 12

typedef struct FilesAsk {
    uint64_t host;
    char    *words[FILES_WORDS + 1];
    int      n;
    uint8_t *bytes;
    uint64_t len;
    bool     save;
} FilesAsk;

// One dialog at a time, whichever window it is for.
static atomic_bool files_asking;

static void files_free(FilesAsk *ask) {
    for (int i = 0; i < ask->n; i++) free(ask->words[i]);
    free(ask->bytes);
    free(ask);
}

static void files_say(FilesAsk *ask, const char *word) {
    char *own = ask->n < FILES_WORDS ? strdup(word) : NULL;
    if (own) ask->words[ask->n++] = own;
}

static bool files_has(const char *tool) {
    const char *at = getenv("PATH");
    char full[4096];
    while (at && *at) {
        size_t n = strcspn(at, ":");
        if (snprintf(full, sizeof full, "%.*s/%s", (int)n, at, tool) < (int)sizeof full && access(full, X_OK) == 0) return true;
        at += n + (at[n] == ':');
    }
    return false;
}

static const char *files_tool(void) {
    const char *desktop = getenv("XDG_CURRENT_DESKTOP");
    bool kde = desktop && strstr(desktop, "KDE") && files_has("kdialog");
    return kde ? "kdialog" : files_has("zenity") ? "zenity" : files_has("kdialog") ? "kdialog" : NULL;
}

// What the dialog prints, or NULL where it was closed without an answer.
static char *files_answer(char *const words[]) {
    int fds[2];
    if (!ui_linux_files_pipe(fds)) return NULL;
    posix_spawn_file_actions_t acts;
    posix_spawn_file_actions_init(&acts);
    posix_spawn_file_actions_adddup2(&acts, fds[1], 1);
    pid_t pid = 0;
    int bad = posix_spawnp(&pid, words[0], &acts, NULL, words, environ);
    posix_spawn_file_actions_destroy(&acts);
    close(fds[1]);
    char *out = NULL;
    size_t len = 0u, cap = 0u;
    while (!bad) {
        if (len + 4096u > cap) {
            char *more = (char *)realloc(out, cap = cap * 2u + 8192u);
            if (!more) break;
            out = more;
        }
        ssize_t got = read(fds[0], out + len, cap - len - 1u);
        if (got < 0 && errno == EINTR) continue;
        if (got <= 0) break;
        len += (size_t)got;
    }
    close(fds[0]);
    int status = 1;
    if (!bad) while (waitpid(pid, &status, 0) < 0 && errno == EINTR) {}
    if (bad || !out || len == 0u || !WIFEXITED(status) || WEXITSTATUS(status) != 0) { free(out); return NULL; }
    out[len] = 0;
    return out;
}

static void files_write(const char *path, const uint8_t *bytes, uint64_t len) {
    FILE *f = fopen(path, "wb");
    bool whole = f && fwrite(bytes, 1, (size_t)len, f) == (size_t)len;
    if (f && fclose(f) != 0) whole = false;
    if (!whole) fprintf(stderr, "ui linux: could not write %s: %s\n", path, strerror(errno));
}

static void *files_wait(void *arg) {
    FilesAsk *ask = (FilesAsk *)arg;
    char *said = files_answer(ask->words), *rest = NULL;
    UiFilesDraft d = {0};
    for (char *line = said ? strtok_r(said, "\n", &rest) : NULL; line; line = strtok_r(NULL, "\n", &rest)) {
        if (!ask->save) { ui_files_add(&d, line); continue; }
        files_write(line, ask->bytes, ask->len);
        break;
    }
    if (!ask->save) {
        BORROW_SHELL(s, ask->host);
        if (s && !s->dead && ui_files_hold((uint64_t)(uintptr_t)s, &d)) {
            push(s, (HostEvent){ .kind = UI_EV_FILES, .mods = UI_FILES_CHOSEN, .t_ns = mono_ns() });
            signal_wake(s);
        }
    }
    free(d.bytes);
    free(said);
    files_free(ask);
    atomic_store(&files_asking, false);
    return NULL;
}

// Takes `ask` over.
static uint64_t files_begin(FilesAsk *ask) {
    pthread_t on;
    if (atomic_exchange(&files_asking, true)) { files_free(ask); return 0uLL; }
    if (pthread_create(&on, NULL, files_wait, ask) != 0) {
        files_free(ask);
        atomic_store(&files_asking, false);
        return 0uLL;
    }
    pthread_detach(on);
    return 1uLL;
}

uint64_t blood_ui_choose_files(uint64_t host, const uint8_t *kinds, uint64_t len, uint64_t flags) {
    BORROW_SHELL(s, host);
    const char *tool = files_tool();
    if (!s || s->dead || s->kind == UI_SURFACE_HEADLESS || !tool || len > 1024uLL || (len > 0uLL && !kinds)) return 0uLL;
    // Each ending in small letters and in capitals: "*.csv *.CSV".
    char all[8192] = "";
    size_t n = 0u;
    for (uint64_t i = 0uLL; i < len;) {
        uint64_t end = i;
        while (end < len && kinds[end] != '\n') end++;
        for (int big = 0; big < 2 && end > i; big++) {
            n += (size_t)snprintf(all + n, sizeof all - n, "%s*.", n ? " " : "");
            for (uint64_t c = i; c < end; c++) all[n++] = (char)(big && kinds[c] >= 'a' && kinds[c] <= 'z' ? kinds[c] - 32 : kinds[c]);
            all[n] = 0;
        }
        i = end + 1uLL;
    }
    FilesAsk *ask = (FilesAsk *)calloc(1, sizeof *ask);
    if (!ask) return 0uLL;
    ask->host = host;
    files_say(ask, tool);
    if (strcmp(tool, "zenity") == 0) {
        files_say(ask, "--file-selection");
        if (flags & 1uLL) { files_say(ask, "--multiple"); files_say(ask, "--separator=\n"); }
        if (n) {
            char filter[8300];
            snprintf(filter, sizeof filter, "--file-filter=%s", all);
            files_say(ask, filter);
        }
    } else {
        if (flags & 1uLL) { files_say(ask, "--multiple"); files_say(ask, "--separate-output"); }
        files_say(ask, "--getopenfilename");
        files_say(ask, ".");
        if (n) files_say(ask, all);
    }
    return files_begin(ask);
}

uint64_t blood_ui_save_file(uint64_t host, const uint8_t *name, uint64_t name_len, const uint8_t *bytes, uint64_t len) {
    BORROW_SHELL(s, host);
    const char *tool = files_tool();
    if (!s || s->dead || s->kind == UI_SURFACE_HEADLESS || !tool || !name || name_len > 255uLL || (len > 0uLL && !bytes)) return 0uLL;
    FilesAsk *ask = (FilesAsk *)calloc(1, sizeof *ask);
    uint8_t *own = ask ? (uint8_t *)malloc((size_t)len + 1u) : NULL;
    if (!own) { free(ask); return 0uLL; }
    if (len) memcpy(own, bytes, (size_t)len);
    *ask = (FilesAsk){ .host = host, .bytes = own, .len = len, .save = true };
    // A name is no path.
    char called[256], first[280];
    for (uint64_t i = 0uLL; i < name_len; i++) called[i] = (char)(name[i] == '/' || name[i] < 32u ? '-' : name[i]);
    called[name_len] = 0;
    files_say(ask, tool);
    if (strcmp(tool, "zenity") == 0) {
        files_say(ask, "--file-selection");
        files_say(ask, "--save");
        files_say(ask, "--confirm-overwrite");
        snprintf(first, sizeof first, "--filename=%s", called);
        files_say(ask, first);
    } else {
        files_say(ask, "--getsavefilename");
        files_say(ask, called);
    }
    return files_begin(ask);
}

uint64_t blood_ui_files_take(uint64_t host, uint8_t *out, uint64_t cap) {
    BORROW_SHELL(s, host);
    return s ? ui_files_take((uint64_t)(uintptr_t)s, out, cap) : 0uLL;
}

uint64_t blood_ui_files_welcome(uint64_t host, uint64_t yes) {
    BORROW_SHELL(s, host);
    if (!s || s->dead) return 0uLL;
    bool now = s->files_over && yes != 0uLL;
    if (s->files_welcome == now) return 1uLL;
    s->files_welcome = now;
    if (s->kind == UI_SURFACE_WAYLAND) wayland_files_answer(s);
    if (s->kind == UI_SURFACE_XCB) x11_files_answer(s);
    return 1uLL;
}
