// Walks through one exported scene. It reads what the visitor does from stdin, and writes finished pictures to stdout. show.mjs starts it and carries both to and from the browser.
//   ./live scenes/flower [name=value …]     names: mist glow moon sky exposure W H scale turns grass motes eyes diagonal
// Every picture: one path for each pixel at half the size, DLSS Ray Reconstruction, the pen, glare, and then JPEG.
#include "walk.hpp"
#include <jpeglib.h>
#include <atomic>
#include <mutex>
#include <thread>
#include <unistd.h>

struct Visitor { std::mutex m; float yaw = 0, pitch = 0, ahead = 0, side = 0, fast = 0; int style = 1; bool home = false, over = false; } visitor;

void listen() {
  char line[200]; while (fgets(line, sizeof line, stdin)) { float a, b, c; std::lock_guard<std::mutex> l(visitor.m);
    if (sscanf(line, "look %f %f", &a, &b) == 2 && std::isfinite(a) && std::isfinite(b)) { visitor.yaw += std::clamp(a, -1.f, 1.f); visitor.pitch += std::clamp(b, -1.f, 1.f); }
    else if (sscanf(line, "go %f %f %f", &a, &b, &c) == 3 && std::isfinite(a) && std::isfinite(b) && std::isfinite(c)) { visitor.ahead = std::clamp(a, -1.f, 1.f); visitor.side = std::clamp(b, -1.f, 1.f); visitor.fast = c > 0; }
    else if (sscanf(line, "style %f", &a) == 1) visitor.style = a > 0; else if (!strncmp(line, "home", 4)) visitor.home = true; }
  visitor.over = true;
}

// One picture is cut into strips, and every strip becomes a JPEG of its own, so that several cores can work on it.
std::vector<unsigned char> squeeze(const uint32_t *px, int W, int H, int quality) {
  jpeg_compress_struct c; jpeg_error_mgr e; c.err = jpeg_std_error(&e); jpeg_create_compress(&c); unsigned char *out = nullptr; unsigned long size = 0; jpeg_mem_dest(&c, &out, &size);
  c.image_width = W; c.image_height = H; c.input_components = 4; c.in_color_space = JCS_EXT_RGBX; jpeg_set_defaults(&c); jpeg_set_quality(&c, quality, TRUE); c.dct_method = JDCT_FASTEST; for (int i = 0; i < 3; i++) c.comp_info[i].h_samp_factor = c.comp_info[i].v_samp_factor = 1;
  jpeg_start_compress(&c, TRUE); while (c.next_scanline < c.image_height) { JSAMPROW row = (JSAMPROW)(px + c.next_scanline * (size_t)W); jpeg_write_scanlines(&c, &row, 1); } jpeg_finish_compress(&c); jpeg_destroy_compress(&c);
  std::vector<unsigned char> r(out, out + size); free(out); return r;
}
void put(const void *p, size_t n) { const char *c = (const char *)p; while (n) { ssize_t k = write(1, c, n); if (k <= 0) { visitor.over = true; return; } c += k; n -= k; } }

int main(int n, char **v) {
  if (n < 2) { fprintf(stderr, "./live scenes/flower [name=value …]\n"); return 2; }
  std::string scene = v[1]; Push push{}; push.mist = .008f; push.glow = 3; push.moon = 3; push.sky = 2.1f; push.light = 1; push.exposure = 1.4f; push.level = 0; push.wind = 1; uint32_t W = 1920, H = 1200, turns = 5; float scale = .5f, grass = 1, motes = 1; int quality = 82, shots = 0, eyes = 1; float diagonal = 0; bool anew = false; auto born = std::chrono::steady_clock::now(); float sign = -1, walk = 0, spin = 0; std::string shot;
  for (int i = 2; i < n; i++) { std::string a = v[i]; size_t e = a.find('='); if (e == a.npos) return 2; std::string k = a.substr(0, e); float x = atof(a.c_str() + e + 1);
    if (k == "mist") push.mist = x; else if (k == "glow") push.glow = x; else if (k == "moon") push.moon = x; else if (k == "sky") push.sky = x; else if (k == "exposure") push.exposure = x; else if (k == "wind") push.wind = x; else if (k == "anew") anew = x; else if (k == "W") W = x; else if (k == "H") H = x; else if (k == "scale") scale = x; else if (k == "turns") turns = x; else if (k == "grass") grass = x; else if (k == "motes") motes = x; else if (k == "quality") quality = x; else if (k == "shots") shots = x; else if (k == "eyes") eyes = x == 2 ? 2 : 1; else if (k == "diagonal") diagonal = x; else if (k == "sign") sign = x; else if (k == "walk") walk = x; else if (k == "spin") spin = x; else if (k == "style") visitor.style = x; else if (k == "shot") shot = a.substr(e + 1); else { fprintf(stderr, "what is %s?\n", k.c_str()); return 2; } }
  Renderer draw; draw.open(v[0], scene, eyes, W, H, scale, grass, motes); World &world = draw.world; const float floor = world.eye[1] - 1.6f;
  if (diagonal > 0) world.wide = 2 * atanf(tanf(diagonal * M_PI / 360) * W / hypotf(W, H));          // of one eye, in degrees from corner to corner: 52 in the glasses
  W *= eyes; Buffer pixels[2] = {buffer(W * H * 4ull, true, true), buffer(W * H * 4ull, true, true)};

  // Where the visitor stands, and which way they look.
  float *q = world.turn, yaw0 = atan2f(2 * (q[3] * q[1] + q[0] * q[2]), 1 - 2 * (q[0] * q[0] + q[1] * q[1])), pitch0 = asinf(std::clamp(2 * (q[3] * q[0] - q[1] * q[2]), -1.f, 1.f)), yaw = yaw0, pitch = pitch0, at[3] = {world.eye[0], world.eye[1], world.eye[2]}, speed[2] = {};
  auto turnOf = [](float yaw, float pitch, float *q) { float a = sinf(yaw / 2), b = cosf(yaw / 2), c = sinf(pitch / 2), d = cosf(pitch / 2); q[0] = b * c; q[1] = a * d; q[2] = -a * c; q[3] = b * d; };
  std::thread ears; if (!shots) { ears = std::thread(listen); ears.detach(); }
  const int STRIPS = 8; std::thread writer; std::vector<std::vector<unsigned char>> strips(STRIPS); auto last = std::chrono::steady_clock::now(); float rate = 0;
  for (uint32_t f = 0; !visitor.over && (!shots || f < (uint32_t)shots); f++) {
    auto now = std::chrono::steady_clock::now(); float dt = std::min(.1f, std::chrono::duration<float>(now - last).count()); last = now; rate += (1 / std::max(dt, .001f) - rate) * .06f; float go, side; int style; bool home;
    { std::lock_guard<std::mutex> l(visitor.m); yaw += visitor.yaw; pitch = std::clamp(pitch + visitor.pitch, -1.4f, 1.4f); visitor.yaw = visitor.pitch = 0; float fast = visitor.fast ? 3.6f : 1.5f; go = visitor.ahead * fast; side = visitor.side * fast; style = visitor.style; home = visitor.home; visitor.home = false; }
    if (shots) { dt = 1 / 60.f; go = walk; yaw += spin * dt; }          // a walk that is the same every time
    if (home) { yaw = yaw0; pitch = pitch0; memcpy(at, world.eye, 12); *(float *)draw.ground.p = floor; }
    float ease = 1 - expf(-dt * 9); speed[0] += (go - speed[0]) * ease; speed[1] += (side - speed[1]) * ease; at[0] += dt * (-sinf(yaw) * speed[0] + cosf(yaw) * speed[1]); at[2] += dt * (-cosf(yaw) * speed[0] - sinf(yaw) * speed[1]);
    float ox = at[0] - world.eye[0], oz = at[2] - world.eye[2], far_ = hypotf(ox, oz); if (far_ > 32) { at[0] = world.eye[0] + ox * 32 / far_; at[2] = world.eye[2] + oz * 32 / far_; }          // farther away, the plants of this export are too simple
    at[1] += (std::max(*(float *)draw.ground.p, .0f) + (world.eye[1] - floor) - at[1]) * (1 - expf(-dt * 6));
    Head head; memcpy(head.at, at, 12); turnOf(yaw, pitch, head.turn); if (home) draw.fresh = true; push.style = style; push.now = world.time + (shots ? f / 60.f : (float)since(born)); draw.anew = anew; Buffer &page = pixels[f & 1]; draw.draw(head, push, f, turns, dt, page.at, sign); const float *took = draw.took;
    if (shots) { if (f + 1 == (uint32_t)shots) { FILE *o = fopen(shot.c_str(), "wb"); if (!o) return 1; fprintf(o, "P6 %u %u 255\n", W, H); for (size_t i = 0; i < W * (size_t)H; i++) fwrite((char *)page.p + i * 4, 1, 3, o); fclose(o); fprintf(stderr, "wind %.1f ms, light %.1f ms, DLSS %.1f ms, pen and glare %.1f ms\n", draw.blew, took[0], took[1], took[2]); } continue; }

    // While the chip draws the next picture, the processor packs this one.
    if (writer.joinable()) writer.join();
    writer = std::thread([&, px = (const uint32_t *)page.p, t0 = took[0], t1 = took[1], t2 = took[2], r = rate] {
      std::vector<std::thread> hands; for (int i = 0; i < STRIPS; i++) hands.emplace_back([&, i] { int a = H * i / STRIPS, b = H * (i + 1) / STRIPS; strips[i] = squeeze(px + a * (size_t)W, W, b - a, quality); }); for (auto &x : hands) x.join();
      uint32_t head[4 + STRIPS] = {W, H, (uint32_t)STRIPS, 0}; float ms[4] = {t0, t1, t2, r}; uint32_t all = sizeof head + sizeof ms; for (int i = 0; i < STRIPS; i++) all += head[4 + i] = strips[i].size(); put(&all, 4); put(head, sizeof head); put(ms, sizeof ms); for (auto &s : strips) put(s.data(), s.size());
    });
  }
  if (writer.joinable()) writer.join(); draw.close();
}
