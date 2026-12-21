// C runtime prelude included in every generated C file.

export const C_RUNTIME = `#include <errno.h>
#include <inttypes.h>
#include <math.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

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
`;
