// The text that the graphics card gets, run by a processor, word for word: main() is called for some pixels, and what it writes into its two pictures is kept.
// It is slow, but it counts what every path costs: how often it reads from the lists, how many boxes and triangles it asks, how often it looks at a surface.
// These numbers are the same on every card. Two programs that write the same bits here do the same thing. test/counts.mjs writes card.inc and values.inc, compiles this and starts it.
#include <atomic>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <thread>
#include <unordered_map>
#include <vector>
#include <algorithm>
namespace card {
#include "glsl.h"
struct sampler2D { const float *data = nullptr; int wide = 4096, which = 7; };
struct usampler2D { const uint *data = nullptr; int wide = 4096, which = 7; };
static thread_local long reads[8], called[8];                  // reads: boxes, copies, triangles, corners, lamps. called: rays, looks at a surface, boxes that were asked, triangles that were asked
HERE vec4 texelFetch(const sampler2D &m, ivec2 p, int) { reads[m.which]++; const float *q = m.data + 4 * (size_t(p.y) * m.wide + p.x); return vec4(q[0], q[1], q[2], q[3]); }
HERE uvec4 texelFetch(const usampler2D &m, ivec2 p, int) { reads[m.which]++; const uint *q = m.data + 4 * (size_t(p.y) * m.wide + p.x); return uvec4(q[0], q[1], q[2], q[3]); }
#define uniform static
static thread_local vec4 gl_FragCoord;
#include "card.inc"
#undef uniform
int run(int argc, char **argv) {
  FILE *f = fopen(argv[1], "rb"); int n, sizes[8]; if (fread(&n, 4, 1, f) != 1) return 1; std::vector<char> text(n + 1, 0); if (fread(text.data(), 1, n, f) != size_t(n)) return 1; if (fread(sizes, 4, 8, f) != 8) return 1;
  std::vector<float> lists[7]; for (int i = 0; i < 7; i++) { lists[i].resize(size_t(sizes[i]) + 4 * 4096); if (sizes[i] && fread(lists[i].data(), 4, sizes[i], f) != size_t(sizes[i])) return 1; } fclose(f);
  std::unordered_map<std::string, std::vector<float>> given; { char *line = strtok(text.data(), "\n"); while (line) { char name[64]; int used = 0; if (sscanf(line, "%63s%n", name, &used) == 1) { std::vector<float> v; char *p = line + used, *end; for (;;) { float q = strtof(p, &end); if (end == p) break; v.push_back(q); p = end; } given[name] = v; } line = strtok(nullptr, "\n"); } }
  auto num = [&](const char *k, float usual = 0) { auto i = given.find(k); return i == given.end() || i->second.empty() ? usual : i->second[0]; };
#include "values.inc"
  int W = int(given["size"][0]), H = int(given["size"][1]), step = std::max(1, int(num("step", 1))), paths = int(num("paths", 1)); std::vector<float> zero(4 * size_t(W) * H, 0.f);
#include "maps.inc"
  std::vector<ivec2> pixels; for (int y = step / 2; y < H; y += step) for (int x = step / 2; x < W; x += step) pixels.push_back(ivec2(x, y));
  std::vector<float> out(8 * pixels.size() * paths); std::atomic<long> all[16]; for (auto &a : all) a = 0;
  for (int p = 0; p < paths; p++) { number = p; std::atomic<size_t> next{0};
    auto work = [&] { for (auto &r : reads) r = 0; for (auto &r : called) r = 0; for (;;) { size_t i = next++; if (i >= pixels.size()) break; gl_FragCoord = vec4(pixels[i].x + .5f, pixels[i].y + .5f, 0.f, 1.f); card::main(); float *o = &out[8 * (p * pixels.size() + i)]; memcpy(o, &a, 16); memcpy(o + 4, &b, 16); } for (int k = 0; k < 8; k++) { all[k] += reads[k]; all[8 + k] += called[k]; } };
    std::thread other(work); work(); other.join(); }
  f = fopen(argv[2], "wb"); fwrite(out.data(), 4, out.size(), f); fclose(f); long done = long(pixels.size()) * paths;
  printf("{\"paths\":%ld", done); const char *names[] = {"boxes", "copies", "tris", "corners", "lamps", "", "", "", "rays", "looks", "asked", "met"}; for (int k = 0; k < 12; k++) if (*names[k]) printf(",\"%s\":%.3f", names[k], double(all[k]) / done); printf("}\n"); return 0;
}
}
int main(int argc, char **argv) { return card::run(argc, argv); }
