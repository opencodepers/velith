# 13. Stateful web handlers and the standard library

Status: v0.12 implements this design (D-0035). It extends the built-in `web`
module in [10-web-and-playground.md](10-web-and-playground.md), function values
in [12-methods-and-functions.md](12-methods-and-functions.md) and the built-ins
in [02-syntax.md](02-syntax.md).

## Event handlers that keep state

`web::on(node, "event", handler)` accepts two kinds of handler:

- a `String` with the name of a top-level function (v0.7; unchanged), or
- a function value of type `fn() -> Unit` or `fn(Node) -> Unit` (v0.12).

A function value may be a capturing closure created in `main` or in another
function. The closure is made in the usual way: outer locals and parameters
are copied into the closure when the function value is created. The closure
stays alive in the DOM listener until the same element and event get a new
handler, or until the page ends. A handler must return `Unit`; a function
value with other parameters or a result type is E0301. Wrong argument count
is E0303. A built-in or method used as a handler is rejected as a function
value (E0304/E0320), as before.

The target argument is the DOM event target (`ev.target` when present,
otherwise the bound element), so one listener on a list can handle clicks on
buttons inside its rows.

### State between clicks

Captured bindings are read-only (v0.11). To keep changing state between
clicks, create a shared `List<T>` in `main`, capture it in the handler
closures, and change the list contents with `push`, `insert`, `remove_at`,
`pop` or list element assignment when available. A list has reference
semantics, so every closure sees the same elements. This is the explicit
state cell pattern:

```vel
fn main() {
    let items: List<Expense> = []
    fn on_click(target: Node) {
        push(items, Expense { amount: 2.5, category: "Food" })
        render(items)
    }
    web::on(web::by_id("add"), "click", on_click)
    render(items)
}
```

Scalar captures are copies. Changing a scalar outer variable later does not
change the closure's copy, and a closure cannot assign to the captured scalar
(E0318). Use a list cell for state that must change. A closure may also call
other nested functions and methods, including helper render functions that
read the same list cell.

#The budget app (`demos/budget.vel`, page `docs/budget.html`) uses this
pattern: `main` makes a shared `List<Expense>` and a shared `List<String>`
filter cell; nested handlers capture both, add and delete rows, change the
filter from the rail buttons and call a top-level render function. The page
shares the design tokens, top navigation and rail treatment with the other
pages, and its expense list scrolls with the custom scrollbar rules.

## Memory and lifetime (Wasm)

A closure passed to `web::on` moves one owned reference into the JS listener
registry. The Wasm module exports `__vel_drop_closure(ptr)` and two dispatchers,
`__vel_call_closure0(ptr)` and `__vel_call_closure1(ptr, target)`. The loader
keeps one listener for each element and event. When `web::on` replaces that
listener, the loader removes the old listener and calls `__vel_drop_closure`
for an old closure handler. This keeps a loop that rebinds a handler at flat
memory. Closures held by live listeners are freed with the page; they are not
a leak during normal app use. Cycle collection is still not built.

The C back end still rejects every `web` program with E0401.

## Standard library built-ins

These functions are built-in and need no import, like `len`, `push`, `map`
and `filter`. Names are reserved (E0316).

### Text building (`std::text`)

Building a long string with repeated `+` copies the whole result on every step.
`import std::text` (v0.22) provides `text::Builder { parts: List<String> }` with
`push(text)`, `push_char(ch)`, `push_int(n)`, `push_float(n)`, `to_string()`
and `length()`. `push*` appends a part to the shared list without copying the
earlier parts, and `to_string()` joins the parts once with `join(parts, "")`.
It works on C and Wasm. The JSON parser/serializer, `tensor::shape_text` and the
wordfreq, train and Sheets engine demos use it for loop-built strings.

v0.85 adds four pure Velith text helpers (C and Wasm, ASCII byte semantics):

| Function | Signature | Result and limits |
| --- | --- | --- |
| `text::repeat` | `(String, Int) -> String` | Repeats the string `count` times; `count <= 0` gives `""`. No output-size cap, and it repeats bytes rather than Unicode code points. |
| `text::trim_start` | `(String) -> String` | Removes leading ASCII space, tab, LF and CR. Does not strip other Unicode spaces and leaves trailing bytes alone. |
| `text::trim_end` | `(String) -> String` | Removes trailing ASCII space, tab, LF and CR. Does not strip other Unicode spaces and leaves leading bytes alone. |
| `text::split_lines` | `(String) -> List<String>` | Splits on LF; removes one CR just before LF. Empty input gives `[]`; a trailing LF adds no final empty line. A bare CR is not a line break and Unicode line separators are not recognized. |
| `text::split_words` (v0.86) | `(String) -> List<String>` | Splits on runs of ASCII space, tab, LF and CR. Empty or whitespace-only input gives `[]`; other Unicode spaces are not separators. |
| `text::starts_with` (v0.87) | `(String, String) -> Bool` | Byte prefix check; empty prefix is true; UTF-8 bytes only. |
| `text::ends_with` (v0.87) | `(String, String) -> Bool` | Byte suffix check; empty suffix is true; UTF-8 bytes only. |
| `text::replace_all` (v0.87) | `(String, String, String) -> String` | Replaces non-overlapping left-to-right byte matches; empty needle returns the input unchanged; no output cap. |
| `text::indent_lines` (v0.86) | `(String, String) -> String` | Prefixes every LF-delimited line. `""` gives `""`; CRLF and a trailing LF are kept byte for byte; no prefix after a final LF; a bare CR is not a line break. |
| `text::count_occurrences` (v0.86) | `(String, String) -> Int` | Counts non-overlapping byte matches; an empty needle gives 0. |

### Number formatting (`std::format`, v0.32)

`stdlib/format.vel` is pure Velith over the 15-digit decimal text from
`from_float`, so rounding is decimal-safe and never drifts with binary float
noise: `format_fixed(0.1 + 0.2, 2)` is `"0.30"` and `format_fixed(2.675, 2)`
is `"2.68"` on both C and Wasm (D-0056). It imports `std::text::Builder`.

| Function | Signature | Result |
| --- | --- | --- |
| `format_fixed` | `(Float, Int) -> String` | Fixed decimals without separators: `format_fixed(1234.5, 2)` -> `"1234.50"`. Clamps decimals to 0..12. |
| `group_digits` | `(String, String) -> String` | Inserts a separator every three whole digits: `group_digits("1234.50", ",")` -> `"1,234.50"`. |
| `format_grouped` | `(Float, Int, String) -> String` | Fixed decimals plus grouping: `format_grouped(1234.5, 2, "_")` -> `"1_234.50"`. |
| `format_thousands` | `(Float, Int) -> String` | Fixed decimals with comma thousands: `1234.5` -> `"1,234.50"`. |
| `format_percent` | `(Float, Int) -> String` | Ratio as percent: `format_percent(0.075, 2)` -> `"7.50%"`. |
| `round_half_up` | `(Float, Int) -> Float` | Half-away-from-zero rounding through decimal text: `round_half_up(2.675, 2)` -> `2.68`. |

### Math module (`std::math`, v0.32)

`import std::math` (or `import std/math`, `import std::math as m`) is a
built-in module available on C and Wasm. Values map to the C math library and
to Wasm host imports, and tests check the same results on both back ends.
`math::PI` and `math::E` are zero-argument constants used as `math::PI`.

| Call | Types | Result |
| --- | --- | --- |
| `sqrt(x)` | `Float -> Float` | Square root (negative gives NaN). |
| `pow(a, b)` | `Float, Float -> Float` | `a` to the power `b`. |
| `exp(x)`, `log(x)`, `log10(x)` | `Float -> Float` | Exponential, natural log and base-10 log. |
| `sin(x)`, `cos(x)`, `tan(x)` | `Float -> Float` | Radian trigonometric functions. |
| `floor(x)`, `ceil(x)`, `round(x)`, `trunc(x)` | `Float -> Float` | Integer-valued floats; `round` is halves away from zero on both back ends. |
| `min(a, b)`, `max(a, b)` | both `Int` or both `Float` | Smaller or larger value. |
| `clamp(x, lo, hi)` | all `Int` or all `Float` | `x` limited to `[lo, hi]`. |
| `abs(x)`, `sign(x)` | `Int -> Int` or `Float -> Float` | Absolute value; `-1`, `0` or `1`. |
| `hypot(a, b)` | `Float, Float -> Float` | `sqrt(a*a + b*b)` without overflow. |
| `PI`, `E` | constants | `3.141592653589793` and `2.718281828459045`. |

The older built-in math names (`abs`, `floor`, `ceil`, `round`, `min`, `max`,
`pow`, `sqrt`, `random`) remain available without an import.

### Time module (`std::time`, v0.32)

`stdlib/time.vel` wraps three hidden built-ins for the wall clock and adds
pure Velith date helpers that work on C and Wasm. Times are Unix epoch values
in UTC; there is no local time zone or calendar formatting beyond ISO dates.
`now_ms` and `now_secs` read `Date.now()` in Wasm and `clock_gettime` in C.
`sleep_ms` is injected as a native-only module member: importing `std::time`
still works on Wasm, but a call to `time::sleep_ms` gives E0401.

| Function | Signature | Result |
| --- | --- | --- |
| `now_ms`, `now_secs` | `() -> Int` | Milliseconds or whole seconds since 1970-01-01 UTC. |
| `elapsed_ms`, `elapsed_secs` | `(Int) -> Int` | Whole time since a start value, never below zero (monotonic-ish for short durations). |
| `sleep_ms` | `(Int) -> Unit` | Native only: sleep for a number of milliseconds; Wasm rejects the call with E0401. |
| `days_from_date` | `(Int, Int, Int) -> Int` | Days since 1970-01-01 for a Gregorian year, month and day. |
| `date_from_days` | `(Int) -> (Int, Int, Int)` | Gregorian `(year, month, day)` tuple. |
| `weekday` | `(Int) -> Int` | Weekday for days since epoch: 0 = Sunday to 6 = Saturday. |
| `iso_date` | `(Int) -> String` | ISO date for days since epoch: `iso_date(0)` -> `"1970-01-01"`. |
| `split_duration` | `(Int) -> (Int, Int, Int)` | Non-negative seconds split into `(hours, minutes, seconds)`. |
| `iso_datetime` (v0.86) | `(Int) -> String` | UTC `YYYY-MM-DDTHH:MM:SSZ` for Unix seconds; negative seconds use floor day division. No fractional seconds, time zone or locale. |
| `days_from_iso` (v0.86) | `(String) -> Result<Int, String>` | Strict four-digit `YYYY-MM-DD` date to days since 1970-01-01; checks leap years and month lengths. Rejects a time part, time-zone suffix, signed or five-digit year with clear errors. |
| `weekday_name` (v0.86) | `(Int) -> String` | English weekday name (`Sunday` to `Saturday`) for days since epoch. |
| `pad_left`, `pad2` | `(Int, Int) -> String`, `(Int) -> String` | Zero padding: `pad2(7)` -> `"07"`. |

The money app (`demos/money.vel`, `docs/money.html`) uses `std/time` for its
UTC clock line, `std/math::pow` for the loan formula, and `std/format` for
every money amount and saving table row.

## String functions

String indexes are UTF-8 byte offsets. `char_at` returns the UTF-8 character
that starts at a byte offset, or `""` when the offset is out of range or is
not a character start. `slice(s, start, end)` returns the bytes from `start`
to `end`, clamps both ends to `[0, len(s)]`, and returns `""` when `start >= end`.

| Call | Result | Notes |
| --- | --- | --- |
| `split(s, sep)` | `List<String>` | Splits on every `sep`; an empty `sep` gives one single-character string per character; `""` gives `[]`. |
| `join(list, sep)` | `String` | Joins `List<String>`; an empty list gives `""`. |
| `trim(s)` | `String` | Removes ASCII spaces, tabs, `\n` and `\r` at both ends. |
| `replace(s, from, to)` | `String` | Replaces every non-overlapping `from`; empty `from` returns `s`. |
| `contains(s, sub)` | `Bool` | True when `sub` occurs in `s`; empty `sub` is true. |
| `index_of(s, sub)` | `Int` | Byte index of the first `sub`, or `-1`; empty `sub` gives `0`. |
| `starts_with(s, prefix)` | `Bool` | Prefix test. |
| `ends_with(s, suffix)` | `Bool` | Suffix test. |
| `upper(s)`, `lower(s)` | `String` | ASCII letters change case; other bytes stay as they are. |
| `parse_int(s)`, `parse_float(s)` | `Result<Int, String>`, `Result<Float, String>` | v0.15: bad input returns `Err` instead of stopping (see chapter 16). The old fallback forms are `parse_int_or(s, default)` and `parse_float_or(s, default)`. |
| `char_at(s, i)` | `String` | One UTF-8 character at byte offset `i`, or `""`. |
| `byte_at(s, i)` | `Int` | v0.22: UTF-8 byte 0-255 at byte offset `i`, or `-1` out of range (negative or past the end). O(1) on Wasm. |
| `slice(s, start, end)` | `String` | Byte slice `[start, end)`. |
| `from_int(x)`, `from_float(x)` | `String` | Format like `str(x)`. |

### List functions

`push(list, value)` and `pop(list)` change the shared list. `insert` and
`remove_at` also change the shared list and return `Unit` / the removed
element. `map`, `filter`, `sort`, `sort_by`, `reverse` and `slice` return a
new list and do not change the input. The elements of a new list are copies
with the usual value semantics.

| Call | Result | Notes |
| --- | --- | --- |
| `pop(xs)` | `T` | Removes and returns the last element; empty list is a runtime error. |
| `insert(xs, i, value)` | `Unit` | Inserts before index `i` (`0..len(xs)`); bad index is a runtime error. |
| `remove_at(xs, i)` | `T` | Removes and returns element `i`; bad index is a runtime error. |
| `index_of(xs, value)` | `Int` | First index equal to `value`, or `-1`; supports `Int`, `Float`, `Bool` and `String` elements. |
| `contains(xs, value)` | `Bool` | True when `value` is in the list (same element types as `index_of`). |
| `find(xs, pred)` | `Int` | Index of the first element where `pred(x)` is true, or `-1`; `pred: fn(T) -> Bool`. |
| `sort(xs)` | `List<T>` | New ascending list; supports `Int`, `Float` and `String` elements; other element types are E0324. Since v0.22 this is a stable O(n log n) bottom-up merge sort on C and Wasm (O(n²) insertion sort before). |
| `sort_by(xs, less)` | `List<T>` | New stable sorted list; `less: fn(T, T) -> Bool` is true when the first value comes first. Since v0.22 also a stable bottom-up merge sort on C and Wasm, preserving the input order of equal keys at any list size. |
| `reverse(xs)` | `List<T>` | New list in reverse order. |
| `slice(xs, start, end)` | `List<T>` | New list with elements `[start, end)`, clamped like string `slice`. |

`index_of`, `contains` and `slice` are overloaded: the first argument type
chooses the String or List form.

### Math functions (built-ins)

| Call | Types | Result |
| --- | --- | --- |
| `abs(x)` | `Int -> Int` or `Float -> Float` | Absolute value. |
| `floor(x)`, `ceil(x)`, `round(x)` | `Float -> Float` | Round down, up, or to nearest with halves away from zero. |
| `min(a, b)`, `max(a, b)` | both `Int` or both `Float` | Smaller or larger value. |
| `pow(a, b)` | `Float, Float -> Float` | `a` to the power `b`. |
| `sqrt(x)` | `Float -> Float` | Square root (IEEE: negative gives NaN). |
| `random(seed)` | `Int -> Float` | Deterministic pseudo-random value in `[0, 1)`; same result on both back ends for the same seed. |

`random(seed)` is a pure function of the seed (SplitMix64-style mix). Call it
with different seeds to get a sequence.

### Cryptography (`std::crypto`, v0.35, primitives v0.36, D-0059, D-0060)

`std/crypto` (`stdlib/crypto.vel`) is pure Velith for SHA-256, SHA-512,
HMAC-SHA256, HMAC-SHA512, base64, hex, constant-time comparison, X25519,
AES-128/256-GCM, HKDF-SHA256 and PBKDF2-HMAC-SHA256, so those functions run
on C and Wasm. The byte type is
`List<Int>` with each value 0..255: `String` is UTF-8 text and there is no raw
byte-string type, while `List<Int>` already works on both back ends and carries
NUL and high bytes safely.

| Function | Result | Notes |
| --- | --- | --- |
| `bytes_from_string(text)` | `List<Int>` | UTF-8 bytes of `text` |
| `sha256(bytes)` / `sha256_bytes_hex(bytes)` | `List<Int>` / `String` | SHA-256 of raw bytes, 32 bytes or lowercase hex |
| `sha256_hex(text)` | `String` | SHA-256 of UTF-8 text as lowercase hex |
| `hmac_sha256(key, message)` / `hmac_sha256_hex(key, message)` | `List<Int>` / `String` | HMAC-SHA256 over byte lists; keys over 64 bytes are hashed first |
| `sha384(bytes)` / `sha384_bytes_hex(bytes)` / `sha384_hex(text)` | `List<Int>` / `String` | v0.39: SHA-384 of bytes or UTF-8 text, 48 bytes or lowercase hex (FIPS 180-4; checked in `test_x509`) |
| `sha512(bytes)` / `sha512_bytes_hex(bytes)` / `sha512_hex(text)` | `List<Int>` / `String` | v0.38: SHA-512 of bytes or UTF-8 text, 64 bytes or lowercase hex (FIPS 180-4) |
| `hmac_sha512(key, message)` / `hmac_sha512_hex(key, message)` | `List<Int>` / `String` | v0.38: HMAC-SHA512 over byte lists (RFC 4231); keys over 128 bytes are hashed first |
| `constant_time_eq(a, b)` | `Bool` | Equal-length compare with no early exit; different lengths return false |
| `base64_encode(data)` | `String` | Standard alphabet, always padded |
| `base64_decode(text)` | `Result<List<Int>, String>` | Accepts padded or unpadded input; clear errors for bad characters, length, padding and non-zero trailing bits |
| `hex_encode(data)` | `String` | Lowercase hex |
| `hex_decode(text)` | `Result<List<Int>, String>` | Lower or upper case; clear errors for odd length and bad characters |
| `x25519_public(private_key)` / `x25519_shared(private_key, peer_public_key)` | `Result<List<Int>, String>` | RFC 7748 X25519 over 32-byte keys; scalar clamping, top bit of peer key cleared, low-order points rejected with `x25519: low-order point rejected (shared secret is all zeros)`; wrong key lengths are errors |
| `aes_gcm_encrypt(key, nonce, plaintext, aad)` / `aes_gcm_decrypt(key, nonce, ciphertext_and_tag, aad)` | `Result<List<Int>, String>` | NIST SP 800-38D AES-GCM with 16- or 32-byte key, 12-byte nonce, 16-byte tag and AAD. Encrypt returns ciphertext || tag; decrypt compares the tag in constant time and returns `aes-gcm: authentication failed` on any change |
| `aes128_gcm_encrypt` / `aes128_gcm_decrypt`, `aes256_gcm_encrypt` / `aes256_gcm_decrypt` | `Result<List<Int>, String>` | Key-length-checked wrappers for the generic AES-GCM functions |
| `hkdf_extract(salt, ikm)` / `hkdf_expand(prk, info, length)` / `hkdf_sha256(salt, ikm, info, length)` | `List<Int>` / `Result<List<Int>, String>` | RFC 5869 HKDF-SHA256; empty salt uses 32 zero bytes; expand length 0..8160 |
| `pbkdf2_hmac_sha256(password, salt, iterations, length)` | `Result<List<Int>, String>` | PBKDF2 with HMAC-SHA256 (RFC 8018); iterations >= 1, length 0..1024; clear errors |
| `random_bytes(n)` | `Result<List<Int>, String>` | Native only: reads the OS (`/dev/urandom` on POSIX), limit 1 MiB; negative size is an error. Wasm compiles the import and refuses a call with E0401 |

SHA-1 and ChaCha20-Poly1305 are deliberately omitted. `scripts/test_crypto.mjs`
(`npm run test:crypto`, also in `npm test`) checks 207 assertions on native and
Wasm: published FIPS 180-4 SHA-256 vectors (empty, `"abc"`, 448-bit and
896-bit messages), RFC 4231 HMAC-SHA256 cases 1, 2, 3, 4, 6 and 7, RFC 4648
base64 vectors (padded encode, padded and unpadded decode), hex, RFC 7748
X25519 section 5.2/6.1 vectors and low-order rejection, NIST SP 800-38D
AES-128-GCM TC1-4 and AES-256-GCM TC13-16 (round-trip with AAD, tampered tag,
ciphertext, AAD and nonce rejected), RFC 5869 HKDF-SHA256 cases 1-3, RFC 7914
PBKDF2 vector, exact error messages, `constant_time_eq`, native `random_bytes`
and the demo values. Hard-coded constants make a wrong implementation fail.

`demos/crypto.vel` (`docs/crypto.html`) shows a PBKDF2-HMAC-SHA256 password
record (2000 iterations, 32-byte output, stored as
`velith-pbkdf2-sha256$2000$salt_hex$hash_hex`, verified with
`constant_time_eq`; the old v0.35 1000-round SHA-256 format
`velith-sha256$rounds$salt_hex$hash_hex` is legacy and not accepted) and an
API request signer (`HMAC-SHA256` over `method + "\n" + path + "\n" + body`).
The browser demo uses a fixed editable salt because `random_bytes` is native
only; the native example `examples/crypto/main.vel` records a real run with an
OS salt in `examples/crypto/transcript.txt`. The page says PBKDF2 at 2000
iterations is a browser-demo cost, not password-grade like Argon2.

Limits: these are primitives; the TLS 1.3 handshake layer is `std::tls`
(v0.37), public-key signature verification is `std::sig` (v0.38) and
certificate parsing, hostname/validity checks and trust-store chain
verification are `std::x509` (v0.39). No ChaCha20-Poly1305 or stream cipher,
no SHA-1, no Argon2/scrypt and no secure memory zeroing. `std/http` cannot do
HTTPS.

### Signature verification (`std::sig`, v0.38, D-0062)

`std/sig` (`stdlib/sig.vel`) is pure Velith on C and Wasm, verification and
signing (Ed25519/P-256 since v0.42, RSA since v0.55), with no network. RSA
key generation is not in Velith: use OpenSSL or another tool (only
`velith cert --key rsa` generates a local certificate key through Node). Big integers are little-endian
base-2^16 limbs with Montgomery multiplication for odd moduli (correctness
first; not constant-time).

- Ed25519: `ed25519_verify(public_key, message, signature)` follows RFC 8032
  section 5.1.7. Malformed lengths, non-canonical keys or R, off-curve points,
  S >= L and small-order public keys or R return `Err("sig: ...")`; a
  well-formed signature over a different message returns `Ok(false)`.
- P-256: `p256_public_key_from_private(private)`,
  `p256_ecdh(private, peer_public)`, `p256_public_key(bytes)` and
  `verify_dispatched`. Points are 65-byte uncompressed 0x04 with coordinates
  below the field prime and on the curve; infinity, off-curve points and
  scalars outside 1..n-1 are rejected. RFC 5903 ECDH vectors are checked.
- ECDSA P-256: `ecdsa_p256_verify_sha256(public_key, message, signature)`
  hashes with SHA-256 then calls `ecdsa_p256_verify_digest`; strict DER is
  accepted (or raw 64-byte r||s, also `ecdsa_p256_verify_digest_rs`). DER
  rejects bad tags, non-minimal or negative INTEGERs, long-form length and
  trailing bytes; r and s must be in 1..n-1. RFC 6979 and NIST CAVP vectors
  are checked.
- RSA: `rsa_pss_verify_sha256(n, e, message, signature)` uses PSS with salt 32
  and MGF1-SHA256; `rsa_pss_verify_sha256_salt` rejects salt lengths other than
  32. `rsa_pkcs1_verify_sha256` checks PKCS#1 v1.5 padding and SHA-256
  DigestInfo. v0.39 adds `rsa_pkcs1_verify_sha384` and
  `rsa_pkcs1_verify_sha512` for X.509 certificate signatures. Moduli below
  2048 bits, even moduli, exponents below 3 or even,
  and representatives >= n are rejected. The test-only
  `rsa_pss_verify_sha256_min_bits(..., 1024)` proves the RFC 8448 1024-bit
  certificate signature; it is not a production policy.
- Dispatch: `PublicKey` (Ed25519, EcdsaP256, Rsa) with
  `ed25519_public_key`, `p256_public_key`, `rsa_public_key`;
  `tls_sig_scheme_supported`/`tls_sig_scheme_name`;
  `verify_dispatched(scheme, public_key, signed_bytes, signature)` accepts
  only 0x0403 `ecdsa_secp256r1_sha256`, 0x0807 `ed25519`, 0x0804
  `rsa_pss_rsae_sha256`, 0x0809 `rsa_pss_pss_sha256` and 0x0401
  `rsa_pkcs1_sha256`, rejecting other code points and mismatched key types.
- Certificate signatures (v0.39): `std::x509` calls
  `rsa_pkcs1_verify_sha256/384/512`, `ecdsa_p256_verify_sha256` and
  `ed25519_verify` on the raw TBS bytes with the TBS signature algorithm
  (outer and inner algorithm OIDs must match).

Proof: `scripts/test_sig.mjs` (`npm run test:sig`, also in `npm test`) checks
321 assertions on native and Wasm (124 outputs each), including the RFC 8448
section 3 CertificateVerify signature against the public key in the RFC
certificate bytes (scheme 0x0804; test-only min_bits 1024). `docs/signatures.html`
shows worked examples, TLS code points, measured timings and honest status.
Not covered: certificate parsing and trust store (in `std::x509`), handshake
wiring, signing, P-384/P-521, TLS SHA-384/512 schemes and SHA-1; not safe to
connect anywhere. RSA PKCS#1 SHA-384/512 are covered by `test_x509`.

### X.509 certificates (`std::x509`, v0.39, D-0063)

`std/x509` (`stdlib/x509.vel`) is pure Velith on C and Wasm, importing only
`std::crypto` and `std::sig`; no network, clock or native built-ins.

- **Strict DER reader:** `der_read_tlv`, `der_validate` and
  `parse_der_certificate` accept definite-length TLV only. Indefinite length
  (0x80), non-minimal length/tag encodings, long-form lengths below 128 or
  with leading zero bytes, length overruns, trailing garbage and nesting
  deeper than 16 return `Result::Err`; malformed input never panics.
- **Certificate fields:** `X509Certificate` retains the raw TBS bytes,
  version, serial, inner and outer signature algorithm OIDs, `issuer_der` and
  `subject_der`, text issuer/subject, `not_before`/`not_after` Unix times
  parsed strictly from UTCTime (YYMMDDHHMMSSZ, 1950-2069) or GeneralizedTime
  (YYYYMMDDHHMMSSZ), SPKI (`rsaEncryption` with NULL params as modulus and
  exponent bytes, `id-ecPublicKey` P-256 prime256v1 as 65-byte point,
  Ed25519 OID 1.3.101.112), and extensions basicConstraints (CA, pathLen),
  keyUsage (digitalSignature etc. up to 9 bits), extendedKeyUsage
  (serverAuth), subjectAltName (dNSName and iPAddress only; malformed entries
  reject the certificate), subjectKeyIdentifier and authorityKeyIdentifier.
  Unknown critical extensions are rejected; unknown non-critical ones are
  ignored.
- **Certificate signatures:** `certificate_verify_signature(cert, issuer)`
  and `certificate_verify_signature_by(cert, key_kind, ...)` check the raw
  TBS bytes with the inner algorithm, require outer == inner, and support
  RSA PKCS#1 v1.5 SHA-256/384/512 on 2048+ bit keys, ECDSA P-256 SHA-256 and
  Ed25519. 1024-bit RSA certificates parse but are rejected by verification
  policy. P-384/P-521, ECDSA SHA-384/512, RSA-PSS certificate signatures and
  SHA-1 are rejected.
- **Hostname and IP matching:** `match_hostname(cert, host)` is ASCII only
  and case-insensitive; non-ASCII IDNA input is rejected, ASCII A-labels
  (`xn--...`) are matched as raw bytes. Exact match, or one wildcard that
  must be the entire left-most label (`*.example.com`); partial labels
  (`f*.example.com`), `*.*`, multi-label wildcards and suffixes with fewer
  than two labels (`*.com`) never match, and a wildcard in the input is an
  error. iPAddress SAN entries must be 4 or 16 bytes and match
  `parse_ipv4`/IPv6 text. There is no CN fallback: a certificate without a
  dNSName SAN never matches a hostname.
- **Validity:** `certificate_valid_at(cert, unix_time, skew_seconds)` takes
  caller-supplied Unix seconds and explicit non-negative skew, rejecting
  not-yet-valid, expired and negative-skew calls; no hidden clock call.
- **Chain and trust store:** `verify_certificate_chain(chain, trust_store,
  unix_time, skew_seconds)` and `verify_server_certificate(chain, trust_store,
  host, unix_time, skew_seconds)` take the leaf first (max 8 certificates, no
  loops). Issuer and subject must match byte-for-byte; every issuer must be
  a CA; the leaf must not be a CA; pathLenConstraint counts the CA certs
  below an issuer; every link signature is checked; a self-issued trust
  anchor's self-signature is also checked; validity is checked for every
  certificate in the final chain. Missing issuers are looked up only in the
  caller's trust store, and the final certificate must be byte-identical to a
  store certificate: no hardcoded roots and no accept-anything mode. AKI/SKI
  matching issuers are preferred and otherwise candidates are tried by
  signature. `verify_server_certificate` also requires leaf keyUsage
  digitalSignature (when present), EKU serverAuth (when present) and a
  hostname match. `load_trust_store_pem` splits PEM CERTIFICATE blocks
  (CRLF, comments and multiple blocks allowed; bad base64/markers rejected)
  and `load_trust_store_der` accepts one or concatenated DER certificates.

Proof: `scripts/test_x509.mjs` (`npm run test:x509`, also in `npm test`)
checks 313 assertions on native and Wasm using `testdata/x509/` (OpenSSL test
PKI plus real ISRG Root X1, GTS Root R1 and DigiCert Global Root G2 roots),
including expired, not-yet-valid, skew, wrong host, wildcard abuses, CN
fallback refusal, wrong issuer, out-of-order chain, missing intermediate,
non-CA issuer, CA leaf, pathLen exceeded, tampered TBS, mismatched
outer/inner algorithm, trailing bytes, huge lengths, deep nesting and
1024-bit RSA rejection. `docs/tls.html#x509` shows a parsed chain.
Not covered: CRL/OCSP revocation, P-384/P-521, ECDSA SHA-384/512, name
constraints, Certificate Transparency, signing/key generation and handshake
wiring.

### TLS 1.3 handshake layer (`std::tls`, v0.37, D-0061)

`std/tls_client` (`stdlib/tls_client.vel`, import `std::tls_client`, native only)
is the TLS 1.3 client state machine over blocking `std/net` sockets. It imports
only `std::net`, `std::crypto`, `std::tls`, `std::sig` and `std::x509`. Options
come from `tls_client_options(connect_host, port, server_name, trust_pem,
trust_der, unix_time, skew_seconds, timeout_ms)`; `tls_client_connect(opts)`
returns `Result<TlsClientConnection, String>`. The client offers only TLS 1.3
(0x0304), `TLS_AES_128_GCM_SHA256` (0x1301), X25519 key_share (0x001d), SNI for
DNS names, ALPN `http/1.1` and signature schemes 0x0403, 0x0807, 0x0804 and
0x0401. It runs ClientHello -> strict ServerHello -> EncryptedExtensions ->
Certificate -> CertificateVerify -> Finished, checks the chain with
`std/x509` against the caller PEM/DER trust store, matches hostname or IPv4
SAN, checks validity at the caller time + skew and the leaf key for the
negotiated scheme, verifies CertificateVerify with `std/sig::verify_dispatched`
over `server_certificate_verify_input`, verifies the server Finished MAC, sends
a real client Finished, derives application traffic secrets, decrypts
application data and sends `close_notify` on close. It fails closed on
unoffered version/suite/group/scheme, missing/duplicate/out-of-order messages,
changed ServerHello/transcript, bad record MAC, plaintext after ServerHello
(except the exact compatibility ChangeCipherSpec), alerts, truncation, bad
lengths and oversized records. X25519 HelloRetryRequest is handled; other
groups and KeyUpdate return clear Errs. API: `tls_client_send`,
`tls_client_send_text`, `tls_client_read`/`tls_client_receive`,
`tls_client_read_to_close`, `tls_client_close`, `tls_client_peer_closed`,
`tls_client_records_sent`, `tls_client_records_received`,
`tls_client_scheme_name`. `std/net` adds `read_bytes(fd, max)` and
`write_all_bytes(fd, bytes)` so NUL bytes survive TLS records. On Wasm, TLS
networking gives E0401 saying TLS networking and `std/net` need the native
target. Proof: `scripts/test_tls_client.mjs` (`npm run test:tlsclient`, also in
`npm test`, native only, skips cleanly in Wasm-only runs) checks 252 assertions
against real Node `tls.createServer` TLS 1.3 servers with RSA-PSS, ECDSA
P-256 and Ed25519 certificates, IPv4 SAN, DER trust store and required
failures; real transcript in `examples/tls-client/transcript.txt`. Limits: no
public internet server tests yet, no `https://` in `std/http`, no CRL/OCSP, no
P-384/P-521 or SHA-384/512 TLS schemes, no KeyUpdate rotation, no PSK/0-RTT, no
client certificates, no IPv6 server_name, one blocking connection at a time,
no AES-GCM usage limits.

`std/tls` (`stdlib/tls.vel`) is pure Velith on C and Wasm on top of
`std::crypto`, with no network calls. It adds:

- **Record layer:** `record_state`, `record_encrypt`/`record_decrypt` and
  `record_encrypt_at`/`record_decrypt_at` build and open TLSCiphertext records
  (outer application_data 23, legacy version 0x0303, length, inner content
  type 21/22/23, optional zero padding). `record_nonce` XORs the 12-byte IV
  with the 64-bit big-endian sequence number. Sequence numbers are
  per-direction and increment only after success; at the Int cap (2^63 - 1)
  they fail with `tls: record sequence number exhausted` instead of wrapping.
  A failed AEAD tag returns `tls: record authentication failed` with no
  partial plaintext and leaves the state unchanged. Alerts use
  `record_send_alert`, `record_close_notify`, `record_fatal_alert` and
  `decode_alert`.
- **Key schedule:** `hkdf_expand_label` builds HkdfLabel with the `tls13 `
  prefix; `derive_secret`, `early_secret`, `derived_secret`,
  `handshake_secret`, `master_secret`, the client/server handshake and
  application traffic secret helpers, `exporter_master_secret`,
  `resumption_master_secret`, `resumption_psk`, `finished_key`, `verify_data`
  and `traffic_keys` follow RFC 8446 section 7.1 over SHA-256. The
  `derived` label uses SHA-256("") as context; `finished` uses empty context.
- **Handshake messages and extensions:** `encode_`/`decode_` for ClientHello,
  ServerHello (with `is_hello_retry_request`), EncryptedExtensions, Certificate,
  CertificateVerify, Finished, NewSessionTicket and KeyUpdate; helpers for
  supported_versions, supported_groups, signature_algorithms, key_share
  (X25519 computed through `std::crypto`; secp256r1 codec only), server_name,
  ALPN and a pre_shared_key decode stub. Certificate and CertificateVerify
  payloads are opaque bytes.
- **Transcript:** `transcript_new`, `transcript_update`, `transcript_hash`,
  `transcript_message_hash` and `transcript_add_hello_retry_request` implement
  the RFC 8446 order including synthetic `message_hash`
  (`fe 00 00 20 || SHA-256(ClientHello1)`).
- **CertificateVerify input (v0.38):** `certificate_verify_input`,
  `server_certificate_verify_input` and `client_certificate_verify_input`
  build 64 spaces + "TLS 1.3, server CertificateVerify" or "TLS 1.3, client
  CertificateVerify" + one 0x00 + the 32-byte transcript hash (130 bytes);
  other hash lengths are rejected. Certificate and CertificateVerify stay
  opaque, and the handshake does not call `std::sig` yet.

Proof: `scripts/test_tls.mjs` (`npm run test:tls`, also in `npm test`) runs
181 checks against hard-coded RFC 8448 vectors (sections 3 and 5): simple
1-RTT and HelloRetryRequest key schedules, Finished verify_data for both sides,
byte-for-byte encrypted handshake, NewSessionTicket, application_data and alert
records, message/extension round-trips and negative tests (tampered ciphertext
and tag, wrong sequence number, replay, wrong/missing inner type, truncated or
trailing records, bad outer type/version, sequence exhaustion). Not covered and
listed in `docs/tls.html`: handshake certificate/signature wiring (verification
is in `std::sig` v0.38, certificate parsing and trust store in `std::x509`
v0.39), P-256 key_share wiring (P-256 ECDH is in
`std::sig`), P-384/P-521/ffdhe, PSK resumption/0-RTT, KeyUpdate key rotation,
AES-GCM per-key usage limits, sockets and `https://` in `std/http`. It is not
safe to connect anywhere yet.

### TCP and HTTP (`std::net` and `std::http`, v0.33, poll loop v0.34)

`std/net` is native only: `connect`, `connect_timeout`, `listen`, `accept`,
`read`, `write`, `write_all`, `set_timeout`, `poll(fds, timeout_ms) ->
Result<List<Int>, String>` and `close` all return `Result` values with
`net::<op>: ...` errors. `poll` waits on a list of descriptors and returns
the readable ones; a timeout returns an empty list and an invalid socket is
an `Err`. `import std::net` still compiles on Wasm, but calling a socket
function (including `poll`) gives E0401. `SocketAddr`, `socket_addr`,
`parse_addr("host:port")` and `addr.text()` are pure Velith helpers in
`stdlib/net.vel`.

`std/http` (`stdlib/http.vel`) is plain Velith on top of `std/net` and
`std/json`. It provides `Request`, `Response`, `Route`, `Server` and
`ClientResponse`; `parse_request`/`parse_head`/`read_request` parse the
request line and headers (stored lowercased by name) and a `content-length`
body; `srv.route(method, path, handler)` routes `fn(Request) -> Response`
handlers and `srv.dispatch` returns JSON 404/405 answers; `response`,
`text_response`, `json_response`, `error_response`, `with_header` and
`serialize_response` build and send replies; `request.parse_json()` and
`http::json_response` handle JSON bodies. The client has `get(host, port,
path, headers, timeout_ms)` returning status, headers and body, plus
`get_simple`, `get_json` and `resp.parse_json()`.

Since v0.34 `srv.serve()` uses one **single-threaded poll loop**: it polls the
listener and all open clients with `net::poll`, accepts new connections while
older ones are still sending, and reads partial request buffers without
blocking other clients. A deliberately slow client sending its request a byte
at a time does not block another client's request. It keeps a cap of **64 open
connections**; when a new client arrives at the cap it gets a JSON `503`
(`{"error":"server busy: too many open connections"}`) and is closed. A
client with no activity for 5 s is closed by the idle timeout. Since v0.43
each connection handles requests one after another with keep-alive by
default (sequential, no pipelining; `server_once` keeps the old
one-request-per-connection path and `Connection: close`).

The deliberate limits, also stated on `docs/server.html` and in chapter 14:
single-threaded poll loop (no threads or multi-core parallelism); bounded
connections (64, JSON 503 when full); a slowloris client can still hold a slot
until the idle timeout (5 s without activity); no TLS in the plain server
(see the HTTPS server section); no async syntax (handlers are plain
`fn(Request) -> Response` functions, no `async`/`await` or future library);
keep-alive sequential requests with no pipelining since v0.43 (`server_once`
restores one request per connection); no chunked request bodies; and no WebSockets. `std/http` is native only and is not a hardened public web server.

## Errors and limits

- E0301/E0303 for wrong handler or built-in argument types or counts.
- E0324 for a list function that does not support the element type
  (`index_of`, `contains`, `sort`) or a non-list/non-string first argument.
- E0316 reserves all new built-in names.
- `insert`/`remove_at`/`pop` on an empty/out-of-range list stop with a clear
  runtime error on both back ends.
- Since v0.17 the C back end frees heap memory and collects cycles (chapter
  18, D-0040); Wasm reference cycles are still not collected.

## Velith Sheets engine v0.21 additions

The Sheets engine (`demos/sheets_engine.vel`) adds per-cell style flags in a
`Map<String, String>` on `Sheet` (`b` bold, `i` italic, `r` right align, `t`
thousands separators, `f` fixed 2 decimals), serialized as `!addr<TAB>style`
lines and cleared with the sheet. `get_display` remains plain for engine and
CSV tests; `get_display_styled` formats numeric values with `t`/`f` and
leaves text and errors alone. `rewrite_formula(raw, dRow, dCol)` shifts
relative cell references, keeps `$` anchors and string literals, and returns
`#REF!` for out-of-bounds results. `fill_rect` tiles a selection down/right
with rewritten references and pushes undo; `paste_tsv_from` rewrites relative
references for internal clipboard pastes and pushes undo. The app
(`demos/sheets.vel`) exposes bold/italic/right-align and number format
buttons, a fill handle on the active cell, header drag grips for column widths
and row heights, and layout persistence under `velith-sheets-layout-v1`.


## HTTPS client v0.41 additions (D-0065)

`std/http` (`stdlib/http.vel`, native only) adds an HTTPS request path over
`std/tls_client` and `std/net`. API: `https_get(url,
trust_store_pem_or_path)`, `https_get_default(url)`, `https_get_pinned(url,
trust_store, kind, hex)`, `https_get_default_pinned(url, kind, hex)`,
`https_post(url, headers, body, trust_store)`,
`https_post_default(url, headers, body)`, `https_request(method, url,
headers, body, opts)`, `https_options(trust_store)`,
`https_options_default()`, `https_with_timeout`, `https_with_redirects`,
`https_with_max_response_bytes`, `https_with_user_agent`, `https_with_pin` and
`https_options_post`. The URL is split into host, port and path; GET and POST
carry headers and a body; `Host` includes non-default ports; redirects follow
the existing method rules with a default limit of 10 (maximum 20);
`Transfer-Encoding: chunked`, `Content-Length` and close-delimited bodies are
decoded; headers cap at 64 KiB, request bodies at 1 MiB and responses at
4 MiB by default (8 MiB maximum); timeout defaults to 15 s (1..600000 ms).
Errors are clear `https:` `Err` values for TLS failure, bad status line,
oversized response, timeout, empty trust store, pin mismatch and redirects to
`http://` (downgrade refused, never an option to disable verification).
`ClientResponse` adds `final_url`, `redirects`, `cipher_suite`, `group`,
`cert_subject`, `cert_issuer`, `chain_length`, `cert_sha256`, `spki_sha256`,
`bytes_sent`, `bytes_received` and `elapsed_ms`.

Trust store: `stdlib/ca-bundle.pem` is the shipped bundle (113 certificates
from `https://curl.se/ca/cacert.pem`, Mozilla data `Thu Dec 3 04:12:02 2026
GMT`, fetched 2026-12-22), produced by `scripts/update_ca_bundle.mjs` with
source/date/count in the header. No roots are hardcoded; callers replace the
file, set `VELITH_CA_BUNDLE`, or pass PEM text/path. Default lookup checks
`VELITH_CA_BUNDLE`, `stdlib/ca-bundle.pem`, `../stdlib/ca-bundle.pem`,
`../../stdlib/ca-bundle.pem`, then
`$HOME/.velith/share/velith-0.42.0/stdlib/ca-bundle.pem`. Pinning verifies
the leaf SPKI or certificate SHA-256 in addition to normal verification.

TLS gaps closed in v0.41.0: P-256 key_share and secp256r1 HelloRetryRequest
using `std::sig::p256_ecdh`; server KeyUpdate processing and key rotation
with optional response; `tls_client_key_update` client update API; automatic
rekey at 2^20 records by default and before the AES-GCM per-key usage limit
(RFC 8446 section 5.5); unoffered groups/schemes/suites/versions fail closed.
Proof: `scripts/test_tls_client.mjs` (252 checks, native only) and
`scripts/test_https.mjs` (`npm run test:https`, native only, skip flags/env)
with live positives (example.com, jsonplaceholder JSON, chunked server,
redirect chain), pin/empty-trust/downgrade checks and badssl.com refusals.
`examples/https-get/main.vel` is the CLI demo with transcript
`examples/https-get/transcript.txt`; `docs/https.html` documents it.
Not covered: no HTTP/2, no P-384/P-521 TLS key exchange, no revocation
(CRL/OCSP), no IPv6 host names, no proxy support, no cookie jar, no PSK
resumption/0-RTT and no client certificates.

## HTTPS server and signing (v0.42.0, D-0066)

`stdlib/sig.vel` adds signing and private keys (v0.42, RSA v0.55): Ed25519
sign (RFC 8032), deterministic ECDSA P-256 sign (RFC 6979, SHA-256), RSA
PKCS#1 v1.5 SHA-256/384/512 and RSA-PSS SHA-256 salt 32 signing, PEM/DER
private-key parsing for Ed25519 PKCS#8, EC P-256 PKCS#8/SEC1 and RSA
PKCS#8/PKCS#1 `RSA PRIVATE KEY`, `private_key_to_pkcs8_pem`,
`private_key_matches_public`, and clear errors for unknown curves, lengths,
encrypted keys, RSA keys under 2048 bits and mismatched RSA moduli. RSA key
generation is external (OpenSSL or another tool); `sign_dispatched` signs RSA
schemes 2052/2057/1025/2049, and `std/tls_server` never picks a scheme the
loaded key cannot sign.

`stdlib/tls_server.vel` is a native-only, pure Velith TLS 1.3 server over
blocking `std/net` mirroring `std/tls_client` strictness: strict ClientHello
parse (version, random, session-id echo, offered cipher suites, SNI,
supported_groups, key_share, signature_algorithms, ALPN), X25519 and P-256
key shares with HelloRetryRequest when only the other group was offered,
suite 0x1301 only, offered and signable schemes only (0x0403 ECDSA P-256 or
0x0807 Ed25519), EncryptedExtensions/Certificate/CertificateVerify/Finished,
client Finished verification, application data both ways, `close_notify`,
KeyUpdate send/receive, ALPN `http/1.1` only when offered (no ALPN fine),
and fail-closed bad MAC, reorder, duplicate, plaintext after ServerHello
(compatibility CCS allowed), oversize records and post-handshake renegotiation.
The loaded private key must match the certificate SPKI before any handshake.

`stdlib/http.vel` adds `HttpsServer`, `https_server(host, port, cert_path,
key_path)` + `.route(method, path, handler)` + `.serve()`, `https_serve(port,
cert_path, key_path, handler)` and `https_serve_on(host, port, ..., handler)`.
The HTTPS poll loop reuses plain HTTP parsing/serialization, keeps the
64-connection cap (over-cap connections close before handshake) and the 5 s
read timeout, closes with `close_notify`, and reports unreadable cert, bad
key and key/cert mismatch clearly at startup. Wasm builds still fail with
E0401 naming the native-only call.

`scripts/test_tls_server.mjs` (`npm run test:httpsserver`, in `npm test`,
native only, offline-safe, skip when Node TLS is unavailable) runs real Node
`tls.connect` clients against real Velith TLS servers on loopback: P-256 and
Ed25519 certificates, SNI/ALPN probes, 200 over TLS, KeyUpdate with rotated
keys, 131072-byte body, 40000-byte POST echo, raw HelloRetryRequest, forced
failures (untrusted cert, wrong hostname, expired cert, key/cert mismatch,
tampered Finished, unsupported ALPN, renegotiation injection, bad files),
plain HTTP unchanged and Wasm E0401; 77 checks including an RSA certificate
(0x0804 CertificateVerify). `examples/https-server/`
contains `main.vel`, generated cert/key and real `transcript.txt` recorded on
2026-12-22 (curl -v over TLS 1.3 with subject/fingerprint/200/body, a Node
client second request, and a different-CA curl refusal). `docs/https-server.html`
documents the three commands, per-OS local trust and the NOT list. Limits:
self-signed localhost only, not public hosting, no ACME/Let's Encrypt, no
client certificates, no HTTP/2, no session resumption, no OCSP stapling, no
wildcard issuance; RSA certificates are supported since v0.55 with external
key generation; other machines do not trust the certificate unless it is
added to their trust store. Certificate issuance is
specified in [19-issuing-certificates.md](19-issuing-certificates.md).


## Keep-alive, `velith serve` and path safety (v0.43.0, D-0067)

The plain and HTTPS HTTP/1.1 servers in `std/http` now serve several requests
on one connection, in order, with keep-alive as the default. A response
carries `connection: keep-alive`; a client `Connection: close` ends the
connection after the response; an idle connection closes after 5 s; the
64-connection cap stays (the 65th plain client gets the JSON 503, the 65th
HTTPS client is closed before the handshake). Responses are framed with
`Content-Length`, or with chunks when a handler sets
`transfer-encoding: chunked`; `HEAD` gets the same headers and no body. No
pipelining is attempted: the next request is read only after the response is
fully written. Malformed requests get a JSON 400 and a clear
`http: malformed request: ...` or `https: malformed request: ...` log line,
never a panic. SIGINT and SIGTERM close open connections and the listener;
the C runtime installs the signal handler at `net::listen`, `net::poll` returns
early when interrupted, and `std/net::interrupted()` lets the serve loops
exit. `http::server_once` and `http::https_server_once` preserve the old
one-request-per-connection path (`examples/server` uses `server_once`). The
Velith server path remains native only: Wasm calls fail with E0401 naming the
native-only call.

`velith serve [dir]` (`compiler/src/serve.ts`) is a native-only CLI command for
static files: `--wasm`/`--target wasm` fail with E0401. With `--tls` and no
`--cert`/`--key` it generates `.velith/cert.pem` and `.velith/key.pem` through
the existing `velith cert` generator and prints the leaf SHA-256 fingerprint
and exact `--cacert` command. Request paths are resolved against the root;
raw `..`, encoded `%2e%2e`, encoded slashes `%2f`/`%5c`, NUL/`%00`, literal
backslashes, invalid percent-encoding and escaping symlinks return 400 with a
clear message; no file outside the root is served and no directory listing is
ever generated. The rest of the serving rules (MIME types, ETag/Last-Modified
and 304, HEAD, single Range 206/416, 404 page, 405, OPTIONS only with
`--cors`, gzip rules and the request log line) are in
[20-static-file-server.md](20-static-file-server.md). `scripts/test_serve.mjs`
(`npm run test:serve`, in `npm test`, 127 checks) starts real `velith serve`
processes on loopback and makes real Node http/https requests, including
keep-alive reuse on one socket, generated TLS certificate and matching
fingerprint, HTTPS keep-alive, traversal attempts, gzip on/off, idle timeout
and SIGINT. `examples/serve-site/` has the real site, a 2026-12-22
`transcript.txt` and the browser screenshot `docs/assets/serve-local-https.png`;
`docs/serve.html` documents the commands, flags, keep-alive change, security
rules, proof, tests and what it is not (local only, no ACME, no HTTP/2, no
compression for ranges, no caching proxy, no virtual hosts, no CGI, no process
manager, single-threaded event loop so one slow client can hold the loop, no
directory listing, no auth; self-signed certificates stay local).

## WebSockets (v0.44.0, D-0068)

`stdlib/ws.vel` implements RFC 6455 in pure Velith: SHA-1/base64 accept key,
version-13 handshake validation, single subprotocol negotiation, masked and
unmasked frame writers, 7/16/64-bit lengths, fragmentation with a default
1 MiB cap, control-frame rules, ping/pong, close code + reason, strict UTF-8
including fragmented text, and fail-closed close codes (`1002`, `1007`,
`1009`, `1000`). `std/http` adds `http::websocket(req)`,
`http::websocket_with_protocol`, `server.ws` / `server.ws_protocol` on both
the plain and HTTPS servers; the upgrade writes `101` on the same socket and
moves it to a `WsHub` outside the HTTP parser, logged as `101` with the
connection id and `tls=yes|no`. Handlers are event-style (`conn.recv()`,
`send_text`, `send_binary`, `ping`, `close`, `send_to`, `broadcast_text`,
`conn.id`, `conn.is_closed()`), with a 64-frame / 256 KiB per-connection
outbox cap, 2 s keep-alive pings, a 5 s idle timeout (`1001`) and the
existing 64-connection cap. `ws::connect` / `ws::connect_with_trust` is a
synchronous `ws://`/`wss://` client using `std/tls_client` with full
certificate checking (no bypass); Wasm `wss://` fails with `E0401` naming the
native-only call. Wasm pages use `web::ws_open`, `ws_send_text`,
`ws_send_binary`, `ws_close` and `ws_ready_state`; the JS socket stays in the
loader map and closures are dropped on close. `examples/chat-server/main.vel`
serves the UI and `/ws` with rooms, names, last-200 history, notices, ping,
queue cap and optional TLS; `demos/chat.vel` is `docs/chat.html`. Tests:
`scripts/test_ws.mjs` (`npm run test:ws`, in `npm test`, 51 checks) with real
`velith run examples/chat-server/main.vel` processes, Node WebSocket clients,
raw frames and a generated-cert `wss://` server; `compiler/tests/v044.test.ts`;
`docs/ws.html`. Limits: no permessage-deflate/extensions, no HTTP/2 or
HTTP/3, no SSE, no origin check, single-threaded poll loop with the shared
64 cap, no clustering, no auth/persistence, memory-only history and one
subprotocol only; self-signed certificates are local only. Honest gaps: CI
push blocked by token workflow scope; Windows/macOS builds not run; the
badssl.com alert-40 caveat from v0.41 remains.


## v0.88 `std::mathproof` list-sum lemmas

`stdlib/mathproof.vel` adds two checked lemmas: `sum_append`
(`sum(append(xs, ys)) == add(sum(xs), sum(ys))`, 13 steps) and `sum_reverse`
(`sum(reverse(xs)) == sum(xs)`, 11 steps). They cover empty lists through the
base cases and hold in the Nat/`List<Nat>` model only. Limits: negative `Int`
sums, machine overflow, `List<Int>` ordering, sorting algorithms and size caps
are not covered. The file now checks 20 theorems / 194 steps (268 explanation
claims). See spec chapter 50.

## v0.89 `std::mathproof` `product` and `sum_map_inc`

`stdlib/mathproof.vel` adds a runtime `fn product(xs: List<Int>) -> Int` with
empty product `1` and a fixed kernel `product` model function. Checked laws:
`product_nil` (`product(nil) == 1`, 1 step), `product_zero_elem`
(`product(cons(0, xs)) == 0`, 2 steps), `product_single`
(`product(cons(x, nil)) == x`, 2 steps) and `sum_map_inc`
(`sum(map_inc(xs)) == add(sum(xs), len(xs))`, 21 steps). Runtime C and Wasm
tests cover `product([]) == 1`, `product([2, 3, 4]) == 24`, `product([0, 9]) == 0`
and `sum(map_inc([1, 2, 3])) == 9`. Limits: proofs are in the Nat/`List<Nat>`
model only; `product_append`, `product_reverse`, Nat multiplication
associativity/commutativity, negative lists, machine overflow and size caps
are not proved. The file now checks 24 theorems / 220 steps (308 explanation
claims). See spec chapter 51.
