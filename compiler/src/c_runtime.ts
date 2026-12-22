// C runtime prelude included in every generated C file.

export const C_RUNTIME = `#include <dirent.h>
#include <errno.h>
#include <inttypes.h>
#include <math.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <sys/types.h>

static void vel_oom(void) {
    fputs("runtime error: out of memory\\n", stderr);
    exit(1);
}

static int64_t vel_idiv(int64_t a, int64_t b) {
    if (b == 0) {
        fputs("runtime error: division by zero\\n", stderr);
        exit(1);
    }
    if (a == INT64_MIN && b == -1) {
        return INT64_MIN;
    }
    return a / b;
}

static int64_t vel_irem(int64_t a, int64_t b) {
    if (b == 0) {
        fputs("runtime error: remainder by zero\\n", stderr);
        exit(1);
    }
    if (a == INT64_MIN && b == -1) {
        return 0;
    }
    return a % b;
}

static void vel_print_i64(int64_t v) {
    printf("%" PRId64 "\\n", v);
}

static void vel_print_f64(double v) {
    printf("%.15g\\n", v);
}

static void vel_print_bool(bool v) {
    puts(v ? "true" : "false");
}

static void vel_print_str(const char* v) {
    puts(v);
}

static void vel_assert(bool c, int64_t line, const char* msg) {
    if (!c) {
        if (msg) {
            fprintf(stderr, "runtime error: assertion failed at line %" PRId64 ": %s\\n", line, msg);
        } else {
            fprintf(stderr, "runtime error: assertion failed at line %" PRId64 "\\n", line);
        }
        exit(1);
    }
}

static const char* vel_str_i64(int64_t v) {
    char* buf = (char*)malloc(32);
    if (!buf) {
        vel_oom();
    }
    snprintf(buf, 32, "%" PRId64, v);
    return buf;
}

static const char* vel_str_f64(double v) {
    char* buf = (char*)malloc(40);
    if (!buf) {
        vel_oom();
    }
    snprintf(buf, 40, "%.15g", v);
    return buf;
}

static const char* vel_str_bool(bool v) {
    return v ? "true" : "false";
}

static const char* vel_str_concat(const char* a, const char* b) {
    size_t la = strlen(a);
    size_t lb = strlen(b);
    char* out = (char*)malloc(la + lb + 1);
    if (!out) {
        vel_oom();
    }
    memcpy(out, a, la);
    memcpy(out + la, b, lb);
    out[la + lb] = '\\0';
    return out;
}

static int64_t vel_f64_to_i64(double v) {
    if (v != v || v >= 9223372036854775808.0 || v < -9223372036854775808.0) {
        fputs("runtime error: Float value is out of the Int range\\n", stderr);
        exit(1);
    }
    return (int64_t)v;
}

static void vel_parse_fail(const char* what, const char* s) {
    fprintf(stderr, "runtime error: cannot convert \\"%s\\" to %s\\n", s, what);
    exit(1);
}

static int64_t vel_str_to_i64(const char* s) {
    errno = 0;
    char* end = NULL;
    long long v = strtoll(s, &end, 10);
    if (end == s) {
        vel_parse_fail("Int", s);
    }
    while (*end == ' ' || *end == '\\t' || *end == '\\n' || *end == '\\r') {
        end++;
    }
    if (*end != '\\0' || errno == ERANGE) {
        vel_parse_fail("Int", s);
    }
    return (int64_t)v;
}

static bool vel_try_parse_i64(const char* s, int64_t* out) {
    errno = 0;
    char* end = NULL;
    long long v = strtoll(s, &end, 10);
    if (end == s) return false;
    while (*end == ' ' || *end == '\\t' || *end == '\\n' || *end == '\\r') end++;
    if (*end != '\\0' || errno == ERANGE) return false;
    *out = (int64_t)v;
    return true;
}

static double vel_str_to_f64(const char* s) {
    errno = 0;
    char* end = NULL;
    double v = strtod(s, &end);
    if (end == s) {
        vel_parse_fail("Float", s);
    }
    while (*end == ' ' || *end == '\\t' || *end == '\\n' || *end == '\\r') {
        end++;
    }
    if (*end != '\\0' || errno == ERANGE) {
        vel_parse_fail("Float", s);
    }
    return v;
}

static bool vel_try_parse_f64(const char* s, double* out) {
    errno = 0;
    char* end = NULL;
    double v = strtod(s, &end);
    if (end == s) return false;
    while (*end == ' ' || *end == '\\t' || *end == '\\n' || *end == '\\r') end++;
    if (*end != '\\0' || errno == ERANGE || !isfinite(v)) return false;
    *out = v;
    return true;
}

static int64_t vel_parse_i64_or(const char* s, int64_t fallback) {
    int64_t v = 0;
    return vel_try_parse_i64(s, &v) ? v : fallback;
}

static double vel_parse_f64_or(const char* s, double fallback) {
    double v = 0.0;
    return vel_try_parse_f64(s, &v) ? v : fallback;
}

static void vel_panic(const char* msg) {
    fprintf(stderr, "panic: %s\\n", msg);
    exit(1);
}

/* Lists: a handle is shared between copies (reference semantics). Memory is not freed yet. */
typedef struct {
    int64_t len;
    int64_t cap;
    int64_t elem_size;
    void* data;
} Vel_ListHeader;
typedef Vel_ListHeader* Vel_List;

static Vel_List vel_list_new(int64_t elem_size) {
    Vel_List h = (Vel_List)malloc(sizeof(Vel_ListHeader));
    if (!h) {
        vel_oom();
    }
    h->len = 0;
    h->cap = 0;
    h->elem_size = elem_size;
    h->data = NULL;
    return h;
}

static void vel_list_push(Vel_List h, const void* elem) {
    if (h->len == h->cap) {
        int64_t cap = h->cap == 0 ? 4 : h->cap * 2;
        void* data = realloc(h->data, (size_t)(cap * h->elem_size));
        if (!data) {
            vel_oom();
        }
        h->data = data;
        h->cap = cap;
    }
    memcpy((char*)h->data + h->len * h->elem_size, elem, (size_t)h->elem_size);
    h->len += 1;
}

static void* vel_list_at(Vel_List h, int64_t i) {
    if (i < 0 || i >= h->len) {
        fprintf(stderr, "runtime error: list index %" PRId64 " is out of range (length %" PRId64 ")\\n", i, h->len);
        exit(1);
    }
    return (char*)h->data + i * h->elem_size;
}

static int64_t vel_list_len(Vel_List h) {
    return h->len;
}

/* v0.12 standard library helpers: text, list mutations and math. */
static char* vel_copy_bytes(const char* s, size_t n) {
    char* out = (char*)malloc(n + 1);
    if (!out) vel_oom();
    if (n > 0) memcpy(out, s, n);
    out[n] = '\\0';
    return out;
}

static int vel_utf8_len(unsigned char c) {
    if (c < 0x80) return 1;
    if ((c & 0xE0) == 0xC0) return 2;
    if ((c & 0xF0) == 0xE0) return 3;
    if ((c & 0xF8) == 0xF0) return 4;
    return 1;
}

static const char* vel_str_slice(const char* s, int64_t start, int64_t end) {
    int64_t n = (int64_t)strlen(s);
    if (start < 0) start = 0;
    if (end > n) end = n;
    if (start >= end) return vel_copy_bytes(s, 0);
    return vel_copy_bytes(s + start, (size_t)(end - start));
}

static const char* vel_str_char_at(const char* s, int64_t i) {
    int64_t n = (int64_t)strlen(s);
    if (i < 0 || i >= n) return vel_copy_bytes(s, 0);
    unsigned char c = (unsigned char)s[i];
    if ((c & 0xC0) == 0x80) return vel_copy_bytes(s, 0);
    int len = vel_utf8_len(c);
    if (i + len > n) len = 1;
    return vel_copy_bytes(s + i, (size_t)len);
}

static const char* vel_str_trim(const char* s) {
    const char* a = s;
    while (*a == ' ' || *a == '\\t' || *a == '\\n' || *a == '\\r') a++;
    const char* b = s + strlen(s);
    while (b > a && (b[-1] == ' ' || b[-1] == '\\t' || b[-1] == '\\n' || b[-1] == '\\r')) b--;
    return vel_copy_bytes(a, (size_t)(b - a));
}

static const char* vel_str_upper(const char* s) {
    size_t n = strlen(s);
    char* out = vel_copy_bytes(s, n);
    for (size_t i = 0; i < n; i++) {
        if (out[i] >= 'a' && out[i] <= 'z') out[i] = (char)(out[i] - 'a' + 'A');
    }
    return out;
}

static const char* vel_str_lower(const char* s) {
    size_t n = strlen(s);
    char* out = vel_copy_bytes(s, n);
    for (size_t i = 0; i < n; i++) {
        if (out[i] >= 'A' && out[i] <= 'Z') out[i] = (char)(out[i] - 'A' + 'a');
    }
    return out;
}

static int64_t vel_str_index_of(const char* s, const char* sub) {
    const char* p = strstr(s, sub);
    return p ? (int64_t)(p - s) : -1;
}

static bool vel_str_contains(const char* s, const char* sub) {
    return strstr(s, sub) != NULL;
}

static bool vel_str_starts_with(const char* s, const char* prefix) {
    size_t n = strlen(prefix);
    return strncmp(s, prefix, n) == 0;
}

static bool vel_str_ends_with(const char* s, const char* suffix) {
    size_t n = strlen(s);
    size_t m = strlen(suffix);
    return m <= n && memcmp(s + n - m, suffix, m) == 0;
}

static const char* vel_str_replace(const char* s, const char* from, const char* to) {
    size_t from_len = strlen(from);
    if (from_len == 0) return vel_copy_bytes(s, strlen(s));
    size_t to_len = strlen(to);
    size_t cap = strlen(s) + 16;
    char* out = (char*)malloc(cap);
    if (!out) vel_oom();
    size_t len = 0;
    const char* cur = s;
    while (true) {
        const char* hit = strstr(cur, from);
        size_t chunk = hit ? (size_t)(hit - cur) : strlen(cur);
        if (len + chunk + to_len + 1 > cap) {
            while (len + chunk + to_len + 1 > cap) cap *= 2;
            out = (char*)realloc(out, cap);
            if (!out) vel_oom();
        }
        memcpy(out + len, cur, chunk);
        len += chunk;
        if (!hit) break;
        memcpy(out + len, to, to_len);
        len += to_len;
        cur = hit + from_len;
    }
    out[len] = '\\0';
    return out;
}

static Vel_List vel_str_split(const char* s, const char* sep);
static const char* vel_str_join(Vel_List xs, const char* sep);

static bool vel_list_compare_elem(const void* a, const void* b, int kind) {
    if (kind == 0) return *(const int64_t*)a == *(const int64_t*)b;
    if (kind == 1) return *(const double*)a == *(const double*)b;
    if (kind == 2) return *(const bool*)a == *(const bool*)b;
    return strcmp(*(const char* const*)a, *(const char* const*)b) == 0;
}

static int64_t vel_list_index_of_kind(Vel_List h, const void* value, int kind) {
    for (int64_t i = 0; i < h->len; i++) {
        if (vel_list_compare_elem((const char*)h->data + i * h->elem_size, value, kind)) return i;
    }
    return -1;
}

static void vel_list_pop(Vel_List h, void* out) {
    if (h->len <= 0) {
        fputs("runtime error: cannot pop from an empty list\\n", stderr);
        exit(1);
    }
    h->len -= 1;
    memcpy(out, (char*)h->data + h->len * h->elem_size, (size_t)h->elem_size);
}

static void vel_list_insert(Vel_List h, int64_t index, const void* elem) {
    if (index < 0 || index > h->len) {
        fprintf(stderr, "runtime error: insert index %" PRId64 " is out of range (length %" PRId64 ")\\n", index, h->len);
        exit(1);
    }
    if (h->len == h->cap) {
        int64_t cap = h->cap == 0 ? 4 : h->cap * 2;
        void* data = realloc(h->data, (size_t)(cap * h->elem_size));
        if (!data) vel_oom();
        h->data = data;
        h->cap = cap;
    }
    char* p = (char*)h->data;
    memmove(p + (index + 1) * h->elem_size, p + index * h->elem_size, (size_t)((h->len - index) * h->elem_size));
    memcpy(p + index * h->elem_size, elem, (size_t)h->elem_size);
    h->len += 1;
}

static void vel_list_remove_at(Vel_List h, int64_t index, void* out) {
    if (index < 0 || index >= h->len) {
        fprintf(stderr, "runtime error: remove_at index %" PRId64 " is out of range (length %" PRId64 ")\\n", index, h->len);
        exit(1);
    }
    char* p = (char*)h->data;
    memcpy(out, p + index * h->elem_size, (size_t)h->elem_size);
    memmove(p + index * h->elem_size, p + (index + 1) * h->elem_size, (size_t)((h->len - index - 1) * h->elem_size));
    h->len -= 1;
}

static Vel_List vel_list_new_copy(Vel_List h, int64_t count) {
    Vel_List out = vel_list_new(h->elem_size);
    if (count <= 0) return out;
    out->data = malloc((size_t)(count * h->elem_size));
    if (!out->data) vel_oom();
    out->cap = count;
    out->len = 0;
    return out;
}

static Vel_List vel_list_copy(Vel_List h) {
    Vel_List out = vel_list_new_copy(h, h->len);
    if (h->len > 0) memcpy(out->data, h->data, (size_t)(h->len * h->elem_size));
    out->len = h->len;
    return out;
}

static Vel_List vel_list_reverse(Vel_List h) {
    Vel_List out = vel_list_new_copy(h, h->len);
    for (int64_t i = 0; i < h->len; i++) {
        memcpy((char*)out->data + i * h->elem_size, (char*)h->data + (h->len - 1 - i) * h->elem_size, (size_t)h->elem_size);
    }
    out->len = h->len;
    return out;
}

static Vel_List vel_list_slice(Vel_List h, int64_t start, int64_t end) {
    if (start < 0) start = 0;
    if (end > h->len) end = h->len;
    if (start >= end) return vel_list_new_copy(h, 0);
    int64_t count = end - start;
    Vel_List out = vel_list_new_copy(h, count);
    memcpy(out->data, (char*)h->data + start * h->elem_size, (size_t)(count * h->elem_size));
    out->len = count;
    return out;
}

static bool vel_sort_less(const void* a, const void* b, int kind) {
    if (kind == 0) return *(const int64_t*)a < *(const int64_t*)b;
    if (kind == 1) return *(const double*)a < *(const double*)b;
    return strcmp(*(const char* const*)a, *(const char* const*)b) < 0;
}

static Vel_List vel_list_sorted(Vel_List h, int kind) {
    Vel_List out = vel_list_copy(h);
    char* data = (char*)out->data;
    char* key = (char*)malloc((size_t)out->elem_size);
    if (!key) vel_oom();
    for (int64_t i = 1; i < out->len; i++) {
        memcpy(key, data + i * out->elem_size, (size_t)out->elem_size);
        int64_t j = i - 1;
        while (j >= 0 && vel_sort_less(key, data + j * out->elem_size, kind)) {
            memcpy(data + (j + 1) * out->elem_size, data + j * out->elem_size, (size_t)out->elem_size);
            j--;
        }
        memcpy(data + (j + 1) * out->elem_size, key, (size_t)out->elem_size);
    }
    free(key);
    return out;
}

static Vel_List vel_str_split(const char* s, const char* sep) {
    Vel_List out = vel_list_new((int64_t)sizeof(const char*));
    size_t n = strlen(s);
    if (n == 0) return out;
    size_t sep_len = strlen(sep);
    if (sep_len == 0) {
        size_t i = 0;
        while (i < n) {
            int len = vel_utf8_len((unsigned char)s[i]);
            if (i + (size_t)len > n) len = 1;
            const char* part = vel_copy_bytes(s + i, (size_t)len);
            vel_list_push(out, &part);
            i += (size_t)len;
        }
        return out;
    }
    const char* cur = s;
    while (true) {
        const char* hit = strstr(cur, sep);
        size_t len = hit ? (size_t)(hit - cur) : strlen(cur);
        const char* part = vel_copy_bytes(cur, len);
        vel_list_push(out, &part);
        if (!hit) break;
        cur = hit + sep_len;
    }
    return out;
}

static const char* vel_str_join(Vel_List xs, const char* sep) {
    size_t total = 0;
    size_t sep_len = strlen(sep);
    for (int64_t i = 0; i < xs->len; i++) {
        const char* item = *(const char* const*)((char*)xs->data + i * xs->elem_size);
        total += strlen(item);
        if (i + 1 < xs->len) total += sep_len;
    }
    char* out = (char*)malloc(total + 1);
    if (!out) vel_oom();
    size_t pos = 0;
    for (int64_t i = 0; i < xs->len; i++) {
        const char* item = *(const char* const*)((char*)xs->data + i * xs->elem_size);
        size_t len = strlen(item);
        memcpy(out + pos, item, len);
        pos += len;
        if (i + 1 < xs->len) {
            memcpy(out + pos, sep, sep_len);
            pos += sep_len;
        }
    }
    out[pos] = '\\0';
    return out;
}

static uint64_t vel_random_bits(int64_t seed) {
    uint64_t x = (uint64_t)seed;
    x += UINT64_C(0x9E3779B97F4A7C15);
    x = (x ^ (x >> 30)) * UINT64_C(0xBF58476D1CE4E5B9);
    x = (x ^ (x >> 27)) * UINT64_C(0x94D049BB133111EB);
    return x ^ (x >> 31);
}

static double vel_random(int64_t seed) {
    uint64_t bits = vel_random_bits(seed);
    return (double)(bits >> 11) * (1.0 / 9007199254740992.0);
}

static const char* vel_from_codepoint(int64_t cp) {
    if (cp < 0 || cp > 0x10FFFF || (cp >= 0xD800 && cp <= 0xDFFF)) return vel_copy_bytes("", 0);
    unsigned char buf[5];
    size_t n = 0;
    if (cp < 0x80) {
        buf[n++] = (unsigned char)cp;
    } else if (cp < 0x800) {
        buf[n++] = (unsigned char)(0xC0 | (cp >> 6));
        buf[n++] = (unsigned char)(0x80 | (cp & 0x3F));
    } else if (cp < 0x10000) {
        buf[n++] = (unsigned char)(0xE0 | (cp >> 12));
        buf[n++] = (unsigned char)(0x80 | ((cp >> 6) & 0x3F));
        buf[n++] = (unsigned char)(0x80 | (cp & 0x3F));
    } else {
        buf[n++] = (unsigned char)(0xF0 | (cp >> 18));
        buf[n++] = (unsigned char)(0x80 | ((cp >> 12) & 0x3F));
        buf[n++] = (unsigned char)(0x80 | ((cp >> 6) & 0x3F));
        buf[n++] = (unsigned char)(0x80 | (cp & 0x3F));
    }
    return vel_copy_bytes((const char*)buf, n);
}

typedef struct Vel_Closure {
    void* fn;
    unsigned char env[];
} Vel_Closure;
typedef Vel_Closure* Vel_Fn;

static Vel_Fn vel_closure_new(void* fn, size_t env_size) {
    Vel_Closure* c = (Vel_Closure*)malloc(sizeof(Vel_Closure) + env_size);
    if (!c) {
        vel_oom();
    }
    c->fn = fn;
    memset(c->env, 0, env_size);
    return c;
}

/* v0.13 std/io helpers (native C back end only). */
static int vel_io_argc = 0;
static char** vel_io_argv = NULL;

static void vel_io_fail(const char* op, const char* path) {
    fprintf(stderr, "runtime error: io::%s: %s", op, strerror(errno));
    if (path != NULL && path[0] != '\\0') fprintf(stderr, " \\"%s\\"", path);
    fputc('\\n', stderr);
    exit(1);
}

static void vel_io_set_args(int argc, char** argv) {
    vel_io_argc = argc;
    vel_io_argv = argv;
}

static Vel_List vel_io_args(void) {
    Vel_List out = vel_list_new((int64_t)sizeof(const char*));
    for (int i = 1; i < vel_io_argc; i++) {
        const char* a = vel_copy_bytes(vel_io_argv[i], strlen(vel_io_argv[i]));
        vel_list_push(out, &a);
    }
    return out;
}

static const char* vel_io_env(const char* name) {
    const char* v = getenv(name);
    return v ? v : "";
}

static const char* vel_io_read_line(void) {
    size_t cap = 128;
    size_t len = 0;
    char* buf = (char*)malloc(cap);
    if (!buf) vel_oom();
    int c;
    while ((c = fgetc(stdin)) != EOF && c != '\\n') {
        if (len + 2 > cap) {
            cap *= 2;
            buf = (char*)realloc(buf, cap);
            if (!buf) vel_oom();
        }
        buf[len++] = (char)c;
    }
    if (len > 0 && buf[len - 1] == '\\r') len--;
    buf[len] = '\\0';
    return buf;
}

static void vel_io_print(const char* text) {
    fputs(text, stdout);
    fflush(stdout);
}

static void vel_io_eprintln(const char* text) {
    fputs(text, stderr);
    fputc('\\n', stderr);
    fflush(stderr);
}

static const char* vel_io_read_file(const char* path) {
    FILE* f = fopen(path, "rb");
    if (!f) vel_io_fail("read_file", path);
    size_t cap = 4096;
    size_t len = 0;
    char* buf = (char*)malloc(cap);
    if (!buf) vel_oom();
    for (;;) {
        if (len + 1 >= cap) {
            cap *= 2;
            buf = (char*)realloc(buf, cap);
            if (!buf) vel_oom();
        }
        size_t n = fread(buf + len, 1, cap - len - 1, f);
        len += n;
        if (n == 0) break;
    }
    if (ferror(f)) {
        fclose(f);
        free(buf);
        errno = EIO;
        vel_io_fail("read_file", path);
    }
    fclose(f);
    buf[len] = '\\0';
    return buf;
}

static bool vel_io_try_read_file(const char* path, const char** out, const char** err) {
    FILE* f = fopen(path, "rb");
    if (!f) {
        *err = vel_str_concat("io::read_file: ", strerror(errno));
        return false;
    }
    size_t cap = 4096;
    size_t len = 0;
    char* buf = (char*)malloc(cap);
    if (!buf) vel_oom();
    for (;;) {
        if (len + 1 >= cap) {
            cap *= 2;
            buf = (char*)realloc(buf, cap);
            if (!buf) vel_oom();
        }
        size_t n = fread(buf + len, 1, cap - len - 1, f);
        len += n;
        if (n == 0) break;
    }
    if (ferror(f)) {
        int saved = errno ? errno : EIO;
        fclose(f);
        free(buf);
        *err = vel_str_concat("io::read_file: ", strerror(saved));
        return false;
    }
    fclose(f);
    buf[len] = '\\0';
    *out = buf;
    return true;
}

static void vel_io_write_file(const char* path, const char* text, int append) {
    FILE* f = fopen(path, append ? "ab" : "wb");
    if (!f) vel_io_fail("write_file", path);
    size_t n = strlen(text);
    if (n > 0 && fwrite(text, 1, n, f) != n) {
        int saved = errno;
        fclose(f);
        errno = saved;
        vel_io_fail("write_file", path);
    }
    if (fclose(f) != 0) vel_io_fail("write_file", path);
}

static bool vel_io_try_write_file(const char* path, const char* text, int append, const char** err) {
    FILE* f = fopen(path, append ? "ab" : "wb");
    if (!f) {
        *err = vel_str_concat("io::write_file: ", strerror(errno));
        return false;
    }
    size_t n = strlen(text);
    if (n > 0 && fwrite(text, 1, n, f) != n) {
        int saved = errno ? errno : EIO;
        fclose(f);
        *err = vel_str_concat("io::write_file: ", strerror(saved));
        return false;
    }
    if (fclose(f) != 0) {
        *err = vel_str_concat("io::write_file: ", strerror(errno));
        return false;
    }
    *err = NULL;
    return true;
}

static bool vel_io_file_exists(const char* path) {
    struct stat st;
    return stat(path, &st) == 0;
}

static void vel_io_remove_file(const char* path) {
    if (remove(path) != 0) vel_io_fail("remove_file", path);
}

static void vel_io_make_dir(const char* path) {
    if (path == NULL || path[0] == '\\0') {
        errno = EINVAL;
        vel_io_fail("make_dir", path ? path : "");
    }
    char* tmp = vel_copy_bytes(path, strlen(path));
    size_t len = strlen(tmp);
    while (len > 1 && tmp[len - 1] == '/') {
        tmp[--len] = '\\0';
    }
    for (char* p = tmp + 1; *p; p++) {
        if (*p == '/') {
            *p = '\\0';
            if (mkdir(tmp, 0777) != 0) {
                struct stat st;
                if (errno != EEXIST || stat(tmp, &st) != 0 || !S_ISDIR(st.st_mode)) {
                    free(tmp);
                    vel_io_fail("make_dir", path);
                }
            }
            *p = '/';
        }
    }
    if (mkdir(tmp, 0777) != 0) {
        struct stat st;
        if (errno != EEXIST || stat(tmp, &st) != 0 || !S_ISDIR(st.st_mode)) {
            free(tmp);
            vel_io_fail("make_dir", path);
        }
    }
    free(tmp);
}

static int vel_io_cmp_str(const void* a, const void* b) {
    const char* sa = *(const char* const*)a;
    const char* sb = *(const char* const*)b;
    return strcmp(sa, sb);
}

static Vel_List vel_io_list_dir(const char* path) {
    DIR* d = opendir(path);
    if (!d) vel_io_fail("list_dir", path);
    Vel_List out = vel_list_new((int64_t)sizeof(const char*));
    struct dirent* e;
    errno = 0;
    while ((e = readdir(d)) != NULL) {
        if (strcmp(e->d_name, ".") == 0 || strcmp(e->d_name, "..") == 0) continue;
        const char* name = vel_copy_bytes(e->d_name, strlen(e->d_name));
        vel_list_push(out, &name);
    }
    if (errno != 0) {
        int saved = errno;
        closedir(d);
        errno = saved;
        vel_io_fail("list_dir", path);
    }
    closedir(d);
    if (out->len > 1) qsort(out->data, (size_t)out->len, (size_t)out->elem_size, vel_io_cmp_str);
    return out;
}

/* v0.16 collections: insertion-ordered hash table shared by Map and Set. */
typedef struct {
    int64_t len;
    int64_t cap;
    int64_t bucket_cap;
    int64_t key_kind;
    int64_t key_size;
    int64_t val_size;
    void* keys;
    void* vals;
    int32_t* buckets;
} Vel_MapHeader;
typedef Vel_MapHeader* Vel_Map;

static uint64_t vel_map_mix(uint64_t x) {
    x ^= x >> 30;
    x *= UINT64_C(0xbf58476d1ce4e5b9);
    x ^= x >> 27;
    x *= UINT64_C(0x94d049bb133111eb);
    x ^= x >> 31;
    return x;
}

static uint64_t vel_map_hash_key(const void* key, int64_t kind) {
    if (kind == 2) {
        const char* s = NULL;
        memcpy(&s, key, sizeof(s));
        uint64_t h = UINT64_C(1469598103934665603);
        for (size_t i = 0; s[i] != '\0'; i++) {
            h ^= (unsigned char)s[i];
            h *= UINT64_C(1099511628211);
        }
        return vel_map_mix(h);
    }
    if (kind == 1) {
        double d = 0.0;
        memcpy(&d, key, sizeof(d));
        if (d == 0.0) return 0;
        uint64_t bits = 0;
        memcpy(&bits, &d, sizeof(bits));
        return vel_map_mix(bits);
    }
    int64_t v = 0;
    memcpy(&v, key, sizeof(v));
    return vel_map_mix((uint64_t)v);
}

static bool vel_map_key_eq(const void* a, const void* b, int64_t kind) {
    if (kind == 2) {
        const char* sa = NULL;
        const char* sb = NULL;
        memcpy(&sa, a, sizeof(sa));
        memcpy(&sb, b, sizeof(sb));
        return strcmp(sa, sb) == 0;
    }
    if (kind == 1) {
        double da = 0.0;
        double db = 0.0;
        memcpy(&da, a, sizeof(da));
        memcpy(&db, b, sizeof(db));
        return da == db;
    }
    return memcmp(a, b, sizeof(int64_t)) == 0;
}

static Vel_Map vel_map_new(int64_t key_kind, int64_t key_size, int64_t val_size) {
    Vel_Map h = (Vel_Map)calloc(1, sizeof(Vel_MapHeader));
    if (!h) vel_oom();
    h->key_kind = key_kind;
    h->key_size = key_size;
    h->val_size = val_size;
    return h;
}

static int64_t vel_map_len(Vel_Map h) {
    return h ? h->len : 0;
}

static void vel_map_rehash(Vel_Map h, int64_t bucket_cap) {
    int32_t* next = (int32_t*)calloc((size_t)bucket_cap, sizeof(int32_t));
    if (!next && bucket_cap > 0) vel_oom();
    for (int64_t i = 0; i < h->len; i++) {
        const void* key = (const char*)h->keys + (size_t)i * (size_t)h->key_size;
        uint64_t hash = vel_map_hash_key(key, h->key_kind);
        int64_t b = (int64_t)(hash & (uint64_t)(bucket_cap - 1));
        while (next[b] != 0) b = (b + 1) & (bucket_cap - 1);
        next[b] = (int32_t)(i + 1);
    }
    free(h->buckets);
    h->buckets = next;
    h->bucket_cap = bucket_cap;
}

static int64_t vel_map_find(Vel_Map h, const void* key) {
    if (h == NULL || h->bucket_cap == 0) return -1;
    int64_t mask = h->bucket_cap - 1;
    int64_t b = (int64_t)(vel_map_hash_key(key, h->key_kind) & (uint64_t)mask);
    for (;;) {
        int32_t slot = h->buckets[b];
        if (slot == 0) return -1;
        int64_t idx = (int64_t)slot - 1;
        const void* stored = (const char*)h->keys + (size_t)idx * (size_t)h->key_size;
        if (vel_map_key_eq(stored, key, h->key_kind)) return idx;
        b = (b + 1) & mask;
    }
}

static bool vel_map_insert(Vel_Map h, const void* key, const void* val, void* old_val) {
    if (h == NULL) return false;
    if (h->bucket_cap == 0 || h->len + 1 > (h->bucket_cap * 3) / 4) {
        vel_map_rehash(h, h->bucket_cap == 0 ? 8 : h->bucket_cap * 2);
    }
    if (h->len == h->cap) {
        int64_t cap = h->cap == 0 ? 4 : h->cap * 2;
        void* keys = realloc(h->keys, (size_t)cap * (size_t)h->key_size);
        if (!keys) vel_oom();
        h->keys = keys;
        void* vals = realloc(h->vals, (size_t)cap * (size_t)h->val_size);
        if (!vals) vel_oom();
        h->vals = vals;
        h->cap = cap;
    }
    int64_t found = vel_map_find(h, key);
    if (found >= 0) {
        void* dst = (char*)h->vals + (size_t)found * (size_t)h->val_size;
        if (old_val) memcpy(old_val, dst, (size_t)h->val_size);
        memcpy(dst, val, (size_t)h->val_size);
        return true;
    }
    int64_t idx = h->len;
    memcpy((char*)h->keys + (size_t)idx * (size_t)h->key_size, key, (size_t)h->key_size);
    memcpy((char*)h->vals + (size_t)idx * (size_t)h->val_size, val, (size_t)h->val_size);
    h->len += 1;
    int64_t mask = h->bucket_cap - 1;
    int64_t b = (int64_t)(vel_map_hash_key(key, h->key_kind) & (uint64_t)mask);
    while (h->buckets[b] != 0) b = (b + 1) & mask;
    h->buckets[b] = (int32_t)(idx + 1);
    return false;
}

static bool vel_map_get(Vel_Map h, const void* key, void* out) {
    int64_t idx = vel_map_find(h, key);
    if (idx < 0) return false;
    memcpy(out, (char*)h->vals + (size_t)idx * (size_t)h->val_size, (size_t)h->val_size);
    return true;
}

static bool vel_map_contains(Vel_Map h, const void* key) {
    return vel_map_find(h, key) >= 0;
}

static bool vel_map_remove(Vel_Map h, const void* key, void* old_key, void* old_val) {
    int64_t idx = vel_map_find(h, key);
    if (idx < 0) return false;
    if (old_key) memcpy(old_key, (char*)h->keys + (size_t)idx * (size_t)h->key_size, (size_t)h->key_size);
    if (old_val) memcpy(old_val, (char*)h->vals + (size_t)idx * (size_t)h->val_size, (size_t)h->val_size);
    for (int64_t i = idx; i + 1 < h->len; i++) {
        memcpy((char*)h->keys + (size_t)i * (size_t)h->key_size, (char*)h->keys + (size_t)(i + 1) * (size_t)h->key_size, (size_t)h->key_size);
        memcpy((char*)h->vals + (size_t)i * (size_t)h->val_size, (char*)h->vals + (size_t)(i + 1) * (size_t)h->val_size, (size_t)h->val_size);
    }
    h->len -= 1;
    if (h->bucket_cap > 0) vel_map_rehash(h, h->bucket_cap);
    return true;
}

static void vel_map_clear(Vel_Map h) {
    if (h == NULL) return;
    h->len = 0;
    if (h->buckets && h->bucket_cap > 0) memset(h->buckets, 0, (size_t)h->bucket_cap * sizeof(int32_t));
}

static Vel_List vel_map_keys(Vel_Map h) {
    Vel_List out = vel_list_new(h ? h->key_size : (int64_t)sizeof(int64_t));
    if (h) {
        for (int64_t i = 0; i < h->len; i++) {
            vel_list_push(out, (char*)h->keys + (size_t)i * (size_t)h->key_size);
        }
    }
    return out;
}

static Vel_List vel_map_values(Vel_Map h) {
    Vel_List out = vel_list_new(h ? h->val_size : (int64_t)sizeof(int64_t));
    if (h) {
        for (int64_t i = 0; i < h->len; i++) {
            vel_list_push(out, (char*)h->vals + (size_t)i * (size_t)h->val_size);
        }
    }
    return out;
}
`;
