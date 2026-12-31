// Drawing while somebody walks: the steps from one path for each pixel to a finished picture, for one eye or for two. live.cpp and glasses.cpp use it.
#pragma once
#include "stream.hpp"
#include "nvsdk_ngx_vk.h"
#include "nvsdk_ngx_helpers_vk.h"
#include "nvsdk_ngx_helpers_dlssd_vk.h"
const char *PROJECT = "b7c1f0de-6b0a-4c55-9d52-2f1f6d0a77aa";
#define NGX(x) do { NVSDK_NGX_Result r_ = (x); if (NVSDK_NGX_FAILED(r_)) { fprintf(stderr, "DLSS says %#x in line %d\n", r_, __LINE__); exit(1); } } while (0)

// What the visitor's head does: a place in meters and a turn.
struct Head { float at[3], turn[4]; };
void turned(const float *q, const float *v, float *out) { float c[3] = {q[1] * v[2] - q[2] * v[1] + q[3] * v[0], q[2] * v[0] - q[0] * v[2] + q[3] * v[1], q[0] * v[1] - q[1] * v[0] + q[3] * v[2]}; out[0] = v[0] + 2 * (q[1] * c[2] - q[2] * c[1]); out[1] = v[1] + 2 * (q[2] * c[0] - q[0] * c[2]); out[2] = v[2] + 2 * (q[0] * c[1] - q[1] * c[0]); }
float halton(int i, int b) { float f = 1, r = 0; while (i) { f /= b; r += f * (i % b); i /= b; } return r; }

struct Renderer {
  World world; Stream *walk = nullptr; float meters = 0; uint32_t W, H, w, h; int eyes;          // walk: the world comes and goes while one walks (stream.hpp)
  float ipd = .063f, plane = 4, took[3] = {}, before = 0, blew = 0; bool anew = false;          // took: milliseconds for light, DLSS, and pen and glare, of all eyes together
  struct Eye { Image light, facing, moved, mirrored, depth, body, gloss, clean, first, spot, along, inked, glare[6]; VkDescriptorSet ds; NVSDK_NGX_Handle *hd; NVSDK_NGX_Resource_VK rl, rf, rm, ri, rd, rb, rg, rc; Head was; } eye[2];
  Image numbers; VkSampler over, edge; Buffer ground; VkPipelineLayout L; VkPipeline step[8]; VkShaderModule mo; NVSDK_NGX_Parameter *pa = nullptr; VkQueryPool qpool; float tick; bool fresh = true; const bool careful = getenv("CAREFUL");          // CAREFUL=1 finds the step that the chip does not survive

  void open(const std::string &program, const std::string &scene, int eyes_, uint32_t W_, uint32_t H_, float scale, float grass, float motes, std::vector<const char *> alsoInstance = {}, std::vector<const char *> alsoDevice = {}) {
  eyes = eyes_; W = W_; H = H_; w = lround(W * scale); h = lround(H * scale);
  // DLSS says which extensions it needs before the chip is opened.
  std::string folder = program.substr(0, program.rfind('/') + 1) + ".deps/ngx"; std::wstring wide(folder.begin(), folder.end()); const wchar_t *paths[] = {wide.c_str()};
  NVSDK_NGX_FeatureCommonInfo info{}; info.LoggingInfo.MinimumLoggingLevel = NVSDK_NGX_LOGGING_LEVEL_OFF; info.PathListInfo.Path = paths; info.PathListInfo.Length = 1;
  NVSDK_NGX_FeatureDiscoveryInfo fd{}; fd.SDKVersion = NVSDK_NGX_Version_API; fd.FeatureID = NVSDK_NGX_Feature_RayReconstruction; fd.Identifier.IdentifierType = NVSDK_NGX_Application_Identifier_Type_Project_Id; fd.Identifier.v.ProjectDesc = {PROJECT, NVSDK_NGX_ENGINE_TYPE_CUSTOM, "1.0"}; fd.ApplicationDataPath = wide.c_str(); fd.FeatureInfo = &info;
  auto names = [](uint32_t n, VkExtensionProperties *e) { std::vector<const char *> r; for (uint32_t i = 0; i < n; i++) r.push_back(strdup(e[i].extensionName)); return r; };
  uint32_t en = 0; VkExtensionProperties *ep = nullptr; NVSDK_NGX_VULKAN_GetFeatureInstanceExtensionRequirements(&fd, &en, &ep);
  auto first_ = names(en, ep); first_.insert(first_.end(), alsoInstance.begin(), alsoInstance.end());
  openChip(first_, [&] { uint32_t n = 0; VkExtensionProperties *e = nullptr; NVSDK_NGX_VULKAN_GetFeatureDeviceExtensionRequirements(I, P, &fd, &n, &e); auto r = names(n, e); r.insert(r.end(), alsoDevice.begin(), alsoDevice.end()); return r; });
  NGX(NVSDK_NGX_VULKAN_Init_with_ProjectID(PROJECT, NVSDK_NGX_ENGINE_TYPE_CUSTOM, "1.0", wide.c_str(), I, P, D, vkGetInstanceProcAddr, vkGetDeviceProcAddr, &info));
  if (walk) world = walk->open(scene, meters, grass, motes); else world = load(scene, grass, motes, 4);
  const VkFormat HALF4 = VK_FORMAT_R16G16B16A16_SFLOAT, FULL4 = VK_FORMAT_R32G32B32A32_SFLOAT;
  // The table of smooth random numbers: the same as in worlds/luma/detail.js.
  numbers = image(VK_FORMAT_R32_SFLOAT, 256, 256); { Buffer t = buffer(256 * 256 * 4, true); auto fract = [](double x) { return x - floor(x); }; for (int i = 0; i < 65536; i++) { double x = i % 256, y = i / 256, a = fract(x * .1031), b = fract(y * .1031), c = a, d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; ((float *)t.p)[i] = fract((a + b) * c); }
    begin(); VkBufferImageCopy bc{0, 0, 0, {VK_IMAGE_ASPECT_COLOR_BIT, 0, 0, 1}, {0, 0, 0}, {256, 256, 1}}; vkCmdCopyBufferToImage(C, t.b, numbers.i, VK_IMAGE_LAYOUT_GENERAL, 1, &bc); barrier(); end(); drop(t); }
  VkSamplerCreateInfo si{VK_STRUCTURE_TYPE_SAMPLER_CREATE_INFO}; si.magFilter = si.minFilter = VK_FILTER_LINEAR;  OK(vkCreateSampler(D, &si, 0, &over)); si.addressModeU = si.addressModeV = VK_SAMPLER_ADDRESS_MODE_CLAMP_TO_EDGE; OK(vkCreateSampler(D, &si, 0, &edge));
  ground = buffer(16, true);

  // What the steps can reach, and the steps themselves. Every eye has hidden pictures of its own.
  std::vector<VkDescriptorSetLayoutBinding> lb; auto bind = [&](uint32_t b, VkDescriptorType t, uint32_t n) { lb.push_back({b, t, n, VK_SHADER_STAGE_COMPUTE_BIT}); }; bind(0, VK_DESCRIPTOR_TYPE_ACCELERATION_STRUCTURE_KHR, 1); for (int i = 1; i < 12; i++) bind(i, VK_DESCRIPTOR_TYPE_STORAGE_IMAGE, 1); bind(12, VK_DESCRIPTOR_TYPE_STORAGE_IMAGE, 6); bind(13, VK_DESCRIPTOR_TYPE_COMBINED_IMAGE_SAMPLER, 6); bind(14, VK_DESCRIPTOR_TYPE_COMBINED_IMAGE_SAMPLER, 1); bind(15, VK_DESCRIPTOR_TYPE_STORAGE_IMAGE, 1);
  VkDescriptorSetLayoutCreateInfo lc{VK_STRUCTURE_TYPE_DESCRIPTOR_SET_LAYOUT_CREATE_INFO, 0, 0, (uint32_t)lb.size(), lb.data()}; VkDescriptorSetLayout dl; OK(vkCreateDescriptorSetLayout(D, &lc, 0, &dl)); VkDescriptorPoolSize sz[3] = {{VK_DESCRIPTOR_TYPE_ACCELERATION_STRUCTURE_KHR, 2}, {VK_DESCRIPTOR_TYPE_STORAGE_IMAGE, 36}, {VK_DESCRIPTOR_TYPE_COMBINED_IMAGE_SAMPLER, 14}}; VkDescriptorPoolCreateInfo dp{VK_STRUCTURE_TYPE_DESCRIPTOR_POOL_CREATE_INFO, 0, 0, 2, 3, sz}; VkDescriptorPool dpo; OK(vkCreateDescriptorPool(D, &dp, 0, &dpo)); NGX(NVSDK_NGX_VULKAN_AllocateParameters(&pa));
  for (int e = 0; e < eyes; e++) {
    Eye &y = eye[e]; y.light = image(HALF4, w, h); y.facing = image(HALF4, w, h); y.moved = image(VK_FORMAT_R16G16_SFLOAT, w, h); y.mirrored = image(VK_FORMAT_R16G16_SFLOAT, w, h); y.depth = image(VK_FORMAT_R32_SFLOAT, w, h); y.body = image(VK_FORMAT_R8G8B8A8_UNORM, w, h); y.gloss = image(VK_FORMAT_R8G8B8A8_UNORM, w, h);
    y.clean = image(HALF4, W, H); y.first = image(FULL4, W, H); y.spot = image(FULL4, W, H); y.along = image(VK_FORMAT_R32G32_SFLOAT, W, H); y.inked = image(HALF4, W, H); for (int i = 0, a = W / 4, b = H / 4; i < 6; i++) { y.glare[i] = image(HALF4, a, b); if (i & 1) { a = std::max(1, a / 4); b = std::max(1, b / 4); } }
    VkDescriptorSetAllocateInfo da{VK_STRUCTURE_TYPE_DESCRIPTOR_SET_ALLOCATE_INFO, 0, dpo, 1, &dl}; OK(vkAllocateDescriptorSets(D, &da, &y.ds)); 
    auto show = [&](uint32_t b, uint32_t at, VkDescriptorType t, VkSampler s, VkImageView view) { VkDescriptorImageInfo ii{s, view, VK_IMAGE_LAYOUT_GENERAL}; VkWriteDescriptorSet q{VK_STRUCTURE_TYPE_WRITE_DESCRIPTOR_SET, 0, y.ds, b, at, 1, t, &ii}; vkUpdateDescriptorSets(D, 1, &q, 0, 0); };
    Image *all[] = {&y.light, &y.facing, &y.moved, &y.depth, &y.body, &y.gloss, &y.clean, &y.first, &y.spot, &y.along, &y.inked}; for (int i = 0; i < 11; i++) show(i + 1, 0, VK_DESCRIPTOR_TYPE_STORAGE_IMAGE, 0, all[i]->v); for (int i = 0; i < 6; i++) { show(12, i, VK_DESCRIPTOR_TYPE_STORAGE_IMAGE, 0, y.glare[i].v); show(13, i, VK_DESCRIPTOR_TYPE_COMBINED_IMAGE_SAMPLER, edge, y.glare[i].v); } show(14, 0, VK_DESCRIPTOR_TYPE_COMBINED_IMAGE_SAMPLER, over, numbers.v); show(15, 0, VK_DESCRIPTOR_TYPE_STORAGE_IMAGE, 0, y.mirrored.v);
    auto resource = [](Image &i, bool write) { return NVSDK_NGX_Create_ImageView_Resource_VK(i.v, i.i, {VK_IMAGE_ASPECT_COLOR_BIT, 0, 1, 0, 1}, i.f, i.w, i.h, write); }; y.rl = resource(y.light, 0); y.rf = resource(y.facing, 0); y.rm = resource(y.moved, 0); y.ri = resource(y.mirrored, 0); y.rd = resource(y.depth, 0); y.rb = resource(y.body, 0); y.rg = resource(y.gloss, 0); y.rc = resource(y.clean, 1);
    NVSDK_NGX_DLSSD_Create_Params cr{}; cr.InDenoiseMode = NVSDK_NGX_DLSS_Denoise_Mode_DLUnified; cr.InRoughnessMode = NVSDK_NGX_DLSS_Roughness_Mode_Packed; cr.InUseHWDepth = NVSDK_NGX_DLSS_Depth_Type_Linear; cr.InWidth = w; cr.InHeight = h; cr.InTargetWidth = W; cr.InTargetHeight = H; cr.InPerfQualityValue = scale > .99f ? NVSDK_NGX_PerfQuality_Value_DLAA : scale > .6f ? NVSDK_NGX_PerfQuality_Value_MaxQuality : NVSDK_NGX_PerfQuality_Value_MaxPerf; cr.InFeatureCreateFlags = NVSDK_NGX_DLSS_Feature_Flags_IsHDR | NVSDK_NGX_DLSS_Feature_Flags_MVLowRes;
    y.hd = nullptr; begin(); NGX(NGX_VULKAN_CREATE_DLSSD_EXT1(D, C, 1, 1, &y.hd, pa, &cr)); end();
  }
  VkPushConstantRange pr{VK_SHADER_STAGE_COMPUTE_BIT, 0, sizeof(Push)}; VkPipelineLayoutCreateInfo pl{VK_STRUCTURE_TYPE_PIPELINE_LAYOUT_CREATE_INFO, 0, 0, 1, &dl, 1, &pr};  OK(vkCreatePipelineLayout(D, &pl, 0, &L)); mo = moduleOf(program.substr(0, program.rfind('/') + 1) + "gen/live.spv");  auto begun = std::chrono::steady_clock::now();
  for (int i = 0; i < 8; i++) { VkSpecializationMapEntry me{0, 0, 4}; VkSpecializationInfo sp{1, &me, 4, &i}; VkComputePipelineCreateInfo cp{VK_STRUCTURE_TYPE_COMPUTE_PIPELINE_CREATE_INFO}; cp.stage = {VK_STRUCTURE_TYPE_PIPELINE_SHADER_STAGE_CREATE_INFO, 0, 0, VK_SHADER_STAGE_COMPUTE_BIT, mo, "main", &sp}; cp.layout = L; OK(vkCreateComputePipelines(D, 0, 1, &cp, 0, &step[i])); }
  fprintf(stderr, "programs ready after %.1f s\n", since(begun));

  VkPhysicalDeviceProperties pp; vkGetPhysicalDeviceProperties(P, &pp); tick = pp.limits.timestampPeriod / 1e6; VkQueryPoolCreateInfo qi{VK_STRUCTURE_TYPE_QUERY_POOL_CREATE_INFO, 0, 0, VK_QUERY_TYPE_TIMESTAMP, 10}; OK(vkCreateQueryPool(D, &qi, 0, &qpool)); enter(world);
  }

  // Goes to another place that has been loaded. Only between two pictures.
  void enter(const World &to) {
    world = to; *(float *)ground.p = world.eye[1] - 1.6f; fresh = true;
    for (int e = 0; e < eyes; e++) { VkWriteDescriptorSetAccelerationStructureKHR wa{VK_STRUCTURE_TYPE_WRITE_DESCRIPTOR_SET_ACCELERATION_STRUCTURE_KHR, 0, 1, &world.top.h}; VkWriteDescriptorSet wt{VK_STRUCTURE_TYPE_WRITE_DESCRIPTOR_SET, &wa, eye[e].ds, 0, 0, 1, VK_DESCRIPTOR_TYPE_ACCELERATION_STRUCTURE_KHR}; vkUpdateDescriptorSets(D, 1, &wt, 0, 0); }
  }

  // One picture for every eye, as seen from this head. pixels: where the finished picture goes, both eyes side by side. set holds the light and the style.
  void draw(const Head &head, Push set, uint32_t frame, uint32_t turns, float dt, VkDeviceAddress pixels, float sign = -1, VkDeviceAddress far_ = 0) {
    set.forms = world.forms; set.copies = world.copies; set.wide = world.wide; set.floor = world.eye[1] - 1.6f; set.ground = ground.at; set.frame = frame; set.jitter[0] = halton(frame % 64 + 1, 2) - .5f; set.jitter[1] = halton(frame % 64 + 1, 3) - .5f; set.stride = W * eyes;
    set.numbers = world.numbers; set.many = world.many; set.list = world.list; set.wind *= world.wind; set.before = fresh ? set.now : before; before = set.now;
    if (walk) { walk->x = head.at[0]; walk->z = head.at[2]; walk->apply(world, 60000); meters = walk->along(head.at[0], head.at[2])[0]; walk->say(meters, 2 * tanf(world.wide / 2) / W); walk->step(head.at[0], head.at[2], set.now); set.many = world.many; set.choices = walk->choices.at; set.walks = 1; set.floor = *(float *)ground.p; memcpy(set.eye, head.at, 12); if (set.wind <= 0) set.wind = 1e-4f; }
    begin(); vkCmdResetQueryPool(C, qpool, 0, 10); auto clock = [&](int i) { vkCmdWriteTimestamp(C, VK_PIPELINE_STAGE_ALL_COMMANDS_BIT, qpool, i); }; clock(8);
    set.spare = walk ? 7 : 0; if (set.wind > 0) { vkCmdBindPipeline(C, VK_PIPELINE_BIND_POINT_COMPUTE, step[7]); vkCmdBindDescriptorSets(C, VK_PIPELINE_BIND_POINT_COMPUTE, L, 0, 1, &eye[0].ds, 0, 0); vkCmdPushConstants(C, L, VK_SHADER_STAGE_COMPUTE_BIT, 0, sizeof set, &set); vkCmdDispatch(C, 128, (world.many + 8191) / 8192, 1); barrier(); world.moved(anew || walk); } clock(9);
    for (int e = 0; e < eyes; e++) {
      Eye &y = eye[e]; Head now = head; float side = eyes > 1 ? e ? 1 : -1 : 0; if (side) { float off[3] = {side * ipd / 2, 0, 0}, o[3]; turned(head.turn, off, o); for (int i = 0; i < 3; i++) now.at[i] += o[i]; } if (fresh) y.was = now;
      set.shift[0] = -side * ipd / 2 / plane / tanf(world.wide / 2); set.pixels = pixels + e * W * 4ull; set.far_ = far_ + e * W * 4ull; set.spare = far_ != 0; memcpy(set.turn, now.turn, 16); memcpy(set.eye, now.at, 12); memcpy(set.wasTurn, y.was.turn, 16); memcpy(set.wasEye, y.was.at, 12); y.was = now; if (e) set.frame += 1000003;
      auto run = [&](int i, uint32_t a, uint32_t b, uint32_t level) { set.level = level; vkCmdBindPipeline(C, VK_PIPELINE_BIND_POINT_COMPUTE, step[i]); vkCmdBindDescriptorSets(C, VK_PIPELINE_BIND_POINT_COMPUTE, L, 0, 1, &y.ds, 0, 0); vkCmdPushConstants(C, L, VK_SHADER_STAGE_COMPUTE_BIT, 0, sizeof set, &set); vkCmdDispatch(C, (a + 7) / 8, (b + 7) / 8, 1); barrier(); if (careful) { fprintf(stderr, "step %d …", i); end(); fprintf(stderr, " done\n"); begin(); } };
      clock(e * 4); run(0, w, h, turns); clock(e * 4 + 1);
      NVSDK_NGX_VK_DLSSD_Eval_Params ev{}; ev.pInDiffuseAlbedo = &y.rb; ev.pInSpecularAlbedo = &y.rg; ev.pInNormals = &y.rf; ev.pInColor = &y.rl; ev.pInOutput = &y.rc; ev.pInDepth = &y.rd; ev.pInMotionVectors = &y.rm; ev.pInMotionVectorsReflections = &y.ri; ev.InRenderSubrectDimensions = {w, h}; ev.InMVScaleX = ev.InMVScaleY = 1; ev.InJitterOffsetX = sign * set.jitter[0]; ev.InJitterOffsetY = sign * set.jitter[1]; ev.InReset = fresh; ev.InFrameTimeDeltaInMsec = dt * 1000;
      NGX(NGX_VULKAN_EVALUATE_DLSSD_EXT(C, y.hd, pa, &ev)); barrier(); clock(e * 4 + 2);
      run(1, W, H, 0); run(2, W, H, 0); for (uint32_t k = 0; k < 3; k++) { run(3, y.glare[k * 2].w, y.glare[k * 2].h, k); run(4, y.glare[k * 2].w, y.glare[k * 2].h, k); run(5, y.glare[k * 2].w, y.glare[k * 2].h, k); } run(6, W, H, 0); clock(e * 4 + 3);
    }
    end(); uint64_t ts[8]; vkGetQueryPoolResults(D, qpool, 0, eyes * 4, sizeof ts, ts, 8, VK_QUERY_RESULT_64_BIT | VK_QUERY_RESULT_WAIT_BIT); for (int i = 0; i < 3; i++) { float ms = 0; for (int e = 0; e < eyes; e++) ms += (ts[e * 4 + i + 1] - ts[e * 4 + i]) * tick; took[i] += (ms - took[i]) * (fresh ? 1 : .1f); } uint64_t tw[2]; vkGetQueryPoolResults(D, qpool, 8, 2, sizeof tw, tw, 8, VK_QUERY_RESULT_64_BIT | VK_QUERY_RESULT_WAIT_BIT); { float ms = (tw[1] - tw[0]) * tick; blew += (ms - blew) * (fresh ? 1 : .1f); } fresh = false;
  }
  void close() { if (walk) walk->close(); vkDeviceWaitIdle(D); for (int e = 0; e < eyes; e++) NVSDK_NGX_VULKAN_ReleaseFeature(eye[e].hd); NVSDK_NGX_VULKAN_DestroyParameters(pa); NVSDK_NGX_VULKAN_Shutdown1(D); for (auto p : step) vkDestroyPipeline(D, p, 0); vkDestroyShaderModule(D, mo, 0); closeChip(); }
};
