// The darkroom: turns raw light into a picture. ./develop in.light out.ppm [exposure=1] [bloom=.06] [punch=1.1]
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <thread>
#include <vector>
typedef std::vector<float> V;
int W, H;
template <class T> void rows(int n, T f) { int k = std::max(1u, std::thread::hardware_concurrency()); std::vector<std::thread> t; for (int i = 0; i < k; i++) t.emplace_back([=] { for (int y = i; y < n; y += k) f(y); }); for (auto &x : t) x.join(); }
V blurred(const V &a, int w, int h, float s) {
  int r = ceil(s * 2.6); V k(r + 1), b(a.size()), c(a.size()); float sum = 0; for (int i = 0; i <= r; i++) sum += (k[i] = exp(-i * i / (2 * s * s))) * (i ? 2 : 1); for (float &x : k) x /= sum;
  rows(h, [&](int y) { for (int x = 0; x < w; x++) for (int q = 0; q < 3; q++) { float v = 0; for (int i = -r; i <= r; i++) v += k[abs(i)] * a[(y * w + std::clamp(x + i, 0, w - 1)) * 3 + q]; b[(y * w + x) * 3 + q] = v; } });
  rows(h, [&](int y) { for (int x = 0; x < w; x++) for (int q = 0; q < 3; q++) { float v = 0; for (int i = -r; i <= r; i++) v += k[abs(i)] * b[(std::clamp(y + i, 0, h - 1) * w + x) * 3 + q]; c[(y * w + x) * 3 + q] = v; } });
  return c;
}
int main(int n, char **v) {
  float exposure = 1, bloom = .06, punch = 1.1; for (int i = 3; i < n; i++) { sscanf(v[i], "exposure=%f", &exposure); sscanf(v[i], "bloom=%f", &bloom); sscanf(v[i], "punch=%f", &punch); }
  FILE *f = fopen(v[1], "rb"); if (!f || fread(&W, 4, 1, f) != 1 || fread(&H, 4, 1, f) != 1) return 1; V a(W * (size_t)H * 3); if (fread(a.data(), 4, a.size(), f) != a.size()) return 1; fclose(f);
  // A pixel that is far brighter than all of its neighbours was hit by one lucky path. It takes the brightest of them.
  V c = a; auto lum = [](const float *p) { return .2126f * p[0] + .7152f * p[1] + .0722f * p[2]; };
  rows(H, [&](int y) { for (int x = 0; x < W; x++) { float most = 0; for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) if ((i || j) && x + i >= 0 && y + j >= 0 && x + i < W && y + j < H) most = std::max(most, lum(&a[((y + j) * W + x + i) * 3])); float me = lum(&a[(y * W + x) * 3]); if (me > 1.6f * most + .02f) for (int q = 0; q < 3; q++) c[(y * W + x) * 3 + q] *= most / me; } });
  for (float &x : c) x *= exposure;
  // Glare: a small part of all light spreads out, near and far, as it does in an eye.
  int w = W / 4, h = H / 4; V s(w * h * 3); rows(h, [&](int y) { for (int x = 0; x < w; x++) for (int q = 0; q < 3; q++) { float m = 0; for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) m += std::min(12.f, c[((y * 4 + j) * W + x * 4 + i) * 3 + q]); s[(y * w + x) * 3 + q] = m / 16; } });
  V g1 = blurred(s, w, h, W / 700.f), g2 = blurred(s, w, h, W / 180.f), g3 = blurred(s, w, h, W / 50.f);
  auto at = [&](const V &g, float x, float y, int q) { x = std::clamp((x + .5f) / 4 - .5f, 0.f, w - 1.001f); y = std::clamp((y + .5f) / 4 - .5f, 0.f, h - 1.001f); int i = x, j = y; float u = x - i, t = y - j; return (g[(j * w + i) * 3 + q] * (1 - u) + g[(j * w + i + 1) * 3 + q] * u) * (1 - t) + (g[((j + 1) * w + i) * 3 + q] * (1 - u) + g[((j + 1) * w + i + 1) * 3 + q] * u) * t; };
  std::vector<unsigned char> out(W * (size_t)H * 3);
  rows(H, [&](int y) { for (int x = 0; x < W; x++) {
    float p[3], *o = &c[(y * W + x) * 3]; for (int q = 0; q < 3; q++) p[q] = std::max(0.f, o[q] * (1 - bloom) + bloom * (.45f * at(g1, x, y, q) + .33f * at(g2, x, y, q) + .22f * at(g3, x, y, q)));
    // Very bright colours keep their hue for long and only then turn to white.
    float L = std::max(1e-6f, .2126f * p[0] + .7152f * p[1] + .0722f * p[2]), peak = std::max(p[0], std::max(p[1], p[2])), T = 1 - exp(-peak * 1.05f), k = T / std::max(peak, 1e-6f), white = pow(std::clamp((peak - 2.2f) / 12.f, 0.f, 1.f), .8f) * .7f;
    for (int q = 0; q < 3; q++) { float z = p[q] * k; z = z + (T - z) * white; float gray = L * k; z = std::max(0.f, gray + (z - gray) * punch); z = z <= .0031308f ? 12.92f * z : 1.055f * pow(std::min(1.f, z), 1 / 2.4f) - .055f; float dither = ((x * 73856093u ^ y * 19349663u ^ q * 83492791u) % 1024) / 1024.f; out[(y * (size_t)W + x) * 3 + q] = (unsigned char)std::clamp(z * 255 + dither, 0.f, 255.f); }
  } });
  f = fopen(v[2], "wb"); fprintf(f, "P6 %d %d 255\n", W, H); fwrite(out.data(), 1, out.size(), f); fclose(f);
}
