// The paths of light (site/lib/paths.js) for a processor. test/trace.mjs writes their text into paths.inc and the lists of a scene into a file, compiles this and starts it.
// g++ -O3 -march=native -ffast-math -fno-finite-math-only -fsingle-precision-constant -std=c++17 -pthread host.cpp -o host
#include <atomic>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <immintrin.h>
#include <string>
#include <thread>
#include <unordered_map>
#include <vector>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <algorithm>
namespace card {                                               // the words of the card would clash with those of C++
#include "glsl.h"

// ---------------------------------------------------------------- the lists
static std::vector<float> tris, corners, copies, lampList;
HERE vec4 row(const std::vector<float> &a, int i) { const float *p = &a[4 * i]; return vec4(p[0], p[1], p[2], p[3]); }
HERE vec4 triAt(int i) { return row(tris, i); }
HERE vec4 cornerAt(int i) { return row(corners, i); }
HERE vec4 copyAt(int i) { return row(copies, i); }
HERE vec4 lampAt(int i) { return row(lampList, i); }

struct Hit;
Hit nearest(vec3 o, vec3 d, float reach, float sure);
#define uniform static
#define STEPS 64
#define STOP {over=true;continue;}
#define WAX .035f
static thread_local vec2 here; static thread_local uint path, address;
#include "paths.inc"

// ---------------------------------------------------------------- boxes, eight at a time
// Here all copies are laid out in the world, triangle by triangle, and every box has up to eight smaller ones inside.
// It finds the same triangles as the boxes of trace.js. It only finds them faster.
struct Box { float lo[3], hi[3]; void clear() { for (int k = 0; k < 3; k++) { lo[k] = 1e30f; hi[k] = -1e30f; } } void add(const Box &b) { for (int k = 0; k < 3; k++) { lo[k] = std::min(lo[k], b.lo[k]); hi[k] = std::max(hi[k], b.hi[k]); } } float area() const { float x = hi[0] - lo[0], y = hi[1] - lo[1], z = hi[2] - lo[2]; return x < 0 ? 0 : x * y + y * z + z * x; } };
struct Two { Box b; int left, right, from, count; };
struct alignas(64) Eight { float lo[3][8], hi[3][8]; int ref[8], count[8]; };
struct alignas(32) Pack { float a[3][8], u[3][8], v[3][8]; int id[8]; };
static std::vector<int> ownTri, ownCopy; static std::vector<char> sheer;
static std::vector<Eight, std::allocator<Eight>> eights; static std::vector<Pack> packs;
static std::vector<Box> bounds; static std::vector<float> mids; static std::vector<int> order; static std::vector<Two> twos; static std::atomic<int> twoCount;
static std::vector<float> flat;                                // nine numbers for each triangle in the world

static void split(int me, int from, int to, int deep) {
  Two &t = twos[me]; t.b.clear(); for (int q = from; q < to; q++) t.b.add(bounds[order[q]]); t.from = from; t.count = to - from; t.left = -1;
  int n = to - from; if (n <= 2) return;
  const int B = 16; float least = 1e30f, at = 0; int axis = -1;
  for (int k = 0; k < 3; k++) {
    float lo = 1e30f, hi = -1e30f; for (int q = from; q < to; q++) { float v = mids[3 * order[q] + k]; lo = std::min(lo, v); hi = std::max(hi, v); } if (hi - lo < 1e-9f) continue;
    Box bin[B]; int num[B] = {0}; for (auto &b : bin) b.clear(); float scale = B / (hi - lo);
    for (int q = from; q < to; q++) { int i = order[q], c = std::min(B - 1, int((mids[3 * i + k] - lo) * scale)); num[c]++; bin[c].add(bounds[i]); }
    float right[B]; Box s; s.clear(); int c = 0; for (int i = B - 1; i > 0; i--) { s.add(bin[i]); c += num[i]; right[i] = s.area() * ((c + 7) / 8); }
    s.clear(); c = 0; for (int i = 1; i < B; i++) { s.add(bin[i - 1]); c += num[i - 1]; if (!c || c == n) continue; float cost = s.area() * ((c + 7) / 8) + right[i]; if (cost < least) { least = cost; axis = k; at = lo + i / scale; } }
  }
  if (n <= 8 && (axis < 0 || least + t.b.area() * .8f >= t.b.area())) return;
  int m = from; if (axis >= 0) m = int(std::partition(order.begin() + from, order.begin() + to, [&](int i) { return mids[3 * i + axis] < at; }) - order.begin());
  if (m == from || m == to) { if (n <= 8) return; m = (from + to) / 2; }
  int a = twoCount.fetch_add(2); twos[me].left = a; twos[me].right = a + 1;
  if (deep < 2 && n > 50000) { std::thread other([=] { split(a, from, m, deep + 1); }); split(a + 1, m, to, deep + 1); other.join(); } else { split(a, from, m, deep + 1); split(a + 1, m, to, deep + 1); }
}
static int gather(int me) {                                    // eight boxes inside of one: always open the largest that is there
  int list[8], n = 1; list[0] = me; if (twos[me].left >= 0) { list[0] = twos[me].left; list[1] = twos[me].right; n = 2; }
  while (n < 8) { int best = -1; float most = -1; for (int i = 0; i < n; i++) if (twos[list[i]].left >= 0 && twos[list[i]].b.area() > most) { most = twos[list[i]].b.area(); best = i; } if (best < 0) break; int q = list[best]; list[best] = twos[q].left; list[n++] = twos[q].right; }
  int id = int(eights.size()); eights.emplace_back(); { Eight &e = eights[id]; for (int i = 0; i < 8; i++) { for (int k = 0; k < 3; k++) { e.lo[k][i] = 1e30f; e.hi[k][i] = -1e30f; } e.ref[i] = 0; e.count[i] = -1; } }
  for (int i = 0; i < n; i++) {
    const Two &t = twos[list[i]]; for (int k = 0; k < 3; k++) { eights[id].lo[k][i] = t.b.lo[k]; eights[id].hi[k][i] = t.b.hi[k]; }
    if (t.left >= 0) { int r = gather(list[i]); eights[id].ref[i] = r; eights[id].count[i] = 0; continue; }
    Pack p; memset(&p, 0, sizeof p); for (int j = 0; j < 8; j++) { p.id[j] = -1; for (int k = 0; k < 3; k++) p.a[k][j] = 1e30f; }
    for (int j = 0; j < t.count; j++) { int q = order[t.from + j]; const float *f = &flat[9 * q]; for (int k = 0; k < 3; k++) { p.a[k][j] = f[k]; p.u[k][j] = f[3 + k]; p.v[k][j] = f[6 + k]; } p.id[j] = q; }
    eights[id].ref[i] = int(packs.size()); eights[id].count[i] = t.count; packs.push_back(p);
  }
  return id;
}
static void build() {
  int nc = int(copies.size() / 44), total = 0; std::vector<int> from(nc); for (int c = 0; c < nc; c++) { from[c] = total; total += int(copies[44 * c + 42]); }
  flat.resize(9 * size_t(total)); bounds.resize(total); mids.resize(3 * size_t(total)); order.resize(total); ownTri.resize(total); ownCopy.resize(total); sheer.assign(nc, 0);
  auto lay = [&](int part) { for (int c = part; c < nc; c += 2) {
    const float *q = &copies[44 * c], *m = q + 12; sheer[c] = q[43] > .5f; int t0 = int(q[39]), n = int(q[42]);
    for (int t = 0; t < n; t++) { const float *f = &tris[12 * size_t(t0 + t)]; int id = from[c] + t; float *o = &flat[9 * size_t(id)]; Box b; b.clear();
      for (int k = 0; k < 3; k++) { const float *r = m + 4 * k; o[k] = r[0] * f[0] + r[1] * f[1] + r[2] * f[2] + r[3]; o[3 + k] = r[0] * f[4] + r[1] * f[5] + r[2] * f[6]; o[6 + k] = r[0] * f[8] + r[1] * f[9] + r[2] * f[10];
        float a = o[k], u = a + o[3 + k], v = a + o[6 + k], pad = 1e-6f * std::fabs(a) + 1e-7f; b.lo[k] = std::min(a, std::min(u, v)) - pad; b.hi[k] = std::max(a, std::max(u, v)) + pad; mids[3 * size_t(id) + k] = (b.lo[k] + b.hi[k]) * .5f; }
      bounds[id] = b; order[id] = id; ownTri[id] = t0 + t; ownCopy[id] = c; } } };
  std::thread one([&] { lay(0); }); lay(1); one.join();
  twos.assign(2 * size_t(std::max(total, 1)) + 8, Two()); twoCount = 1; split(0, 0, total, 0); eights.reserve(total / 6 + 16); packs.reserve(total / 3 + 16); gather(0);
  std::vector<Two>().swap(twos); std::vector<Box>().swap(bounds); std::vector<float>().swap(mids); std::vector<int>().swap(order); std::vector<float>().swap(flat);
}
static thread_local long asked = 0;
Hit nearest(vec3 o, vec3 d, float reach, float sure) {
  Hit h; h.t = reach; h.tri = -1; h.copy = -1; h.u = h.v = 0; h.sheer = false; asked++;
  float inv[3]; int sg[3]; __m256 O[3], I[3], D[3], P[3];
  for (int k = 0; k < 3; k++) { float q = std::fabs(d[k]) < 1e-12f ? (d[k] < 0 ? -1e-12f : 1e-12f) : d[k]; inv[k] = 1 / q; sg[k] = inv[k] < 0; O[k] = _mm256_set1_ps(o[k] * inv[k]); I[k] = _mm256_set1_ps(inv[k]); D[k] = _mm256_set1_ps(d[k]); P[k] = _mm256_set1_ps(o[k]); }
  struct Wait { int ref; float t; } stack[256]; int sp = 0, node = 0; const __m256 zero = _mm256_setzero_ps(), wider = _mm256_set1_ps(1.0000004f);
  for (;;) {
    const Eight &e = eights[node]; __m256 far_ = _mm256_set1_ps(h.t);
    __m256 a = _mm256_fmsub_ps(_mm256_load_ps(sg[0] ? e.hi[0] : e.lo[0]), I[0], O[0]), b = _mm256_fmsub_ps(_mm256_load_ps(sg[1] ? e.hi[1] : e.lo[1]), I[1], O[1]), c = _mm256_fmsub_ps(_mm256_load_ps(sg[2] ? e.hi[2] : e.lo[2]), I[2], O[2]);
    __m256 A = _mm256_fmsub_ps(_mm256_load_ps(sg[0] ? e.lo[0] : e.hi[0]), I[0], O[0]), B = _mm256_fmsub_ps(_mm256_load_ps(sg[1] ? e.lo[1] : e.hi[1]), I[1], O[1]), C = _mm256_fmsub_ps(_mm256_load_ps(sg[2] ? e.lo[2] : e.hi[2]), I[2], O[2]);
    __m256 in_ = _mm256_max_ps(_mm256_max_ps(a, b), _mm256_max_ps(c, zero)), out_ = _mm256_mul_ps(_mm256_min_ps(_mm256_min_ps(A, B), _mm256_min_ps(C, far_)), wider);
    unsigned mask = unsigned(_mm256_movemask_ps(_mm256_cmp_ps(in_, out_, _CMP_LE_OQ))); alignas(32) float near_[8]; _mm256_store_ps(near_, in_);
    Wait found[8]; int n = 0;                                  // the nearest box is searched first
    while (mask) { int i = __builtin_ctz(mask); mask &= mask - 1; if (e.count[i] < 0) continue; Wait w{e.count[i] > 0 ? ~e.ref[i] : e.ref[i], near_[i]}; _mm_prefetch(w.ref < 0 ? (const char *)&packs[~w.ref] : (const char *)&eights[w.ref], _MM_HINT_T0); int j = n++; while (j > 0 && found[j - 1].t < w.t) { found[j] = found[j - 1]; j--; } found[j] = w; }
    for (int i = 0; i < n; i++) stack[sp++] = found[i];
    for (;;) {
      if (!sp) { if (h.tri >= 0) { h.copy = ownCopy[h.tri]; h.tri = ownTri[h.tri]; h.sheer = sheer[h.copy]; } return h; }
      Wait w = stack[--sp]; if (w.t > h.t) continue; if (w.ref >= 0) { node = w.ref; break; }
      const Pack &p = packs[~w.ref]; __m256 a0 = _mm256_load_ps(p.a[0]), a1 = _mm256_load_ps(p.a[1]), a2 = _mm256_load_ps(p.a[2]), u0 = _mm256_load_ps(p.u[0]), u1 = _mm256_load_ps(p.u[1]), u2 = _mm256_load_ps(p.u[2]), v0 = _mm256_load_ps(p.v[0]), v1 = _mm256_load_ps(p.v[1]), v2 = _mm256_load_ps(p.v[2]);
      __m256 px = _mm256_fmsub_ps(D[1], v2, _mm256_mul_ps(D[2], v1)), py = _mm256_fmsub_ps(D[2], v0, _mm256_mul_ps(D[0], v2)), pz = _mm256_fmsub_ps(D[0], v1, _mm256_mul_ps(D[1], v0));
      __m256 det = _mm256_fmadd_ps(u0, px, _mm256_fmadd_ps(u1, py, _mm256_mul_ps(u2, pz))), inv_ = _mm256_div_ps(_mm256_set1_ps(1), det);
      __m256 sx = _mm256_sub_ps(P[0], a0), sy = _mm256_sub_ps(P[1], a1), sz = _mm256_sub_ps(P[2], a2), u = _mm256_mul_ps(_mm256_fmadd_ps(sx, px, _mm256_fmadd_ps(sy, py, _mm256_mul_ps(sz, pz))), inv_);
      __m256 qx = _mm256_fmsub_ps(sy, u2, _mm256_mul_ps(sz, u1)), qy = _mm256_fmsub_ps(sz, u0, _mm256_mul_ps(sx, u2)), qz = _mm256_fmsub_ps(sx, u1, _mm256_mul_ps(sy, u0)), v = _mm256_mul_ps(_mm256_fmadd_ps(D[0], qx, _mm256_fmadd_ps(D[1], qy, _mm256_mul_ps(D[2], qz))), inv_);
      __m256 t = _mm256_mul_ps(_mm256_fmadd_ps(v0, qx, _mm256_fmadd_ps(v1, qy, _mm256_mul_ps(v2, qz))), inv_);
      __m256 ok = _mm256_and_ps(_mm256_and_ps(_mm256_cmp_ps(u, zero, _CMP_GE_OQ), _mm256_cmp_ps(v, zero, _CMP_GE_OQ)), _mm256_and_ps(_mm256_cmp_ps(_mm256_add_ps(u, v), _mm256_set1_ps(1), _CMP_LE_OQ), _mm256_and_ps(_mm256_cmp_ps(t, _mm256_set1_ps(2e-5f), _CMP_GT_OQ), _mm256_cmp_ps(t, _mm256_set1_ps(h.t), _CMP_LT_OQ))));
      unsigned m = unsigned(_mm256_movemask_ps(ok)); if (!m) continue; alignas(32) float T[8], U[8], V[8]; _mm256_store_ps(T, t); _mm256_store_ps(U, u); _mm256_store_ps(V, v);
      while (m) { int i = __builtin_ctz(m); m &= m - 1; if (p.id[i] < 0 || !(T[i] < h.t)) continue; h.t = T[i]; h.u = U[i]; h.v = V[i]; h.tri = p.id[i]; if (h.t < sure && !sheer[ownCopy[h.tri]]) { h.copy = ownCopy[h.tri]; h.tri = ownTri[h.tri]; return h; } }
    }
  }
}
// ---------------------------------------------------------------- the picture
int draw(int argc, char **argv) {
  FILE *f = fopen(argv[1], "rb"); int threads = argc > 3 ? atoi(argv[3]) : 2;
  int sizes[4], n; if (fread(&n, 4, 1, f) != 1) return 1; std::vector<char> text(n + 1, 0); if (fread(text.data(), 1, n, f) != size_t(n)) return 1; if (fread(sizes, 4, 4, f) != 4) return 1;
  tris.resize(sizes[0]); corners.resize(sizes[1]); copies.resize(sizes[2]); lampList.resize(sizes[3]);
  for (auto *a : {&tris, &corners, &copies, &lampList}) if (a->size() && fread(a->data(), 4, a->size(), f) != a->size()) return 1; fclose(f);
  // The values: one line for each name, with its numbers behind it.
  std::unordered_map<std::string, std::vector<float>> given; { char *line = strtok(text.data(), "\n"); while (line) { char name[64]; int used = 0; if (sscanf(line, "%63s%n", name, &used) == 1) { std::vector<float> v; char *p = line + used, *end; for (;;) { float q = strtof(p, &end); if (end == p) break; v.push_back(q); p = end; } given[name] = v; } line = strtok(nullptr, "\n"); } }
  auto num = [&](const char *k, float usual = 0) { auto i = given.find(k); return i == given.end() || i->second.empty() ? usual : i->second[0]; };
#include "values.inc"
  auto now = [] { return std::chrono::duration<double>(std::chrono::steady_clock::now().time_since_epoch()).count(); }; double t0 = now(); build(); double t1 = now();
  int W = int(size.x), H = int(size.y), least = int(num("paths", 16)), most = std::max(least, int(num("most", 0))), first = int(num("first", 0)); float goal = num("noise", 0); bool only = num("hidden", 1) > .5f;
  size_t N = size_t(W) * H; std::vector<float> light(4 * N), square(N), color(4 * N); std::vector<int> count(N);
  const int S = 16; int bx = (W + S - 1) / S, by = (H + S - 1) / S; std::vector<char> open(bx * by, 1); std::atomic<long> rays{0}, paths{0};
  auto rounds = [&](int from, int upTo) { std::atomic<int> next{0}; auto work = [&] { asked = 0; long mine = 0; for (;;) { int b = next++; if (b >= bx * by) break; if (!open[b]) continue;
    for (int y = b / bx * S; y < std::min(H, (b / bx + 1) * S); y++) for (int x = b % bx * S; x < std::min(W, (b % bx + 1) * S); x++) { size_t i = size_t(y) * W + x; address = mixed(uint(x) + uint(y) * 65537u);
      for (int p = from; p < upTo; p++) { path = uint(p + first); Found F = follow(vec2(float(x), float(H - 1 - y)), 1);
        float g = gray(F.light); for (int k = 0; k < 3; k++) { light[4 * i + k] += F.light[k]; color[4 * i + k] += F.color[k]; } light[4 * i + 3] += F.shine; color[4 * i + 3] += g; square[i] += g * g; count[i]++; mine++; } } }
    rays += asked; paths += mine; }; std::vector<std::thread> pool; for (int k = 1; k < threads; k++) pool.emplace_back(work); work(); for (auto &q : pool) q.join(); };
  rounds(0, least);
  for (int done = least; done < most;) {                       // more paths where the picture is still restless
    int more = std::min(most - done, std::max(16, done / 2)), left = 0;
    for (int b = 0; b < bx * by; b++) { if (!open[b]) continue; double e = 0; int c = 0; for (int y = b / bx * S; y < std::min(H, (b / bx + 1) * S); y++) for (int x = b % bx * S; x < std::min(W, (b % bx + 1) * S); x++) { size_t i = size_t(y) * W + x; double k = count[i], m = color[4 * i + 3] / k, v = std::max(double(0), square[i] / k - m * m) / k; e += v / ((m + .02) * (m + .02)); c++; } open[b] = std::sqrt(e / c) > goal; left += open[b]; }
    if (!left) break; rounds(done, done + more); done += more;
  }
  double t2 = now();
  // The hidden pictures of the printer have as many pixels as the print. For those of the light, paths are followed for fewer.
  auto fine = given.count("fine") ? given["fine"] : std::vector<float>{size.x, size.y}; int U = int(fine[0]), V = int(fine[1]), looks = std::max(1, int(num("looks", 16))); size_t M = size_t(U) * V; std::vector<float> shape(4 * M), hint(4 * M), seen(4 * M);
  if (only) {
    float k = size.y / V; size = vec2(float(U), float(V)); across_ = across_ * k; up_ = up_ * k; perPixel *= k; std::atomic<int> next{0};
    auto work = [&] { for (;;) { int y = next++; if (y >= V) break; for (int x = 0; x < U; x++) { vec4 a, b, c(0.f); size_t i = 4 * (size_t(y) * U + x); address = mixed(uint(x) + uint(y) * 65537u); path = 0; hiddenOf(vec2(float(x), float(V - 1 - y)), a, b);
      for (int q = 0; q < looks; q++) { path = uint(q); vec3 o, d; eyeRay(vec2(float(x), float(V - 1 - y)), o, d); c += looksAt(o, d); } c = c * (1.f / looks); memcpy(&shape[i], &a, 16); memcpy(&hint[i], &b, 16); memcpy(&seen[i], &c, 16); } } };
    std::vector<std::thread> pool; for (int k = 1; k < threads; k++) pool.emplace_back(work); work(); for (auto &q : pool) q.join(); }
  double t3 = now();
  f = fopen(argv[2], "wb"); int head[4] = {W, H, U, V}; fwrite(head, 4, 4, f); std::vector<float> cf(4 * N); for (size_t i = 0; i < N; i++) { cf[4 * i] = float(count[i]); cf[4 * i + 1] = square[i]; cf[4 * i + 2] = color[4 * i + 3]; cf[4 * i + 3] = 0; float k = 1.f / count[i]; for (int c = 0; c < 4; c++) { light[4 * i + c] *= k; color[4 * i + c] *= k; } }
  for (auto *a : {&light, &color, &cf, &shape, &hint, &seen}) fwrite(a->data(), 4, a->size(), f); fclose(f);
  printf("{\"triangles\":%zu,\"build\":%.2f,\"trace\":%.2f,\"hidden\":%.2f,\"rays\":%ld,\"paths\":%ld,\"mrays\":%.2f}\n", ownTri.size(), t1 - t0, t2 - t1, t3 - t2, rays.load(), paths.load(), rays.load() / (t2 - t1) / 1e6);
  return 0;
}
}
int main(int argc, char **argv) { return card::draw(argc, argv); }
// flags 2
