// Parse the generated JSON document and checksum selected fields, 3 passes.
// A compact hand-written parser for this document shape; Node.js and Velith
// use their general JSON parsers that build a full tree.
#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct {
    const char *s;
    size_t i;
    size_t n;
} P;

static void skip_ws(P *p) {
    while (p->i < p->n && (p->s[p->i] == ' ' || p->s[p->i] == '\n' || p->s[p->i] == '\r' || p->s[p->i] == '\t')) p->i++;
}

static int expect(P *p, char c) {
    skip_ws(p);
    if (p->i >= p->n || p->s[p->i] != c) return 0;
    p->i++;
    return 1;
}

// Reads a JSON string; stores its byte length and a copy when out is not NULL.
static int parse_string(P *p, int *len_out, char *out, size_t out_cap) {
    skip_ws(p);
    if (p->i >= p->n || p->s[p->i] != '"') return 0;
    p->i++;
    int len = 0;
    while (p->i < p->n) {
        char c = p->s[p->i++];
        if (c == '"') {
            if (len_out) *len_out = len;
            if (out && out_cap > 0) out[len < (int)out_cap ? len : (int)out_cap - 1] = '\0';
            return 1;
        }
        if (c == '\\') {
            if (p->i >= p->n) return 0;
            p->i++;
            c = '?';
        }
        if (out && len < (int)out_cap - 1) out[len] = c;
        len++;
    }
    return 0;
}

static int parse_number(P *p, double *out) {
    skip_ws(p);
    char *end = NULL;
    double v = strtod(p->s + p->i, &end);
    if (!end || end == p->s + p->i) return 0;
    p->i = (size_t)(end - p->s);
    if (out) *out = v;
    return 1;
}

static int skip_value(P *p);

static int skip_array(P *p) {
    if (!expect(p, '[')) return 0;
    skip_ws(p);
    if (p->i < p->n && p->s[p->i] == ']') { p->i++; return 1; }
    for (;;) {
        if (!skip_value(p)) return 0;
        skip_ws(p);
        if (p->i < p->n && p->s[p->i] == ',') { p->i++; continue; }
        return expect(p, ']');
    }
}

static int skip_object(P *p) {
    if (!expect(p, '{')) return 0;
    skip_ws(p);
    if (p->i < p->n && p->s[p->i] == '}') { p->i++; return 1; }
    for (;;) {
        if (!parse_string(p, NULL, NULL, 0)) return 0;
        if (!expect(p, ':')) return 0;
        if (!skip_value(p)) return 0;
        skip_ws(p);
        if (p->i < p->n && p->s[p->i] == ',') { p->i++; continue; }
        return expect(p, '}');
    }
}

static int skip_value(P *p) {
    skip_ws(p);
    if (p->i >= p->n) return 0;
    char c = p->s[p->i];
    if (c == '"') return parse_string(p, NULL, NULL, 0);
    if (c == '{') return skip_object(p);
    if (c == '[') return skip_array(p);
    if (c == 't') { if (p->n - p->i >= 4 && memcmp(p->s + p->i, "true", 4) == 0) { p->i += 4; return 1; } return 0; }
    if (c == 'f') { if (p->n - p->i >= 5 && memcmp(p->s + p->i, "false", 5) == 0) { p->i += 5; return 1; } return 0; }
    if (c == 'n') { if (p->n - p->i >= 4 && memcmp(p->s + p->i, "null", 4) == 0) { p->i += 4; return 1; } return 0; }
    return parse_number(p, NULL);
}

static int parse_tags(P *p, int *count_out) {
    if (!expect(p, '[')) return 0;
    int count = 0;
    skip_ws(p);
    if (p->i < p->n && p->s[p->i] == ']') { p->i++; *count_out = 0; return 1; }
    for (;;) {
        if (!skip_value(p)) return 0;
        count++;
        skip_ws(p);
        if (p->i < p->n && p->s[p->i] == ',') { p->i++; continue; }
        if (!expect(p, ']')) return 0;
        *count_out = count;
        return 1;
    }
}

static int parse_record(P *p, long long *sum) {
    if (!expect(p, '{')) return 0;
    long long id = 0;
    double score = 0.0;
    int name_len = 0, active = 0, tags_len = 0;
    skip_ws(p);
    if (p->i < p->n && p->s[p->i] == '}') { p->i++; return 1; }
    for (;;) {
        char key[32];
        int key_len = 0;
        if (!parse_string(p, &key_len, key, sizeof(key))) return 0;
        if (!expect(p, ':')) return 0;
        skip_ws(p);
        if (strcmp(key, "id") == 0) {
            if (!parse_number(p, &score)) return 0;
            id = (long long)score;
        } else if (strcmp(key, "score") == 0) {
            if (!parse_number(p, &score)) return 0;
        } else if (strcmp(key, "name") == 0) {
            if (!parse_string(p, &name_len, NULL, 0)) return 0;
        } else if (strcmp(key, "active") == 0) {
            if (p->n - p->i >= 4 && memcmp(p->s + p->i, "true", 4) == 0) { active = 1; p->i += 4; }
            else if (p->n - p->i >= 5 && memcmp(p->s + p->i, "false", 5) == 0) { active = 0; p->i += 5; }
            else return 0;
        } else if (strcmp(key, "tags") == 0) {
            if (!parse_tags(p, &tags_len)) return 0;
        } else {
            if (!skip_value(p)) return 0;
        }
        skip_ws(p);
        if (p->i < p->n && p->s[p->i] == ',') { p->i++; continue; }
        if (!expect(p, '}')) return 0;
        *sum = (*sum + id + (long long)score + name_len + active + tags_len) % 1000000007LL;
        return 1;
    }
}

static int parse_document(P *p, long long *sum, int *records) {
    if (!expect(p, '[')) return 0;
    skip_ws(p);
    if (p->i < p->n && p->s[p->i] == ']') { p->i++; *records = 0; return 1; }
    int count = 0;
    for (;;) {
        if (!parse_record(p, sum)) return 0;
        count++;
        skip_ws(p);
        if (p->i < p->n && p->s[p->i] == ',') { p->i++; continue; }
        if (!expect(p, ']')) return 0;
        *records = count;
        return 1;
    }
}

int main(void) {
    FILE *f = fopen("benchmarks/bench_input.json", "rb");
    if (!f) { fprintf(stderr, "cannot open benchmarks/bench_input.json\n"); return 1; }
    fseek(f, 0, SEEK_END);
    long size = ftell(f);
    fseek(f, 0, SEEK_SET);
    char *text = malloc((size_t)size + 1);
    if (!text) return 1;
    size_t got = fread(text, 1, (size_t)size, f);
    text[got] = '\0';
    fclose(f);
    const int reps = 3;
    long long checksum = 0;
    int records = 0;
    for (int rep = 0; rep < reps; rep++) {
        P p = { text, 0, got };
        int count = 0;
        if (!parse_document(&p, &checksum, &count)) { fprintf(stderr, "parse failed at byte %zu\n", p.i); return 1; }
        records = count;
    }
    printf("jsonparse records=%d checksum=%lld\n", records * reps, checksum);
    free(text);
    return 0;
}
