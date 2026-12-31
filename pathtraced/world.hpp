// What the pictures and the live view have in common: the graphics chip, and the scene on it.
#pragma once
#include <vulkan/vulkan.h>
#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <array>
#include <deque>
#include <functional>
#include <random>
#include <string>
#include <unordered_map>
#include <vector>
#define OK(x) do { VkResult r_ = (x); if (r_) { fprintf(stderr, "Vulkan says %d in line %d\n", r_, __LINE__); exit(1); } } while (0)
VkDevice D; VkPhysicalDevice P; VkQueue Q2, Q3, Q4; thread_local VkQueue Q; thread_local VkCommandBuffer C;          // Q and C belong to the thread that draws. One that loads gets its own from ownHands()
 void *moreFeatures = nullptr;          // what a program wants from the chip on top of ray tracing
#define F(n) PFN_##n p##n
F(vkCreateAccelerationStructureKHR); F(vkCmdBuildAccelerationStructuresKHR); F(vkGetAccelerationStructureBuildSizesKHR); F(vkGetAccelerationStructureDeviceAddressKHR);

struct Buffer { VkBuffer b; VkDeviceMemory m; VkDeviceAddress at; void *p; };
uint32_t memoryFor(uint32_t bits, uint32_t want) {
  VkPhysicalDeviceMemoryProperties m; vkGetPhysicalDeviceMemoryProperties(P, &m);
  for (uint32_t i = 0; i < m.memoryTypeCount; i++) if (bits >> i & 1 && (m.memoryTypes[i].propertyFlags & want) == want) return i;
  fprintf(stderr, "no such memory\n"); exit(1);
}
Buffer buffer(VkDeviceSize size, bool host, bool toRead = false) {          // toRead: the processor will read it, and not only write into it
  Buffer r{}; VkBufferCreateInfo c{VK_STRUCTURE_TYPE_BUFFER_CREATE_INFO}; c.size = std::max<VkDeviceSize>(size, 16);
  c.usage = VK_BUFFER_USAGE_TRANSFER_DST_BIT | VK_BUFFER_USAGE_TRANSFER_SRC_BIT | VK_BUFFER_USAGE_SHADER_DEVICE_ADDRESS_BIT | VK_BUFFER_USAGE_STORAGE_BUFFER_BIT | VK_BUFFER_USAGE_ACCELERATION_STRUCTURE_BUILD_INPUT_READ_ONLY_BIT_KHR | VK_BUFFER_USAGE_ACCELERATION_STRUCTURE_STORAGE_BIT_KHR;
  OK(vkCreateBuffer(D, &c, 0, &r.b)); VkMemoryRequirements q; vkGetBufferMemoryRequirements(D, r.b, &q);
  VkMemoryAllocateFlagsInfo f{VK_STRUCTURE_TYPE_MEMORY_ALLOCATE_FLAGS_INFO, 0, VK_MEMORY_ALLOCATE_DEVICE_ADDRESS_BIT};
  VkMemoryAllocateInfo a{VK_STRUCTURE_TYPE_MEMORY_ALLOCATE_INFO, &f, q.size, memoryFor(q.memoryTypeBits, host ? VK_MEMORY_PROPERTY_HOST_VISIBLE_BIT | VK_MEMORY_PROPERTY_HOST_COHERENT_BIT | (toRead ? VK_MEMORY_PROPERTY_HOST_CACHED_BIT : 0) : VK_MEMORY_PROPERTY_DEVICE_LOCAL_BIT)};
  OK(vkAllocateMemory(D, &a, 0, &r.m)); OK(vkBindBufferMemory(D, r.b, r.m, 0));
  VkBufferDeviceAddressInfo i{VK_STRUCTURE_TYPE_BUFFER_DEVICE_ADDRESS_INFO, 0, r.b}; r.at = vkGetBufferDeviceAddress(D, &i);
  if (host) OK(vkMapMemory(D, r.m, 0, VK_WHOLE_SIZE, 0, &r.p));
  return r;
}
void drop(Buffer &b) { vkDestroyBuffer(D, b.b, 0); vkFreeMemory(D, b.m, 0); }
void begin() { VkCommandBufferBeginInfo b{VK_STRUCTURE_TYPE_COMMAND_BUFFER_BEGIN_INFO}; OK(vkBeginCommandBuffer(C, &b)); }
void end() { OK(vkEndCommandBuffer(C)); VkSubmitInfo s{VK_STRUCTURE_TYPE_SUBMIT_INFO}; s.commandBufferCount = 1; s.pCommandBuffers = &C; OK(vkQueueSubmit(Q, 1, &s, 0)); OK(vkQueueWaitIdle(Q)); }
void barrier() { VkMemoryBarrier b{VK_STRUCTURE_TYPE_MEMORY_BARRIER, 0, VK_ACCESS_MEMORY_WRITE_BIT, VK_ACCESS_MEMORY_READ_BIT | VK_ACCESS_MEMORY_WRITE_BIT}; vkCmdPipelineBarrier(C, VK_PIPELINE_STAGE_ALL_COMMANDS_BIT, VK_PIPELINE_STAGE_ALL_COMMANDS_BIT, 0, 1, &b, 0, 0, 0, 0); }

struct Tree { VkAccelerationStructureKHR h; VkDeviceAddress at; };
Tree grow(const VkAccelerationStructureGeometryKHR &g, uint32_t n, VkAccelerationStructureTypeKHR type, Buffer *again = nullptr, Buffer *kept = nullptr) {          // again: gets the space that is needed to move it later
  Tree t{}; VkAccelerationStructureBuildGeometryInfoKHR b{VK_STRUCTURE_TYPE_ACCELERATION_STRUCTURE_BUILD_GEOMETRY_INFO_KHR};
  b.type = type; b.flags = VK_BUILD_ACCELERATION_STRUCTURE_PREFER_FAST_TRACE_BIT_KHR | (again ? VK_BUILD_ACCELERATION_STRUCTURE_ALLOW_UPDATE_BIT_KHR : 0); b.geometryCount = 1; b.pGeometries = &g;
  VkAccelerationStructureBuildSizesInfoKHR s{VK_STRUCTURE_TYPE_ACCELERATION_STRUCTURE_BUILD_SIZES_INFO_KHR}; pvkGetAccelerationStructureBuildSizesKHR(D, VK_ACCELERATION_STRUCTURE_BUILD_TYPE_DEVICE_KHR, &b, &n, &s);
  if (again) *again = buffer(std::max(s.updateScratchSize, s.buildScratchSize) + 256, false); Buffer store = buffer(s.accelerationStructureSize, false), scratch = buffer(s.buildScratchSize + 256, false); if (kept) *kept = store;          // kept: for somebody who wants to give the space back later
 
  VkAccelerationStructureCreateInfoKHR c{VK_STRUCTURE_TYPE_ACCELERATION_STRUCTURE_CREATE_INFO_KHR}; c.buffer = store.b; c.size = s.accelerationStructureSize; c.type = type; OK(pvkCreateAccelerationStructureKHR(D, &c, 0, &t.h));
  VkAccelerationStructureDeviceAddressInfoKHR i{VK_STRUCTURE_TYPE_ACCELERATION_STRUCTURE_DEVICE_ADDRESS_INFO_KHR, 0, t.h}; t.at = pvkGetAccelerationStructureDeviceAddressKHR(D, &i);
  b.dstAccelerationStructure = t.h; b.scratchData.deviceAddress = (scratch.at + 255) & ~255ull; VkAccelerationStructureBuildRangeInfoKHR r{n, 0, 0, 0}; const VkAccelerationStructureBuildRangeInfoKHR *rp = &r;
  begin(); pvkCmdBuildAccelerationStructuresKHR(C, 1, &b, &rp); barrier(); end(); drop(scratch); return t;
}

struct Form { VkDeviceAddress corners, triangles; uint32_t kind, ownData, ownInk, moves; float still, lean, mid; uint32_t land; };          // land: a piece of the ground. moves: 0 stands still, 1 a plant in the wind, 2 a spore, 3 a medusa, 4 grass
struct Copy { float row[25]; uint32_t form; };                  // a, b, c, data, tint, shade, tip

// A coarse form gets round: every triangle becomes a small curved patch that follows the normals of its corners (PN triangles), cut into N * N.
struct Corner { float v[23]; };
void rounded(std::vector<Corner> &c, std::vector<uint32_t> &t, int N) {
  // Corners at the same place that face nearly the same way get one normal, so that no crack opens between their patches.
  std::unordered_map<uint64_t, std::vector<uint32_t>> same; auto key = [](const float *p) { auto q = [](float x) { return (uint64_t)((int64_t)llroundf(x * 20000) & 0x1fffff); }; return q(p[0]) | q(p[1]) << 21 | q(p[2]) << 42; };
  for (uint32_t i = 0; i < c.size(); i++) same[key(c[i].v)].push_back(i);
  std::vector<Corner> was = c; for (auto &[k, list] : same) if (list.size() > 1) for (uint32_t i : list) { float n[3] = {}; for (uint32_t j : list) { const float *a = was[i].v + 3, *b = was[j].v + 3; if (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] > .55f) for (int q = 0; q < 3; q++) n[q] += b[q]; } float l = sqrtf(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]); if (l > 1e-6f) for (int q = 0; q < 3; q++) c[i].v[3 + q] = n[q] / l; }
  std::vector<Corner> out; std::vector<uint32_t> tri; struct V3 { float x, y, z; }; auto dot = [](V3 a, V3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; };
  for (size_t i = 0; i < t.size(); i += 3) {
    const Corner *q[3] = {&c[t[i]], &c[t[i + 1]], &c[t[i + 2]]}; V3 P[3], M[3]; for (int k = 0; k < 3; k++) { P[k] = {q[k]->v[0], q[k]->v[1], q[k]->v[2]}; M[k] = {q[k]->v[3], q[k]->v[4], q[k]->v[5]}; float l = sqrtf(dot(M[k], M[k])); if (l > 1e-6f) M[k] = {M[k].x / l, M[k].y / l, M[k].z / l}; }
    auto edge = [&](int a, int b) { V3 e{P[b].x - P[a].x, P[b].y - P[a].y, P[b].z - P[a].z}; float w = dot(e, M[a]); return V3{(2 * P[a].x + P[b].x - w * M[a].x) / 3, (2 * P[a].y + P[b].y - w * M[a].y) / 3, (2 * P[a].z + P[b].z - w * M[a].z) / 3}; };
    V3 e01 = edge(0, 1), e10 = edge(1, 0), e12 = edge(1, 2), e21 = edge(2, 1), e20 = edge(2, 0), e02 = edge(0, 2); auto mid = [&](float V3::*f) { float E = (e01.*f + e10.*f + e12.*f + e21.*f + e20.*f + e02.*f) / 6, Z = (P[0].*f + P[1].*f + P[2].*f) / 3; return E + (E - Z) / 2; }; V3 m{mid(&V3::x), mid(&V3::y), mid(&V3::z)};
    uint32_t base = out.size();
    for (int a = 0; a <= N; a++) for (int b = 0; b <= N - a; b++) {
      float u = (float)a / N, v = (float)b / N, w = 1 - u - v; Corner r; for (int k = 0; k < 23; k++) r.v[k] = q[0]->v[k] * w + q[1]->v[k] * u + q[2]->v[k] * v; for (int k = 10; k < 14; k++) if (k != 12) r.v[k] = q[0]->v[k];
      auto at = [&](float V3::*f) { return P[0].*f * w * w * w + P[1].*f * u * u * u + P[2].*f * v * v * v + 3 * (e01.*f * w * w * u + e10.*f * w * u * u + e02.*f * w * w * v + e20.*f * w * v * v + e12.*f * u * u * v + e21.*f * u * v * v) + 6 * m.*f * u * v * w; };
      r.v[0] = at(&V3::x); r.v[1] = at(&V3::y); r.v[2] = at(&V3::z); out.push_back(r);
    }
    auto id = [&](int a, int b) { return base + a * (N + 1) - a * (a - 1) / 2 + b; };
    for (int a = 0; a < N; a++) for (int b = 0; b < N - a; b++) { tri.insert(tri.end(), {id(a, b), id(a + 1, b), id(a, b + 1)}); if (b < N - a - 1) tri.insert(tri.end(), {id(a + 1, b), id(a + 1, b + 1), id(a, b + 1)}); }
  }
  c.swap(out); t.swap(tri);
}


// The same as the push constants in light.glsl.
struct Push { VkDeviceAddress forms, copies, pixels, ground; float turn[4], eye[3], wide; uint32_t frame; float mist, glow, moon, sky; uint32_t drawing; float light, floor; float wasTurn[4], wasEye[3], exposure, jitter[2]; uint32_t style, level; float shift[2]; uint32_t stride, spare; VkDeviceAddress far_; float now, before, wind; uint32_t many; VkDeviceAddress list; float disc, night, air, wet, waves, walks, shade = .5f, cups = 0; VkDeviceAddress numbers, choices; };
// One word of the light, such as sun=3. The command line and chapters.txt use the same ones.
bool lightSays(Push &p, const std::string &k, float x) {
  if (k == "sun" || k == "moon") p.moon = x; else if (k == "disc") p.disc = x * 3.14159265f / 180; else if (k == "sky") p.sky = x; else if (k == "mist") p.mist = x; else if (k == "air") p.air = x; else if (k == "glow") p.glow = x;
  else if (k == "exposure") p.exposure = x; else if (k == "night") p.night = x; else if (k == "wet") p.wet = x; else if (k == "waves") p.waves = x; else if (k == "shade") p.shade = x; else if (k == "cups") p.cups = x; else if (k == "light") p.light = x; else return false;
  return true;
}
// Says no if something is wrong with a file. Somebody may be changing it while others walk.
// The light of the place where a scene lies: two chapters meet there, and scene.txt says which ones and how much of the second there is. What the command line says comes later, and counts more.
bool lightOf(const std::string &scene, Push &p, float &grass, float &motes, float meters = -1) {          // meters: for a walk, where on the trail
  char line[1024], id[2][64]; float share = 0, power[3] = {}; FILE *f;          // power: how strong the page's own sun is here, and where the light of each of the two chapters was set
 
  if (meters >= 0) { f = fopen((scene + "/walk.txt").c_str(), "r"); float m, best = 1e9, s, q[3]; char a[64], b[64]; if (!f) { fprintf(stderr, "no walk.txt in %s\n", scene.c_str()); return false; } while (fscanf(f, "%f %63s %63s %f %f %f %f", &m, a, b, &s, q, q + 1, q + 2) == 7) if (fabsf(m - meters) < best) { best = fabsf(m - meters); share = s; memcpy(power, q, 12); strcpy(id[0], a); strcpy(id[1], b); } fclose(f); if (best > 1e8) return false; }
  else {
  f = fopen((scene + "/scene.txt").c_str(), "r"); if (!f || !fgets(line, sizeof line, f) || sscanf(line, "%*u %*u %*f %*f %*f %63s %63s %f", id[0], id[1], &share) != 3) { fprintf(stderr, "%s/scene.txt does not say which chapter this is: run build.sh again\n", scene.c_str()); return false; } fclose(f); }
  f = fopen((scene + "/../../chapters.txt").c_str(), "r"); if (!f) { fprintf(stderr, "chapters.txt is missing\n"); return false; }
  Push of[2] = {p, p}; float green[2] = {1, 1}, many[2] = {1, 1}; bool found[2] = {};
  while (fgets(line, sizeof line, f)) { char *at = strtok(line, " \t\n"); if (at && meters >= 0 && !strcmp(at, "between")) { char a[64], b[64]; float from, to; if (sscanf(at + 8, "%63s %63s from=%f to=%f", a, b, &from, &to) == 4 && !strcmp(a, id[0]) && !strcmp(b, id[1])) { float t = std::clamp((meters - from) / (to - from), 0.f, 1.f); share = t * t * (3 - 2 * t); } continue; }
    if (!at || (strcmp(at, id[0]) && strcmp(at, id[1]))) continue; int i = strcmp(at, id[0]) ? 1 : 0; found[i] = true;
    while ((at = strtok(0, " \t\n"))) { char *e = strchr(at, '='); std::string k(at, e ? e - at : strlen(at)); float x = e ? atof(e + 1) : 0; if (k == "grass") green[i] = x; else if (k == "motes") many[i] = x; else if (!e || !lightSays(of[i], k, x)) { fprintf(stderr, "chapters.txt: what is %s?\n", at); return false; } } }
  fclose(f); for (int i = 0; i < 2; i++) if (!found[i]) { fprintf(stderr, "chapters.txt has no line for %s\n", id[i]); return false; }
  auto mix = [&](float a, float b) { return a + (b - a) * share; }; for (float Push::*x : {&Push::moon, &Push::disc, &Push::sky, &Push::mist, &Push::air, &Push::glow, &Push::exposure, &Push::night, &Push::wet, &Push::waves, &Push::light, &Push::shade, &Push::cups}) p.*x = mix(of[0].*x, of[1].*x); grass = mix(green[0], green[1]); motes = mix(many[0], many[1]);
  if (power[0] > 1e-4f) p.moon = mix(of[0].moon * power[1], of[1].moon * power[2]) / power[0];          // the page turns its sun up and down by itself. What is mixed is the light, and not the factor
  return true;
}

double since(std::chrono::steady_clock::time_point from) { return std::chrono::duration<double>(std::chrono::steady_clock::now() - from).count(); }
VkInstance I; VkCommandPool pool; uint32_t family_ = 0;
// More extensions than ray tracing needs: DLSS asks for some of its own.
void openChip(std::vector<const char *> moreInstance = {}, std::function<std::vector<const char *>()> moreDevice = nullptr) {
  VkApplicationInfo ai{VK_STRUCTURE_TYPE_APPLICATION_INFO}; ai.apiVersion = VK_API_VERSION_1_3; VkInstanceCreateInfo ic{VK_STRUCTURE_TYPE_INSTANCE_CREATE_INFO}; ic.pApplicationInfo = &ai; ic.enabledExtensionCount = moreInstance.size(); ic.ppEnabledExtensionNames = moreInstance.data(); OK(vkCreateInstance(&ic, 0, &I));
  uint32_t pn = 8; VkPhysicalDevice ps[8]; vkEnumeratePhysicalDevices(I, &pn, ps); for (uint32_t i = 0; i < pn; i++) { VkPhysicalDeviceProperties p; vkGetPhysicalDeviceProperties(ps[i], &p); if (p.vendorID == 0x10de) P = ps[i]; } if (!P) { fprintf(stderr, "no NVIDIA chip\n"); exit(1); }
  // Everything the chip can do, except what only makes it slower.
  VkPhysicalDeviceRayQueryFeaturesKHR rq{VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_RAY_QUERY_FEATURES_KHR, moreFeatures}; VkPhysicalDeviceAccelerationStructureFeaturesKHR af{VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_ACCELERATION_STRUCTURE_FEATURES_KHR, &rq}; VkPhysicalDeviceVulkan13Features f3{VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_VULKAN_1_3_FEATURES, &af};
  VkPhysicalDeviceVulkan12Features f2{VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_VULKAN_1_2_FEATURES, &f3}; VkPhysicalDeviceVulkan11Features f1{VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_VULKAN_1_1_FEATURES, &f2}; VkPhysicalDeviceFeatures2 f{VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_FEATURES_2, &f1}; vkGetPhysicalDeviceFeatures2(P, &f);
  f.features.robustBufferAccess = f3.robustImageAccess = f2.bufferDeviceAddressCaptureReplay = f2.bufferDeviceAddressMultiDevice = af.accelerationStructureCaptureReplay = 0;
  uint32_t qn = 16; VkQueueFamilyProperties qp[16]; vkGetPhysicalDeviceQueueFamilyProperties(P, &qn, qp); uint32_t family = 0; while (!(qp[family].queueFlags & VK_QUEUE_GRAPHICS_BIT)) family++;
  std::vector<const char *> ex = {"VK_KHR_acceleration_structure", "VK_KHR_ray_query", "VK_KHR_deferred_host_operations"}; if (moreDevice) for (const char *e : moreDevice()) if (std::none_of(ex.begin(), ex.end(), [&](const char *o) { return !strcmp(o, e); })) ex.push_back(e);
  float weight[4] = {.2f, 1, .1f, .05f}; VkDeviceQueueCreateInfo qc{VK_STRUCTURE_TYPE_DEVICE_QUEUE_CREATE_INFO, 0, 0, family, std::min(4u, qp[family].queueCount), weight};          // the second queue is for what must not wait: showing a finished pair. The third and the fourth are for what may always wait
  VkDeviceCreateInfo dc{VK_STRUCTURE_TYPE_DEVICE_CREATE_INFO, &f}; dc.queueCreateInfoCount = 1; dc.pQueueCreateInfos = &qc; dc.enabledExtensionCount = ex.size(); dc.ppEnabledExtensionNames = ex.data(); family_ = family; OK(vkCreateDevice(P, &dc, 0, &D)); vkGetDeviceQueue(D, family, 0, &Q); vkGetDeviceQueue(D, family, std::min(1u, qc.queueCount - 1), &Q2); vkGetDeviceQueue(D, family, std::min(2u, qc.queueCount - 1), &Q3); vkGetDeviceQueue(D, family, qc.queueCount - 1, &Q4);
#define G(n) p##n = (PFN_##n)vkGetDeviceProcAddr(D, #n)
  G(vkCreateAccelerationStructureKHR); G(vkCmdBuildAccelerationStructuresKHR); G(vkGetAccelerationStructureBuildSizesKHR); G(vkGetAccelerationStructureDeviceAddressKHR);
  VkCommandPoolCreateInfo pc{VK_STRUCTURE_TYPE_COMMAND_POOL_CREATE_INFO, 0, VK_COMMAND_POOL_CREATE_RESET_COMMAND_BUFFER_BIT, family}; OK(vkCreateCommandPool(D, &pc, 0, &pool)); VkCommandBufferAllocateInfo ca{VK_STRUCTURE_TYPE_COMMAND_BUFFER_ALLOCATE_INFO, 0, pool, VK_COMMAND_BUFFER_LEVEL_PRIMARY, 1}; OK(vkAllocateCommandBuffers(D, &ca, &C));

}
// A thread that loads calls this first. What it gives back has to be destroyed at the end.
VkCommandPool ownHands() {
  VkCommandPool mine; VkCommandPoolCreateInfo pc{VK_STRUCTURE_TYPE_COMMAND_POOL_CREATE_INFO, 0, VK_COMMAND_POOL_CREATE_RESET_COMMAND_BUFFER_BIT, family_}; OK(vkCreateCommandPool(D, &pc, 0, &mine)); VkCommandBufferAllocateInfo ca{VK_STRUCTURE_TYPE_COMMAND_BUFFER_ALLOCATE_INFO, 0, mine, VK_COMMAND_BUFFER_LEVEL_PRIMARY, 1}; OK(vkAllocateCommandBuffers(D, &ca, &C)); Q = Q4; return mine;
}
void closeChip() { vkDeviceWaitIdle(D); vkDestroyCommandPool(D, pool, 0); vkDestroyDevice(D, 0); vkDestroyInstance(I, 0); }

struct World {
  float turn[4], eye[3], wide, time, wind; uint32_t W, H, many; VkDeviceAddress forms, copies, list, numbers; Tree top; Buffer space; VkAccelerationStructureGeometryKHR all;
  // The copies have moved (PASS 7 in live.comp). The tree that the rays look through is stretched to where they are now, or grown again.
  void moved(bool anew) {
    VkAccelerationStructureBuildGeometryInfoKHR b{VK_STRUCTURE_TYPE_ACCELERATION_STRUCTURE_BUILD_GEOMETRY_INFO_KHR}; b.type = VK_ACCELERATION_STRUCTURE_TYPE_TOP_LEVEL_KHR; b.flags = VK_BUILD_ACCELERATION_STRUCTURE_PREFER_FAST_TRACE_BIT_KHR | VK_BUILD_ACCELERATION_STRUCTURE_ALLOW_UPDATE_BIT_KHR; b.mode = anew ? VK_BUILD_ACCELERATION_STRUCTURE_MODE_BUILD_KHR : VK_BUILD_ACCELERATION_STRUCTURE_MODE_UPDATE_KHR;
    b.geometryCount = 1; b.pGeometries = &all; b.srcAccelerationStructure = anew ? 0 : top.h; b.dstAccelerationStructure = top.h; b.scratchData.deviceAddress = (space.at + 255) & ~255ull; VkAccelerationStructureBuildRangeInfoKHR r{many, 0, 0, 0}; const VkAccelerationStructureBuildRangeInfoKHR *rp = &r; pvkCmdBuildAccelerationStructuresKHR(C, 1, &b, &rp); barrier();
  }
};
World load(const std::string &scene, float grass, float motes, int round) {
  World world{}; World &push = world;
  // The scene.
  FILE *t = fopen((scene + "/scene.txt").c_str(), "r"), *b = fopen((scene + "/scene.bin").c_str(), "rb"); if (!t || !b) { fprintf(stderr, "no scene in %s\n", scene.c_str()); exit(1); }
  uint32_t w, h, count; auto read = [&](const char *how, auto... to) { if (fscanf(t, how, to...) != (int)sizeof...(to)) { fprintf(stderr, "scene.txt is cut off\n"); exit(1); } };
  char a_[64], b_[64]; float share; read("%u %u %f %f %f %63s %63s %f", &w, &h, &push.wide, &push.time, &push.wind, a_, b_, &share); read("%f %f %f", &push.eye[0], &push.eye[1], &push.eye[2]); read("%f %f %f %f", &push.turn[0], &push.turn[1], &push.turn[2], &push.turn[3]); read("%u", &count); push.W = w; push.H = h;
  std::vector<Form> forms; std::vector<Copy> copies; std::vector<VkAccelerationStructureInstanceKHR> list; double all = 0; auto begun = std::chrono::steady_clock::now();
  uint32_t moves = 0; float still = 0, lean = 0, mid = 0;
  bool land = false;      // rays with the mask 2 see only the ground
  auto add = [&](const std::vector<Corner> &cs, const std::vector<uint32_t> &ts, uint32_t kind, uint32_t own, uint32_t ink, const std::vector<float> &rows) {
    Buffer cb = buffer(cs.size() * 92ull, true), tb = buffer(ts.size() * 4ull, true); memcpy(cb.p, cs.data(), cs.size() * 92ull); memcpy(tb.p, ts.data(), ts.size() * 4ull);
    VkAccelerationStructureGeometryKHR g{VK_STRUCTURE_TYPE_ACCELERATION_STRUCTURE_GEOMETRY_KHR}; g.geometryType = VK_GEOMETRY_TYPE_TRIANGLES_KHR; g.flags = VK_GEOMETRY_OPAQUE_BIT_KHR;
    g.geometry.triangles = {VK_STRUCTURE_TYPE_ACCELERATION_STRUCTURE_GEOMETRY_TRIANGLES_DATA_KHR, 0, VK_FORMAT_R32G32B32_SFLOAT, {cb.at}, 92, (uint32_t)cs.size() - 1, VK_INDEX_TYPE_UINT32, {tb.at}}; Tree tree = grow(g, ts.size() / 3, VK_ACCELERATION_STRUCTURE_TYPE_BOTTOM_LEVEL_KHR);
    for (size_t c = 0; c < rows.size() / 25; c++) {
      Copy q; memcpy(q.row, &rows[c * 25], 100); q.form = forms.size(); VkAccelerationStructureInstanceKHR in{}; memcpy(&in.transform, q.row, 48);
      in.instanceCustomIndex = copies.size(); in.mask = land ? 3 : 1; in.flags = VK_GEOMETRY_INSTANCE_TRIANGLE_FACING_CULL_DISABLE_BIT_KHR; in.accelerationStructureReference = tree.at; list.push_back(in); copies.push_back(q); all += ts.size() / 3;
    }
    forms.push_back({cb.at, tb.at, kind, own, ink, moves, still, lean, mid, land});
  };
  std::mt19937 dice(7); auto R = [&] { return dice() / 4294967296.f; }; std::vector<float> blades[3];
  for (uint32_t i = 0; i < count; i++) {
    unsigned kind, own, ink, near, corners, triangles, many; unsigned long long vat, iat, rat; char name[200]; read("%u %u %u %u %u %u %llu %llu %u %llu %u %f %f %f %199s", &kind, &own, &ink, &near, &corners, &triangles, &vat, &iat, &many, &rat, &moves, &still, &lean, &mid, name); if (!many || !triangles || kind == 2) continue;      // 2: a painted shaft of light. Here the mist makes real ones
    std::vector<Corner> cs(corners); std::vector<uint32_t> ts(triangles * 3); std::vector<float> rows(many * 25ull);
    auto load = [&](unsigned long long at, void *to, size_t size) { fseeko(b, at, SEEK_SET); if (fread(to, 1, size, b) != size) { fprintf(stderr, "scene.bin is cut off\n"); exit(1); } }; load(vat, cs.data(), corners * 92ull); load(iat, ts.data(), triangles * 12ull); load(rat, rows.data(), rows.size() * 4);
    if (near && round > 1 && triangles < 20000) { rounded(cs, ts, round); corners = cs.size(); triangles = ts.size() / 3; }
    land = !strcmp(name, "land"); add(cs, ts, kind, own, ink, rows); land = false;
    // Where grass grows: on the flat ground beside the trail, thick in some places and thin in others.
    if (grass && !strcmp(name, "land")) for (size_t q = 0; q < ts.size(); q += 3) {
      const float *A = cs[ts[q]].v, *B = cs[ts[q + 1]].v, *C = cs[ts[q + 2]].v; float e[3], f[3]; for (int k = 0; k < 3; k++) { e[k] = B[k] - A[k]; f[k] = C[k] - A[k]; }
      float nx = e[1] * f[2] - e[2] * f[1], ny = e[2] * f[0] - e[0] * f[2], nz = e[0] * f[1] - e[1] * f[0], l = sqrtf(nx * nx + ny * ny + nz * nz); if (l < 1e-9f || fabsf(ny) / l < .72f) continue;
      float d = hypotf(A[0] - push.eye[0], A[2] - push.eye[2]); if (d > 45) continue; float many = l / 2 * (d < 9 ? 260 : d < 18 ? 120 : 45) * grass, big = d < 9 ? 1 : d < 18 ? 1.25f : 1.6f; int k = (int)many + (R() < many - (int)many);
      while (k-- > 0) {
        float u = R(), w = R(); if (u + w > 1) { u = 1 - u; w = 1 - w; } float p[23]; for (int z = 0; z < 23; z++) p[z] = A[z] + (B[z] - A[z]) * u + (C[z] - A[z]) * w; if (p[1] < .05f) continue;
        if (p[6] > 50 && p[6] < 600) { float beside = fabsf(p[6] - 100) + p[7] - .12f; if (beside < R() * .5f) continue; }      // how far beside the edge of the trail
        float patch = .5f + .5f * sinf(p[0] * .9f + 2 * sinf(p[2] * .37f)) * sinf(p[2] * 1.1f + 2 * sinf(p[0] * .41f)); if (R() > .25f + patch) continue;
        float s = (.55f + .75f * R() * (.5f + patch)) * big, a = 6.2832f * R(), c = cosf(a) * s, z = sinf(a) * s, tone = .65f + .6f * R(); float r[25] = {c, 0, z, p[0], 0, s, 0, p[1] - .006f, -z, 0, c, p[2], .033f, 1, 0, 3.25f};
        for (int h = 0; h < 3; h++) { r[16 + h] = (h == 2 ? 1.1f : 1) * tone * (.35f * p[14 + h] + .1f * p[17 + h]); r[19 + h] = p[17 + h] * .6f; r[22 + h] = tone * (p[14 + h] * 1.15f + (h == 0 ? .01f : .03f)); } auto &to = blades[dice() % 3]; to.insert(to.end(), r, r + 25);
      }
    }
  }
  // Three tufts of grass, 4 to 13 centimeters high.
  moves = 4; still = mid = 0; lean = .17f;
  for (auto &rows : blades) if (!rows.empty()) {
    std::vector<Corner> cs; std::vector<uint32_t> ts; for (int b = 0; b < 11; b++) {
      float a = 6.2832f * R(), x = (R() - .5f) * .09f, z = (R() - .5f) * .09f, h = .045f + .085f * R(), wide = .0022f + .0016f * R(), lean = .25f + .7f * R(), cx = cosf(a), cz = sinf(a); uint32_t base = cs.size();
      for (int k = 0; k <= 4; k++) for (int s = -1; s < 2; s += 2) { float t = k / 4.f, o = lean * h * t * t, w = wide * (1 - t * t) * s; Corner c{}; float v[] = {x + cx * o - cz * w, h * t * (1 - .35f * lean * t), z + cz * o + cx * w, -cx * .6f, .8f, -cz * .6f, t, s > 0 ? 1.f : 0.f}; memcpy(c.v, v, sizeof v); cs.push_back(c); }
      for (uint32_t k = 0; k < 8; k++) ts.insert(ts.end(), {base + k, base + k + 1, base + k + 2});
    }
    add(cs, ts, 0, 0, 0, rows);
  }
  // Spores that drift in the air and shine a little.
  moves = 2; lean = 0;
  if (motes) {
    std::vector<Corner> cs; std::vector<uint32_t> ts{0, 2, 4, 2, 1, 4, 1, 3, 4, 3, 0, 4, 2, 0, 5, 1, 2, 5, 3, 1, 5, 0, 3, 5}; float o[6][3] = {{1, 0, 0}, {-1, 0, 0}, {0, 0, 1}, {0, 0, -1}, {0, 1, 0}, {0, -1, 0}}; for (auto &p : o) { Corner c{}; memcpy(c.v, p, 12); memcpy(c.v + 3, p, 12); cs.push_back(c); }
    std::vector<float> rows; const float hue[3][3] = {{.40f, 1, .75f}, {1, .34f, .75f}, {1, .75f, .30f}}; for (int i = 0; i < 700 * motes; i++) { float d = 1.6f + 24 * R(), a = 6.2832f * R(), s = .0018f + .003f * R() * R() + d * .00012f; const float *h = hue[dice() % 7 < 4 ? 0 : dice() % 2 + 1]; rows.insert(rows.end(), {s, 0, 0, push.eye[0] + d * cosf(a), 0, s, 0, push.eye[1] - 1.45f + 3.6f * R() * R() + .02f, 0, 0, s, push.eye[2] + d * sinf(a), .5f, 1, 1, .25f, h[0], h[1], h[2], h[0], h[1], h[2], h[0], h[1], h[2]}); }
    add(cs, ts, 0, 0, 0, rows);
  }
  // The numbers of the page: shader.mjs has written them in the order of Numbers.
  { FILE *o = fopen((scene + "/numbers.bin").c_str(), "rb"); if (!o) { fprintf(stderr, "no numbers.bin in %s: run build.sh\n", scene.c_str()); exit(1); } fseek(o, 0, SEEK_END); size_t size = ftell(o); rewind(o); Buffer nb = buffer(size + 73 * 4, true); memset((char *)nb.p + size, 0, 73 * 4); if (fread(nb.p, 1, size, o) != size) exit(1); fclose(o); push.numbers = nb.at; }
  fclose(t); fclose(b);
  Buffer fb = buffer(forms.size() * sizeof(Form), true), pb = buffer(copies.size() * sizeof(Copy), true), ib = buffer(list.size() * sizeof(list[0]), true); memcpy(fb.p, forms.data(), forms.size() * sizeof(Form)); memcpy(pb.p, copies.data(), copies.size() * sizeof(Copy)); memcpy(ib.p, list.data(), list.size() * sizeof(list[0])); push.forms = fb.at; push.copies = pb.at; push.list = ib.at; push.many = list.size();
  VkAccelerationStructureGeometryKHR g{VK_STRUCTURE_TYPE_ACCELERATION_STRUCTURE_GEOMETRY_KHR}; g.geometryType = VK_GEOMETRY_TYPE_INSTANCES_KHR; g.flags = VK_GEOMETRY_OPAQUE_BIT_KHR; g.geometry.instances = {VK_STRUCTURE_TYPE_ACCELERATION_STRUCTURE_GEOMETRY_INSTANCES_DATA_KHR, 0, 0, {ib.at}}; push.all = g; push.top = grow(g, list.size(), VK_ACCELERATION_STRUCTURE_TYPE_TOP_LEVEL_KHR, &push.space);
  fprintf(stderr, "%zu forms, %zu copies, %.1f million triangles, ready after %.1f s\n", forms.size(), copies.size(), all / 1e6, since(begun)); return world;
}

struct Image { VkImage i; VkImageView v; VkFormat f; uint32_t w, h; };
Image image(VkFormat format, uint32_t w, uint32_t h) {
  Image r{0, 0, format, w, h}; VkImageCreateInfo c{VK_STRUCTURE_TYPE_IMAGE_CREATE_INFO}; c.imageType = VK_IMAGE_TYPE_2D; c.format = format; c.extent = {w, h, 1}; c.mipLevels = c.arrayLayers = 1; c.samples = VK_SAMPLE_COUNT_1_BIT; c.usage = VK_IMAGE_USAGE_STORAGE_BIT | VK_IMAGE_USAGE_SAMPLED_BIT | VK_IMAGE_USAGE_TRANSFER_SRC_BIT | VK_IMAGE_USAGE_TRANSFER_DST_BIT; OK(vkCreateImage(D, &c, 0, &r.i));
  VkMemoryRequirements q; vkGetImageMemoryRequirements(D, r.i, &q); VkMemoryAllocateInfo a{VK_STRUCTURE_TYPE_MEMORY_ALLOCATE_INFO, 0, q.size, memoryFor(q.memoryTypeBits, VK_MEMORY_PROPERTY_DEVICE_LOCAL_BIT)}; VkDeviceMemory m; OK(vkAllocateMemory(D, &a, 0, &m)); OK(vkBindImageMemory(D, r.i, m, 0));
  VkImageSubresourceRange s{VK_IMAGE_ASPECT_COLOR_BIT, 0, 1, 0, 1}; VkImageViewCreateInfo v{VK_STRUCTURE_TYPE_IMAGE_VIEW_CREATE_INFO, 0, 0, r.i, VK_IMAGE_VIEW_TYPE_2D, format, {}, s}; OK(vkCreateImageView(D, &v, 0, &r.v));
  begin(); VkImageMemoryBarrier b{VK_STRUCTURE_TYPE_IMAGE_MEMORY_BARRIER, 0, 0, VK_ACCESS_MEMORY_WRITE_BIT | VK_ACCESS_MEMORY_READ_BIT, VK_IMAGE_LAYOUT_UNDEFINED, VK_IMAGE_LAYOUT_GENERAL, VK_QUEUE_FAMILY_IGNORED, VK_QUEUE_FAMILY_IGNORED, r.i, s}; vkCmdPipelineBarrier(C, VK_PIPELINE_STAGE_TOP_OF_PIPE_BIT, VK_PIPELINE_STAGE_ALL_COMMANDS_BIT, 0, 0, 0, 0, 0, 1, &b); end(); return r;
}
VkShaderModule moduleOf(const std::string &file) {
  FILE *f = fopen(file.c_str(), "rb"); if (!f) { fprintf(stderr, "no program %s: run build.sh first\n", file.c_str()); exit(1); } fseek(f, 0, SEEK_END); std::vector<uint32_t> code(ftell(f) / 4); rewind(f); if (fread(code.data(), 4, code.size(), f) != code.size()) exit(1); fclose(f);
  VkShaderModuleCreateInfo c{VK_STRUCTURE_TYPE_SHADER_MODULE_CREATE_INFO, 0, 0, code.size() * 4, code.data()}; VkShaderModule m; OK(vkCreateShaderModule(D, &c, 0, &m)); return m;
}
