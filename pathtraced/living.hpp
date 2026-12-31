// The other side of living.mjs: starts it, tells it where the visitor is, and hears what has moved. If it is not there, or ends, everything stays where it was, and the walk goes on.
#pragma once
#include <array>
#include <atomic>
#include <chrono>
#include <csignal>
#include <cstring>
#include <deque>
#include <fcntl.h>
#include <mutex>
#include <spawn.h>
#include <string>
#include <sys/wait.h>
#include <thread>
#include <unistd.h>
#include <vector>
extern char **environ;

struct Living {
  struct Moved { uint32_t what, row; float m[13]; }; struct Where { uint32_t place; float x, z; uint32_t hidden; };          // m: 12 numbers for where it is, and how much it glows
  struct Batch { double t = 0; std::vector<Moved> rows; std::vector<std::array<float, 3>> bodies; std::vector<Where> places; };
  int in = -1, out = -1; pid_t child = 0; std::thread ear; std::mutex m; std::deque<Batch> coming; double offset = 1e18; std::atomic<int> steps{0}, copies{0}; std::atomic<bool> alive{false};
  static double now() { return std::chrono::duration<double>(std::chrono::steady_clock::now().time_since_epoch()).count(); }
  void start(const std::string &script, float meters) {
    int a[2], b[2]; if (pipe2(a, O_CLOEXEC) || pipe2(b, O_CLOEXEC)) return; signal(SIGPIPE, SIG_IGN); posix_spawn_file_actions_t f; posix_spawn_file_actions_init(&f); posix_spawn_file_actions_adddup2(&f, a[0], 0); posix_spawn_file_actions_adddup2(&f, b[1], 1); std::string at = std::to_string(meters); char *v[] = {(char *)"node", (char *)script.c_str(), (char *)at.c_str(), 0};
    int bad = posix_spawnp(&child, "node", &f, 0, v, environ); posix_spawn_file_actions_destroy(&f); ::close(a[0]); ::close(b[1]); if (bad) { fprintf(stderr, "no node, so nothing lives here\n"); ::close(a[1]); ::close(b[0]); child = 0; return; } in = a[1]; out = b[0]; fcntl(in, F_SETFL, O_NONBLOCK); ear = std::thread([this] { hear(); });
  }
  bool all(void *to, size_t n) { char *p = (char *)to; while (n) { ssize_t k = read(out, p, n); if (k < 0 && errno == EINTR) continue; if (k <= 0) return false; p += k; n -= k; } return true; }
  void hear() {
    std::vector<uint32_t> w; uint32_t h[2]; while (all(h, 8)) {
      if (h[0] != 11 || h[1] < 16 || h[1] > 1u << 26 || h[1] % 4) { fprintf(stderr, "living: a message that nobody understands\n"); break; } w.resize(h[1] / 4); if (!all(w.data(), h[1])) break; const float *f = (const float *)w.data(); Batch b; b.t = f[0]; if (w.size() != 4 + 15ull * w[1] + 3ull * w[2] + 4ull * w[3]) { fprintf(stderr, "living: a message with a wrong length\n"); break; }
      size_t i = 4; b.rows.resize(w[1]); memcpy(b.rows.data(), &w[i], 60ull * w[1]); i += 15ull * w[1]; for (uint32_t k = 0; k < w[2]; k++, i += 3) b.bodies.push_back({f[i], f[i + 1], f[i + 2]}); for (uint32_t k = 0; k < w[3]; k++, i += 4) b.places.push_back({w[i], f[i + 1], f[i + 2], w[i + 3]});
      steps++; copies = b.rows.size(); alive = true; std::lock_guard<std::mutex> l(m); offset = std::min(offset + .0003, now() - b.t); coming.push_back(std::move(b));
    }
    alive = false;
  }
  void tell(const float *at, float yaw, const float *ahead) { if (in < 0) return; char s[200]; int n = snprintf(s, sizeof s, "%.3f %.3f %.3f %.4f %.3f %.3f %.3f\n", at[0], at[1], at[2], yaw, ahead[0], ahead[1], ahead[2]); if (write(in, s, n) < 0 && errno == EPIPE) { ::close(in); in = -1; } }
  void close() {
    if (!child) return; if (in >= 0) ::close(in); in = -1; for (int i = 0; i < 80; i++) { if (waitpid(child, 0, WNOHANG)) { child = 0; break; } if (i == 50) kill(child, SIGTERM); std::this_thread::sleep_for(std::chrono::milliseconds(50)); } if (child) { kill(child, SIGKILL); waitpid(child, 0, 0); child = 0; } if (ear.joinable()) ear.join(); ::close(out);
  }
};
