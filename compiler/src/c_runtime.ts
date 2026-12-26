// C runtime prelude included in every generated C file.

export const C_RUNTIME = `#define _POSIX_C_SOURCE 200809L
#include <dirent.h>
#include <errno.h>
#include <inttypes.h>
#include <limits.h>
#include <math.h>
#include <arpa/inet.h>
#include <netdb.h>
#include <netinet/in.h>
#include <poll.h>
#include <signal.h>
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/select.h>
#include <sys/socket.h>
#include <sys/file.h>
#include <sys/stat.h>
#include <sys/types.h>
#include <fcntl.h>
#include <time.h>
#include <unistd.h>

#ifndef MSG_NOSIGNAL
#define MSG_NOSIGNAL 0
#endif

#ifdef VEL_COUNTING_ALLOC
extern void* vel_count_malloc(size_t n);
extern void* vel_count_calloc(size_t n, size_t size);
extern void* vel_count_realloc(void* p, size_t n);
extern void vel_count_free(void* p);
#define VEL_ALLOC(n) vel_count_malloc(n)
#define VEL_CALLOC(n, s) vel_count_calloc((n), (s))
#define VEL_REALLOC(p, n) vel_count_realloc((p), (n))
#define VEL_FREE(p) vel_count_free(p)
#else
#define VEL_ALLOC(n) malloc(n)
#define VEL_CALLOC(n, s) calloc((n), (s))
#define VEL_REALLOC(p, n) realloc((p), (n))
#define VEL_FREE(p) free(p)
#endif

static void vel_oom(void) {
    fputs("runtime error: out of memory\\n", stderr);
    exit(1);
}

/* Managed heap objects: reference counting plus a cycle collector. */
typedef struct Vel_Obj Vel_Obj;
typedef void (*Vel_VisitFn)(Vel_Obj*);
typedef struct Vel_ObjClass {
    void (*drop)(Vel_Obj*);
    void (*free_obj)(Vel_Obj*);
    void (*trace)(Vel_Obj*, Vel_VisitFn);
} Vel_ObjClass;
struct Vel_Obj {
    int64_t refs;
    int64_t kind;
    const Vel_ObjClass* cls;
    Vel_Obj* prev;
    Vel_Obj* next;
    int64_t trial;
    int64_t mark;
};

typedef struct Vel_TypeOps {
    int64_t size;
    void (*clone)(void* dst, const void* src);
    void (*drop)(void* val);
    void (*trace)(void* val, Vel_VisitFn visit);
    bool (*eq)(const void* a, const void* b);
    int64_t (*hash)(const void* val);
} Vel_TypeOps;

static void vel_ops_clone(const Vel_TypeOps* ops, void* dst, const void* src) {
    if (ops->clone) ops->clone(dst, src);
    else memcpy(dst, src, (size_t)ops->size);
}

static void vel_ops_drop(const Vel_TypeOps* ops, void* val) {
    if (ops->drop) ops->drop(val);
}

static void vel_ops_trace(const Vel_TypeOps* ops, void* val, Vel_VisitFn visit) {
    if (ops->trace) ops->trace(val, visit);
}

static bool vel_ops_eq(const Vel_TypeOps* ops, const void* a, const void* b) {
    if (ops->eq) return ops->eq(a, b);
    return memcmp(a, b, (size_t)ops->size) == 0;
}

static int64_t vel_ops_hash(const Vel_TypeOps* ops, const void* val) {
    if (ops->hash) return ops->hash(val);
    return 0;
}

static int64_t vel_hash_bytes(int64_t seed, const void* data, int64_t len) {
    uint64_t h = (uint64_t)seed;
    const unsigned char* p = (const unsigned char*)data;
    for (int64_t i = 0; i < len; i++) {
        h ^= (uint64_t)p[i];
        h *= UINT64_C(1099511628211);
    }
    return (int64_t)h;
}

static int64_t vel_hash_combine(int64_t h, int64_t v) {
    uint64_t x = ((uint64_t)h ^ (uint64_t)v) * UINT64_C(1099511628211);
    x ^= x >> 33;
    return (int64_t)x;
}

static bool vel_eq_Int(const void* a, const void* b) { return *(const int64_t*)a == *(const int64_t*)b; }
static bool vel_eq_Float(const void* a, const void* b) { return *(const double*)a == *(const double*)b; }
static bool vel_eq_Bool(const void* a, const void* b) { return *(const bool*)a == *(const bool*)b; }
static bool vel_eq_String(const void* a, const void* b) {
    const char* sa = NULL;
    const char* sb = NULL;
    memcpy(&sa, a, sizeof(sa));
    memcpy(&sb, b, sizeof(sb));
    if (sa == sb) return true;
    if (!sa || !sb) return false;
    return strcmp(sa, sb) == 0;
}
static int64_t vel_hash_Int(const void* a) {
    int64_t v = 0;
    memcpy(&v, a, sizeof(v));
    return v;
}
static int64_t vel_hash_Float(const void* a) {
    double d = 0.0;
    memcpy(&d, a, sizeof(d));
    if (d == 0.0) return 0;
    int64_t bits = 0;
    memcpy(&bits, &d, sizeof(bits));
    return bits;
}
static int64_t vel_hash_Bool(const void* a) { return *(const bool*)a ? 1 : 0; }
static int64_t vel_hash_String(const void* a) {
    const char* s = NULL;
    memcpy(&s, a, sizeof(s));
    if (!s) return 0;
    return vel_hash_bytes(1469598103934665603, s, (int64_t)strlen(s));
}

static const Vel_TypeOps vel_ops_Int = { (int64_t)sizeof(int64_t), NULL, NULL, NULL, vel_eq_Int, vel_hash_Int };
static const Vel_TypeOps vel_ops_Float = { (int64_t)sizeof(double), NULL, NULL, NULL, vel_eq_Float, vel_hash_Float };
static const Vel_TypeOps vel_ops_Bool = { (int64_t)sizeof(bool), NULL, NULL, NULL, vel_eq_Bool, vel_hash_Bool };
static const Vel_TypeOps vel_ops_Unit = { 1, NULL, NULL, NULL, NULL, NULL };

static Vel_Obj* vel_obj_head = NULL;
static Vel_Obj* vel_obj_tail = NULL;
static int64_t vel_obj_count = 0;
static int64_t vel_alloc_since_gc = 0;
static int64_t vel_gc_limit = 1024;
static Vel_Obj** vel_gc_stack = NULL;
static int64_t vel_gc_top = 0;

static void vel_register(Vel_Obj* o) {
    o->prev = vel_obj_tail;
    o->next = NULL;
    if (vel_obj_tail) vel_obj_tail->next = o;
    else vel_obj_head = o;
    vel_obj_tail = o;
    vel_obj_count += 1;
    vel_alloc_since_gc += 1;
}

static void vel_unregister(Vel_Obj* o) {
    if (o->prev) o->prev->next = o->next;
    else vel_obj_head = o->next;
    if (o->next) o->next->prev = o->prev;
    else vel_obj_tail = o->prev;
    o->prev = NULL;
    o->next = NULL;
    vel_obj_count -= 1;
}

static Vel_Obj* vel_obj_retain(Vel_Obj* o) {
    if (!o) return NULL;
    if (o->refs >= 0) o->refs += 1;
    return o;
}

static void vel_obj_release(Vel_Obj* o) {
    if (!o || o->refs < 0) return;
    o->refs -= 1;
    if (o->refs == 0) {
        vel_unregister(o);
        o->cls->drop(o);
    }
}

static void vel_gc_mark_visit(Vel_Obj* child) {
    if (!child || child->refs < 0 || child->mark != 0) return;
    child->mark = 1;
    vel_gc_stack[vel_gc_top++] = child;
}

static void vel_gc_prune_visit(Vel_Obj* child) {
    if (!child || child->refs < 0 || child->mark == 0) return;
    child->refs -= 1;
}

static void vel_gc_trial_visit(Vel_Obj* child) {
    if (!child || child->refs < 0) return;
    child->trial -= 1;
}

/* Trial deletion over all registered objects. Objects with no external root
   are cyclic garbage; free them as a group without touching each other. */
static void vel_cycle_collect(void) {
    int64_t n = vel_obj_count;
    if (n <= 0) {
        vel_obj_head = NULL;
        vel_obj_tail = NULL;
        vel_obj_count = 0;
        vel_alloc_since_gc = 0;
        return;
    }
    Vel_Obj** all = (Vel_Obj**)VEL_ALLOC((size_t)n * sizeof(Vel_Obj*));
    if (!all) vel_oom();
    Vel_Obj** stack = (Vel_Obj**)VEL_ALLOC((size_t)n * sizeof(Vel_Obj*));
    if (!stack) vel_oom();
    int64_t count = 0;
    for (Vel_Obj* o = vel_obj_head; o; o = o->next) {
        if (count < n) all[count++] = o;
        o->trial = o->refs;
        o->mark = 0;
    }
    n = count;
    /* Count internal references by decrementing each child's trial count. */
    for (int64_t i = 0; i < n; i++) {
        Vel_Obj* o = all[i];
        if (o->cls->trace) o->cls->trace(o, vel_gc_trial_visit);
    }
    vel_gc_stack = stack;
    vel_gc_top = 0;
    for (int64_t i = 0; i < n; i++) {
        Vel_Obj* o = all[i];
        if (o->trial > 0 && o->mark == 0) {
            o->mark = 1;
            vel_gc_stack[vel_gc_top++] = o;
        }
    }
    while (vel_gc_top > 0) {
        Vel_Obj* o = vel_gc_stack[--vel_gc_top];
        if (o->cls->trace) o->cls->trace(o, vel_gc_mark_visit);
    }
    vel_gc_stack = NULL;
    /* Release references from garbage objects to live objects. */
    for (int64_t i = 0; i < n; i++) {
        Vel_Obj* o = all[i];
        if (o->mark == 0 && o->cls->trace) o->cls->trace(o, vel_gc_prune_visit);
    }
    /* Free the garbage group. */
    for (int64_t i = 0; i < n; i++) {
        Vel_Obj* o = all[i];
        if (o->mark == 0) {
            vel_unregister(o);
            o->refs = 0;
            o->cls->free_obj(o);
        }
    }
    VEL_FREE(all);
    VEL_FREE(stack);
    vel_alloc_since_gc = 0;
    vel_gc_limit = vel_obj_count > 1024 ? vel_obj_count : 1024;
}

static void vel_cycle_maybe_collect(void) {
    if (vel_alloc_since_gc >= vel_gc_limit) {
        vel_cycle_collect();
    }
}

/* Strings: data pointer preceded by a Vel_Obj header. Literals are immortal
   static objects with refs = -1 and are not registered. */
typedef struct {
    Vel_Obj obj;
    char data[];
} Vel_StrObj;

#define VEL_STR_HDR(s) ((Vel_Obj*)((char*)(s) - sizeof(Vel_Obj)))

/* One-entry cache for byte_at: strings are immutable and freed memory clears
   the entry, so a scan of the same string costs one strlen plus O(1) per byte. */
static const char* vel_byte_cache_s = NULL;
static int64_t vel_byte_cache_len = -1;

static void vel_str_free_obj(Vel_Obj* o) {
    if ((char*)o + sizeof(Vel_Obj) == vel_byte_cache_s) {
        vel_byte_cache_s = NULL;
        vel_byte_cache_len = -1;
    }
    VEL_FREE(o);
}

static void vel_str_cls_trace(Vel_Obj* o, Vel_VisitFn visit) {
    (void)o;
    (void)visit;
}

static const Vel_ObjClass vel_cls_str = { vel_str_free_obj, vel_str_free_obj, vel_str_cls_trace };

static const char* vel_str_alloc(size_t n) {
    Vel_StrObj* o = (Vel_StrObj*)VEL_ALLOC(sizeof(Vel_Obj) + n + 1);
    if (!o) vel_oom();
    o->obj.refs = 1;
    o->obj.kind = 1;
    o->obj.cls = &vel_cls_str;
    o->obj.prev = NULL;
    o->obj.next = NULL;
    o->obj.trial = 0;
    o->obj.mark = 0;
    vel_register(&o->obj);
    o->data[n] = '\\0';
    return o->data;
}

static const char* vel_str_retain(const char* s) {
    if (!s) return s;
    Vel_Obj* o = VEL_STR_HDR(s);
    if (o->refs >= 0) o->refs += 1;
    return s;
}

static void vel_str_release(const char* s) {
    if (!s) return;
    Vel_Obj* o = VEL_STR_HDR(s);
    if (o->refs < 0) return;
    o->refs -= 1;
    if (o->refs == 0) {
        vel_unregister(o);
        o->cls->drop(o);
    }
}

static void vel_str_clone_val(void* dst, const void* src) {
    const char* s = *(const char* const*)src;
    *(const char**)dst = vel_str_retain(s);
}

static void vel_str_drop_val(void* val) {
    const char* s = *(const char* const*)val;
    vel_str_release(s);
}

static void vel_str_trace_val(void* val, Vel_VisitFn visit) {
    const char* s = *(const char* const*)val;
    if (s) {
        Vel_Obj* o = VEL_STR_HDR(s);
        if (o->refs >= 0) visit(o);
    }
}

static const Vel_TypeOps vel_ops_String = { (int64_t)sizeof(const char*), vel_str_clone_val, vel_str_drop_val, vel_str_trace_val, vel_eq_String, vel_hash_String };

#define VEL_STATIC_STR(name, text) static struct { Vel_Obj obj; char data[sizeof(text)]; } name = { { -1, 1, &vel_cls_str, NULL, NULL, 0, 0 }, text }

VEL_STATIC_STR(vel_rt_true, "true");
VEL_STATIC_STR(vel_rt_false, "false");
VEL_STATIC_STR(vel_rt_empty, "");

static const char* vel_copy_bytes(const char* s, size_t n) {
    const char* out = vel_str_alloc(n);
    if (n > 0) memcpy((char*)out, s, n);
    return out;
}

static const char* vel_str_i64(int64_t v) {
    const char* out = vel_str_alloc(31);
    snprintf((char*)out, 32, "%" PRId64, v);
    return out;
}

static const char* vel_str_f64(double v) {
    const char* out = vel_str_alloc(39);
    snprintf((char*)out, 40, "%.15g", v);
    return out;
}

static int64_t vel_time_now_ms(void) {
    struct timespec ts;
    clock_gettime(CLOCK_REALTIME, &ts);
    return (int64_t)ts.tv_sec * 1000 + (int64_t)(ts.tv_nsec / 1000000);
}

static int64_t vel_time_now_secs(void) {
    struct timespec ts;
    clock_gettime(CLOCK_REALTIME, &ts);
    return (int64_t)ts.tv_sec;
}

static void vel_time_sleep_ms(int64_t ms) {
    if (ms <= 0) return;
    struct timespec req;
    req.tv_sec = (time_t)(ms / 1000);
    req.tv_nsec = (long)((ms % 1000) * 1000000);
    nanosleep(&req, NULL);
}

static const char* vel_str_bool(bool v) {
    return v ? vel_rt_true.data : vel_rt_false.data;
}

static const char* vel_str_concat(const char* a, const char* b) {
    size_t la = strlen(a);
    size_t lb = strlen(b);
    const char* out = vel_str_alloc(la + lb);
    memcpy((char*)out, a, la);
    memcpy((char*)out + la, b, lb);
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

#define VEL_RECURSION_LIMIT 4096
static int64_t vel_call_depth = 0;

static void vel_recursion_fail(int64_t line, const char* file) {
    fprintf(stderr, "error[E0332]: recursion limit exceeded: maximum call depth is %d frames at %s:%" PRId64 "\\n", VEL_RECURSION_LIMIT, file, line);
    exit(1);
}

static void vel_call_enter(int64_t line, const char* file) {
    if (vel_call_depth >= VEL_RECURSION_LIMIT) {
        vel_recursion_fail(line, file);
    }
    vel_call_depth += 1;
}

static void vel_call_leave(void) {
    vel_call_depth -= 1;
}

static void vel_arith_fail(const char* code, const char* msg, int64_t line, const char* file) {
    fprintf(stderr, "%s: %s at %s:%" PRId64 "\\n", code, msg, file, line);
    exit(1);
}

static int64_t vel_iadd(int64_t a, int64_t b, int64_t line, const char* file) {
    int64_t r;
    if (__builtin_add_overflow(a, b, &r)) {
        vel_arith_fail("error[E0330]", "integer overflow: Int addition result does not fit in the signed 64-bit range", line, file);
    }
    return r;
}

static int64_t vel_isub(int64_t a, int64_t b, int64_t line, const char* file) {
    int64_t r;
    if (__builtin_sub_overflow(a, b, &r)) {
        vel_arith_fail("error[E0330]", "integer overflow: Int subtraction result does not fit in the signed 64-bit range", line, file);
    }
    return r;
}

static int64_t vel_imul(int64_t a, int64_t b, int64_t line, const char* file) {
    int64_t r;
    if (__builtin_mul_overflow(a, b, &r)) {
        vel_arith_fail("error[E0330]", "integer overflow: Int multiplication result does not fit in the signed 64-bit range", line, file);
    }
    return r;
}

static int64_t vel_ineg(int64_t a, int64_t line, const char* file) {
    if (a == INT64_MIN) {
        vel_arith_fail("error[E0330]", "integer overflow: Int negation result does not fit in the signed 64-bit range", line, file);
    }
    return -a;
}

static int64_t vel_idiv(int64_t a, int64_t b, int64_t line, const char* file) {
    if (b == 0) {
        vel_arith_fail("error[E0331]", "integer division by zero", line, file);
    }
    if (a == INT64_MIN && b == -1) {
        vel_arith_fail("error[E0330]", "integer overflow: Int division result does not fit in the signed 64-bit range", line, file);
    }
    return a / b;
}

static int64_t vel_irem(int64_t a, int64_t b, int64_t line, const char* file) {
    if (b == 0) {
        vel_arith_fail("error[E0331]", "integer remainder by zero", line, file);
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
    fflush(stdout);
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

/* Lists: shared handle with per-element type operations. */
typedef struct {
    Vel_Obj obj;
    int64_t len;
    int64_t cap;
    int64_t elem_size;
    const Vel_TypeOps* elem_ops;
    void* data;
} Vel_ListHeader;
typedef Vel_ListHeader* Vel_List;

static void vel_list_drop_obj(Vel_Obj* o) {
    Vel_List h = (Vel_List)o;
    if (h->elem_ops && h->elem_ops->drop) {
        for (int64_t i = 0; i < h->len; i++) {
            vel_ops_drop(h->elem_ops, (char*)h->data + i * h->elem_size);
        }
    }
    if (h->data) VEL_FREE(h->data);
    VEL_FREE(h);
}

static void vel_list_free_obj(Vel_Obj* o) {
    Vel_List h = (Vel_List)o;
    if (h->data) VEL_FREE(h->data);
    VEL_FREE(h);
}

static void vel_list_trace_obj(Vel_Obj* o, Vel_VisitFn visit) {
    Vel_List h = (Vel_List)o;
    if (h->elem_ops && h->elem_ops->trace) {
        for (int64_t i = 0; i < h->len; i++) {
            vel_ops_trace(h->elem_ops, (char*)h->data + i * h->elem_size, visit);
        }
    }
}

static const Vel_ObjClass vel_cls_list = { vel_list_drop_obj, vel_list_free_obj, vel_list_trace_obj };

static Vel_List vel_list_new(const Vel_TypeOps* elem_ops) {
    Vel_List h = (Vel_List)VEL_CALLOC(1, sizeof(Vel_ListHeader));
    if (!h) vel_oom();
    h->obj.refs = 1;
    h->obj.kind = 2;
    h->obj.cls = &vel_cls_list;
    vel_register(&h->obj);
    h->elem_size = elem_ops->size;
    h->elem_ops = elem_ops;
    return h;
}

static void vel_list_reserve(Vel_List h, int64_t need) {
    if (need <= h->cap) return;
    int64_t cap = h->cap == 0 ? 4 : h->cap;
    while (cap < need) cap *= 2;
    void* data = VEL_REALLOC(h->data, (size_t)(cap * h->elem_size));
    if (!data) vel_oom();
    h->data = data;
    h->cap = cap;
}

static void vel_list_push(Vel_List h, const void* elem) {
    vel_list_reserve(h, h->len + 1);
    memcpy((char*)h->data + h->len * h->elem_size, elem, (size_t)h->elem_size);
    h->len += 1;
}

static void vel_list_push_clone(Vel_List h, const void* elem) {
    vel_list_reserve(h, h->len + 1);
    vel_ops_clone(h->elem_ops, (char*)h->data + h->len * h->elem_size, elem);
    h->len += 1;
}

static void* vel_list_at(Vel_List h, int64_t i) {
    if (i < 0 || i >= h->len) {
        fprintf(stderr, "runtime error: list index %" PRId64 " is out of range (length %" PRId64 ")\\n", i, h->len);
        exit(1);
    }
    return (char*)h->data + i * h->elem_size;
}

/* Used only for a list index proven in range by loop_bounds.ts. */
static void* vel_list_at_raw(Vel_List h, int64_t i) {
    return (char*)h->data + i * h->elem_size;
}

static int64_t vel_list_len(Vel_List h) {
    return h ? h->len : 0;
}

static void vel_list_clone_val(void* dst, const void* src) {
    Vel_List h = *(Vel_List const*)src;
    *(Vel_List*)dst = h ? (Vel_List)vel_obj_retain(&h->obj) : NULL;
}

static void vel_list_drop_val(void* p) {
    Vel_List h = *(Vel_List*)p;
    if (h) vel_obj_release(&h->obj);
}

static void vel_list_trace_val(void* p, Vel_VisitFn visit) {
    Vel_List h = *(Vel_List*)p;
    if (h) visit(&h->obj);
}

static bool vel_list_eq_val(const void* a, const void* b) {
    Vel_List x = *(Vel_List const*)a;
    Vel_List y = *(Vel_List const*)b;
    if (x == y) return true;
    if (!x || !y || x->len != y->len) return false;
    for (int64_t i = 0; i < x->len; i++) {
        if (!vel_ops_eq(x->elem_ops, (char*)x->data + i * x->elem_size, (char*)y->data + i * y->elem_size)) return false;
    }
    return true;
}

static int64_t vel_list_hash_val(const void* a) {
    Vel_List x = *(Vel_List const*)a;
    if (!x) return 1;
    int64_t h = 1469598103934665603;
    for (int64_t i = 0; i < x->len; i++) {
        h = vel_hash_combine(h, vel_ops_hash(x->elem_ops, (char*)x->data + i * x->elem_size));
    }
    return vel_hash_combine(h, x->len);
}

static const Vel_TypeOps vel_ops_List = { (int64_t)sizeof(Vel_List), vel_list_clone_val, vel_list_drop_val, vel_list_trace_val, vel_list_eq_val, vel_list_hash_val };

/* v0.12 standard library helpers: text, list mutations and math. */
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
    char* out = (char*)vel_copy_bytes(s, n);
    for (size_t i = 0; i < n; i++) {
        if (out[i] >= 'a' && out[i] <= 'z') out[i] = (char)(out[i] - 'a' + 'A');
    }
    return out;
}

static const char* vel_str_lower(const char* s) {
    size_t n = strlen(s);
    char* out = (char*)vel_copy_bytes(s, n);
    for (size_t i = 0; i < n; i++) {
        if (out[i] >= 'A' && out[i] <= 'Z') out[i] = (char)(out[i] - 'A' + 'a');
    }
    return out;
}

static int64_t vel_str_byte_at(const char* s, int64_t i) {
    if (i < 0) return -1;
    if (s != vel_byte_cache_s) {
        vel_byte_cache_s = s;
        vel_byte_cache_len = (int64_t)strlen(s);
    }
    if (i >= vel_byte_cache_len) return -1;
    return (int64_t)(unsigned char)s[i];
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
    char* out = (char*)VEL_ALLOC(cap);
    if (!out) vel_oom();
    size_t len = 0;
    const char* cur = s;
    while (true) {
        const char* hit = strstr(cur, from);
        size_t chunk = hit ? (size_t)(hit - cur) : strlen(cur);
        if (len + chunk + to_len + 1 > cap) {
            while (len + chunk + to_len + 1 > cap) cap *= 2;
            out = (char*)VEL_REALLOC(out, cap);
            if (!out) vel_oom();
        }
        memcpy(out + len, cur, chunk);
        len += chunk;
        if (!hit) break;
        memcpy(out + len, to, to_len);
        len += to_len;
        cur = hit + from_len;
    }
    const char* res = vel_copy_bytes(out, len);
    VEL_FREE(out);
    return res;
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
    vel_list_reserve(h, h->len + 1);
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
    Vel_List out = vel_list_new(h->elem_ops);
    if (count > 0) vel_list_reserve(out, count);
    out->len = 0;
    return out;
}

static Vel_List vel_list_copy(Vel_List h) {
    Vel_List out = vel_list_new_copy(h, h->len);
    for (int64_t i = 0; i < h->len; i++) {
        vel_list_push_clone(out, (char*)h->data + i * h->elem_size);
    }
    return out;
}

static Vel_List vel_list_reverse(Vel_List h) {
    Vel_List out = vel_list_new_copy(h, h->len);
    for (int64_t i = h->len - 1; i >= 0; i--) {
        vel_list_push_clone(out, (char*)h->data + i * h->elem_size);
    }
    return out;
}

static Vel_List vel_list_slice(Vel_List h, int64_t start, int64_t end) {
    if (start < 0) start = 0;
    if (end > h->len) end = h->len;
    Vel_List out = vel_list_new_copy(h, end > start ? end - start : 0);
    for (int64_t i = start; i < end; i++) {
        vel_list_push_clone(out, (char*)h->data + i * h->elem_size);
    }
    return out;
}

static bool vel_sort_less(const void* a, const void* b, int kind) {
    if (kind == 0) return *(const int64_t*)a < *(const int64_t*)b;
    if (kind == 1) return *(const double*)a < *(const double*)b;
    return strcmp(*(const char* const*)a, *(const char* const*)b) < 0;
}

static Vel_List vel_list_sorted(Vel_List h, int kind) {
    Vel_List out = vel_list_copy(h);
    int64_t n = out->len;
    if (n > 1) {
        size_t es = (size_t)out->elem_size;
        char* data = (char*)out->data;
        char* tmp = (char*)VEL_ALLOC(es * (size_t)n);
        if (!tmp) vel_oom();
        for (int64_t width = 1; width < n; width *= 2) {
            for (int64_t start = 0; start < n; start += width * 2) {
                int64_t mid = start + width;
                if (mid > n) mid = n;
                int64_t end = start + width * 2;
                if (end > n) end = n;
                int64_t i = start;
                int64_t j = mid;
                int64_t k = start;
                while (i < mid && j < end) {
                    /* Stable: take the right item only when it is strictly less. */
                    if (vel_sort_less(data + j * (int64_t)es, data + i * (int64_t)es, kind)) {
                        memcpy(tmp + k * (int64_t)es, data + j * (int64_t)es, es);
                        j++;
                    } else {
                        memcpy(tmp + k * (int64_t)es, data + i * (int64_t)es, es);
                        i++;
                    }
                    k++;
                }
                while (i < mid) {
                    memcpy(tmp + k * (int64_t)es, data + i * (int64_t)es, es);
                    i++;
                    k++;
                }
                while (j < end) {
                    memcpy(tmp + k * (int64_t)es, data + j * (int64_t)es, es);
                    j++;
                    k++;
                }
            }
            memcpy(data, tmp, es * (size_t)n);
        }
        VEL_FREE(tmp);
    }
    return out;
}

static Vel_List vel_str_split(const char* s, const char* sep) {
    Vel_List out = vel_list_new(&vel_ops_String);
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
    const char* out = vel_str_alloc(total);
    char* p = (char*)out;
    size_t pos = 0;
    for (int64_t i = 0; i < xs->len; i++) {
        const char* item = *(const char* const*)((char*)xs->data + i * xs->elem_size);
        size_t len = strlen(item);
        memcpy(p + pos, item, len);
        pos += len;
        if (i + 1 < xs->len) {
            memcpy(p + pos, sep, sep_len);
            pos += sep_len;
        }
    }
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

/* Closures: a managed block with a target function, env ops and inline env. */
typedef struct Vel_Closure Vel_Closure;
typedef struct {
    void (*trace_env)(Vel_Closure* c, Vel_VisitFn visit);
    void (*drop_env)(Vel_Closure* c);
} Vel_ClosureOps;

struct Vel_Closure {
    Vel_Obj obj;
    void* fn;
    const Vel_ClosureOps* ops;
    unsigned char env[];
};
typedef Vel_Closure* Vel_Fn;

static void vel_closure_drop_obj(Vel_Obj* o) {
    Vel_Closure* c = (Vel_Closure*)o;
    if (c->ops && c->ops->drop_env) c->ops->drop_env(c);
    VEL_FREE(c);
}

static void vel_closure_free_obj(Vel_Obj* o) {
    VEL_FREE(o);
}

static void vel_closure_trace_obj(Vel_Obj* o, Vel_VisitFn visit) {
    Vel_Closure* c = (Vel_Closure*)o;
    if (c->ops && c->ops->trace_env) c->ops->trace_env(c, visit);
}

static const Vel_ObjClass vel_cls_closure = { vel_closure_drop_obj, vel_closure_free_obj, vel_closure_trace_obj };

static Vel_Fn vel_closure_new(void* fn, size_t env_size, const Vel_ClosureOps* ops) {
    Vel_Closure* c = (Vel_Closure*)VEL_ALLOC(sizeof(Vel_Closure) + env_size);
    if (!c) {
        vel_oom();
    }
    c->obj.refs = 1;
    c->obj.kind = 4;
    c->obj.cls = &vel_cls_closure;
    c->obj.prev = NULL;
    c->obj.next = NULL;
    c->obj.trial = 0;
    c->obj.mark = 0;
    vel_register(&c->obj);
    c->fn = fn;
    c->ops = ops;
    if (env_size > 0) memset(c->env, 0, env_size);
    return c;
}

static void vel_fn_clone_val(void* dst, const void* src) {
    Vel_Fn f = *(Vel_Fn const*)src;
    *(Vel_Fn*)dst = f ? (Vel_Fn)vel_obj_retain(&f->obj) : NULL;
}

static void vel_fn_drop_val(void* p) {
    Vel_Fn f = *(Vel_Fn*)p;
    if (f) vel_obj_release(&f->obj);
}

static void vel_fn_trace_val(void* p, Vel_VisitFn visit) {
    Vel_Fn f = *(Vel_Fn*)p;
    if (f) visit(&f->obj);
}

static const Vel_TypeOps vel_ops_Fn = { (int64_t)sizeof(Vel_Fn), vel_fn_clone_val, vel_fn_drop_val, vel_fn_trace_val, NULL, NULL };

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
    Vel_List out = vel_list_new(&vel_ops_String);
    for (int i = 1; i < vel_io_argc; i++) {
        const char* a = vel_copy_bytes(vel_io_argv[i], strlen(vel_io_argv[i]));
        vel_list_push(out, &a);
    }
    return out;
}

static const char* vel_io_env(const char* name) {
    const char* v = getenv(name);
    if (!v) v = "";
    return vel_copy_bytes(v, strlen(v));
}

static const char* vel_io_read_line(void) {
    size_t cap = 128;
    size_t len = 0;
    char* buf = (char*)VEL_ALLOC(cap);
    if (!buf) vel_oom();
    int c;
    while ((c = fgetc(stdin)) != EOF && c != '\\n') {
        if (len + 2 > cap) {
            cap *= 2;
            buf = (char*)VEL_REALLOC(buf, cap);
            if (!buf) vel_oom();
        }
        buf[len++] = (char)c;
    }
    if (len > 0 && buf[len - 1] == '\\r') len--;
    const char* out = vel_copy_bytes(buf, len);
    VEL_FREE(buf);
    return out;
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
    char* buf = (char*)VEL_ALLOC(cap);
    if (!buf) vel_oom();
    for (;;) {
        if (len + 1 >= cap) {
            cap *= 2;
            buf = (char*)VEL_REALLOC(buf, cap);
            if (!buf) vel_oom();
        }
        size_t n = fread(buf + len, 1, cap - len - 1, f);
        len += n;
        if (n == 0) break;
    }
    if (ferror(f)) {
        fclose(f);
        VEL_FREE(buf);
        errno = EIO;
        vel_io_fail("read_file", path);
    }
    fclose(f);
    const char* out = vel_copy_bytes(buf, len);
    VEL_FREE(buf);
    return out;
}

/* ---- std/net (v0.33): TCP sockets, native builds only ---- */

static const char* vel_net_error(const char* op, int errnum) {
    if (errnum == EAGAIN || errnum == EWOULDBLOCK || errnum == ETIMEDOUT) {
        return vel_str_concat("net::", vel_str_concat(op, ": timed out"));
    }
    return vel_str_concat("net::", vel_str_concat(op, vel_str_concat(": ", strerror(errnum))));
}

static bool vel_net_connect_timeout(const char* host, int64_t port, int64_t timeout_ms, int64_t* out_fd, const char** err) {
    if (!host || host[0] == '\\0') {
        *err = vel_copy_bytes("net::connect: host is empty", strlen("net::connect: host is empty"));
        return false;
    }
    if (port < 1 || port > 65535) {
        *err = vel_copy_bytes("net::connect: port must be between 1 and 65535", strlen("net::connect: port must be between 1 and 65535"));
        return false;
    }
    char service[16];
    snprintf(service, sizeof(service), "%" PRId64, port);
    struct addrinfo hints;
    memset(&hints, 0, sizeof(hints));
    hints.ai_family = AF_UNSPEC;
    hints.ai_socktype = SOCK_STREAM;
    struct addrinfo* res = NULL;
    int gai = getaddrinfo(host, service, &hints, &res);
    if (gai != 0) {
        *err = vel_str_concat("net::connect: ", gai_strerror(gai));
        return false;
    }
    int last_errno = 0;
    for (struct addrinfo* ai = res; ai != NULL; ai = ai->ai_next) {
        int fd = socket(ai->ai_family, ai->ai_socktype, ai->ai_protocol);
        if (fd < 0) {
            last_errno = errno;
            continue;
        }
        if (timeout_ms > 0) {
            int flags = fcntl(fd, F_GETFL, 0);
            if (flags < 0 || fcntl(fd, F_SETFL, flags | O_NONBLOCK) != 0) {
                last_errno = errno;
                close(fd);
                continue;
            }
            int rc = connect(fd, ai->ai_addr, ai->ai_addrlen);
            if (rc < 0 && errno == EINPROGRESS) {
                struct pollfd pfd;
                pfd.fd = fd;
                pfd.events = POLLOUT;
                pfd.revents = 0;
                int pr;
                do {
                    pr = poll(&pfd, 1, (int)timeout_ms);
                } while (pr < 0 && errno == EINTR);
                if (pr == 0) {
                    last_errno = ETIMEDOUT;
                    close(fd);
                    continue;
                }
                if (pr < 0) {
                    last_errno = errno;
                    close(fd);
                    continue;
                }
                int soerr = 0;
                socklen_t slen = sizeof(soerr);
                if (getsockopt(fd, SOL_SOCKET, SO_ERROR, &soerr, &slen) != 0) {
                    last_errno = errno;
                    close(fd);
                    continue;
                }
                if (soerr != 0) {
                    last_errno = soerr;
                    close(fd);
                    continue;
                }
                fcntl(fd, F_SETFL, flags);
                freeaddrinfo(res);
                *out_fd = fd;
                return true;
            }
            if (rc < 0) {
                last_errno = errno;
                close(fd);
                continue;
            }
            fcntl(fd, F_SETFL, flags);
        } else {
            int rc;
            do {
                rc = connect(fd, ai->ai_addr, ai->ai_addrlen);
            } while (rc < 0 && errno == EINTR);
            if (rc < 0) {
                last_errno = errno;
                close(fd);
                continue;
            }
        }
        freeaddrinfo(res);
        *out_fd = fd;
        return true;
    }
    freeaddrinfo(res);
    *err = vel_net_error("connect", last_errno ? last_errno : ECONNREFUSED);
    return false;
}

static bool vel_net_connect(const char* host, int64_t port, int64_t* out_fd, const char** err) {
    return vel_net_connect_timeout(host, port, -1, out_fd, err);
}

static volatile sig_atomic_t vel_net_interrupted_flag = 0;
static void vel_net_on_signal(int sig) {
    (void)sig;
    vel_net_interrupted_flag = 1;
}
static void vel_net_install_signals(void) {
    signal(SIGINT, vel_net_on_signal);
    signal(SIGTERM, vel_net_on_signal);
}
static bool vel_net_interrupted(void) {
    return vel_net_interrupted_flag != 0;
}

static bool vel_net_listen(const char* host, int64_t port, int64_t* out_fd, const char** err) {
    vel_net_install_signals();
    if (!host) host = "";
    if (port < 1 || port > 65535) {
        *err = vel_copy_bytes("net::listen: port must be between 1 and 65535", strlen("net::listen: port must be between 1 and 65535"));
        return false;
    }
    char service[16];
    snprintf(service, sizeof(service), "%" PRId64, port);
    struct addrinfo hints;
    memset(&hints, 0, sizeof(hints));
    hints.ai_family = AF_UNSPEC;
    hints.ai_socktype = SOCK_STREAM;
    hints.ai_flags = AI_PASSIVE;
    struct addrinfo* res = NULL;
    int gai = getaddrinfo(host[0] == '\\0' ? NULL : host, service, &hints, &res);
    if (gai != 0) {
        *err = vel_str_concat("net::listen: ", gai_strerror(gai));
        return false;
    }
    int last_errno = 0;
    for (struct addrinfo* ai = res; ai != NULL; ai = ai->ai_next) {
        int fd = socket(ai->ai_family, ai->ai_socktype, ai->ai_protocol);
        if (fd < 0) {
            last_errno = errno;
            continue;
        }
        int one = 1;
        setsockopt(fd, SOL_SOCKET, SO_REUSEADDR, &one, sizeof(one));
        if (bind(fd, ai->ai_addr, ai->ai_addrlen) != 0) {
            last_errno = errno;
            close(fd);
            continue;
        }
        if (listen(fd, 16) != 0) {
            last_errno = errno;
            close(fd);
            continue;
        }
        freeaddrinfo(res);
        *out_fd = fd;
        return true;
    }
    freeaddrinfo(res);
    *err = vel_net_error("listen", last_errno ? last_errno : EADDRINUSE);
    return false;
}

static bool vel_net_accept(int64_t listener, int64_t* out_fd, const char** err) {
    int fd;
    do {
        fd = accept((int)listener, NULL, NULL);
    } while (fd < 0 && errno == EINTR);
    if (fd < 0) {
        *err = vel_net_error("accept", errno);
        return false;
    }
    *out_fd = fd;
    return true;
}

static Vel_List vel_crypto_random_bytes(int64_t n, bool* ok, const char** err) {
    if (n < 0) {
        *err = vel_copy_bytes("crypto::random_bytes: size must be non-negative", strlen("crypto::random_bytes: size must be non-negative"));
        return NULL;
    }
    if (n > 1048576) {
        *err = vel_copy_bytes("crypto::random_bytes: size too large (limit 1048576 bytes)", strlen("crypto::random_bytes: size too large (limit 1048576 bytes)"));
        return NULL;
    }
    unsigned char* buf = NULL;
    if (n > 0) {
        buf = (unsigned char*)VEL_ALLOC((size_t)n);
        if (!buf) vel_oom();
        FILE* f = fopen("/dev/urandom", "rb");
        if (!f) {
            VEL_FREE(buf);
            *err = vel_copy_bytes("crypto::random_bytes: cannot open /dev/urandom", strlen("crypto::random_bytes: cannot open /dev/urandom"));
            return NULL;
        }
        int64_t got = 0;
        while (got < n) {
            size_t want = (size_t)(n - got);
            size_t readn = fread(buf + got, 1, want, f);
            if (readn == 0) {
                if (ferror(f) && errno == EINTR) {
                    clearerr(f);
                    continue;
                }
                fclose(f);
                VEL_FREE(buf);
                *err = vel_copy_bytes("crypto::random_bytes: cannot read /dev/urandom", strlen("crypto::random_bytes: cannot read /dev/urandom"));
                return NULL;
            }
            got += (int64_t)readn;
        }
        fclose(f);
    }
    Vel_List out = vel_list_new(&vel_ops_Int);
    for (int64_t i = 0; i < n; i++) {
        int64_t b = (int64_t)buf[i];
        vel_list_push(out, &b);
    }
    if (buf) VEL_FREE(buf);
    *ok = true;
    return out;
}

/* ---- SHA-256, HMAC-SHA256 and PBKDF2-HMAC-SHA256 (v0.46 native fast path) ---- */
typedef struct VelSha256Ctx {
    uint32_t s[8];
    uint64_t bits;
    unsigned char buf[64];
    size_t buflen;
} VelSha256Ctx;

static const uint32_t vel_sha256_k[64] = {
    0x428a2f98u, 0x71374491u, 0xb5c0fbcfu, 0xe9b5dba5u, 0x3956c25bu, 0x59f111f1u, 0x923f82a4u, 0xab1c5ed5u,
    0xd807aa98u, 0x12835b01u, 0x243185beu, 0x550c7dc3u, 0x72be5d74u, 0x80deb1feu, 0x9bdc06a7u, 0xc19bf174u,
    0xe49b69c1u, 0xefbe4786u, 0x0fc19dc6u, 0x240ca1ccu, 0x2de92c6fu, 0x4a7484aau, 0x5cb0a9dcu, 0x76f988dau,
    0x983e5152u, 0xa831c66du, 0xb00327c8u, 0xbf597fc7u, 0xc6e00bf3u, 0xd5a79147u, 0x06ca6351u, 0x14292967u,
    0x27b70a85u, 0x2e1b2138u, 0x4d2c6dfcu, 0x53380d13u, 0x650a7354u, 0x766a0abbu, 0x81c2c92eu, 0x92722c85u,
    0xa2bfe8a1u, 0xa81a664bu, 0xc24b8b70u, 0xc76c51a3u, 0xd192e819u, 0xd6990624u, 0xf40e3585u, 0x106aa070u,
    0x19a4c116u, 0x1e376c08u, 0x2748774cu, 0x34b0bcb5u, 0x391c0cb3u, 0x4ed8aa4au, 0x5b9cca4fu, 0x682e6ff3u,
    0x748f82eeu, 0x78a5636fu, 0x84c87814u, 0x8cc70208u, 0x90befffau, 0xa4506cebu, 0xbef9a3f7u, 0xc67178f2u
};

static uint32_t vel_rotr32(uint32_t x, unsigned n) {
    return (x >> n) | (x << (32u - n));
}

static void vel_sha256_block(VelSha256Ctx* c, const unsigned char* p) {
    uint32_t w[64];
    for (int i = 0; i < 16; i++) {
        w[i] = ((uint32_t)p[i * 4] << 24) | ((uint32_t)p[i * 4 + 1] << 16) | ((uint32_t)p[i * 4 + 2] << 8) | (uint32_t)p[i * 4 + 3];
    }
    for (int i = 16; i < 64; i++) {
        uint32_t s0 = vel_rotr32(w[i - 15], 7) ^ vel_rotr32(w[i - 15], 18) ^ (w[i - 15] >> 3);
        uint32_t s1 = vel_rotr32(w[i - 2], 17) ^ vel_rotr32(w[i - 2], 19) ^ (w[i - 2] >> 10);
        w[i] = w[i - 16] + s0 + w[i - 7] + s1;
    }
    uint32_t a = c->s[0], b = c->s[1], cc = c->s[2], d = c->s[3];
    uint32_t e = c->s[4], f = c->s[5], g = c->s[6], h = c->s[7];
    for (int i = 0; i < 64; i++) {
        uint32_t S1 = vel_rotr32(e, 6) ^ vel_rotr32(e, 11) ^ vel_rotr32(e, 25);
        uint32_t ch = (e & f) ^ ((~e) & g);
        uint32_t t1 = h + S1 + ch + vel_sha256_k[i] + w[i];
        uint32_t S0 = vel_rotr32(a, 2) ^ vel_rotr32(a, 13) ^ vel_rotr32(a, 22);
        uint32_t maj = (a & b) ^ (a & cc) ^ (b & cc);
        uint32_t t2 = S0 + maj;
        h = g; g = f; f = e; e = d + t1; d = cc; cc = b; b = a; a = t1 + t2;
    }
    c->s[0] += a; c->s[1] += b; c->s[2] += cc; c->s[3] += d;
    c->s[4] += e; c->s[5] += f; c->s[6] += g; c->s[7] += h;
}

static void vel_sha256_init(VelSha256Ctx* c) {
    c->s[0] = 0x6a09e667u; c->s[1] = 0xbb67ae85u; c->s[2] = 0x3c6ef372u; c->s[3] = 0xa54ff53au;
    c->s[4] = 0x510e527fu; c->s[5] = 0x9b05688cu; c->s[6] = 0x1f83d9abu; c->s[7] = 0x5be0cd19u;
    c->bits = 0;
    c->buflen = 0;
}

static void vel_sha256_update(VelSha256Ctx* c, const unsigned char* data, size_t len) {
    c->bits += (uint64_t)len * 8u;
    while (len > 0) {
        size_t take = 64 - c->buflen;
        if (take > len) take = len;
        memcpy(c->buf + c->buflen, data, take);
        c->buflen += take;
        data += take;
        len -= take;
        if (c->buflen == 64) {
            vel_sha256_block(c, c->buf);
            c->buflen = 0;
        }
    }
}

static void vel_sha256_final(VelSha256Ctx* c, unsigned char out[32]) {
    uint64_t bits = c->bits;
    unsigned char pad = 0x80;
    vel_sha256_update(c, &pad, 1);
    unsigned char zero = 0;
    while (c->buflen != 56) vel_sha256_update(c, &zero, 1);
    unsigned char lenbytes[8];
    for (int i = 0; i < 8; i++) lenbytes[i] = (unsigned char)(bits >> (56 - i * 8));
    vel_sha256_update(c, lenbytes, 8);
    for (int i = 0; i < 8; i++) {
        out[i * 4] = (unsigned char)(c->s[i] >> 24);
        out[i * 4 + 1] = (unsigned char)(c->s[i] >> 16);
        out[i * 4 + 2] = (unsigned char)(c->s[i] >> 8);
        out[i * 4 + 3] = (unsigned char)(c->s[i]);
    }
}

static void vel_sha256_bytes(const unsigned char* data, size_t len, unsigned char out[32]) {
    VelSha256Ctx c;
    vel_sha256_init(&c);
    vel_sha256_update(&c, data, len);
    vel_sha256_final(&c, out);
}

static void vel_hmac_prepare(const unsigned char* key, size_t keylen, VelSha256Ctx* inner, VelSha256Ctx* outer) {
    unsigned char k[64];
    memset(k, 0, 64);
    if (keylen > 64) {
        vel_sha256_bytes(key, keylen, k);
    } else if (keylen > 0) {
        memcpy(k, key, keylen);
    }
    unsigned char ipad[64], opad[64];
    for (int i = 0; i < 64; i++) {
        ipad[i] = (unsigned char)(k[i] ^ 0x36);
        opad[i] = (unsigned char)(k[i] ^ 0x5c);
    }
    vel_sha256_init(inner);
    vel_sha256_update(inner, ipad, 64);
    vel_sha256_init(outer);
    vel_sha256_update(outer, opad, 64);
}

static void vel_hmac_apply(VelSha256Ctx inner, VelSha256Ctx outer, const unsigned char* msg, size_t msglen, unsigned char out[32]) {
    unsigned char ih[32];
    vel_sha256_update(&inner, msg, msglen);
    vel_sha256_final(&inner, ih);
    vel_sha256_update(&outer, ih, 32);
    vel_sha256_final(&outer, out);
}

static Vel_List vel_crypto_pbkdf2_hmac_sha256(Vel_List password, Vel_List salt, int64_t iterations, int64_t length, bool* ok, const char** err) {
    if (iterations < 1) {
        *err = vel_copy_bytes("crypto::pbkdf2_hmac_sha256: iterations must be at least 1", strlen("crypto::pbkdf2_hmac_sha256: iterations must be at least 1"));
        return NULL;
    }
    if (iterations > 10000000) {
        *err = vel_copy_bytes("crypto::pbkdf2_hmac_sha256: iterations too large (limit 10000000)", strlen("crypto::pbkdf2_hmac_sha256: iterations too large (limit 10000000)"));
        return NULL;
    }
    if (length < 0 || length > 1024) {
        *err = vel_copy_bytes("crypto::pbkdf2_hmac_sha256: length must be 0..1024 bytes", strlen("crypto::pbkdf2_hmac_sha256: length must be 0..1024 bytes"));
        return NULL;
    }
    int64_t plen = password ? password->len : 0;
    int64_t slen = salt ? salt->len : 0;
    unsigned char* pwd = (unsigned char*)VEL_ALLOC((size_t)(plen > 0 ? plen : 1));
    unsigned char* sn = (unsigned char*)VEL_ALLOC((size_t)(slen > 0 ? slen : 1));
    if (!pwd || !sn) vel_oom();
    for (int64_t i = 0; i < plen; i++) pwd[i] = (unsigned char)(*(int64_t*)vel_list_at(password, i) & 255);
    for (int64_t i = 0; i < slen; i++) sn[i] = (unsigned char)(*(int64_t*)vel_list_at(salt, i) & 255);
    VelSha256Ctx inner, outer;
    vel_hmac_prepare(pwd, (size_t)plen, &inner, &outer);
    unsigned char* outbuf = (unsigned char*)VEL_ALLOC((size_t)(length > 0 ? length : 1));
    if (!outbuf) vel_oom();
    int64_t produced = 0;
    uint32_t block = 1;
    while (produced < length) {
        unsigned char* msg = (unsigned char*)VEL_ALLOC((size_t)slen + 4);
        if (!msg) vel_oom();
        if (slen > 0) memcpy(msg, sn, (size_t)slen);
        msg[slen] = (unsigned char)(block >> 24);
        msg[slen + 1] = (unsigned char)(block >> 16);
        msg[slen + 2] = (unsigned char)(block >> 8);
        msg[slen + 3] = (unsigned char)(block);
        unsigned char u[32], t[32];
        vel_hmac_apply(inner, outer, msg, (size_t)slen + 4, u);
        VEL_FREE(msg);
        memcpy(t, u, 32);
        for (int64_t it = 1; it < iterations; it++) {
            unsigned char next[32];
            vel_hmac_apply(inner, outer, u, 32, next);
            memcpy(u, next, 32);
            for (int j = 0; j < 32; j++) t[j] ^= u[j];
        }
        int64_t take = length - produced;
        if (take > 32) take = 32;
        memcpy(outbuf + produced, t, (size_t)take);
        produced += take;
        block++;
    }
    VEL_FREE(pwd);
    VEL_FREE(sn);
    Vel_List out = vel_list_new(&vel_ops_Int);
    for (int64_t i = 0; i < length; i++) {
        int64_t b = (int64_t)outbuf[i];
        vel_list_push(out, &b);
    }
    VEL_FREE(outbuf);
    *ok = true;
    return out;
}

/* ---- Argon2 v1.3 (RFC 9106) and Blake2b, native fast path (v0.49) ---- */
typedef struct VelArgonBlock { uint64_t v[128]; } VelArgonBlock;

static uint32_t vel_argon_load32(const unsigned char* p) {
    return (uint32_t)p[0] | ((uint32_t)p[1] << 8) | ((uint32_t)p[2] << 16) | ((uint32_t)p[3] << 24);
}
static void vel_argon_store32(unsigned char* p, uint32_t x) {
    p[0] = (unsigned char)x; p[1] = (unsigned char)(x >> 8); p[2] = (unsigned char)(x >> 16); p[3] = (unsigned char)(x >> 24);
}
static uint64_t vel_argon_load64(const unsigned char* p) {
    return (uint64_t)vel_argon_load32(p) | ((uint64_t)vel_argon_load32(p + 4) << 32);
}
static void vel_argon_store64(unsigned char* p, uint64_t x) {
    vel_argon_store32(p, (uint32_t)x); vel_argon_store32(p + 4, (uint32_t)(x >> 32));
}
static uint64_t vel_rotr64(uint64_t x, unsigned n) {
    return (x >> n) | (x << (64u - n));
}

typedef struct VelBlake2bCtx {
    uint64_t h[8];
    uint64_t t[2];
    uint64_t f[2];
    unsigned char buf[128];
    size_t buflen;
    size_t outlen;
} VelBlake2bCtx;

static const uint64_t vel_blake2b_iv[8] = {
    0x6a09e667f3bcc908ULL, 0xbb67ae8584caa73bULL, 0x3c6ef372fe94f82bULL, 0xa54ff53a5f1d36f1ULL,
    0x510e527fade682d1ULL, 0x9b05688c2b3e6c1fULL, 0x1f83d9abfb41bd6bULL, 0x5be0cd19137e2179ULL
};
static const unsigned char vel_blake2b_sigma[12][16] = {
    {0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15},
    {14,10,4,8,9,15,13,6,1,12,0,2,11,7,5,3},
    {11,8,12,0,5,2,15,13,10,14,3,6,7,1,9,4},
    {7,9,3,1,13,12,11,14,2,6,5,10,4,0,15,8},
    {9,0,5,7,2,4,10,15,14,1,11,12,6,8,3,13},
    {2,12,6,10,0,11,8,3,4,13,7,5,15,14,1,9},
    {12,5,1,15,14,13,4,10,0,7,6,3,9,2,8,11},
    {13,11,7,14,12,1,3,9,5,0,15,4,8,6,2,10},
    {6,15,14,9,11,3,0,8,12,2,13,7,1,4,10,5},
    {10,2,8,4,7,6,1,5,15,11,9,14,3,12,13,0},
    {0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15},
    {14,10,4,8,9,15,13,6,1,12,0,2,11,7,5,3}
};

static void vel_blake2b_compress(VelBlake2bCtx* c, const unsigned char* block, int last) {
    uint64_t m[16], v[16];
    for (int i = 0; i < 16; i++) m[i] = vel_argon_load64(block + i * 8);
    for (int i = 0; i < 8; i++) { v[i] = c->h[i]; v[i + 8] = vel_blake2b_iv[i]; }
    v[12] ^= c->t[0];
    v[13] ^= c->t[1];
    if (last) { v[14] ^= ~c->f[0]; }
    for (int r = 0; r < 12; r++) {
        const unsigned char* s = vel_blake2b_sigma[r];
#define VEL_B2B_G(a, b, cc, d, x, y) do { \
            v[a] = v[a] + v[b] + m[x]; v[d] = vel_rotr64(v[d] ^ v[a], 32); \
            v[cc] = v[cc] + v[d]; v[b] = vel_rotr64(v[b] ^ v[cc], 24); \
            v[a] = v[a] + v[b] + m[y]; v[d] = vel_rotr64(v[d] ^ v[a], 16); \
            v[cc] = v[cc] + v[d]; v[b] = vel_rotr64(v[b] ^ v[cc], 63); \
        } while (0)
        VEL_B2B_G(0, 4, 8, 12, s[0], s[1]);
        VEL_B2B_G(1, 5, 9, 13, s[2], s[3]);
        VEL_B2B_G(2, 6, 10, 14, s[4], s[5]);
        VEL_B2B_G(3, 7, 11, 15, s[6], s[7]);
        VEL_B2B_G(0, 5, 10, 15, s[8], s[9]);
        VEL_B2B_G(1, 6, 11, 12, s[10], s[11]);
        VEL_B2B_G(2, 7, 8, 13, s[12], s[13]);
        VEL_B2B_G(3, 4, 9, 14, s[14], s[15]);
#undef VEL_B2B_G
    }
    for (int i = 0; i < 8; i++) c->h[i] ^= v[i] ^ v[i + 8];
}

static void vel_blake2b_init(VelBlake2bCtx* c, size_t outlen) {
    for (int i = 0; i < 8; i++) c->h[i] = vel_blake2b_iv[i];
    c->h[0] ^= 0x01010000ULL ^ (uint64_t)outlen;
    c->t[0] = 0; c->t[1] = 0; c->f[0] = 0; c->f[1] = 0;
    c->buflen = 0; c->outlen = outlen;
}

static void vel_blake2b_update(VelBlake2bCtx* c, const unsigned char* data, size_t len) {
    while (len > 0) {
        if (c->buflen == 0 && len > 128) {
            c->t[0] += 128;
            if (c->t[0] < 128) c->t[1]++;
            vel_blake2b_compress(c, data, 0);
            data += 128; len -= 128;
        } else {
            size_t take = 128 - c->buflen;
            if (take > len) take = len;
            memcpy(c->buf + c->buflen, data, take);
            c->buflen += take; data += take; len -= take;
            if (c->buflen == 128 && len > 0) {
                c->t[0] += 128;
                if (c->t[0] < 128) c->t[1]++;
                vel_blake2b_compress(c, c->buf, 0);
                c->buflen = 0;
            }
        }
    }
}

static void vel_blake2b_final(VelBlake2bCtx* c, unsigned char* out) {
    c->t[0] += (uint64_t)c->buflen;
    if (c->t[0] < (uint64_t)c->buflen) c->t[1]++;
    if (c->buflen < 128) memset(c->buf + c->buflen, 0, 128 - c->buflen);
    vel_blake2b_compress(c, c->buf, 1);
    unsigned char full[64];
    for (int i = 0; i < 8; i++) vel_argon_store64(full + i * 8, c->h[i]);
    memcpy(out, full, c->outlen);
}

static void vel_blake2b_hash(unsigned char* out, size_t outlen, const unsigned char* in, size_t inlen) {
    VelBlake2bCtx c;
    vel_blake2b_init(&c, outlen);
    if (inlen > 0) vel_blake2b_update(&c, in, inlen);
    vel_blake2b_final(&c, out);
}

/* H' variable-length hash from RFC 9106 section 3.3. */
static void vel_argon2_hprime(unsigned char* out, size_t outlen, const unsigned char* in, size_t inlen) {
    unsigned char lenbuf[4];
    vel_argon_store32(lenbuf, (uint32_t)outlen);
    if (outlen <= 64) {
        VelBlake2bCtx c;
        vel_blake2b_init(&c, outlen);
        vel_blake2b_update(&c, lenbuf, 4);
        vel_blake2b_update(&c, in, inlen);
        vel_blake2b_final(&c, out);
        return;
    }
    unsigned char inbuf[128];
    unsigned char outbuf[64];
    VelBlake2bCtx c;
    vel_blake2b_init(&c, 64);
    vel_blake2b_update(&c, lenbuf, 4);
    vel_blake2b_update(&c, in, inlen);
    vel_blake2b_final(&c, outbuf);
    memcpy(out, outbuf, 32);
    size_t pos = 32;
    size_t remaining = outlen - 32;
    while (remaining > 64) {
        memcpy(inbuf, outbuf, 64);
        vel_blake2b_hash(outbuf, 64, inbuf, 64);
        memcpy(out + pos, outbuf, 32);
        pos += 32;
        remaining -= 32;
    }
    memcpy(inbuf, outbuf, 64);
    vel_blake2b_hash(out + pos, remaining, inbuf, 64);
}

static void vel_argon2_g(uint64_t* a, uint64_t* b, uint64_t* c, uint64_t* d) {
    *a = *a + *b + 2ULL * (uint64_t)(uint32_t)(*a) * (uint64_t)(uint32_t)(*b);
    *d = vel_rotr64(*d ^ *a, 32);
    *c = *c + *d + 2ULL * (uint64_t)(uint32_t)(*c) * (uint64_t)(uint32_t)(*d);
    *b = vel_rotr64(*b ^ *c, 24);
    *a = *a + *b + 2ULL * (uint64_t)(uint32_t)(*a) * (uint64_t)(uint32_t)(*b);
    *d = vel_rotr64(*d ^ *a, 16);
    *c = *c + *d + 2ULL * (uint64_t)(uint32_t)(*c) * (uint64_t)(uint32_t)(*d);
    *b = vel_rotr64(*b ^ *c, 63);
}

#define VEL_ARGON_G16(v0,v1,v2,v3,v4,v5,v6,v7,v8,v9,v10,v11,v12,v13,v14,v15) do { \
    vel_argon2_g(&(v0), &(v4), &(v8), &(v12)); \
    vel_argon2_g(&(v1), &(v5), &(v9), &(v13)); \
    vel_argon2_g(&(v2), &(v6), &(v10), &(v14)); \
    vel_argon2_g(&(v3), &(v7), &(v11), &(v15)); \
    vel_argon2_g(&(v0), &(v5), &(v10), &(v15)); \
    vel_argon2_g(&(v1), &(v6), &(v11), &(v12)); \
    vel_argon2_g(&(v2), &(v7), &(v8), &(v13)); \
    vel_argon2_g(&(v3), &(v4), &(v9), &(v14)); \
} while (0)

static void vel_argon2_fill_block(const VelArgonBlock* prev, const VelArgonBlock* ref, VelArgonBlock* next, int with_xor) {
    VelArgonBlock blockR, block_tmp;
    for (int i = 0; i < 128; i++) blockR.v[i] = prev->v[i] ^ ref->v[i];
    for (int i = 0; i < 128; i++) block_tmp.v[i] = blockR.v[i] ^ (with_xor ? next->v[i] : 0ULL);
    for (int i = 0; i < 8; i++) {
        uint64_t* w = &blockR.v[16 * i];
        VEL_ARGON_G16(w[0],w[1],w[2],w[3],w[4],w[5],w[6],w[7],w[8],w[9],w[10],w[11],w[12],w[13],w[14],w[15]);
    }
    for (int i = 0; i < 8; i++) {
        int j = 2 * i;
        VEL_ARGON_G16(blockR.v[j],blockR.v[j+1],blockR.v[j+16],blockR.v[j+17],
                      blockR.v[j+32],blockR.v[j+33],blockR.v[j+48],blockR.v[j+49],
                      blockR.v[j+64],blockR.v[j+65],blockR.v[j+80],blockR.v[j+81],
                      blockR.v[j+96],blockR.v[j+97],blockR.v[j+112],blockR.v[j+113]);
    }
    for (int i = 0; i < 128; i++) next->v[i] = block_tmp.v[i] ^ blockR.v[i];
}
#undef VEL_ARGON_G16

static void vel_argon2_next_addresses(VelArgonBlock* address_block, VelArgonBlock* input_block, VelArgonBlock* zero_block) {
    input_block->v[6]++;
    vel_argon2_fill_block(zero_block, input_block, address_block, 0);
    vel_argon2_fill_block(zero_block, address_block, address_block, 0);
}

static uint32_t vel_argon2_index_alpha(uint32_t pass, uint32_t slice, uint32_t index, uint32_t pseudo_rand, int same_lane, uint32_t lane_len, uint32_t segment_len) {
    uint32_t ref_area_size;
    uint32_t start_position = 0;
    if (pass == 0) {
        if (slice == 0) {
            ref_area_size = index - 1;
        } else if (same_lane) {
            ref_area_size = slice * segment_len + index - 1;
        } else {
            ref_area_size = slice * segment_len + (index == 0 ? 0xFFFFFFFFu : 0u);
        }
    } else {
        if (same_lane) {
            ref_area_size = lane_len - segment_len + index - 1;
        } else {
            ref_area_size = lane_len - segment_len + (index == 0 ? 0xFFFFFFFFu : 0u);
        }
        start_position = (slice == 3) ? 0 : (slice + 1) * segment_len;
    }
    uint64_t rel = pseudo_rand;
    rel = (rel * rel) >> 32;
    rel = ref_area_size - 1 - (((uint64_t)ref_area_size * rel) >> 32);
    return (uint32_t)((start_position + rel) % lane_len);
}

static void vel_argon2_fill_segment(VelArgonBlock* mem, uint32_t pass, uint32_t lane, uint32_t slice, uint32_t m_blocks, uint32_t iterations, uint32_t type, uint32_t lanes, uint32_t lane_len, uint32_t seg_len) {
    int data_ind = (type == 1) || (type == 2 && pass == 0 && slice < 2);
    VelArgonBlock zero_block, input_block, address_block;
    memset(&zero_block, 0, sizeof(zero_block));
    memset(&input_block, 0, sizeof(input_block));
    memset(&address_block, 0, sizeof(address_block));
    input_block.v[0] = pass;
    input_block.v[1] = lane;
    input_block.v[2] = slice;
    input_block.v[3] = m_blocks;
    input_block.v[4] = iterations;
    input_block.v[5] = type;
    if (data_ind && pass == 0 && slice == 0) {
        vel_argon2_next_addresses(&address_block, &input_block, &zero_block);
    }
    uint32_t starting_index = (pass == 0 && slice == 0) ? 2 : 0;
    uint32_t curr_offset = lane * lane_len + slice * seg_len + starting_index;
    for (uint32_t i = starting_index; i < seg_len; i++, curr_offset++) {
        uint32_t prev_offset;
        if (curr_offset % lane_len == 0) {
            prev_offset = curr_offset + lane_len - 1;
        } else {
            prev_offset = curr_offset - 1;
        }
        uint64_t pseudo_rand;
        if (data_ind) {
            if (i % 128 == 0) vel_argon2_next_addresses(&address_block, &input_block, &zero_block);
            pseudo_rand = address_block.v[i % 128];
        } else {
            pseudo_rand = mem[prev_offset].v[0];
        }
        uint32_t ref_lane = (uint32_t)((pseudo_rand >> 32) % lanes);
        if (pass == 0 && slice == 0) ref_lane = lane;
        uint32_t ref_index = vel_argon2_index_alpha(pass, slice, i, (uint32_t)(pseudo_rand & 0xFFFFFFFFu), ref_lane == lane, lane_len, seg_len);
        const VelArgonBlock* prev_block = &mem[prev_offset];
        const VelArgonBlock* ref_block = &mem[ref_lane * lane_len + ref_index];
        VelArgonBlock* curr_block = &mem[curr_offset];
        vel_argon2_fill_block(prev_block, ref_block, curr_block, (pass == 0) ? 0 : 1);
    }
}

static Vel_List vel_crypto_argon2_native(Vel_List password, Vel_List salt, Vel_List secret, Vel_List ad, int64_t memory_kib, int64_t iterations, int64_t parallelism, int64_t tag_len, int64_t variant, bool* ok, const char** err) {
    *ok = false;
    if (variant < 0 || variant > 2) {
        *err = vel_copy_bytes("crypto::argon2: variant must be 0 (argon2d), 1 (argon2i) or 2 (argon2id)", strlen("crypto::argon2: variant must be 0 (argon2d), 1 (argon2i) or 2 (argon2id)"));
        return NULL;
    }
    if (parallelism < 1 || parallelism > 16) {
        *err = vel_copy_bytes("crypto::argon2: parallelism must be 1..16", strlen("crypto::argon2: parallelism must be 1..16"));
        return NULL;
    }
    if (iterations < 1 || iterations > 64) {
        *err = vel_copy_bytes("crypto::argon2: iterations must be 1..64", strlen("crypto::argon2: iterations must be 1..64"));
        return NULL;
    }
    if (tag_len < 4 || tag_len > 64) {
        *err = vel_copy_bytes("crypto::argon2: tag length must be 4..64 bytes", strlen("crypto::argon2: tag length must be 4..64 bytes"));
        return NULL;
    }
    if (memory_kib < 8 * parallelism || memory_kib > 1048576) {
        *err = vel_copy_bytes("crypto::argon2: memory cost must be at least 8*parallelism KiB and at most 1048576 KiB", strlen("crypto::argon2: memory cost must be at least 8*parallelism KiB and at most 1048576 KiB"));
        return NULL;
    }
    int64_t plen = password ? password->len : 0;
    int64_t slen = salt ? salt->len : 0;
    int64_t klen = secret ? secret->len : 0;
    int64_t xlen = ad ? ad->len : 0;
    if (plen > 1024 || slen > 1024 || klen > 1024 || xlen > 1024) {
        *err = vel_copy_bytes("crypto::argon2: password, salt, secret and associated data must each be at most 1024 bytes", strlen("crypto::argon2: password, salt, secret and associated data must each be at most 1024 bytes"));
        return NULL;
    }
    unsigned char* pwd = (unsigned char*)VEL_ALLOC((size_t)(plen > 0 ? plen : 1));
    unsigned char* sn = (unsigned char*)VEL_ALLOC((size_t)(slen > 0 ? slen : 1));
    unsigned char* sec = (unsigned char*)VEL_ALLOC((size_t)(klen > 0 ? klen : 1));
    unsigned char* assoc = (unsigned char*)VEL_ALLOC((size_t)(xlen > 0 ? xlen : 1));
    if (!pwd || !sn || !sec || !assoc) vel_oom();
    for (int64_t i = 0; i < plen; i++) pwd[i] = (unsigned char)(*(int64_t*)vel_list_at(password, i) & 255);
    for (int64_t i = 0; i < slen; i++) sn[i] = (unsigned char)(*(int64_t*)vel_list_at(salt, i) & 255);
    for (int64_t i = 0; i < klen; i++) sec[i] = (unsigned char)(*(int64_t*)vel_list_at(secret, i) & 255);
    for (int64_t i = 0; i < xlen; i++) assoc[i] = (unsigned char)(*(int64_t*)vel_list_at(ad, i) & 255);
    VelBlake2bCtx hc;
    vel_blake2b_init(&hc, 64);
    unsigned char le[4];
    vel_argon_store32(le, (uint32_t)parallelism); vel_blake2b_update(&hc, le, 4);
    vel_argon_store32(le, (uint32_t)tag_len); vel_blake2b_update(&hc, le, 4);
    vel_argon_store32(le, (uint32_t)memory_kib); vel_blake2b_update(&hc, le, 4);
    vel_argon_store32(le, (uint32_t)iterations); vel_blake2b_update(&hc, le, 4);
    vel_argon_store32(le, 0x13u); vel_blake2b_update(&hc, le, 4);
    vel_argon_store32(le, (uint32_t)variant); vel_blake2b_update(&hc, le, 4);
    vel_argon_store32(le, (uint32_t)plen); vel_blake2b_update(&hc, le, 4);
    if (plen > 0) vel_blake2b_update(&hc, pwd, (size_t)plen);
    vel_argon_store32(le, (uint32_t)slen); vel_blake2b_update(&hc, le, 4);
    if (slen > 0) vel_blake2b_update(&hc, sn, (size_t)slen);
    vel_argon_store32(le, (uint32_t)klen); vel_blake2b_update(&hc, le, 4);
    if (klen > 0) vel_blake2b_update(&hc, sec, (size_t)klen);
    vel_argon_store32(le, (uint32_t)xlen); vel_blake2b_update(&hc, le, 4);
    if (xlen > 0) vel_blake2b_update(&hc, assoc, (size_t)xlen);
    unsigned char h0[64];
    vel_blake2b_final(&hc, h0);
    VEL_FREE(pwd); VEL_FREE(sn); VEL_FREE(sec); VEL_FREE(assoc);

    uint32_t lanes = (uint32_t)parallelism;
    uint32_t m_blocks = (uint32_t)(4 * parallelism * (memory_kib / (4 * parallelism)));
    uint32_t lane_len = m_blocks / lanes;
    uint32_t seg_len = lane_len / 4;
    VelArgonBlock* mem = (VelArgonBlock*)VEL_CALLOC((size_t)m_blocks, sizeof(VelArgonBlock));
    if (!mem) vel_oom();
    unsigned char block_bytes[1024];
    for (uint32_t lane = 0; lane < lanes; lane++) {
        for (uint32_t j = 0; j < 2; j++) {
            unsigned char in[72];
            memcpy(in, h0, 64);
            vel_argon_store32(in + 64, j);
            vel_argon_store32(in + 68, lane);
            vel_argon2_hprime(block_bytes, 1024, in, 72);
            VelArgonBlock* b = &mem[lane * lane_len + j];
            for (int w = 0; w < 128; w++) b->v[w] = vel_argon_load64(block_bytes + w * 8);
        }
    }
    for (uint32_t pass = 0; pass < (uint32_t)iterations; pass++) {
        for (uint32_t slice = 0; slice < 4; slice++) {
            for (uint32_t lane = 0; lane < lanes; lane++) {
                vel_argon2_fill_segment(mem, pass, lane, slice, m_blocks, (uint32_t)iterations, (uint32_t)variant, lanes, lane_len, seg_len);
            }
        }
    }
    VelArgonBlock final_block;
    memset(&final_block, 0, sizeof(final_block));
    for (uint32_t lane = 0; lane < lanes; lane++) {
        VelArgonBlock* last = &mem[lane * lane_len + lane_len - 1];
        for (int w = 0; w < 128; w++) final_block.v[w] ^= last->v[w];
    }
    VEL_FREE(mem);
    for (int w = 0; w < 128; w++) vel_argon_store64(block_bytes + w * 8, final_block.v[w]);
    unsigned char tag[64];
    vel_argon2_hprime(tag, (size_t)tag_len, block_bytes, 1024);
    Vel_List out = vel_list_new(&vel_ops_Int);
    for (int64_t i = 0; i < tag_len; i++) {
        int64_t b = (int64_t)tag[i];
        vel_list_push(out, &b);
    }
    *ok = true;
    return out;
}

static bool vel_net_peer_addr(int64_t fd, const char** out, const char** err) {
    struct sockaddr_storage ss;
    socklen_t slen = sizeof(ss);
    memset(&ss, 0, sizeof(ss));
    if (getpeername((int)fd, (struct sockaddr*)&ss, &slen) != 0) {
        *err = vel_net_error("peer_addr", errno);
        return false;
    }
    char buf[INET6_ADDRSTRLEN];
    const void* src = NULL;
    if (ss.ss_family == AF_INET) {
        src = &((struct sockaddr_in*)&ss)->sin_addr;
    } else if (ss.ss_family == AF_INET6) {
        src = &((struct sockaddr_in6*)&ss)->sin6_addr;
    } else {
        *err = vel_copy_bytes("net::peer_addr: unsupported address family", strlen("net::peer_addr: unsupported address family"));
        return false;
    }
    if (!inet_ntop(ss.ss_family, src, buf, sizeof(buf))) {
        *err = vel_net_error("peer_addr", errno);
        return false;
    }
    *out = vel_copy_bytes(buf, strlen(buf));
    return true;
}

static Vel_List vel_net_poll_list(Vel_List fds, int64_t timeout_ms, bool* ok, const char** err) {
    int64_t count = fds ? fds->len : 0;
    struct pollfd* pfds = NULL;
    if (count > 0) {
        pfds = (struct pollfd*)VEL_ALLOC((size_t)count * sizeof(struct pollfd));
        if (!pfds) vel_oom();
        for (int64_t i = 0; i < count; i++) {
            int64_t fd = *(int64_t*)vel_list_at(fds, i);
            if (fd < 0 || fd > INT_MAX) {
                VEL_FREE(pfds);
                *err = vel_copy_bytes("net::poll: invalid socket", strlen("net::poll: invalid socket"));
                return NULL;
            }
            pfds[i].fd = (int)fd;
            pfds[i].events = POLLIN;
            pfds[i].revents = 0;
        }
    }
    int timeout = timeout_ms < 0 ? -1 : (timeout_ms > INT_MAX ? INT_MAX : (int)timeout_ms);
    if (vel_net_interrupted_flag) {
        if (pfds) VEL_FREE(pfds);
        *ok = true;
        return vel_list_new(&vel_ops_Int);
    }
    int ready;
    for (;;) {
        ready = poll(pfds, (nfds_t)count, timeout);
        if (ready < 0 && errno == EINTR) {
            if (vel_net_interrupted_flag) {
                if (pfds) VEL_FREE(pfds);
                *ok = true;
                return vel_list_new(&vel_ops_Int);
            }
            continue;
        }
        break;
    }
    if (ready < 0) {
        int saved = errno;
        if (pfds) VEL_FREE(pfds);
        *err = vel_net_error("poll", saved);
        return NULL;
    }
    for (int64_t i = 0; i < count; i++) {
        if (pfds[i].revents & POLLNVAL) {
            if (pfds) VEL_FREE(pfds);
            *err = vel_copy_bytes("net::poll: invalid socket", strlen("net::poll: invalid socket"));
            return NULL;
        }
    }
    Vel_List out = vel_list_new(&vel_ops_Int);
    for (int64_t i = 0; i < count; i++) {
        if (pfds[i].revents & (POLLIN | POLLHUP | POLLERR)) {
            int64_t fd = (int64_t)pfds[i].fd;
            vel_list_push(out, &fd);
        }
    }
    if (pfds) VEL_FREE(pfds);
    *ok = true;
    return out;
}

static Vel_List vel_net_poll_write_list(Vel_List fds, int64_t timeout_ms, bool* ok, const char** err) {
    int64_t count = fds ? fds->len : 0;
    struct pollfd* pfds = NULL;
    if (count > 0) {
        pfds = (struct pollfd*)VEL_ALLOC((size_t)count * sizeof(struct pollfd));
        if (!pfds) vel_oom();
        for (int64_t i = 0; i < count; i++) {
            int64_t fd = *(int64_t*)vel_list_at(fds, i);
            if (fd < 0 || fd > INT_MAX) {
                VEL_FREE(pfds);
                *err = vel_copy_bytes("net::poll_write: invalid socket", strlen("net::poll_write: invalid socket"));
                return NULL;
            }
            pfds[i].fd = (int)fd;
            pfds[i].events = POLLOUT;
            pfds[i].revents = 0;
        }
    }
    int timeout = timeout_ms < 0 ? -1 : (timeout_ms > INT_MAX ? INT_MAX : (int)timeout_ms);
    if (vel_net_interrupted_flag) {
        if (pfds) VEL_FREE(pfds);
        *ok = true;
        return vel_list_new(&vel_ops_Int);
    }
    int ready;
    for (;;) {
        ready = poll(pfds, (nfds_t)count, timeout);
        if (ready < 0 && errno == EINTR) {
            if (vel_net_interrupted_flag) {
                if (pfds) VEL_FREE(pfds);
                *ok = true;
                return vel_list_new(&vel_ops_Int);
            }
            continue;
        }
        break;
    }
    if (ready < 0) {
        int saved = errno;
        if (pfds) VEL_FREE(pfds);
        *err = vel_net_error("poll_write", saved);
        return NULL;
    }
    for (int64_t i = 0; i < count; i++) {
        if (pfds[i].revents & POLLNVAL) {
            if (pfds) VEL_FREE(pfds);
            *err = vel_copy_bytes("net::poll_write: invalid socket", strlen("net::poll_write: invalid socket"));
            return NULL;
        }
    }
    Vel_List out = vel_list_new(&vel_ops_Int);
    for (int64_t i = 0; i < count; i++) {
        if (pfds[i].revents & (POLLOUT | POLLHUP | POLLERR)) {
            int64_t fd = (int64_t)pfds[i].fd;
            vel_list_push(out, &fd);
        }
    }
    if (pfds) VEL_FREE(pfds);
    *ok = true;
    return out;
}

static bool vel_net_read(int64_t fd, int64_t max_bytes, const char** out, const char** err) {
    size_t cap = max_bytes <= 0 ? 65536 : (max_bytes > 1048576 ? 1048576 : (size_t)max_bytes);
    char* buf = (char*)VEL_ALLOC(cap + 1);
    if (!buf) vel_oom();
    ssize_t n;
    do {
        n = recv((int)fd, buf, cap, 0);
    } while (n < 0 && errno == EINTR);
    if (n < 0) {
        int saved = errno;
        VEL_FREE(buf);
        *err = vel_net_error("read", saved);
        return false;
    }
    *out = vel_copy_bytes(buf, (size_t)n);
    VEL_FREE(buf);
    return true;
}

static bool vel_net_write(int64_t fd, const char* data, int64_t* out_count, const char** err) {
    if (!data) data = "";
    size_t len = strlen(data);
    if (len == 0) {
        *out_count = 0;
        return true;
    }
    ssize_t n;
    do {
        n = send((int)fd, data, len, MSG_NOSIGNAL);
    } while (n < 0 && errno == EINTR);
    if (n < 0) {
        *err = vel_net_error("write", errno);
        return false;
    }
    *out_count = (int64_t)n;
    return true;
}

static bool vel_net_write_all(int64_t fd, const char* data, int64_t* out_count, const char** err) {
    if (!data) data = "";
    size_t len = strlen(data);
    size_t sent = 0;
    while (sent < len) {
        ssize_t n;
        do {
            n = send((int)fd, data + sent, len - sent, MSG_NOSIGNAL);
        } while (n < 0 && errno == EINTR);
        if (n < 0) {
            *err = vel_net_error("write_all", errno);
            return false;
        }
        if (n == 0) {
            *err = vel_copy_bytes("net::write_all: connection closed", strlen("net::write_all: connection closed"));
            return false;
        }
        sent += (size_t)n;
    }
    *out_count = (int64_t)sent;
    return true;
}

static bool vel_net_read_bytes(int64_t fd, int64_t max_bytes, Vel_List* out, const char** err) {
    size_t cap = max_bytes <= 0 ? 16384 : (max_bytes > 1048576 ? 1048576 : (size_t)max_bytes);
    unsigned char* buf = (unsigned char*)VEL_ALLOC(cap + 1);
    if (!buf) vel_oom();
    ssize_t n;
    do {
        n = recv((int)fd, buf, cap, 0);
    } while (n < 0 && errno == EINTR);
    if (n < 0) {
        int saved = errno;
        VEL_FREE(buf);
        *err = vel_net_error("read_bytes", saved);
        return false;
    }
    Vel_List res = vel_list_new(&vel_ops_Int);
    for (ssize_t i = 0; i < n; i++) {
        int64_t b = (int64_t)buf[i];
        vel_list_push(res, &b);
    }
    VEL_FREE(buf);
    *out = res;
    return true;
}

static bool vel_net_write_all_bytes(int64_t fd, Vel_List data, int64_t* out_count, const char** err) {
    int64_t len = data ? data->len : 0;
    if (len == 0) {
        *out_count = 0;
        return true;
    }
    unsigned char* buf = (unsigned char*)VEL_ALLOC((size_t)len);
    if (!buf) vel_oom();
    for (int64_t i = 0; i < len; i++) {
        int64_t b = *(int64_t*)vel_list_at(data, i);
        buf[i] = (unsigned char)(b & 0xFF);
    }
    int64_t sent = 0;
    while (sent < len) {
        ssize_t n;
        do {
            n = send((int)fd, buf + sent, (size_t)(len - sent), MSG_NOSIGNAL);
        } while (n < 0 && errno == EINTR);
        if (n < 0) {
            int saved = errno;
            VEL_FREE(buf);
            *err = vel_net_error("write_all_bytes", saved);
            return false;
        }
        if (n == 0) {
            VEL_FREE(buf);
            *err = vel_copy_bytes("net::write_all_bytes: connection closed", strlen("net::write_all_bytes: connection closed"));
            return false;
        }
        sent += (int64_t)n;
    }
    VEL_FREE(buf);
    *out_count = sent;
    return true;
}

static bool vel_net_try_write_bytes(int64_t fd, Vel_List data, int64_t* out_count, const char** err) {
    int64_t len = data ? data->len : 0;
    if (len == 0) {
        *out_count = 0;
        return true;
    }
    unsigned char* buf = (unsigned char*)VEL_ALLOC((size_t)len);
    if (!buf) vel_oom();
    for (int64_t i = 0; i < len; i++) {
        int64_t b = *(int64_t*)vel_list_at(data, i);
        buf[i] = (unsigned char)(b & 0xFF);
    }
    ssize_t n;
    do {
        n = send((int)fd, buf, (size_t)len, MSG_NOSIGNAL | MSG_DONTWAIT);
    } while (n < 0 && errno == EINTR);
    if (n < 0) {
        int saved = errno;
        VEL_FREE(buf);
        if (saved == EAGAIN || saved == EWOULDBLOCK) {
            *out_count = 0;
            return true;
        }
        *err = vel_net_error("try_write_bytes", saved);
        return false;
    }
    VEL_FREE(buf);
    *out_count = (int64_t)n;
    return true;
}

static bool vel_net_set_timeout(int64_t fd, int64_t ms, const char** err) {
    struct timeval tv;
    if (ms <= 0) {
        tv.tv_sec = 0;
        tv.tv_usec = 0;
    } else {
        tv.tv_sec = (time_t)(ms / 1000);
        tv.tv_usec = (suseconds_t)((ms % 1000) * 1000);
    }
    if (setsockopt((int)fd, SOL_SOCKET, SO_RCVTIMEO, &tv, sizeof(tv)) != 0) {
        *err = vel_net_error("set_timeout", errno);
        return false;
    }
    if (setsockopt((int)fd, SOL_SOCKET, SO_SNDTIMEO, &tv, sizeof(tv)) != 0) {
        *err = vel_net_error("set_timeout", errno);
        return false;
    }
    return true;
}

static bool vel_net_close(int64_t fd, const char** err) {
    if (fd < 0) {
        *err = vel_copy_bytes("net::close: invalid socket", strlen("net::close: invalid socket"));
        return false;
    }
    if (close((int)fd) != 0) {
        *err = vel_net_error("close", errno);
        return false;
    }
    return true;
}

static bool vel_io_try_read_file(const char* path, const char** out, const char** err) {
    FILE* f = fopen(path, "rb");
    if (!f) {
        *err = vel_str_concat("io::read_file: ", strerror(errno));
        return false;
    }
    size_t cap = 4096;
    size_t len = 0;
    char* buf = (char*)VEL_ALLOC(cap);
    if (!buf) vel_oom();
    for (;;) {
        if (len + 1 >= cap) {
            cap *= 2;
            buf = (char*)VEL_REALLOC(buf, cap);
            if (!buf) vel_oom();
        }
        size_t n = fread(buf + len, 1, cap - len - 1, f);
        len += n;
        if (n == 0) break;
    }
    if (ferror(f)) {
        int saved = errno ? errno : EIO;
        fclose(f);
        VEL_FREE(buf);
        *err = vel_str_concat("io::read_file: ", strerror(saved));
        return false;
    }
    fclose(f);
    *out = vel_copy_bytes(buf, len);
    VEL_FREE(buf);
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

static bool vel_io_try_rename_file(const char* from, const char* to, const char** err) {
    if (rename(from, to) != 0) {
        *err = vel_str_concat("io::rename_file: ", strerror(errno));
        return false;
    }
    *err = NULL;
    return true;
}

static bool vel_io_try_chmod_file(const char* path, int64_t mode, const char** err) {
    if (chmod(path, (mode_t)(mode & 07777)) != 0) {
        *err = vel_str_concat("io::chmod_file: ", strerror(errno));
        return false;
    }
    *err = NULL;
    return true;
}

static int64_t vel_io_process_id(void) {
    return (int64_t)getpid();
}

static bool vel_io_try_lock_file(const char* path, int64_t timeout_ms, int64_t* out_fd, const char** err) {
    int fd = open(path, O_RDWR | O_CREAT, 0644);
    if (fd < 0) {
        *err = vel_str_concat("io::lock_file: ", strerror(errno));
        return false;
    }
    int64_t wait_ms = timeout_ms < 0 ? 0 : timeout_ms;
    struct timespec start;
    clock_gettime(CLOCK_MONOTONIC, &start);
    for (;;) {
        if (flock(fd, LOCK_EX | LOCK_NB) == 0) {
            *out_fd = fd;
            return true;
        }
        int saved = errno;
        if (saved != EWOULDBLOCK && saved != EAGAIN && saved != EINTR) {
            close(fd);
            *err = vel_str_concat("io::lock_file: ", strerror(saved));
            return false;
        }
        if (wait_ms == 0) {
            close(fd);
            *err = vel_str_concat("io::lock_file: locked by another process: ", path);
            return false;
        }
        struct timespec now;
        clock_gettime(CLOCK_MONOTONIC, &now);
        int64_t elapsed = (int64_t)(now.tv_sec - start.tv_sec) * 1000 + (now.tv_nsec - start.tv_nsec) / 1000000;
        if (elapsed >= wait_ms) {
            close(fd);
            char num[32];
            snprintf(num, sizeof(num), "%" PRId64, wait_ms);
            *err = vel_str_concat(
                vel_str_concat("io::lock_file: timed out after ", vel_copy_bytes(num, strlen(num))),
                vel_str_concat(" ms waiting for ", path)
            );
            return false;
        }
        struct timespec pause = {0, 10000000};
        nanosleep(&pause, NULL);
    }
}

static void vel_io_unlock_file(int64_t fd) {
    if (fd < 0) {
        errno = EBADF;
        vel_io_fail("unlock_file", "");
    }
    flock((int)fd, LOCK_UN);
    close((int)fd);
}

static void vel_io_make_dir(const char* path) {
    if (path == NULL || path[0] == '\\0') {
        errno = EINVAL;
        vel_io_fail("make_dir", path ? path : "");
    }
    size_t plen = strlen(path);
    char* tmp = (char*)VEL_ALLOC(plen + 1);
    if (!tmp) vel_oom();
    memcpy(tmp, path, plen + 1);
    size_t len = plen;
    while (len > 1 && tmp[len - 1] == '/') {
        tmp[--len] = '\\0';
    }
    for (char* p = tmp + 1; *p; p++) {
        if (*p == '/') {
            *p = '\\0';
            if (mkdir(tmp, 0777) != 0) {
                struct stat st;
                if (errno != EEXIST || stat(tmp, &st) != 0 || !S_ISDIR(st.st_mode)) {
                    VEL_FREE(tmp);
                    vel_io_fail("make_dir", path);
                }
            }
            *p = '/';
        }
    }
    if (mkdir(tmp, 0777) != 0) {
        struct stat st;
        if (errno != EEXIST || stat(tmp, &st) != 0 || !S_ISDIR(st.st_mode)) {
            VEL_FREE(tmp);
            vel_io_fail("make_dir", path);
        }
    }
    VEL_FREE(tmp);
}

static int vel_io_cmp_str(const void* a, const void* b) {
    const char* sa = *(const char* const*)a;
    const char* sb = *(const char* const*)b;
    return strcmp(sa, sb);
}

static Vel_List vel_io_list_dir(const char* path) {
    DIR* d = opendir(path);
    if (!d) vel_io_fail("list_dir", path);
    Vel_List out = vel_list_new(&vel_ops_String);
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
    Vel_Obj obj;
    int64_t len;
    int64_t cap;
    int64_t bucket_cap;
    int64_t key_kind;
    int64_t key_size;
    int64_t val_size;
    const Vel_TypeOps* key_ops;
    const Vel_TypeOps* val_ops;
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

static uint64_t vel_map_hash_key(const void* key, int64_t kind, const Vel_TypeOps* ops) {
    if (ops && ops->hash) return vel_map_mix((uint64_t)ops->hash(key));
    if (kind == 2) {
        const char* s = NULL;
        memcpy(&s, key, sizeof(s));
        uint64_t h = UINT64_C(1469598103934665603);
        for (size_t i = 0; s[i] != '\\0'; i++) {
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

static bool vel_map_key_eq(const void* a, const void* b, int64_t kind, const Vel_TypeOps* ops) {
    if (ops && ops->eq) return ops->eq(a, b);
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

static void vel_map_drop_obj(Vel_Obj* o) {
    Vel_Map h = (Vel_Map)o;
    for (int64_t i = 0; i < h->len; i++) {
        vel_ops_drop(h->key_ops, (char*)h->keys + (size_t)i * (size_t)h->key_size);
        vel_ops_drop(h->val_ops, (char*)h->vals + (size_t)i * (size_t)h->val_size);
    }
    if (h->keys) VEL_FREE(h->keys);
    if (h->vals) VEL_FREE(h->vals);
    if (h->buckets) VEL_FREE(h->buckets);
    VEL_FREE(h);
}

static void vel_map_free_obj(Vel_Obj* o) {
    Vel_Map h = (Vel_Map)o;
    if (h->keys) VEL_FREE(h->keys);
    if (h->vals) VEL_FREE(h->vals);
    if (h->buckets) VEL_FREE(h->buckets);
    VEL_FREE(h);
}

static void vel_map_trace_obj(Vel_Obj* o, Vel_VisitFn visit) {
    Vel_Map h = (Vel_Map)o;
    for (int64_t i = 0; i < h->len; i++) {
        vel_ops_trace(h->key_ops, (char*)h->keys + (size_t)i * (size_t)h->key_size, visit);
        vel_ops_trace(h->val_ops, (char*)h->vals + (size_t)i * (size_t)h->val_size, visit);
    }
}

static const Vel_ObjClass vel_cls_map = { vel_map_drop_obj, vel_map_free_obj, vel_map_trace_obj };

static Vel_Map vel_map_new(const Vel_TypeOps* key_ops, const Vel_TypeOps* val_ops) {
    Vel_Map h = (Vel_Map)VEL_CALLOC(1, sizeof(Vel_MapHeader));
    if (!h) vel_oom();
    h->obj.refs = 1;
    h->obj.kind = 3;
    h->obj.cls = &vel_cls_map;
    vel_register(&h->obj);
    h->key_kind = key_ops == &vel_ops_String ? 2 : (key_ops == &vel_ops_Float ? 1 : 0);
    h->key_size = key_ops->size;
    h->val_size = val_ops->size;
    h->key_ops = key_ops;
    h->val_ops = val_ops;
    return h;
}

static int64_t vel_map_len(Vel_Map h) {
    return h ? h->len : 0;
}

static void vel_map_rehash(Vel_Map h, int64_t bucket_cap) {
    int32_t* next = (int32_t*)VEL_CALLOC((size_t)bucket_cap, sizeof(int32_t));
    if (!next && bucket_cap > 0) vel_oom();
    for (int64_t i = 0; i < h->len; i++) {
        const void* key = (const char*)h->keys + (size_t)i * (size_t)h->key_size;
        uint64_t hash = vel_map_hash_key(key, h->key_kind, h->key_ops);
        int64_t b = (int64_t)(hash & (uint64_t)(bucket_cap - 1));
        while (next[b] != 0) b = (b + 1) & (bucket_cap - 1);
        next[b] = (int32_t)(i + 1);
    }
    if (h->buckets) VEL_FREE(h->buckets);
    h->buckets = next;
    h->bucket_cap = bucket_cap;
}

static int64_t vel_map_find(Vel_Map h, const void* key) {
    if (h == NULL || h->bucket_cap == 0) return -1;
    int64_t mask = h->bucket_cap - 1;
    int64_t b = (int64_t)(vel_map_hash_key(key, h->key_kind, h->key_ops) & (uint64_t)mask);
    for (;;) {
        int32_t slot = h->buckets[b];
        if (slot == 0) return -1;
        int64_t idx = (int64_t)slot - 1;
        const void* stored = (const char*)h->keys + (size_t)idx * (size_t)h->key_size;
        if (vel_map_key_eq(stored, key, h->key_kind, h->key_ops)) return idx;
        b = (b + 1) & mask;
    }
}

static bool vel_map_insert(Vel_Map h, const void* key, const void* val) {
    if (h == NULL) return false;
    if (h->bucket_cap == 0 || h->len + 1 > (h->bucket_cap * 3) / 4) {
        vel_map_rehash(h, h->bucket_cap == 0 ? 8 : h->bucket_cap * 2);
    }
    if (h->len == h->cap) {
        int64_t cap = h->cap == 0 ? 4 : h->cap * 2;
        void* keys = VEL_REALLOC(h->keys, (size_t)cap * (size_t)h->key_size);
        if (!keys) vel_oom();
        h->keys = keys;
        void* vals = VEL_REALLOC(h->vals, (size_t)cap * (size_t)h->val_size);
        if (!vals) vel_oom();
        h->vals = vals;
        h->cap = cap;
    }
    int64_t found = vel_map_find(h, key);
    if (found >= 0) {
        void* dst = (char*)h->vals + (size_t)found * (size_t)h->val_size;
        vel_ops_drop(h->val_ops, dst);
        vel_ops_clone(h->val_ops, dst, val);
        return true;
    }
    int64_t idx = h->len;
    vel_ops_clone(h->key_ops, (char*)h->keys + (size_t)idx * (size_t)h->key_size, key);
    vel_ops_clone(h->val_ops, (char*)h->vals + (size_t)idx * (size_t)h->val_size, val);
    h->len += 1;
    int64_t mask = h->bucket_cap - 1;
    int64_t b = (int64_t)(vel_map_hash_key(key, h->key_kind, h->key_ops) & (uint64_t)mask);
    while (h->buckets[b] != 0) b = (b + 1) & mask;
    h->buckets[b] = (int32_t)(idx + 1);
    return false;
}

static bool vel_map_get(Vel_Map h, const void* key, void* out) {
    int64_t idx = vel_map_find(h, key);
    if (idx < 0) return false;
    vel_ops_clone(h->val_ops, out, (char*)h->vals + (size_t)idx * (size_t)h->val_size);
    return true;
}

/* v0.23 entry helpers: one lookup gives a value slot that can be updated in place. */
static int64_t vel_map_find_index(Vel_Map h, const void* key) {
    return vel_map_find(h, key);
}

static void vel_map_get_at(Vel_Map h, int64_t idx, void* out) {
    vel_ops_clone(h->val_ops, out, (char*)h->vals + (size_t)idx * (size_t)h->val_size);
}

static void vel_map_set_at(Vel_Map h, int64_t idx, const void* val) {
    void* dst = (char*)h->vals + (size_t)idx * (size_t)h->val_size;
    vel_ops_drop(h->val_ops, dst);
    vel_ops_clone(h->val_ops, dst, val);
}

static bool vel_map_get_or_insert(Vel_Map h, const void* key, const void* def, void* out) {
    int64_t idx = vel_map_find(h, key);
    if (idx >= 0) {
        vel_ops_clone(h->val_ops, out, (char*)h->vals + (size_t)idx * (size_t)h->val_size);
        return true;
    }
    vel_map_insert(h, key, def);
    vel_ops_clone(h->val_ops, out, def);
    return false;
}

static bool vel_map_contains(Vel_Map h, const void* key) {
    return vel_map_find(h, key) >= 0;
}

static bool vel_map_remove(Vel_Map h, const void* key, void* old_val) {
    int64_t idx = vel_map_find(h, key);
    if (idx < 0) return false;
    char* kp = (char*)h->keys + (size_t)idx * (size_t)h->key_size;
    char* vp = (char*)h->vals + (size_t)idx * (size_t)h->val_size;
    if (old_val) memcpy(old_val, vp, (size_t)h->val_size);
    else vel_ops_drop(h->val_ops, vp);
    vel_ops_drop(h->key_ops, kp);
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
    for (int64_t i = 0; i < h->len; i++) {
        vel_ops_drop(h->key_ops, (char*)h->keys + (size_t)i * (size_t)h->key_size);
        vel_ops_drop(h->val_ops, (char*)h->vals + (size_t)i * (size_t)h->val_size);
    }
    h->len = 0;
    if (h->buckets && h->bucket_cap > 0) memset(h->buckets, 0, (size_t)h->bucket_cap * sizeof(int32_t));
}

static Vel_List vel_map_keys(Vel_Map h) {
    Vel_List out = vel_list_new(h ? h->key_ops : &vel_ops_Int);
    if (h) {
        for (int64_t i = 0; i < h->len; i++) {
            vel_list_push_clone(out, (char*)h->keys + (size_t)i * (size_t)h->key_size);
        }
    }
    return out;
}

static Vel_List vel_map_values(Vel_Map h) {
    Vel_List out = vel_list_new(h ? h->val_ops : &vel_ops_Int);
    if (h) {
        for (int64_t i = 0; i < h->len; i++) {
            vel_list_push_clone(out, (char*)h->vals + (size_t)i * (size_t)h->val_size);
        }
    }
    return out;
}

static void vel_map_clone_val(void* dst, const void* src) {
    Vel_Map h = *(Vel_Map const*)src;
    *(Vel_Map*)dst = h ? (Vel_Map)vel_obj_retain(&h->obj) : NULL;
}

static void vel_map_drop_val(void* p) {
    Vel_Map h = *(Vel_Map*)p;
    if (h) vel_obj_release(&h->obj);
}

static void vel_map_trace_val(void* p, Vel_VisitFn visit) {
    Vel_Map h = *(Vel_Map*)p;
    if (h) visit(&h->obj);
}

static bool vel_map_eq_val(const void* a, const void* b) {
    Vel_Map x = *(Vel_Map const*)a;
    Vel_Map y = *(Vel_Map const*)b;
    if (x == y) return true;
    if (!x || !y || x->len != y->len) return false;
    for (int64_t i = 0; i < x->len; i++) {
        const void* key = (const char*)x->keys + (size_t)i * (size_t)x->key_size;
        const void* val = (const char*)x->vals + (size_t)i * (size_t)x->val_size;
        int64_t j = vel_map_find(y, key);
        if (j < 0) return false;
        const void* other = (const char*)y->vals + (size_t)j * (size_t)y->val_size;
        if (!vel_ops_eq(x->val_ops, val, other)) return false;
    }
    return true;
}

static int64_t vel_map_hash_val(const void* a) {
    Vel_Map x = *(Vel_Map const*)a;
    if (!x) return 1;
    uint64_t total = 0;
    for (int64_t i = 0; i < x->len; i++) {
        const void* key = (const char*)x->keys + (size_t)i * (size_t)x->key_size;
        const void* val = (const char*)x->vals + (size_t)i * (size_t)x->val_size;
        uint64_t kh = vel_map_hash_key(key, x->key_kind, x->key_ops);
        int64_t vh = vel_ops_hash(x->val_ops, val);
        total += vel_map_mix(kh ^ ((uint64_t)vh * UINT64_C(0x9e3779b97f4a7c15)));
    }
    return (int64_t)vel_map_mix(total ^ (uint64_t)x->len);
}

static const Vel_TypeOps vel_ops_Map = { (int64_t)sizeof(Vel_Map), vel_map_clone_val, vel_map_drop_val, vel_map_trace_val, vel_map_eq_val, vel_map_hash_val };
`;
