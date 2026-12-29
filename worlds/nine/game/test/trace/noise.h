// hash, noise and fbm of stage.js, the same numbers, but for 4 or 16 corners at a time.
HERE float hash(vec2 p) { float a = p.x * .1031f, b = p.y * .1031f; a -= floorf(a); b -= floorf(b); float c = a, d = a * (b + 33.33f) + b * (c + 33.33f) + c * (a + 33.33f); a += d; b += d; c += d; float q = (a + b) * c; return q - floorf(q); }
HERE __m512 hash16(__m512 x, __m512 y) {
  const __m512 k = _mm512_set1_ps(.1031f), m = _mm512_set1_ps(33.33f); __m512 a = _mm512_mul_ps(x, k), b = _mm512_mul_ps(y, k); a = _mm512_sub_ps(a, _mm512_floor_ps(a)); b = _mm512_sub_ps(b, _mm512_floor_ps(b));
  __m512 d = _mm512_add_ps(_mm512_add_ps(_mm512_mul_ps(a, _mm512_add_ps(b, m)), _mm512_mul_ps(b, _mm512_add_ps(a, m))), _mm512_mul_ps(a, _mm512_add_ps(a, m)));
  __m512 q = _mm512_mul_ps(_mm512_add_ps(_mm512_add_ps(a, d), _mm512_add_ps(b, d)), _mm512_add_ps(a, d)); return _mm512_sub_ps(q, _mm512_floor_ps(q));
}
HERE float noise(vec2 p) {
  __m128 v = _mm_set_ps(0, 0, p.y, p.x), i = _mm_floor_ps(v), f = _mm_sub_ps(v, i); f = _mm_mul_ps(_mm_mul_ps(f, f), _mm_sub_ps(_mm_set1_ps(3), _mm_add_ps(f, f)));
  const __m128 k = _mm_set1_ps(.1031f), m = _mm_set1_ps(33.33f); __m128 a = _mm_mul_ps(_mm_add_ps(_mm_shuffle_ps(i, i, 0x00), _mm_set_ps(1, 0, 1, 0)), k), b = _mm_mul_ps(_mm_add_ps(_mm_shuffle_ps(i, i, 0x55), _mm_set_ps(1, 1, 0, 0)), k);
  a = _mm_sub_ps(a, _mm_floor_ps(a)); b = _mm_sub_ps(b, _mm_floor_ps(b)); __m128 d = _mm_add_ps(_mm_add_ps(_mm_mul_ps(a, _mm_add_ps(b, m)), _mm_mul_ps(b, _mm_add_ps(a, m))), _mm_mul_ps(a, _mm_add_ps(a, m)));
  __m128 q = _mm_mul_ps(_mm_add_ps(_mm_add_ps(a, d), _mm_add_ps(b, d)), _mm_add_ps(a, d)); q = _mm_sub_ps(q, _mm_floor_ps(q)); alignas(16) float c[4], g[4]; _mm_store_ps(c, q); _mm_store_ps(g, f);
  float l = c[0] + (c[1] - c[0]) * g[0], h = c[2] + (c[3] - c[2]) * g[0]; return l + (h - l) * g[1];
}
HERE float fbm(vec2 p) {                                       // four noises, each with four corners: one row of sixteen
  const __m512 sc = _mm512_set_ps(9, 9, 9, 9, 4.3f, 4.3f, 4.3f, 4.3f, 2.1f, 2.1f, 2.1f, 2.1f, 1, 1, 1, 1), of = _mm512_set_ps(1, 1, 1, 1, 3, 3, 3, 3, 7, 7, 7, 7, 0, 0, 0, 0), wt = _mm512_set_ps(.05f, .05f, .05f, .05f, .13f, .13f, .13f, .13f, .27f, .27f, .27f, .27f, .55f, .55f, .55f, .55f);
  const __m512 dx = _mm512_set_ps(1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0), dy = _mm512_set_ps(1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0), one = _mm512_set1_ps(1), three = _mm512_set1_ps(3);
  __m512 x = _mm512_add_ps(_mm512_mul_ps(_mm512_set1_ps(p.x), sc), of), y = _mm512_add_ps(_mm512_mul_ps(_mm512_set1_ps(p.y), sc), of), i = _mm512_floor_ps(x), j = _mm512_floor_ps(y), f = _mm512_sub_ps(x, i), g = _mm512_sub_ps(y, j);
  f = _mm512_mul_ps(_mm512_mul_ps(f, f), _mm512_sub_ps(three, _mm512_add_ps(f, f))); g = _mm512_mul_ps(_mm512_mul_ps(g, g), _mm512_sub_ps(three, _mm512_add_ps(g, g)));
  __m512 wx = _mm512_mask_blend_ps(0xAAAA, _mm512_sub_ps(one, f), f), wy = _mm512_mask_blend_ps(0xCCCC, _mm512_sub_ps(one, g), g);
  return _mm512_reduce_add_ps(_mm512_mul_ps(_mm512_mul_ps(_mm512_mul_ps(hash16(_mm512_add_ps(i, dx), _mm512_add_ps(j, dy)), wx), wy), wt));
}
