#!/usr/bin/env node
import { EXPECTED_SUITE_CHECKS } from "./doc_counts.mjs";
// TLS 1.3 handshake layer test suite (v0.37).
// Checks std::tls against RFC 8448 ("Example Handshake Traces for TLS 1.3"):
// the simple 1-RTT handshake (section 3), the HelloRetryRequest handshake
// (section 5), key schedule intermediate secrets, byte-for-byte encrypted
// records, Finished verify_data for both sides, message/extension codecs and
// negative record-layer tests. Run from the compiler folder: npm run test:tls
// or from the repository root: node scripts/test_tls.mjs
//
// Not covered and listed in docs/tls.html: P-256 ECDH computation. The RFC
// 8448 HelloRetryRequest trace switches to secp256r1; this test supplies the
// RFC's published ECDHE shared secret for that handshake and checks only the
// secp256r1 key_share encoding/decoding. Certificate parsing, signature
// verification and trust stores are also out of scope.

import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { buildNative } from "../compiler/src/driver.ts";
import { RFC8448 } from "./rfc8448_vectors.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const S3 = RFC8448.section3;
const S5 = RFC8448.section5;
let checks = 0;
const failures = [];

function check(actual, expected, label) {
  checks++;
  if (actual !== expected) failures.push(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

function parsePairs(stdout) {
  const map = new Map();
  for (const line of stdout.split("\n")) {
    if (!line) continue;
    const i = line.indexOf("=");
    if (i < 0) continue;
    map.set(line.slice(0, i), line.slice(i + 1));
  }
  return map;
}

const hx = (name, v) => `hx("${v}")`;

const source = `import std::tls as tls
import std::crypto as c

fn hx(text: String) -> List<Int> {
    return c::hex_decode(text).unwrap()
}

fn err_bytes(result: Result<List<Int>, String>) -> String {
    return match result {
        Result::Ok(_) => "ok",
        Result::Err(message) => message,
    }
}

fn err_plain(result: Result<tls::Plaintext, String>) -> String {
    return match result {
        Result::Ok(_) => "ok",
        Result::Err(message) => message,
    }
}

fn err_bool(result: Result<Bool, String>) -> String {
    return match result {
        Result::Ok(_) => "ok",
        Result::Err(message) => message,
    }
}

fn err_dec_state(state: tls::RecordState, record: List<Int>) -> String {
    return match tls::record_decrypt(state, record) {
        Result::Ok(_) => "ok",
        Result::Err(message) => message,
    }
}

fn err_enc_state(state: tls::RecordState, inner_type: Int, content: List<Int>) -> String {
    return match tls::record_encrypt(state, inner_type, content, 0) {
        Result::Ok(_) => "ok",
        Result::Err(message) => message,
    }
}

fn err_psk(data: List<Int>) -> String {
    return match tls::parse_pre_shared_key_stub(data) {
        Result::Ok(_) => "ok",
        Result::Err(message) => message,
    }
}

fn err_handshake_bytes(data: List<Int>) -> String {
    return match tls::decode_handshake(data) {
        Result::Ok(_) => "ok",
        Result::Err(message) => message,
    }
}

fn err_alert_plain(plain: tls::Plaintext) -> String {
    return match tls::decode_alert(plain) {
        Result::Ok(_) => "ok",
        Result::Err(message) => message,
    }
}

fn err_ch(result: Result<tls::ClientHello, String>) -> String {
    return match result {
        Result::Ok(_) => "ok",
        Result::Err(message) => message,
    }
}

fn err_sh(result: Result<tls::ServerHello, String>) -> String {
    return match result {
        Result::Ok(_) => "ok",
        Result::Err(message) => message,
    }
}

fn err_ku(result: Result<tls::KeyUpdate, String>) -> String {
    return match result {
        Result::Ok(_) => "ok",
        Result::Err(message) => message,
    }
}

fn find_ext(exts: List<tls::Extension>, kind: Int) -> tls::Extension {
    return match tls::find_extension(exts, kind) {
        Some(ext) => ext,
        None => tls::Extension { kind: kind, data: [] },
    }
}

fn join_ints(xs: List<Int>) -> String {
    var out = ""
    var i = 0
    while i < len(xs) {
        if i > 0 {
            out = out + ","
        }
        out = out + from_int(xs[i])
        i = i + 1
    }
    return out
}

fn flip_byte(xs: List<Int>, i: Int) -> List<Int> {
    var out = c::list_copy(xs)
    let old = out[i]
    remove_at(out, i)
    insert(out, i, c::byte_xor(old, 1))
    return out
}

fn forge_record(key: List<Int>, iv: List<Int>, seq: Int, plaintext: List<Int>) -> List<Int> {
    let nonce = tls::record_nonce(iv, seq).unwrap()
    let cipher_len = len(plaintext) + 16
    var aad: List<Int> = []
    tls::push_u8(aad, 23)
    tls::push_u16(aad, 771)
    tls::push_u16(aad, cipher_len)
    let ct = c::aes128_gcm_encrypt(key, nonce, plaintext, aad).unwrap()
    var out = c::list_copy(aad)
    tls::push_bytes(out, ct)
    return out
}

fn concat4(a: List<Int>, b: List<Int>, d: List<Int>, e: List<Int>) -> List<Int> {
    var out: List<Int> = []
    tls::push_bytes(out, a)
    tls::push_bytes(out, b)
    tls::push_bytes(out, d)
    tls::push_bytes(out, e)
    return out
}

fn main() {
    // ---- simple 1-RTT: ECDHE via X25519 and key schedule ----
    let client_priv = ${hx("client_priv", "49af42ba7f7994852d713ef2784bcbcaa7911de26adc5642cb634540e7ea5005")}
    let client_pub = hx("${S3.client_x25519_public}")
    let server_priv = ${hx("server_priv", "b1580eeadf6dd589b8ef4f2d5652578cc810e9980191ec8d058308cea216a21e")}
    let server_pub = hx("${S3.server_x25519_public}")
    let c_shared = c::x25519_shared(client_priv, server_pub).unwrap()
    let s_shared = c::x25519_shared(server_priv, client_pub).unwrap()
    print("x25519_client_shared=" + c::hex_encode(c_shared))
    print("x25519_server_shared=" + c::hex_encode(s_shared))
    print("x25519_public_eq=" + to_string(c::constant_time_eq(c::x25519_public(client_priv).unwrap(), client_pub)))

    let early = tls::early_secret([])
    print("early=" + c::hex_encode(early))
    print("empty_hash=" + c::hex_encode(tls::empty_hash()))
    print("derived_early=" + c::hex_encode(tls::derived_secret(early).unwrap()))
    let ecdhe = hx("${S3.ecdhe_shared}")
    let hs = tls::handshake_secret(early, ecdhe).unwrap()
    print("handshake_secret=" + c::hex_encode(hs))
    let master = tls::master_secret(hs).unwrap()
    print("master_secret=" + c::hex_encode(master))

    let ch = hx("${S3.client_hello}")
    let sh = hx("${S3.server_hello}")
    let ee = hx("${S3.encrypted_extensions}")
    let cert = hx("${S3.certificate}")
    let cv = hx("${S3.certificate_verify}")
    let sfin = hx("${S3.server_finished_message}")
    let cfin = hx("${S3.client_finished_message}")

    // ---- handshake message codecs and extensions ----
    let ch_msg = tls::decode_client_hello(ch).unwrap()
    print("enc_client_hello=" + c::hex_encode(tls::encode_client_hello(ch_msg).unwrap()))
    print("ch_ciphers=" + c::hex_encode(ch_msg.cipher_suites))
    print("ch_versions=" + join_ints(tls::parse_supported_versions_client(find_ext(ch_msg.extensions, 43).data).unwrap()))
    print("ch_groups=" + join_ints(tls::parse_u16_list(find_ext(ch_msg.extensions, 10).data).unwrap()))
    print("ch_sig_algs=" + join_ints(tls::parse_u16_list(find_ext(ch_msg.extensions, 13).data).unwrap()))
    print("ch_sni=" + tls::parse_server_name(find_ext(ch_msg.extensions, 0).data).unwrap())
    print("ch_has_alpn=" + to_string(match tls::find_extension(ch_msg.extensions, 16) { Some(_) => true, None => false }))
    let ch_ks = tls::parse_client_key_share(find_ext(ch_msg.extensions, 51).data).unwrap()
    print("ch_ks_group=" + from_int(ch_ks[0].group))
    print("ch_ks_key=" + c::hex_encode(ch_ks[0].key_exchange))
    print("ch_has_psk=" + to_string(match tls::find_extension(ch_msg.extensions, 41) { Some(_) => true, None => false }))

    let sh_msg = tls::decode_server_hello(sh).unwrap()
    print("enc_server_hello=" + c::hex_encode(tls::encode_server_hello(sh_msg).unwrap()))
    print("sh_is_hrr=" + to_string(tls::is_hello_retry_request(sh_msg)))
    print("sh_versions=" + from_int(tls::parse_supported_versions_server(find_ext(sh_msg.extensions, 43).data).unwrap()))
    let sh_ks = tls::parse_server_key_share(find_ext(sh_msg.extensions, 51).data).unwrap()
    print("sh_ks_group=" + from_int(sh_ks.group))
    print("sh_ks_key=" + c::hex_encode(sh_ks.key_exchange))

    let ee_msg = tls::decode_encrypted_extensions(ee).unwrap()
    print("enc_encrypted_extensions=" + c::hex_encode(tls::encode_encrypted_extensions(ee_msg).unwrap()))
    print("ee_groups=" + join_ints(tls::parse_u16_list(find_ext(ee_msg.extensions, 10).data).unwrap()))

    let cert_msg = tls::decode_certificate(cert).unwrap()
    print("enc_certificate=" + c::hex_encode(tls::encode_certificate(cert_msg).unwrap()))
    print("cert_entries=" + from_int(len(cert_msg.entries)))
    print("cert_len=" + from_int(len(cert_msg.entries[0].cert_data)))
    print("cert_context_len=" + from_int(len(cert_msg.request_context)))

    let cv_msg = tls::decode_certificate_verify(cv).unwrap()
    print("enc_certificate_verify=" + c::hex_encode(tls::encode_certificate_verify(cv_msg).unwrap()))
    print("cv_alg=" + from_int(cv_msg.algorithm))
    print("cv_sig_len=" + from_int(len(cv_msg.signature)))

    let sfin_msg = tls::decode_finished(sfin).unwrap()
    print("enc_finished=" + c::hex_encode(tls::encode_finished(sfin_msg).unwrap()))
    let cfin_msg = tls::decode_finished(cfin).unwrap()
    print("cfin_hex=" + c::hex_encode(cfin_msg.verify_data))

    // Extension constructors round-trip.
    let ext_sni = tls::extension_server_name_host("server.example")
    print("ext_sni=" + tls::parse_server_name(ext_sni.data).unwrap())
    let ext_alpn = tls::extension_alpn_protocols(["h2", "http/1.1"]).unwrap()
    print("ext_alpn=" + join(tls::parse_alpn(ext_alpn.data).unwrap(), ","))
    let ext_ver = tls::extension_supported_versions_client([771, 772]).unwrap()
    print("ext_versions=" + join_ints(tls::parse_supported_versions_client(ext_ver.data).unwrap()))
    print("ext_ver_server=" + from_int(tls::parse_supported_versions_server(tls::extension_supported_versions_server(772).data).unwrap()))
    let ext_grp = tls::extension_supported_groups([29, 23]).unwrap()
    print("ext_groups=" + join_ints(tls::parse_u16_list(ext_grp.data).unwrap()))
    let ext_sig = tls::extension_signature_algorithms_list([1027, 2052]).unwrap()
    print("ext_sig=" + join_ints(tls::parse_u16_list(ext_sig.data).unwrap()))
    let ext_ksc = tls::extension_key_share_client(29, client_pub).unwrap()
    let ks_back = tls::parse_client_key_share(ext_ksc.data).unwrap()
    print("ext_ks_client=" + from_int(ks_back[0].group) + ":" + c::hex_encode(ks_back[0].key_exchange))
    let ext_kss = tls::extension_key_share_server(29, server_pub).unwrap()
    let kss_back = tls::parse_server_key_share(ext_kss.data).unwrap()
    print("ext_ks_server=" + from_int(kss_back.group) + ":" + c::hex_encode(kss_back.key_exchange))
    let ext_hrr_ks = tls::extension_hello_retry_key_share(23)
    print("ext_hrr_ks=" + from_int(tls::parse_hello_retry_key_share(ext_hrr_ks.data).unwrap()))

    // pre_shared_key decode stub.
    let psk_stub = hx("00080002010200000000002120${"00".repeat(32)}")
    let psk_stub_msg = tls::parse_pre_shared_key_stub(psk_stub).unwrap()
    print("psk_stub=" + from_int(psk_stub_msg.identity_count) + ":" + from_int(psk_stub_msg.binder_count))
    print("err_psk_stub=" + err_psk(hx("0004")))

    // KeyUpdate codec.
    print("enc_key_update0=" + c::hex_encode(tls::encode_key_update(tls::KeyUpdate { request_update: 0 }).unwrap()))
    print("enc_key_update1=" + c::hex_encode(tls::encode_key_update(tls::KeyUpdate { request_update: 1 }).unwrap()))
    print("dec_key_update=" + from_int(tls::decode_key_update(hx("1800000101")).unwrap().request_update))
    print("err_key_update=" + err_ku(tls::decode_key_update(hx("1800000102"))))
    print("err_key_update_len=" + err_ku(tls::decode_key_update(hx("180000020000"))))
    print("err_handshake_trunc=" + err_handshake_bytes(hx("01000010")))

    // ---- simple 1-RTT transcript, secrets, Finished and records ----
    let t = tls::transcript_new()
    tls::transcript_update(t, ch)
    tls::transcript_update(t, sh)
    let hash_ch_sh = tls::transcript_hash(t)
    let c_hs = tls::client_handshake_traffic_secret(hs, hash_ch_sh).unwrap()
    let s_hs = tls::server_handshake_traffic_secret(hs, hash_ch_sh).unwrap()
    print("client_hs_traffic=" + c::hex_encode(c_hs))
    print("server_hs_traffic=" + c::hex_encode(s_hs))
    let c_hs_keys = tls::traffic_keys(c_hs).unwrap()
    let s_hs_keys = tls::traffic_keys(s_hs).unwrap()
    print("client_hs_key=" + c::hex_encode(c_hs_keys.key))
    print("client_hs_iv=" + c::hex_encode(c_hs_keys.iv))
    print("server_hs_key=" + c::hex_encode(s_hs_keys.key))
    print("server_hs_iv=" + c::hex_encode(s_hs_keys.iv))
    print("server_finished_key=" + c::hex_encode(tls::finished_key(s_hs).unwrap()))
    print("client_finished_key=" + c::hex_encode(tls::finished_key(c_hs).unwrap()))

    tls::transcript_update(t, ee)
    tls::transcript_update(t, cert)
    tls::transcript_update(t, cv)
    let hash_before_sfin = tls::transcript_hash(t)
    let server_verify = tls::verify_data(s_hs, hash_before_sfin).unwrap()
    print("server_finished_verify=" + c::hex_encode(server_verify))
    let built_sfin = tls::encode_finished(tls::Finished { verify_data: server_verify }).unwrap()
    print("server_finished_built=" + c::hex_encode(built_sfin))
    let server_payload = concat4(ee, cert, cv, built_sfin)
    print("server_payload=" + c::hex_encode(server_payload))
    let s_hs_state = tls::record_state(s_hs_keys)
    let s_hs_record = tls::record_encrypt(s_hs_state, 22, server_payload, 0).unwrap()
    print("server_hs_record=" + c::hex_encode(s_hs_record))
    print("server_hs_seq_after=" + from_int(tls::record_state_seq(s_hs_state)))
    let s_hs_read = tls::record_state(s_hs_keys)
    let s_hs_plain = tls::record_decrypt(s_hs_read, s_hs_record).unwrap()
    print("server_hs_read_type=" + from_int(s_hs_plain.inner_type))
    print("server_hs_read_pad=" + from_int(s_hs_plain.padding))
    print("server_hs_read_content_eq=" + to_string(c::constant_time_eq(s_hs_plain.content, server_payload)))
    print("server_hs_read_seq=" + from_int(tls::record_state_seq(s_hs_read)))

    tls::transcript_update(t, sfin)
    let hash_after_sfin = tls::transcript_hash(t)
    print("transcript_after_sfin=" + c::hex_encode(hash_after_sfin))
    let c_ap = tls::client_application_traffic_secret(master, hash_after_sfin).unwrap()
    let s_ap = tls::server_application_traffic_secret(master, hash_after_sfin).unwrap()
    let exp_master = tls::exporter_master_secret(master, hash_after_sfin).unwrap()
    print("client_ap_traffic=" + c::hex_encode(c_ap))
    print("server_ap_traffic=" + c::hex_encode(s_ap))
    print("exp_master=" + c::hex_encode(exp_master))
    let c_ap_keys = tls::traffic_keys(c_ap).unwrap()
    let s_ap_keys = tls::traffic_keys(s_ap).unwrap()
    print("client_ap_key=" + c::hex_encode(c_ap_keys.key))
    print("client_ap_iv=" + c::hex_encode(c_ap_keys.iv))
    print("server_ap_key=" + c::hex_encode(s_ap_keys.key))
    print("server_ap_iv=" + c::hex_encode(s_ap_keys.iv))

    let client_verify = tls::verify_data(c_hs, hash_after_sfin).unwrap()
    print("client_finished_verify=" + c::hex_encode(client_verify))
    let built_cfin = tls::encode_finished(tls::Finished { verify_data: client_verify }).unwrap()
    print("client_finished_built=" + c::hex_encode(built_cfin))
    let c_hs_state = tls::record_state(c_hs_keys)
    let c_fin_record = tls::record_encrypt(c_hs_state, 22, built_cfin, 0).unwrap()
    print("client_finished_record=" + c::hex_encode(c_fin_record))
    print("client_hs_seq_after=" + from_int(tls::record_state_seq(c_hs_state)))
    let c_fin_read = tls::record_state(c_hs_keys)
    let c_fin_plain = tls::record_decrypt(c_fin_read, c_fin_record).unwrap()
    print("client_fin_read_eq=" + to_string(c::constant_time_eq(c_fin_plain.content, built_cfin)))
    tls::transcript_update(t, cfin)
    let hash_after_cfin = tls::transcript_hash(t)
    let res_master = tls::resumption_master_secret(master, hash_after_cfin).unwrap()
    print("res_master=" + c::hex_encode(res_master))

    // NewSessionTicket codec and resumption PSK.
    let nst = hx("${S3.new_session_ticket}")
    let nst_msg = tls::decode_new_session_ticket(nst).unwrap()
    print("enc_new_session_ticket=" + c::hex_encode(tls::encode_new_session_ticket(nst_msg).unwrap()))
    print("nst_lifetime=" + from_int(nst_msg.ticket_lifetime))
    print("nst_age_add=" + from_int(nst_msg.ticket_age_add))
    print("nst_nonce=" + c::hex_encode(nst_msg.ticket_nonce))
    print("nst_ticket_len=" + from_int(len(nst_msg.ticket)))
    print("nst_exts=" + from_int(len(nst_msg.extensions)))
    let resumed = tls::resumption_psk(res_master, nst_msg.ticket_nonce).unwrap()
    print("resumption_psk=" + c::hex_encode(resumed))

    // Server application traffic records, sequence 0/1/2.
    let s_ap_state = tls::record_state(s_ap_keys)
    let nst_record = tls::record_encrypt(s_ap_state, 22, nst, 0).unwrap()
    print("nst_record=" + c::hex_encode(nst_record))
    let app_payload = hx("${S3.app_payload}")
    let s_app_record = tls::record_encrypt(s_ap_state, 23, app_payload, 0).unwrap()
    print("server_app_record=" + c::hex_encode(s_app_record))
    let s_alert_record = tls::record_close_notify(s_ap_state).unwrap()
    print("server_alert_record=" + c::hex_encode(s_alert_record))
    print("server_ap_seq_after=" + from_int(tls::record_state_seq(s_ap_state)))
    let c_ap_state = tls::record_state(c_ap_keys)
    let c_app_record = tls::record_encrypt(c_ap_state, 23, app_payload, 0).unwrap()
    print("client_app_record=" + c::hex_encode(c_app_record))
    let c_alert_record = tls::record_close_notify(c_ap_state).unwrap()
    print("client_alert_record=" + c::hex_encode(c_alert_record))
    print("client_ap_seq_after=" + from_int(tls::record_state_seq(c_ap_state)))

    let alert_read_state = tls::RecordState { keys: c_ap_keys, seq: [1] }
    let alert_plain = tls::record_decrypt(alert_read_state, hx("${S3.client_alert_record}")).unwrap()
    print("alert_inner_type=" + from_int(alert_plain.inner_type))
    let alert = tls::decode_alert(alert_plain).unwrap()
    print("alert_level=" + from_int(alert.level))
    print("alert_desc=" + from_int(alert.description))
    print("err_decode_alert=" + err_alert_plain(s_hs_plain))
    let pad_state = tls::record_state(c_ap_keys)
    let pad_record = tls::record_encrypt(pad_state, 23, hx("aabbcc"), 5).unwrap()
    let pad_read = tls::record_state(c_ap_keys)
    let pad_plain = tls::record_decrypt(pad_read, pad_record).unwrap()
    print("pad_content=" + c::hex_encode(pad_plain.content))
    print("pad_count=" + from_int(pad_plain.padding))
    print("pad_type=" + from_int(pad_plain.inner_type))

    // ---- HelloRetryRequest: messages, synthetic message_hash, key schedule ----
    let ch1 = hx("${S5.client_hello1}")
    let hrr = hx("${S5.server_hello_hrr}")
    let ch2 = hx("${S5.client_hello2}")
    let sh2 = hx("${S5.server_hello2}")
    let ch1_msg = tls::decode_client_hello(ch1).unwrap()
    print("enc_client_hello1=" + c::hex_encode(tls::encode_client_hello(ch1_msg).unwrap()))
    let hrr_msg = tls::decode_server_hello(hrr).unwrap()
    print("enc_server_hello_hrr=" + c::hex_encode(tls::encode_server_hello(hrr_msg).unwrap()))
    print("hrr_is_hrr=" + to_string(tls::is_hello_retry_request(hrr_msg)))
    print("hrr_versions=" + from_int(tls::parse_supported_versions_server(find_ext(hrr_msg.extensions, 43).data).unwrap()))
    print("hrr_selected_group=" + from_int(tls::parse_hello_retry_key_share(find_ext(hrr_msg.extensions, 51).data).unwrap()))
    let ch2_msg = tls::decode_client_hello(ch2).unwrap()
    print("enc_client_hello2=" + c::hex_encode(tls::encode_client_hello(ch2_msg).unwrap()))
    let ch2_ks = tls::parse_client_key_share(find_ext(ch2_msg.extensions, 51).data).unwrap()
    print("ch2_ks_group=" + from_int(ch2_ks[0].group))
    print("ch2_ks_len=" + from_int(len(ch2_ks[0].key_exchange)))
    let sh2_msg = tls::decode_server_hello(sh2).unwrap()
    print("enc_server_hello2=" + c::hex_encode(tls::encode_server_hello(sh2_msg).unwrap()))
    print("sh2_is_hrr=" + to_string(tls::is_hello_retry_request(sh2_msg)))
    let sh2_ks = tls::parse_server_key_share(find_ext(sh2_msg.extensions, 51).data).unwrap()
    print("sh2_ks_group=" + from_int(sh2_ks.group))
    print("sh2_ks_len=" + from_int(len(sh2_ks.key_exchange)))
    print("hrr_msg_hash=" + c::hex_encode(tls::transcript_message_hash(ch1)))

    let th = tls::transcript_new()
    tls::transcript_update(th, ch1)
    tls::transcript_add_hello_retry_request(th, hrr).unwrap()
    tls::transcript_update(th, ch2)
    tls::transcript_update(th, sh2)
    let hrr_hash = tls::transcript_hash(th)
    print("hrr_transcript_hash=" + c::hex_encode(hrr_hash))

    let hrr_ecdhe = hx("${S5.ecdhe_shared}")
    let hrr_hs = tls::handshake_secret(early, hrr_ecdhe).unwrap()
    print("hrr_handshake_secret=" + c::hex_encode(hrr_hs))
    let hrr_c_hs = tls::client_handshake_traffic_secret(hrr_hs, hrr_hash).unwrap()
    let hrr_s_hs = tls::server_handshake_traffic_secret(hrr_hs, hrr_hash).unwrap()
    print("hrr_client_hs_traffic=" + c::hex_encode(hrr_c_hs))
    print("hrr_server_hs_traffic=" + c::hex_encode(hrr_s_hs))
    let hrr_master = tls::master_secret(hrr_hs).unwrap()
    print("hrr_master_secret=" + c::hex_encode(hrr_master))
    let hrr_c_hs_keys = tls::traffic_keys(hrr_c_hs).unwrap()
    let hrr_s_hs_keys = tls::traffic_keys(hrr_s_hs).unwrap()
    print("hrr_server_hs_key=" + c::hex_encode(hrr_s_hs_keys.key))
    print("hrr_server_hs_iv=" + c::hex_encode(hrr_s_hs_keys.iv))
    print("hrr_client_hs_key=" + c::hex_encode(hrr_c_hs_keys.key))
    print("hrr_client_hs_iv=" + c::hex_encode(hrr_c_hs_keys.iv))

    let hrr_ee = hx("${S5.encrypted_extensions}")
    let hrr_cert = hx("${S5.certificate}")
    let hrr_cv = hx("${S5.certificate_verify}")
    let hrr_sfin = hx("${S5.server_finished_message}")
    let hrr_cfin = hx("${S5.client_finished_message}")
    print("enc_ee_hrr=" + c::hex_encode(tls::encode_encrypted_extensions(tls::decode_encrypted_extensions(hrr_ee).unwrap()).unwrap()))
    print("enc_cert_hrr=" + c::hex_encode(tls::encode_certificate(tls::decode_certificate(hrr_cert).unwrap()).unwrap()))
    print("enc_cv_hrr=" + c::hex_encode(tls::encode_certificate_verify(tls::decode_certificate_verify(hrr_cv).unwrap()).unwrap()))
    print("enc_sfin_hrr=" + c::hex_encode(tls::encode_finished(tls::decode_finished(hrr_sfin).unwrap()).unwrap()))
    tls::transcript_update(th, hrr_ee)
    tls::transcript_update(th, hrr_cert)
    tls::transcript_update(th, hrr_cv)
    let hrr_hash_before_sfin = tls::transcript_hash(th)
    let hrr_sfin_verify = tls::verify_data(hrr_s_hs, hrr_hash_before_sfin).unwrap()
    print("hrr_server_finished_verify=" + c::hex_encode(hrr_sfin_verify))
    let hrr_sfin_built = tls::encode_finished(tls::Finished { verify_data: hrr_sfin_verify }).unwrap()
    print("hrr_server_finished_built=" + c::hex_encode(hrr_sfin_built))
    let hrr_payload = concat4(hrr_ee, hrr_cert, hrr_cv, hrr_sfin_built)
    print("hrr_server_payload=" + c::hex_encode(hrr_payload))
    let hrr_server_state = tls::record_state(hrr_s_hs_keys)
    let hrr_server_record = tls::record_encrypt(hrr_server_state, 22, hrr_payload, 0).unwrap()
    print("hrr_server_record=" + c::hex_encode(hrr_server_record))
    let hrr_server_read = tls::record_state(hrr_s_hs_keys)
    let hrr_server_plain = tls::record_decrypt(hrr_server_read, hrr_server_record).unwrap()
    print("hrr_server_read_eq=" + to_string(c::constant_time_eq(hrr_server_plain.content, hrr_payload)))
    tls::transcript_update(th, hrr_sfin)
    let hrr_hash_after_sfin = tls::transcript_hash(th)
    print("hrr_transcript_after_sfin=" + c::hex_encode(hrr_hash_after_sfin))
    let hrr_c_ap = tls::client_application_traffic_secret(hrr_master, hrr_hash_after_sfin).unwrap()
    let hrr_s_ap = tls::server_application_traffic_secret(hrr_master, hrr_hash_after_sfin).unwrap()
    let hrr_exp_master = tls::exporter_master_secret(hrr_master, hrr_hash_after_sfin).unwrap()
    print("hrr_client_ap_traffic=" + c::hex_encode(hrr_c_ap))
    print("hrr_server_ap_traffic=" + c::hex_encode(hrr_s_ap))
    print("hrr_exp_master=" + c::hex_encode(hrr_exp_master))
    let hrr_c_ap_keys = tls::traffic_keys(hrr_c_ap).unwrap()
    let hrr_s_ap_keys = tls::traffic_keys(hrr_s_ap).unwrap()
    print("hrr_server_ap_key=" + c::hex_encode(hrr_s_ap_keys.key))
    print("hrr_server_ap_iv=" + c::hex_encode(hrr_s_ap_keys.iv))
    print("hrr_client_ap_key=" + c::hex_encode(hrr_c_ap_keys.key))
    print("hrr_client_ap_iv=" + c::hex_encode(hrr_c_ap_keys.iv))

    let hrr_cfin_verify = tls::verify_data(hrr_c_hs, hrr_hash_after_sfin).unwrap()
    print("hrr_client_finished_verify=" + c::hex_encode(hrr_cfin_verify))
    let hrr_cfin_built = tls::encode_finished(tls::Finished { verify_data: hrr_cfin_verify }).unwrap()
    print("hrr_client_finished_built=" + c::hex_encode(hrr_cfin_built))
    let hrr_client_state = tls::record_state(hrr_c_hs_keys)
    let hrr_client_record = tls::record_encrypt(hrr_client_state, 22, hrr_cfin_built, 0).unwrap()
    print("hrr_client_finished_record=" + c::hex_encode(hrr_client_record))
    let hrr_client_read = tls::record_state(hrr_c_hs_keys)
    let hrr_client_plain = tls::record_decrypt(hrr_client_read, hrr_client_record).unwrap()
    print("hrr_client_read_eq=" + to_string(c::constant_time_eq(hrr_client_plain.content, hrr_cfin_built)))
    tls::transcript_update(th, hrr_cfin)
    let hrr_res_master = tls::resumption_master_secret(hrr_master, tls::transcript_hash(th)).unwrap()
    print("hrr_res_master=" + c::hex_encode(hrr_res_master))

    let hrr_c_ap_state = tls::record_state(hrr_c_ap_keys)
    let hrr_c_alert = tls::record_close_notify(hrr_c_ap_state).unwrap()
    print("hrr_client_alert_record=" + c::hex_encode(hrr_c_alert))
    let hrr_s_ap_state = tls::record_state(hrr_s_ap_keys)
    let hrr_s_alert = tls::record_close_notify(hrr_s_ap_state).unwrap()
    print("hrr_server_alert_record=" + c::hex_encode(hrr_s_alert))

    // ---- negative tests: record layer fails closed ----
    let good_app = hx("${S3.client_app_record}")
    let tampered = flip_byte(good_app, 10)
    print("err_tamper=" + err_plain(tls::record_decrypt_at(c_ap_keys, 0, tampered)))
    let fail_state = tls::record_state(c_ap_keys)
    print("err_tamper_state=" + err_dec_state(fail_state, tampered))
    print("tamper_state_seq=" + from_int(tls::record_state_seq(fail_state)))
    print("err_wrong_seq=" + err_plain(tls::record_decrypt_at(c_ap_keys, 1, good_app)))
    let replay_state = tls::record_state(c_ap_keys)
    let app_plain = tls::record_decrypt(replay_state, good_app).unwrap()
    print("dec_client_app=" + c::hex_encode(app_plain.content))
    print("dec_client_app_type=" + from_int(app_plain.inner_type))
    print("err_replay=" + err_dec_state(replay_state, good_app))
    print("replay_state_seq=" + from_int(tls::record_state_seq(replay_state)))
    let tampered_tag = flip_byte(good_app, len(good_app) - 1)
    print("err_tamper_tag=" + err_plain(tls::record_decrypt_at(c_ap_keys, 0, tampered_tag)))
    let bad_inner_record = forge_record(c_ap_keys.key, c_ap_keys.iv, 0, [65, 66, 99])
    print("err_inner_type=" + err_plain(tls::record_decrypt_at(c_ap_keys, 0, bad_inner_record)))
    let no_inner_record = forge_record(c_ap_keys.key, c_ap_keys.iv, 0, [0, 0])
    print("err_no_inner_type=" + err_plain(tls::record_decrypt_at(c_ap_keys, 0, no_inner_record)))
    print("err_enc_bad_inner=" + err_bytes(tls::record_encrypt_at(c_ap_keys, 0, 99, app_payload, 0)))
    print("err_enc_bad_pad=" + err_bytes(tls::record_encrypt_at(c_ap_keys, 0, 23, app_payload, -1)))
    let truncated = slice(good_app, 0, len(good_app) - 1)
    print("err_truncated=" + err_plain(tls::record_decrypt_at(c_ap_keys, 0, truncated)))
    print("err_empty_record=" + err_plain(tls::record_decrypt_at(c_ap_keys, 0, [])))
    let short_header = hx("1703030005")
    print("err_short_record=" + err_plain(tls::record_decrypt_at(c_ap_keys, 0, short_header)))
    let trailing = c::list_copy(good_app)
    push(trailing, 0)
    print("err_trailing=" + err_plain(tls::record_decrypt_at(c_ap_keys, 0, trailing)))
    print("err_outer_type=" + err_plain(tls::record_decrypt_at(c_ap_keys, 0, flip_byte(good_app, 0))))
    print("err_version=" + err_plain(tls::record_decrypt_at(c_ap_keys, 0, flip_byte(good_app, 1))))
    print("err_seq_negative=" + err_plain(tls::record_decrypt_at(c_ap_keys, -1, good_app)))
    print("err_alert_level=" + err_bytes(tls::record_send_alert(tls::record_state(c_ap_keys), 3, 0)))
    let max_seq = tls::record_max_seq()
    print("err_seq_max_enc=" + err_bytes(tls::record_encrypt_at(c_ap_keys, max_seq, 23, app_payload, 0)))
    print("err_seq_max_dec=" + err_plain(tls::record_decrypt_at(c_ap_keys, max_seq, good_app)))
    let near_state = tls::RecordState { keys: c_ap_keys, seq: [max_seq - 1] }
    let near_first = err_enc_state(near_state, 23, hx("0102"))
    print("near_first=" + near_first)
    print("near_seq_after_first=" + from_int(tls::record_state_seq(near_state)))
    print("near_second=" + err_enc_state(near_state, 23, hx("0102")))
    print("near_seq_after_second=" + from_int(tls::record_state_seq(near_state)))
    let bad_ch = tls::decode_client_hello(hx("010000020303"))
    print("err_ch_short=" + err_ch(bad_ch))
    let bad_sh = tls::decode_server_hello(hx("01000000"))
    print("err_sh_kind=" + err_sh(bad_sh))
    print("err_large=" + err_bytes(tls::record_encrypt_at(c_ap_keys, 0, 23, c::bytes_zero(16384), 0)))
}
`;

const expected = {
  // X25519 and key schedule (RFC 8448 section 3)
  x25519_client_shared: S3.ecdhe_shared,
  x25519_server_shared: S3.ecdhe_shared,
  x25519_public_eq: "true",
  early: "33ad0a1c607ec03b09e6cd9893680ce210adf300aa1f2660e1b22e10f170f92a",
  empty_hash: S3.empty_hash,
  derived_early: S3.derived_early,
  handshake_secret: S3.handshake_secret,
  master_secret: S3.master_secret,

  // Handshake messages and extensions
  enc_client_hello: S3.client_hello,
  ch_ciphers: "130113031302",
  ch_versions: "772",
  ch_groups: "29,23,24,25,256,257,258,259,260",
  ch_sig_algs: "1027,1283,1539,515,2052,2053,2054,1025,1281,1537,513,1026,1282,1538,514",
  ch_sni: "server",
  ch_has_alpn: "false",
  ch_ks_group: "29",
  ch_ks_key: S3.client_x25519_public,
  ch_has_psk: "false",
  enc_server_hello: S3.server_hello,
  sh_is_hrr: "false",
  sh_versions: "772",
  sh_ks_group: "29",
  sh_ks_key: S3.server_x25519_public,
  enc_encrypted_extensions: S3.encrypted_extensions,
  ee_groups: "29,23,24,25,256,257,258,259,260",
  enc_certificate: S3.certificate,
  cert_entries: "1",
  cert_len: "432",
  cert_context_len: "0",
  enc_certificate_verify: S3.certificate_verify,
  cv_alg: "2052",
  cv_sig_len: "128",
  enc_finished: S3.server_finished_message,
  cfin_hex: S3.client_finished_verify,

  // Extension constructors and decode stub
  ext_sni: "server.example",
  ext_alpn: "h2,http/1.1",
  ext_versions: "771,772",
  ext_ver_server: "772",
  ext_groups: "29,23",
  ext_sig: "1027,2052",
  ext_ks_client: "29:" + S3.client_x25519_public,
  ext_ks_server: "29:" + S3.server_x25519_public,
  ext_hrr_ks: "23",
  psk_stub: "1:1",
  err_psk_stub: "tls: truncated input",
  enc_key_update0: "1800000100",
  enc_key_update1: "1800000101",
  dec_key_update: "1",
  err_key_update: "tls: invalid key update request",
  err_key_update_len: "tls: bad KeyUpdate length",
  err_handshake_trunc: "tls: truncated handshake message",

  // Simple 1-RTT secrets, Finished and records
  client_hs_traffic: S3.client_hs_traffic,
  server_hs_traffic: S3.server_hs_traffic,
  client_hs_key: S3.client_hs_key,
  client_hs_iv: S3.client_hs_iv,
  server_hs_key: S3.server_hs_key,
  server_hs_iv: S3.server_hs_iv,
  server_finished_key: S3.server_finished_key,
  client_finished_key: S3.client_finished_key,
  server_finished_verify: S3.server_finished_verify,
  server_finished_built: S3.server_finished_message,
  server_payload: S3.server_handshake_payload,
  server_hs_record: S3.server_handshake_record,
  server_hs_seq_after: "1",
  server_hs_read_type: "22",
  server_hs_read_pad: "0",
  server_hs_read_content_eq: "true",
  server_hs_read_seq: "1",
  transcript_after_sfin: S3.server_finished_transcript_hash,
  client_ap_traffic: S3.client_ap_traffic,
  server_ap_traffic: S3.server_ap_traffic,
  exp_master: S3.exp_master,
  client_ap_key: S3.client_ap_key,
  client_ap_iv: S3.client_ap_iv,
  server_ap_key: S3.server_ap_key,
  server_ap_iv: S3.server_ap_iv,
  client_finished_verify: S3.client_finished_verify,
  client_finished_built: S3.client_finished_message,
  client_finished_record: S3.client_finished_record,
  client_hs_seq_after: "1",
  client_fin_read_eq: "true",
  res_master: S3.res_master,
  enc_new_session_ticket: S3.new_session_ticket,
  nst_lifetime: "30",
  nst_age_add: "4208372421",
  nst_nonce: "0000",
  nst_ticket_len: "178",
  nst_exts: "1",
  resumption_psk: S3.resumption_psk,
  nst_record: S3.new_session_ticket_record,
  server_app_record: S3.server_app_record,
  server_alert_record: S3.server_alert_record,
  server_ap_seq_after: "3",
  client_app_record: S3.client_app_record,
  client_alert_record: S3.client_alert_record,
  client_ap_seq_after: "2",
  alert_inner_type: "21",
  alert_level: "1",
  alert_desc: "0",
  err_decode_alert: "tls: record is not an alert",
  pad_content: "aabbcc",
  pad_count: "5",
  pad_type: "23",

  // HelloRetryRequest (RFC 8448 section 5)
  enc_client_hello1: S5.client_hello1,
  enc_server_hello_hrr: S5.server_hello_hrr,
  hrr_is_hrr: "true",
  hrr_versions: "772",
  hrr_selected_group: "23",
  enc_client_hello2: S5.client_hello2,
  ch2_ks_group: "23",
  ch2_ks_len: "65",
  enc_server_hello2: S5.server_hello2,
  sh2_is_hrr: "false",
  sh2_ks_group: "23",
  sh2_ks_len: "65",
  hrr_transcript_hash: S5.transcript_hash_after_hrr,
  hrr_handshake_secret: S5.handshake_secret,
  hrr_client_hs_traffic: S5.client_hs_traffic,
  hrr_server_hs_traffic: S5.server_hs_traffic,
  hrr_master_secret: S5.master_secret,
  hrr_server_hs_key: S5.server_hs_key,
  hrr_server_hs_iv: S5.server_hs_iv,
  hrr_client_hs_key: S5.client_hs_key,
  hrr_client_hs_iv: S5.client_hs_iv,
  enc_ee_hrr: S5.encrypted_extensions,
  enc_cert_hrr: S5.certificate,
  enc_cv_hrr: S5.certificate_verify,
  enc_sfin_hrr: S5.server_finished_message,
  hrr_server_finished_verify: S5.server_finished_verify,
  hrr_server_finished_built: S5.server_finished_message,
  hrr_server_payload: S5.server_handshake_payload,
  hrr_server_record: S5.server_handshake_record,
  hrr_server_read_eq: "true",
  hrr_transcript_after_sfin: S5.transcript_hash_server_finished,
  hrr_client_ap_traffic: S5.client_ap_traffic,
  hrr_server_ap_traffic: S5.server_ap_traffic,
  hrr_exp_master: S5.exp_master,
  hrr_server_ap_key: S5.server_ap_key,
  hrr_server_ap_iv: S5.server_ap_iv,
  hrr_client_ap_key: S5.client_ap_key,
  hrr_client_ap_iv: S5.client_ap_iv,
  hrr_client_finished_verify: S5.client_finished_verify,
  hrr_client_finished_built: S5.client_finished_message,
  hrr_client_finished_record: S5.client_finished_record,
  hrr_client_read_eq: "true",
  hrr_res_master: S5.res_master,
  hrr_client_alert_record: S5.client_alert_record,
  hrr_server_alert_record: S5.server_alert_record,

  // Negative tests
  err_tamper: "tls: record authentication failed",
  err_tamper_state: "tls: record authentication failed",
  tamper_state_seq: "0",
  err_wrong_seq: "tls: record authentication failed",
  dec_client_app: S3.app_payload,
  dec_client_app_type: "23",
  err_replay: "tls: record authentication failed",
  replay_state_seq: "1",
  err_tamper_tag: "tls: record authentication failed",
  err_inner_type: "tls: unknown inner content type",
  err_no_inner_type: "tls: missing inner content type",
  err_enc_bad_inner: "tls: invalid inner content type",
  err_enc_bad_pad: "tls: padding must be non-negative",
  err_truncated: "tls: truncated record",
  err_empty_record: "tls: truncated record",
  err_short_record: "tls: truncated record",
  err_trailing: "tls: trailing bytes after record",
  err_outer_type: "tls: unexpected record type",
  err_version: "tls: unexpected legacy record version",
  err_seq_negative: "tls: record sequence number exhausted",
  err_alert_level: "tls: alert level must be warning (1) or fatal (2)",
  err_seq_max_enc: "tls: record sequence number exhausted",
  err_seq_max_dec: "tls: record sequence number exhausted",
  near_first: "ok",
  near_seq_after_first: "9223372036854775807",
  near_second: "tls: record sequence number exhausted",
  near_seq_after_second: "9223372036854775807",
  err_ch_short: "tls: truncated input",
  err_sh_kind: "tls: message is not a ServerHello",
  err_large: "tls: record plaintext too large",
};


function compileAndRunNative(src, name) {
  const dir = mkdtempSync(path.join(tmpdir(), "velith-tls-"));
  try {
    const exe = path.join(dir, process.platform === "win32" ? `${name}.exe` : name);
    buildNative(`${name}.vel`, src, exe);
    const r = spawnSync(exe, [], { encoding: "utf8" });
    if (r.error) throw r.error;
    return { stdout: r.stdout, stderr: r.stderr, status: r.status };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const run = compileAndRunNative(source, "tls_vectors");
checks++;
if (run.status !== 0) failures.push(`native tls program exited ${run.status}: ${run.stderr}`);
const actual = parsePairs(run.stdout);
for (const [key, exp] of Object.entries(expected)) {
  check(actual.get(key), exp, key);
}

check(actual.get("hrr_msg_hash"), "fe000020de7420cc7426d2f6b221edcc9c4bdc9bb0ab048b3ddd2411da7e3a01baea6c7e", "hrr_msg_hash");

for (const line of run.stdout.split("\n")) {
  if (!line) continue;
  const key = line.slice(0, line.indexOf("="));
  if (!(key in expected) && key !== "hrr_msg_hash") failures.push(`unexpected output line: ${key}`);
}
checks++;
if (failures.length === 0) {
  if (checks !== EXPECTED_SUITE_CHECKS["tls"]) { console.error(`tls: check count ${checks} does not match scripts/doc_counts.mjs=${EXPECTED_SUITE_CHECKS["tls"]}`); process.exit(1); }
  console.log(`tls tests passed: ${checks} checks (RFC 8448 simple 1-RTT + HelloRetryRequest, records, key schedule, codecs, negative tests)`);
} else {
  console.error(`tls tests failed: ${failures.length} of ${checks} checks`);
  for (const f of failures.slice(0, 40)) console.error("  " + f);
  process.exit(1);
}
