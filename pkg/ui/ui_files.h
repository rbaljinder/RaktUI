// RaktUI: files from outside, as `UI_EV_FILES` brings them. A host adds each path to a draft, holds the draft for its window and pushes
// the event; the app then takes what is held with `blood_ui_files_take`, as "<size> <path>\0" for each file.
#pragma once
#include <pthread.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>

typedef struct UiFilesDraft {
    char  *bytes;
    size_t len, cap;
} UiFilesDraft;

typedef struct UiFilesHeld {
    struct UiFilesHeld *next;
    uint64_t            host;
    char               *bytes;
    size_t              len;
} UiFilesHeld;

static pthread_mutex_t ui_files_mu = PTHREAD_MUTEX_INITIALIZER;
static UiFilesHeld    *ui_files_first = NULL;

// Only a file that is there: a folder is left out.
static inline void ui_files_add(UiFilesDraft *d, const char *path) {
    struct stat st;
    if (!path || path[0] != '/' || stat(path, &st) != 0 || !S_ISREG(st.st_mode)) return;
    char size[32];
    size_t head = (size_t)snprintf(size, sizeof size, "%llu ", (unsigned long long)st.st_size), n = strlen(path) + 1u;
    if (d->len + head + n > d->cap) {
        size_t cap = (d->len + head + n) * 2u;
        char *more = (char *)realloc(d->bytes, cap);
        if (!more) return;
        d->bytes = more;
        d->cap = cap;
    }
    memcpy(d->bytes + d->len, size, head);
    memcpy(d->bytes + d->len + head, path, n);
    d->len += head + n;
}

// Takes the draft over. False where there was nothing in it.
static inline bool ui_files_hold(uint64_t host, UiFilesDraft *d) {
    UiFilesHeld *one = d->len > 0u ? (UiFilesHeld *)malloc(sizeof *one) : NULL;
    if (!one) {
        free(d->bytes);
        *d = (UiFilesDraft){0};
        return false;
    }
    *one = (UiFilesHeld){ .host = host, .bytes = d->bytes, .len = d->len };
    *d = (UiFilesDraft){0};
    pthread_mutex_lock(&ui_files_mu);
    UiFilesHeld **at = &ui_files_first;
    while (*at) at = &(*at)->next;
    *at = one;
    pthread_mutex_unlock(&ui_files_mu);
    return true;
}

static inline uint64_t ui_files_take(uint64_t host, uint8_t *out, uint64_t cap) {
    pthread_mutex_lock(&ui_files_mu);
    UiFilesHeld **at = &ui_files_first;
    while (*at && (*at)->host != host) at = &(*at)->next;
    UiFilesHeld *one = *at;
    uint64_t n = one ? (uint64_t)one->len : 0uLL;
    if (one && out && cap >= n) {
        memcpy(out, one->bytes, one->len);
        *at = one->next;
        free(one->bytes);
        free(one);
    }
    pthread_mutex_unlock(&ui_files_mu);
    return n;
}

// For a window that closes.
static inline void ui_files_forget(uint64_t host) {
    pthread_mutex_lock(&ui_files_mu);
    for (UiFilesHeld **at = &ui_files_first; *at;) {
        UiFilesHeld *one = *at;
        if (one->host != host) { at = &one->next; continue; }
        *at = one->next;
        free(one->bytes);
        free(one);
    }
    pthread_mutex_unlock(&ui_files_mu);
}
