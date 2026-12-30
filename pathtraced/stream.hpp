// The world of a walk, as record.mjs has written it down. A thread of its own loads what comes near and drops what lies far behind. The painter only puts finished pieces into its table, between two pictures.
#pragma once
#include "world.hpp"
#include <atomic>
#include <fcntl.h>
#include <map>
#include <mutex>
#include <sys/mman.h>
#include <sys/stat.h>
#include <thread>
#include <unistd.h>

// What windPass() in live.comp needs to choose how a row of the table is drawn. The same as Choice there.
struct Choice { float y, high, far_, radius; uint32_t form[3]; float dice; };          // form: near, far and distant, NONE for nothing. high: how deep it sinks at the edge of what one sees. dice: for grass, the denser it is the more of it is there
constexpr uint32_t NONE = ~0u; constexpr float NEVER = -1;
struct Lights { std::map<std::string, std::pair<Push, std::array<float, 2>>> of; };

struct Stream {
  static constexpr uint32_t ROOM = 700000, FORMS = 16384; static constexpr float CELL = 4, GRASS = 45;
  struct Shape { const uint32_t *head = nullptr; const Corner *corners; const uint32_t *triangles; uint32_t nc, nt; bool round = false, ready = false; };
  struct Plant { float radius; uint32_t form[3][4]; int rows; };
  // Something that comes and goes as a whole: a square of plants, a thing, a piece of land, or a patch of grass.
  struct Piece { int kind; float x0, z0, x1, z1, far_; uint32_t many; const float *rows; const uint32_t *more; int ring = 0, i = 0, j = 0; bool here = false; uint32_t at = 0, size = 0, form = NONE; std::string mask; int part = -1; float upTo = 0; };
  struct Change { uint32_t at = 0, size = 0; std::vector<Copy> copies; std::vector<Choice> choices; std::vector<uint32_t> forms; uint32_t top = 0; };          // top: how long the table is now. copies empty: these rows are free again. forms: numbers of forms that nobody needs any more, once this has been done
  const uint8_t *file; size_t length; std::vector<Shape> shapes; std::unordered_map<uint64_t, uint32_t> byId; std::vector<Plant> plants; std::vector<Piece> pieces; std::vector<std::array<float, 3>> way; struct At { float m, x, y, z; const float *v; }; std::vector<At> numbers; uint32_t each = 0;
  Buffer forms, trees, copies, choices, list, now; uint32_t many = 0, used = 0; std::map<uint32_t, uint32_t> free_; std::vector<uint32_t> spare; uint32_t made = 0; std::function<float(float)> grassAt = [](float) { return 1.f; }; std::map<int, float> green;          // how much grass grows at so many meters
  uint32_t tuft[3], mote; std::atomic<float> x{0}, z{0}; std::atomic<bool> over{false}, complete{false}; std::mutex m; std::deque<Change> queue; std::thread loader; std::mt19937 dice{7};
  struct Old { Buffer a, b; }; std::vector<std::pair<int, uint32_t>> toDrop; struct Mine { Buffer corners, triangles, store; Tree tree; }; std::vector<Mine> mine; std::atomic<int> late{0}; uint32_t inUse() { uint32_t n = used; for (auto &[a, k] : free_) n -= k; return n; } std::atomic<uint32_t> real{0}; std::mutex spares;

  static uint64_t idOf(const uint32_t *p) { return p[0] | (uint64_t)p[1] << 32; }
  // Reads the list of everything. The long rows of numbers stay in the file until somebody comes near.
  void read(const std::string &scene) {
    int f = ::open((scene + "/walk.bin").c_str(), O_RDONLY); struct stat s; if (f < 0 || fstat(f, &s)) { fprintf(stderr, "no walk in %s: node record.mjs makes one\n", scene.c_str()); exit(1); } length = s.st_size; file = (const uint8_t *)mmap(0, length, PROT_READ, MAP_PRIVATE, f, 0); ::close(f); if (file == MAP_FAILED) exit(1);
    auto shape = [&](uint64_t id) { auto a = byId.find(id); if (a == byId.end()) { fprintf(stderr, "walk.bin: a form is missing\n"); exit(1); } return a->second; };
    for (size_t at = 0; at + 8 <= length;) {
      const uint32_t *h = (const uint32_t *)(file + at), *u = h + 2; const float *v = (const float *)u; if (at + 8 + h[1] > length) { fprintf(stderr, "walk.bin is cut off\n"); exit(1); } at += 8 + h[1];
      if (h[0] == 1) { byId[idOf(u)] = shapes.size(); Shape q; q.head = u + 2; q.nc = u[6]; q.nt = u[7]; q.corners = (const Corner *)(u + 12); q.triangles = u + 12 + q.nc * 23; shapes.push_back(q); }
      else if (h[0] == 2) { Plant p{v[1], {}, 0}; for (int l = 0; l < 3; l++) { int n = 0; for (int k = 0; k < 4; k++) { uint64_t id = idOf(u + 2 + 8 * l + 2 * k); p.form[l][k] = id ? shape(id) : NONE; if (id) n = k + 1; } p.rows = std::max(p.rows, n); } for (uint32_t k : p.form[0]) if (k != NONE) shapes[k].round = true; if (plants.size() <= u[0]) plants.resize(u[0] + 1); plants[u[0]] = p; }
      else if (h[0] == 3) pieces.push_back({3, v[3], v[4], v[5], v[6], v[7], u[8], v + 9, u + 9});
      else if (h[0] == 4) { Piece p{4, u2i(u[1]) * v[3], u2i(u[2]) * v[3], (u2i(u[1]) + 1) * v[3], (u2i(u[2]) + 1) * v[3], u[0] ? 250.f : 62.f, 1, v + 6, u}; p.ring = u[0]; p.i = u2i(u[1]); p.j = u2i(u[2]); pieces.push_back(p); }
      else if (h[0] == 5) { uint32_t k = shape(idOf(u)); shapes[k].round = true; Piece p{5, v[2], v[3], v[2], v[3], v[4], u[5], v + 6, u + 6}; p.form = k; pieces.push_back(p); }
      else if (h[0] == 6) { numbers.push_back({v[0], v[1], v[2], v[3], v + 4}); each = h[1] / 4 - 4; }
      else if (h[0] == 7) for (uint32_t i = 0; i < u[0]; i++) way.push_back({v[1 + 3 * i], v[2 + 3 * i], v[3 + 3 * i]});
    }
    // Every fine piece of land carries 64 patches of grass.
    for (size_t i = 0, n = pieces.size(); i < n; i++) if (pieces[i].kind == 4 && !pieces[i].ring) for (int k = 0; k < 64; k++) { Piece g = pieces[i]; g.kind = 6; g.part = k; g.x0 += k % 8 * CELL; g.z0 += k / 8 * CELL; g.x1 = g.x0 + CELL; g.z1 = g.z0 + CELL; g.far_ = GRASS; pieces.push_back(g); }
    if (way.empty() || numbers.empty()) { fprintf(stderr, "walk.bin has no way\n"); exit(1); }
  }
  static int u2i(uint32_t u) { return (int)u; }
  // Where on the trail somebody stands: meters, and how far beside it.
  std::array<float, 2> along(float px, float pz) const { float best = 1e9, m = way[0][0]; for (size_t i = 0; i + 1 < way.size(); i++) { float ax = way[i][1], az = way[i][2], bx = way[i + 1][1] - ax, bz = way[i + 1][2] - az, t = std::clamp(((px - ax) * bx + (pz - az) * bz) / (bx * bx + bz * bz + 1e-9f), 0.f, 1.f), d = hypotf(px - ax - t * bx, pz - az - t * bz); if (d < best) { best = d; m = way[i][0] + t * (way[i + 1][0] - way[i][0]); } } return {m, best}; }
  std::array<float, 2> spot(float meters) const { size_t i = std::clamp<int>((meters - way[0][0]) / 2, 0, way.size() - 2); float t = std::clamp((meters - way[i][0]) / 2, 0.f, 1.f); return {way[i][1] + t * (way[i + 1][1] - way[i][1]), way[i][2] + t * (way[i + 1][2] - way[i][2])}; }
  float heightAt(float meters) const { const At *b = &numbers[0]; for (auto &n : numbers) if (fabsf(n.m - meters) < fabsf(b->m - meters)) b = &n; return b->y; }
  // The numbers of the page for this place, between the two that were written down.
  void say(float meters, float perPixel) { size_t i = 0; while (i + 2 < numbers.size() && numbers[i + 1].m < meters) i++; const At &a = numbers[i], &b = numbers[std::min(i + 1, numbers.size() - 1)]; float t = b.m > a.m ? std::clamp((meters - a.m) / (b.m - a.m), 0.f, 1.f) : 0; float *to = (float *)now.p; for (uint32_t k = 0; k < each; k++) to[k] = a.v[k] + (b.v[k] - a.v[k]) * t; to[1] = perPixel; }

  // #region table
  uint32_t take(uint32_t n) { auto best = free_.end(); for (auto i = free_.begin(); i != free_.end(); i++) if (i->second >= n && (best == free_.end() || i->second < best->second)) best = i;          // the smallest hole that is large enough
    if (best != free_.end()) { uint32_t at = best->first, rest = best->second - n; free_.erase(best); if (rest) free_[at + n] = rest; return at; } if (used + n > ROOM) return NONE; uint32_t at = used; used += n; return at; }
  void give(uint32_t at, uint32_t n) { if (!n) return; auto i = free_.emplace(at, n).first; if (auto b = std::next(i); b != free_.end() && i->first + i->second == b->first) { i->second += b->second; free_.erase(b); } if (i != free_.begin()) if (auto a = std::prev(i); a->first + a->second == i->first) { a->second += i->second; free_.erase(i); }
    if (auto e = std::prev(free_.end()); e->first + e->second == used) { used = e->first; free_.erase(e); } }          // the end of the table is not needed any more
  void hand(Change c) { c.top = used; std::lock_guard<std::mutex> l(m); queue.push_back(std::move(c)); }
  // A form on the graphics chip, with its small tree.
  uint32_t make(const std::vector<Corner> &cs, const std::vector<uint32_t> &ts, uint32_t kind, uint32_t own, uint32_t ink, uint32_t moves, float still, float lean, float mid, bool land, uint32_t at = NONE) {
    Mine g; g.corners = buffer(cs.size() * 92ull, true); g.triangles = buffer(ts.size() * 4ull, true); memcpy(g.corners.p, cs.data(), cs.size() * 92ull); memcpy(g.triangles.p, ts.data(), ts.size() * 4ull);
    VkAccelerationStructureGeometryKHR q{VK_STRUCTURE_TYPE_ACCELERATION_STRUCTURE_GEOMETRY_KHR}; q.geometryType = VK_GEOMETRY_TYPE_TRIANGLES_KHR; q.flags = VK_GEOMETRY_OPAQUE_BIT_KHR; q.geometry.triangles = {VK_STRUCTURE_TYPE_ACCELERATION_STRUCTURE_GEOMETRY_TRIANGLES_DATA_KHR, 0, VK_FORMAT_R32G32B32_SFLOAT, {g.corners.at}, 92, (uint32_t)cs.size() - 1, VK_INDEX_TYPE_UINT32, {g.triangles.at}}; g.tree = grow(q, ts.size() / 3, VK_ACCELERATION_STRUCTURE_TYPE_BOTTOM_LEVEL_KHR, nullptr, &g.store);
    if (at == NONE) { std::lock_guard<std::mutex> l(spares); if (!spare.empty()) { at = spare.back(); spare.pop_back(); } else at = made++; } if (at >= FORMS) { fprintf(stderr, "too many forms\n"); exit(1); } ((Form *)forms.p)[at] = {g.corners.at, g.triangles.at, kind, own, ink, moves, still, lean, mid, land}; ((VkDeviceAddress *)trees.p)[at] = g.tree.at; if (mine.size() < FORMS) mine.resize(FORMS); mine[at] = g; return at;
  }
  void need(uint32_t k) {
    Shape &s = shapes[k]; if (s.ready || k == NONE) return; std::vector<Corner> cs(s.corners, s.corners + s.nc); std::vector<uint32_t> ts(s.triangles, s.triangles + s.nt * 3); if (s.round && s.nt < 20000) rounded(cs, ts, 4);
    const float *f = (const float *)s.head; make(cs, ts, s.head[0], s.head[1], s.head[2], s.head[3], f[6], f[7], f[8], false, k); s.ready = true;
  }
  // #endregion

  // #region pieces
  float from(const Piece &p, float px, float pz) const { return hypotf(std::max({p.x0 - px, 0.f, px - p.x1}), std::max({p.z0 - pz, 0.f, pz - p.z1})); }
  void bring(Piece &p) {
    Change c;
    if (p.kind == 3) for (uint32_t i = 0; i < p.many; i++) {
      const float *r = p.rows + 16 * i; const Plant &q = plants[p.more[16 * i + 14]]; float size = sqrtf(r[1] * r[1] + r[5] * r[5] + r[9] * r[9]);
      for (int k = 0; k < q.rows; k++) { Choice h{r[7], r[13], r[12], q.radius * size, {q.form[0][k], q.form[1][k], q.form[2][k]}, NEVER}; Copy o{}; memcpy(o.row, r, 48); bool painted = true; for (uint32_t &f : h.form) if (f != NONE) { if (shapes[f].head[0] == 2) f = NONE; else { need(f); painted = false; } } if (painted) continue; o.form = h.form[0]; c.copies.push_back(o); c.choices.push_back(h); }
    }
    else if (p.kind == 5) { if (shapes[p.form].head[0] == 2) { p.here = true; p.size = 0; return; } need(p.form); for (uint32_t i = 0; i < p.many; i++) { Copy o{}; memcpy(o.row, p.rows + 25 * i, 100); o.form = p.form; c.copies.push_back(o); c.choices.push_back({o.row[7], 0, 1e6, 1, {p.form, p.form, p.form}, NEVER}); } }
    else if (p.kind == 4) { p.mask.clear(); p.here = true; cut(p); return; }
    else if (p.kind == 6) sow(p, c);
    p.size = c.copies.size(); p.here = true; if (!p.size) return; p.at = c.at = take(p.size); c.size = p.size; if (c.at == NONE) { fprintf(stderr, "the table is full\n"); p.size = 0; return; } hand(std::move(c));
  }
  void leave(Piece &p) { p.here = false; if (p.size) { Change c; c.at = p.at; c.size = p.size; if (p.kind == 4 && p.form != NONE) { c.forms.push_back(p.form); p.form = NONE; } give(p.at, p.size); hand(std::move(c)); } p.size = 0; }
  // Land. A coarse piece is cut away where fine ones lie, as in Ground.show() of the page: at the foot of a wall, its large triangles would stick out.
  std::map<std::array<int, 2>, bool> fine;
  void cut(Piece &p) {
    const uint32_t nc = p.more[4], nt = p.more[5]; const Corner *cs = (const Corner *)(p.rows + 25); const uint32_t *all = (const uint32_t *)(cs + nc); std::vector<uint32_t> ts; std::string mask = "f";
    if (!p.ring) ts.assign(all, all + nt * 3); else { mask = ""; auto has = [&](int u, int v) { auto f = fine.find({p.i * 4 + u, p.j * 4 + v}); return f != fine.end() && f->second; }; for (int v = -1; v < 5; v++) for (int u = -1; u < 5; u++) mask += has(u, v) ? '1' : '0'; if (mask == p.mask) return;
      int n = lround(sqrt(nt / 2.)), k = (n - 2) / 4; auto part = [&](int a) { return (int)floorf((float)a / k); }; for (int v = 0; v < n; v++) for (int u = 0; u < n; u++) { int u0 = part(u - 2), u1 = part(u), v0 = part(v - 2), v1 = part(v); auto in = [&](int a, int b) { return mask[(b + 1) * 6 + a + 1] == '1'; }; if (in(u0, v0) && in(u1, v0) && in(u0, v1) && in(u1, v1)) continue; const uint32_t *q = all + 6 * (v * n + u); ts.insert(ts.end(), q, q + 6); } }
    p.mask = mask; Change c; if (p.size) { if (p.form != NONE) c.forms.push_back(p.form); c.at = p.at; c.size = 1; } else { p.at = c.at = take(1); p.size = c.size = 1; if (c.at == NONE) exit(1); } p.form = NONE;
    if (ts.empty()) { hand(std::move(c)); return; } p.form = make({cs, cs + nc}, ts, 0, 0, 1, 0, 0, 0, 0, true); Copy o{}; memcpy(o.row, p.rows, 100); o.form = p.form; c.copies.push_back(o); c.choices.push_back({o.row[7], 0, 1e6, 1, {p.form, p.form, p.form}, NEVER}); hand(std::move(c));
  }
  // Grass on the flat ground beside the trail, as in load(). Every blade has a dice, and windPass() lets those with a low one stand farther away. So nothing jumps.
  static float dense(float d) { return std::clamp(expf(-(d - 7) / 8), .15f, 1.f) * (1 - std::clamp((d - 36) / 9, 0.f, 1.f)); }
  static float step(float d) { float n = dense(std::max(0.f, d)); return n > .55f ? 1 : n > .3f ? .55f : n > .16f ? .3f : .16f; }          // how much of its grass a patch needs at this distance. In steps, so that it is not sown again all the time
  void sow(Piece &p, Change &c) {
    const uint32_t nc = p.more[4], nt = p.more[5]; const Corner *cs = (const Corner *)(p.rows + 25); const uint32_t *ts = (const uint32_t *)(cs + nc); std::mt19937 own(p.i * 7919 + p.j * 104729 + p.part * 131 + 7); auto R = [&] { return own() / 4294967296.f; }; p.upTo = step(from(p, x, z) - 2.5f);
    int near_ = along((p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2)[0] / 4; if (!green.count(near_)) green[near_] = grassAt(near_ * 4 + 2); const float grass = green[near_]; if (grass <= 0) return;
    for (uint32_t q = 0; q < nt * 3; q += 3) {
      const float *A = cs[ts[q]].v, *B = cs[ts[q + 1]].v, *C = cs[ts[q + 2]].v; float mx = (A[0] + B[0] + C[0]) / 3, mz = (A[2] + B[2] + C[2]) / 3; if (mx < p.x0 || mx >= p.x1 || mz < p.z0 || mz >= p.z1) continue; float e[3], f[3]; for (int k = 0; k < 3; k++) { e[k] = B[k] - A[k]; f[k] = C[k] - A[k]; }
      float nx = e[1] * f[2] - e[2] * f[1], ny = e[2] * f[0] - e[0] * f[2], nz = e[0] * f[1] - e[1] * f[0], l = sqrtf(nx * nx + ny * ny + nz * nz); if (l < 1e-9f || fabsf(ny) / l < .72f) continue; float n = l / 2 * 260 * grass; int k = (int)n + (R() < n - (int)n);
      while (k-- > 0) {
        float r_[9]; for (float &a : r_) a = R(); if (r_[8] > p.upTo) continue; float u = r_[0], w = r_[1]; if (u + w > 1) { u = 1 - u; w = 1 - w; } float g[23]; for (int i = 0; i < 23; i++) g[i] = A[i] + (B[i] - A[i]) * u + (C[i] - A[i]) * w; if (g[1] < .05f) continue; if (g[6] > 50 && g[6] < 600) { float beside = fabsf(g[6] - 100) + g[7] - .12f; if (beside < r_[2] * .5f) continue; }
        float patch = .5f + .5f * sinf(g[0] * .9f + 2 * sinf(g[2] * .37f)) * sinf(g[2] * 1.1f + 2 * sinf(g[0] * .41f)); if (r_[3] > .25f + patch) continue; float s = .55f + .75f * r_[4] * (.5f + patch), a = 6.2832f * r_[5], ca = cosf(a) * s, sa = sinf(a) * s, tone = .65f + .6f * r_[6]; Copy o{{ca, 0, sa, g[0], 0, s, 0, g[1] - .006f, -sa, 0, ca, g[2], .033f, 1, 0, 3.25f}, 0};
        for (int h = 0; h < 3; h++) { o.row[16 + h] = (h == 2 ? 1.1f : 1) * tone * (.35f * g[14 + h] + .1f * g[17 + h]); o.row[19 + h] = g[17 + h] * .6f; o.row[22 + h] = tone * (g[14 + h] * 1.15f + (h == 0 ? .01f : .03f)); } uint32_t t = o.form = tuft[(int)(r_[7] * 2.999f)]; c.copies.push_back(o); c.choices.push_back({o.row[7], s, GRASS, 0, {t, t, t}, r_[8]});
      }
    }
  }
  // #endregion

  void run() {
    VkCommandPool hands = ownHands(); auto reach = [](const Piece &p) { return p.kind == 3 ? p.far_ + 8 : p.far_; };
    while (!over) {
      float px = x, pz = z; bool land = false; std::vector<std::pair<float, uint32_t>> want; int near_ = 0;
      for (uint32_t i = 0; i < pieces.size(); i++) { Piece &p = pieces[i]; float d = from(p, px, pz); if (p.here) { if (d > reach(p) + (p.kind == 6 ? 3 : 24)) { if (p.kind == 4 && !p.ring) { fine[{p.i, p.j}] = false; land = true; } leave(p); } else if (p.kind == 6 && (step(d - 1) > p.upTo || step(d - 6) < p.upTo)) want.push_back({.2f + d / 100, i}); } else if (d < reach(p)) { want.push_back({p.kind == 4 ? d / 1000 : d / p.far_, i}); if (d < p.far_ - (p.kind == 3 && p.far_ > 40 ? .0f : 4)) near_++; } }
      real = inUse(); std::sort(want.begin(), want.end()); if (complete && near_) late++;          // late: something is missing that one could see already
      auto begun = std::chrono::steady_clock::now(); size_t done = 0; for (auto &[d, i] : want) { Piece &p = pieces[i]; if (p.here) { Change old; old.at = p.at; old.size = p.size; uint32_t at = p.at, size = p.size; bring(p); if (size) { give(at, size); hand(std::move(old)); } } else bring(p); if (p.kind == 4 && !p.ring) { fine[{p.i, p.j}] = true; land = true; } done++; if (over || (complete && since(begun) > .05)) break; }
      if (land) for (Piece &p : pieces) if (p.kind == 4 && p.ring && p.here) cut(p);
      if (done == want.size()) { complete = true; std::this_thread::sleep_for(std::chrono::milliseconds(20)); }
    }
    vkQueueWaitIdle(Q); vkDestroyCommandPool(D, hands, 0);
  }
  // #region painter
  World open(const std::string &scene, float meters, float grass_, float motes) {
    vkDestroyAccelerationStructureKHR_ = (PFN_vkDestroyAccelerationStructureKHR)vkGetDeviceProcAddr(D, "vkDestroyAccelerationStructureKHR"); read(scene); (void)grass_; made = shapes.size(); mine.resize(FORMS); forms = buffer(FORMS * sizeof(Form), true); trees = buffer(FORMS * 8, true); copies = buffer(ROOM * sizeof(Copy), true); choices = buffer(16 + ROOM * sizeof(Choice), true); list = buffer(ROOM * 64ull, false); now = buffer(each * 4 + 16, true); *(VkDeviceAddress *)choices.p = trees.at; auto [sx, sz] = spot(meters); auto [ex, ez] = spot(meters + 14); x = sx; z = sz;
    auto R = [&] { return dice() / 4294967296.f; };
    for (uint32_t &t : tuft) { std::vector<Corner> cs; std::vector<uint32_t> ts; for (int b = 0; b < 11; b++) {          // three tufts of grass, 4 to 13 centimeters high
      float a = 6.2832f * R(), bx = (R() - .5f) * .09f, bz = (R() - .5f) * .09f, h = .045f + .085f * R(), wide = .0022f + .0016f * R(), lean = .25f + .7f * R(), cx = cosf(a), cz = sinf(a); uint32_t base = cs.size(); for (int k = 0; k <= 4; k++) for (int s = -1; s < 2; s += 2) { float q = k / 4.f, o = lean * h * q * q, w = wide * (1 - q * q) * s; Corner c{}; float v[] = {bx + cx * o - cz * w, h * q * (1 - .35f * lean * q), bz + cz * o + cx * w, -cx * .6f, .8f, -cz * .6f, q, s > 0 ? 1.f : 0.f}; memcpy(c.v, v, sizeof v); cs.push_back(c); } for (uint32_t k = 0; k < 8; k++) ts.insert(ts.end(), {base + k, base + k + 1, base + k + 2}); } t = make(cs, ts, 0, 0, 0, 4, 0, .17f, 0, false); }
    { std::vector<Corner> cs; std::vector<uint32_t> ts{0, 2, 4, 2, 1, 4, 1, 3, 4, 3, 0, 4, 2, 0, 5, 1, 2, 5, 3, 1, 5, 0, 3, 5}; float o[6][3] = {{1, 0, 0}, {-1, 0, 0}, {0, 0, 1}, {0, 0, -1}, {0, 1, 0}, {0, -1, 0}}; for (auto &p : o) { Corner c{}; memcpy(c.v, p, 12); memcpy(c.v + 3, p, 12); cs.push_back(c); } mote = make(cs, ts, 0, 0, 0, 2, 0, 0, 0, false);          // spores. They go along with the walker: far_ below 0 says so
      Change c; const float hue[3][3] = {{.40f, 1, .75f}, {1, .34f, .75f}, {1, .75f, .30f}}; for (int i = 0; i < 900 * motes; i++) { float s = .002f + .0035f * R() * R(); const float *h = hue[dice() % 7 < 4 ? 0 : dice() % 2 + 1]; Copy q{{s, 0, 0, sx + 50 * R(), 0, s, 0, 0, 0, 0, s, sz + 50 * R(), .5f, 1, 1, .25f, h[0], h[1], h[2], h[0], h[1], h[2], h[0], h[1], h[2]}, mote}; c.copies.push_back(q); c.choices.push_back({.02f + 3.6f * R() * R(), 0, -1, 0, {mote, mote, mote}, NEVER}); } c.size = c.copies.size(); c.at = take(c.size); if (c.size) hand(std::move(c)); }
    for (Piece &p : pieces) if (p.kind == 4 && !p.ring && from(p, sx, sz) < p.far_) fine[{p.i, p.j}] = false;
    World w{}; w.wind = 1; w.forms = forms.at; w.copies = copies.at; w.list = list.at; w.numbers = now.at; w.eye[0] = sx; w.eye[1] = heightAt(meters); w.eye[2] = sz; float a = atan2f(sx - ex, sz - ez); w.turn[1] = sinf(a / 2); w.turn[3] = cosf(a / 2); w.wide = 1; w.W = 1920; w.H = 1200;
    // The large tree has room for the whole table from the beginning.
    VkAccelerationStructureGeometryKHR g{VK_STRUCTURE_TYPE_ACCELERATION_STRUCTURE_GEOMETRY_KHR}; g.geometryType = VK_GEOMETRY_TYPE_INSTANCES_KHR; g.flags = VK_GEOMETRY_OPAQUE_BIT_KHR; g.geometry.instances = {VK_STRUCTURE_TYPE_ACCELERATION_STRUCTURE_GEOMETRY_INSTANCES_DATA_KHR, 0, 0, {list.at}}; w.all = g; begin(); vkCmdFillBuffer(C, list.b, 0, VK_WHOLE_SIZE, 0); barrier(); end(); for (uint32_t i = 0; i < ROOM; i++) ((Choice *)((char *)choices.p + 16))[i].form[0] = NONE; w.top = grow(g, ROOM, VK_ACCELERATION_STRUCTURE_TYPE_TOP_LEVEL_KHR, &w.space); w.many = 1;
    auto begun = std::chrono::steady_clock::now(); loader = std::thread([this] { run(); }); while (!complete) std::this_thread::sleep_for(std::chrono::milliseconds(5)); apply(w, ~0u); fprintf(stderr, "%zu forms in the file, %u rows at the start, ready after %.1f s\n", shapes.size(), many, since(begun)); return w;
  }
  // Between two pictures: takes over what the loader has finished, but not more than so many rows at once.
  std::vector<uint32_t> last; int waiting = 0;
  void apply(World &w, uint32_t most) {
    for (uint32_t k : last) { Mine &g = mine[k]; vkDestroyAccelerationStructureKHR_(D, g.tree.h, 0); ::drop(g.store); ::drop(g.corners); ::drop(g.triangles); g = {}; std::lock_guard<std::mutex> l(spares); spare.push_back(k); } last.clear(); Choice *h = (Choice *)((char *)choices.p + 16); Copy *t = (Copy *)copies.p; uint32_t n = 0;
    while (n < most) { Change c; { std::lock_guard<std::mutex> l(m); waiting = queue.size(); if (queue.empty()) break; c = std::move(queue.front()); queue.pop_front(); }
      if (c.copies.empty()) for (uint32_t i = 0; i < c.size; i++) h[c.at + i].form[0] = h[c.at + i].form[1] = h[c.at + i].form[2] = NONE; else { memcpy(t + c.at, c.copies.data(), c.size * sizeof(Copy)); memcpy(h + c.at, c.choices.data(), c.size * sizeof(Choice)); } many = std::max(c.top, c.copies.empty() ? 0 : c.at + c.size); last.insert(last.end(), c.forms.begin(), c.forms.end()); n += c.size; }
    w.many = std::max(many, 1u);
  }
  void close() { over = true; if (loader.joinable()) loader.join(); }
  PFN_vkDestroyAccelerationStructureKHR vkDestroyAccelerationStructureKHR_ = nullptr;
  // #endregion
};
