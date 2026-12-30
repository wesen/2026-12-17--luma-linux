// Path traces one exported scene on the graphics chip, with Vulkan ray queries and no window.
//   ./trace scenes/bloom out/bloom [paths per pixel] [name=value …]     names: mist glow moon sky W H side round grass motes ink light
// It writes bloom.light, and with ink (how often the pen draws each pixel) also bloom-comic.light
// Both are raw light: width, height, then three floats for each pixel. develop.cpp makes a picture of it.
#include "world.hpp"

int main(int n, char **v) {
  if (n < 3) { fprintf(stderr, "./trace scenes/bloom out/bloom [paths] [name=value …]\n"); return 2; }
  std::string scene = v[1]; int paths = 256; Push push{}; push.mist = .012f; push.glow = 3; push.moon = .5f; push.sky = .5f; uint32_t W = 0, H = 0; float side = 0; int round = 4; float grass = 1, motes = 1; int ink = 48; push.light = 1;
  for (int i = 3; i < n; i++) { std::string a = v[i]; size_t e = a.find('='); if (e == a.npos) { paths = atoi(v[i]); continue; } std::string k = a.substr(0, e); float x = atof(a.c_str() + e + 1);
    if (k == "mist") push.mist = x; else if (k == "glow") push.glow = x; else if (k == "moon") push.moon = x; else if (k == "sky") push.sky = x; else if (k == "W") W = x; else if (k == "H") H = x; else if (k == "side") side = x; else if (k == "round") round = x; else if (k == "grass") grass = x; else if (k == "motes") motes = x; else if (k == "ink") ink = x; else if (k == "light") push.light = x; else { fprintf(stderr, "what is %s?\n", k.c_str()); return 2; } }

  openChip(); World world = load(scene, grass, motes, round); push.forms = world.forms; push.copies = world.copies; push.now = push.before = world.time; push.wind = 0;          // a still picture shows the world without wind, as the photographs of the page do
  push.wide = world.wide; memcpy(push.eye, world.eye, 12); push.floor = world.eye[1] - 1.6f; memcpy(push.turn, world.turn, 16); if (!W) W = world.W; if (!H) H = world.H; auto begun = std::chrono::steady_clock::now();
  if (side) { float *q = push.turn; float x = 1 - 2 * (q[1] * q[1] + q[2] * q[2]), y = 2 * (q[0] * q[1] + q[3] * q[2]), z = 2 * (q[0] * q[2] - q[3] * q[1]); push.eye[0] += side * x; push.eye[1] += side * y; push.eye[2] += side * z; }      // the other eye

  // The picture that is summed up, and the program.
  VkImageCreateInfo ci{VK_STRUCTURE_TYPE_IMAGE_CREATE_INFO}; ci.imageType = VK_IMAGE_TYPE_2D; ci.format = VK_FORMAT_R32G32B32A32_SFLOAT; ci.extent = {W, H, 1}; ci.mipLevels = ci.arrayLayers = 1; ci.samples = VK_SAMPLE_COUNT_1_BIT; ci.usage = VK_IMAGE_USAGE_STORAGE_BIT | VK_IMAGE_USAGE_TRANSFER_SRC_BIT; VkImageSubresourceRange sr{VK_IMAGE_ASPECT_COLOR_BIT, 0, 1, 0, 1}; VkImage im[3]; VkImageView iv[3];
  for (int i = 0; i < 3; i++) {
    OK(vkCreateImage(D, &ci, 0, &im[i])); VkMemoryRequirements mq; vkGetImageMemoryRequirements(D, im[i], &mq); VkMemoryAllocateInfo ma{VK_STRUCTURE_TYPE_MEMORY_ALLOCATE_INFO, 0, mq.size, memoryFor(mq.memoryTypeBits, 1)}; VkDeviceMemory dm; OK(vkAllocateMemory(D, &ma, 0, &dm)); OK(vkBindImageMemory(D, im[i], dm, 0));
    VkImageViewCreateInfo vi{VK_STRUCTURE_TYPE_IMAGE_VIEW_CREATE_INFO, 0, 0, im[i], VK_IMAGE_VIEW_TYPE_2D, ci.format, {}, sr}; OK(vkCreateImageView(D, &vi, 0, &iv[i]));
    begin(); VkImageMemoryBarrier mb{VK_STRUCTURE_TYPE_IMAGE_MEMORY_BARRIER, 0, 0, VK_ACCESS_SHADER_WRITE_BIT, VK_IMAGE_LAYOUT_UNDEFINED, VK_IMAGE_LAYOUT_GENERAL, 0, 0, im[i], sr}; vkCmdPipelineBarrier(C, 1, VK_PIPELINE_STAGE_COMPUTE_SHADER_BIT, 0, 0, 0, 0, 0, 1, &mb); end();
  }
  VkDescriptorSetLayoutBinding lb[4] = {{0, VK_DESCRIPTOR_TYPE_ACCELERATION_STRUCTURE_KHR, 1, VK_SHADER_STAGE_COMPUTE_BIT}, {1, VK_DESCRIPTOR_TYPE_STORAGE_IMAGE, 1, VK_SHADER_STAGE_COMPUTE_BIT}, {2, VK_DESCRIPTOR_TYPE_STORAGE_IMAGE, 1, VK_SHADER_STAGE_COMPUTE_BIT}, {3, VK_DESCRIPTOR_TYPE_STORAGE_IMAGE, 1, VK_SHADER_STAGE_COMPUTE_BIT}}; VkDescriptorSetLayoutCreateInfo lc{VK_STRUCTURE_TYPE_DESCRIPTOR_SET_LAYOUT_CREATE_INFO, 0, 0, 4, lb}; VkDescriptorSetLayout dl; OK(vkCreateDescriptorSetLayout(D, &lc, 0, &dl));
  VkDescriptorPoolSize sz[2] = {{VK_DESCRIPTOR_TYPE_ACCELERATION_STRUCTURE_KHR, 1}, {VK_DESCRIPTOR_TYPE_STORAGE_IMAGE, 3}}; VkDescriptorPoolCreateInfo dp{VK_STRUCTURE_TYPE_DESCRIPTOR_POOL_CREATE_INFO, 0, 0, 1, 2, sz}; VkDescriptorPool dpo; OK(vkCreateDescriptorPool(D, &dp, 0, &dpo)); VkDescriptorSetAllocateInfo da{VK_STRUCTURE_TYPE_DESCRIPTOR_SET_ALLOCATE_INFO, 0, dpo, 1, &dl}; VkDescriptorSet ds; OK(vkAllocateDescriptorSets(D, &da, &ds));
  VkWriteDescriptorSetAccelerationStructureKHR wa{VK_STRUCTURE_TYPE_WRITE_DESCRIPTOR_SET_ACCELERATION_STRUCTURE_KHR, 0, 1, &world.top.h}; VkWriteDescriptorSet wt{VK_STRUCTURE_TYPE_WRITE_DESCRIPTOR_SET, &wa, ds, 0, 0, 1, VK_DESCRIPTOR_TYPE_ACCELERATION_STRUCTURE_KHR}; vkUpdateDescriptorSets(D, 1, &wt, 0, 0);
  for (uint32_t i = 0; i < 3; i++) { VkDescriptorImageInfo ii{0, iv[i], VK_IMAGE_LAYOUT_GENERAL}; VkWriteDescriptorSet wi{VK_STRUCTURE_TYPE_WRITE_DESCRIPTOR_SET, 0, ds, i + 1, 0, 1, VK_DESCRIPTOR_TYPE_STORAGE_IMAGE, &ii}; vkUpdateDescriptorSets(D, 1, &wi, 0, 0); }
  static_assert(sizeof(Push) == 192 && sizeof(Copy) == 104 && sizeof(Form) == 48);
  VkPushConstantRange pr{VK_SHADER_STAGE_COMPUTE_BIT, 0, sizeof(Push)}; VkPipelineLayoutCreateInfo pl{VK_STRUCTURE_TYPE_PIPELINE_LAYOUT_CREATE_INFO, 0, 0, 1, &dl, 1, &pr}; VkPipelineLayout L; OK(vkCreatePipelineLayout(D, &pl, 0, &L));
  FILE *sf = fopen((scene + "/trace.spv").c_str(), "rb"); if (!sf) { fprintf(stderr, "no program: run build.sh first\n"); return 1; } fseek(sf, 0, SEEK_END); std::vector<uint32_t> code(ftell(sf) / 4); rewind(sf); if (fread(code.data(), 4, code.size(), sf) != code.size()) return 1;
  VkShaderModuleCreateInfo sm{VK_STRUCTURE_TYPE_SHADER_MODULE_CREATE_INFO, 0, 0, code.size() * 4, code.data()}; VkShaderModule mo; OK(vkCreateShaderModule(D, &sm, 0, &mo)); VkComputePipelineCreateInfo cp{VK_STRUCTURE_TYPE_COMPUTE_PIPELINE_CREATE_INFO}; cp.stage = {VK_STRUCTURE_TYPE_PIPELINE_SHADER_STAGE_CREATE_INFO, 0, 0, VK_SHADER_STAGE_COMPUTE_BIT, mo, "main"}; cp.layout = L; VkPipeline pi; begun = std::chrono::steady_clock::now(); OK(vkCreateComputePipelines(D, 0, 1, &cp, 0, &pi)); printf("program ready after %.1f s\n", since(begun));
  begun = std::chrono::steady_clock::now();
  auto run = [&](int times) { for (int i = 0; i < times; i++) { push.frame = i; begin(); vkCmdBindPipeline(C, VK_PIPELINE_BIND_POINT_COMPUTE, pi); vkCmdBindDescriptorSets(C, VK_PIPELINE_BIND_POINT_COMPUTE, L, 0, 1, &ds, 0, 0); vkCmdPushConstants(C, L, VK_SHADER_STAGE_COMPUTE_BIT, 0, sizeof push, &push); vkCmdDispatch(C, (W + 7) / 8, (H + 7) / 8, 1); barrier(); end(); } };
  Buffer out = buffer(W * H * 16ull, true); auto save = [&](VkImage from, std::string name) {
    begin(); VkBufferImageCopy bc{0, 0, 0, {VK_IMAGE_ASPECT_COLOR_BIT, 0, 0, 1}, {0, 0, 0}, {W, H, 1}}; vkCmdCopyImageToBuffer(C, from, VK_IMAGE_LAYOUT_GENERAL, out.b, 1, &bc); barrier(); end();
    float *px = (float *)out.p; std::vector<float> light(W * H * 3ull); for (size_t i = 0; i < W * (size_t)H; i++) for (int c = 0; c < 3; c++) light[i * 3 + c] = px[i * 4 + c] / px[i * 4 + 3];
    FILE *o = fopen(name.c_str(), "wb"); if (!o) { fprintf(stderr, "cannot write %s\n", name.c_str()); exit(1); } fwrite(&W, 4, 1, o); fwrite(&H, 4, 1, o); fwrite(light.data(), 4, light.size(), o); fclose(o);
  };
  std::string name = v[2]; run(paths); double took = since(begun); save(im[0], name + ".light"); begun = std::chrono::steady_clock::now();
  if (ink) { push.drawing = 1; run(ink); save(im[2], name + "-comic.light"); }
  printf("%d paths for each of %u x %u pixels in %.1f s, and the pen in %.1f s\n", paths, W, H, took, since(begun));
  // The driver goes on improving the program in the background. Without a proper end it crashes on the way out.
  vkDeviceWaitIdle(D); vkDestroyPipeline(D, pi, 0); vkDestroyShaderModule(D, mo, 0); closeChip();
}
