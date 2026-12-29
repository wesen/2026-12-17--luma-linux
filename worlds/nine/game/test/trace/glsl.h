// The words of the graphics card in C++, so that the tracer of the page (site/lib/paths.js) can be compiled for the processor as it stands.
// Only what paths.js and the marks of stage.js use is here. Numbers such as 1. have to be floats: compile with -fsingle-precision-constant.
#pragma once
typedef uint32_t uint;
#define INOUT(T) T &
#define OUT(T) T &
#define highp
#define in
#define HERE static inline

struct vec2; struct vec3; struct vec4;
struct ivec2 { int x, y; ivec2() {} ivec2(int a, int b) : x(a), y(b) {} explicit ivec2(const vec2 &q); };
struct uvec4 { uint x, y, z, w; uvec4() {} explicit uvec4(uint a) : x(a), y(a), z(a), w(a) {} uvec4(uint a, uint b, uint c, uint d) : x(a), y(b), z(c), w(d) {} };
template <class V, int A, int B> struct S2 { float v[1]; operator vec2() const; void operator=(vec2 q); void operator*=(float k) { v[A] *= k; v[B] *= k; } void operator+=(vec2 q); };
template <class V, int A, int B, int C> struct S3 { float v[1]; operator vec3() const; void operator=(vec3 q); };

struct vec2 {
  union { struct { float x, y; }; S2<vec2, 1, 0> yx; S2<vec2, 0, 0> xx; S2<vec2, 1, 1> yy; S3<vec2, 0, 1, 0> xyx; S2<vec2, 0, 1> xy; };
  vec2() {} explicit vec2(float a) : x(a), y(a) {} vec2(float a, float b) : x(a), y(b) {}
  explicit vec2(int a, int b) : x(float(a)), y(float(b)) {} explicit vec2(ivec2 q) : x(float(q.x)), y(float(q.y)) {}
  float &operator[](int i) { return (&x)[i]; } float operator[](int i) const { return (&x)[i]; }
};
struct vec3 {
  union { struct { float x, y, z; }; struct { float r, g, b; }; S2<vec3, 0, 1> xy; S2<vec3, 0, 2> xz; S2<vec3, 2, 1> zy; S2<vec3, 1, 2> yz; S2<vec3, 1, 0> yx; S2<vec3, 2, 0> zx; S3<vec3, 0, 1, 0> xyx; S3<vec3, 1, 2, 0> yzx; S3<vec3, 2, 0, 1> zxy; S3<vec3, 0, 1, 2> xyz; S3<vec3, 0, 1, 2> rgb; };
  vec3() {} explicit vec3(float a) : x(a), y(a), z(a) {} vec3(float a, float b, float c) : x(a), y(b), z(c) {}
  vec3(vec2 a, float c) : x(a.x), y(a.y), z(c) {} vec3(float a, vec2 b) : x(a), y(b.x), z(b.y) {}
  float &operator[](int i) { return (&x)[i]; } float operator[](int i) const { return (&x)[i]; }
};
struct vec4 {
  union { struct { float x, y, z, w; }; struct { float r, g, b, a; }; S2<vec4, 0, 1> xy; S2<vec4, 1, 2> yz; S2<vec4, 2, 3> zw; S2<vec4, 0, 2> xz; S3<vec4, 0, 1, 2> xyz; S3<vec4, 0, 1, 2> rgb; };
  vec4() {} explicit vec4(float q) : x(q), y(q), z(q), w(q) {} vec4(float a, float b, float c, float d) : x(a), y(b), z(c), w(d) {}
  vec4(vec3 q, float d) : x(q.x), y(q.y), z(q.z), w(d) {} vec4(vec2 p, vec2 q) : x(p.x), y(p.y), z(q.x), w(q.y) {} vec4(vec2 p, float c, float d) : x(p.x), y(p.y), z(c), w(d) {}
  float &operator[](int i) { return (&x)[i]; } float operator[](int i) const { return (&x)[i]; }
};
inline ivec2::ivec2(const vec2 &q) : x(int(q.x)), y(int(q.y)) {}
template <class V, int A, int B> inline S2<V, A, B>::operator vec2() const { const float *p = v; return vec2(p[A], p[B]); }
template <class V, int A, int B> inline void S2<V, A, B>::operator=(vec2 q) { float *p = v; p[A] = q.x; p[B] = q.y; }
template <class V, int A, int B> inline void S2<V, A, B>::operator+=(vec2 q) { float *p = v; p[A] += q.x; p[B] += q.y; }
template <class V, int A, int B, int C> inline S3<V, A, B, C>::operator vec3() const { const float *p = v; return vec3(p[A], p[B], p[C]); }
template <class V, int A, int B, int C> inline void S3<V, A, B, C>::operator=(vec3 q) { float *p = v; p[A] = q.x; p[B] = q.y; p[C] = q.z; }

#define OPS(V, E) \
  HERE V operator+(V a, V b) { return E(+); } HERE V operator-(V a, V b) { return E(-); } HERE V operator*(V a, V b) { return E(*); } HERE V operator/(V a, V b) { return E(/); } \
  HERE V operator+(V a, float k) { V b(k); return E(+); } HERE V operator-(V a, float k) { V b(k); return E(-); } HERE V operator*(V a, float k) { V b(k); return E(*); } HERE V operator/(V a, float k) { V b(1.f / k); return E(*); } \
  HERE V operator+(float k, V b) { V a(k); return E(+); } HERE V operator-(float k, V b) { V a(k); return E(-); } HERE V operator*(float k, V b) { V a(k); return E(*); } HERE V operator/(float k, V b) { V a(k); return E(/); } \
  HERE V operator-(V a) { V b(-1.f); return E(*); } \
  HERE V &operator+=(V &a, V b) { a = a + b; return a; } HERE V &operator-=(V &a, V b) { a = a - b; return a; } HERE V &operator*=(V &a, V b) { a = a * b; return a; } HERE V &operator/=(V &a, V b) { a = a / b; return a; } \
  HERE V &operator+=(V &a, float b) { a = a + b; return a; } HERE V &operator-=(V &a, float b) { a = a - b; return a; } HERE V &operator*=(V &a, float b) { a = a * b; return a; } HERE V &operator/=(V &a, float b) { a = a / b; return a; }
#define E2(o) vec2(a.x o b.x, a.y o b.y)
#define E3(o) vec3(a.x o b.x, a.y o b.y, a.z o b.z)
#define E4(o) vec4(a.x o b.x, a.y o b.y, a.z o b.z, a.w o b.w)
OPS(vec2, E2) OPS(vec3, E3) OPS(vec4, E4)

HERE float fract(float a) { return a - floorf(a); }
HERE float floor(float a) { return floorf(a); }
HERE float mod(float a, float b) { return a - b * floorf(a / b); }
HERE float min(float a, float b) { return a < b ? a : b; }
HERE float max(float a, float b) { return a > b ? a : b; }
HERE int min(int a, int b) { return a < b ? a : b; }
HERE int max(int a, int b) { return a > b ? a : b; }
HERE float clamp(float v, float a, float b) { return v < a ? a : v > b ? b : v; }
HERE int clamp(int v, int a, int b) { return v < a ? a : v > b ? b : v; }
HERE float step(float e, float v) { return v < e ? 0.f : 1.f; }
HERE float smoothstep(float a, float b, float v) { float t = clamp((v - a) / (b - a), 0.f, 1.f); return t * t * (3.f - 2.f * t); }
HERE float mix(float a, float b, float t) { return a + (b - a) * t; }
HERE float sign(float a) { return a > 0.f ? 1.f : a < 0.f ? -1.f : 0.f; }
HERE float inversesqrt(float a) { return 1.f / sqrtf(a); }
HERE float exp2(float a) { return exp2f(a); }
HERE float log2(float a) { return log2f(a); }
HERE float sqrt(float a) { return sqrtf(a); }
HERE float exp(float a) { return expf(a); }
HERE float log(float a) { return logf(a); }
HERE float pow(float a, float b) { return powf(a, b); }
HERE float sin(float a) { return sinf(a); }
HERE float cos(float a) { return cosf(a); }
HERE float acos(float a) { return acosf(a); }
HERE float asin(float a) { return asinf(a); }
HERE float atan(float a) { return atanf(a); }
HERE float atan(float a, float b) { return atan2f(a, b); }
HERE float abs(float a) { return fabsf(a); }
HERE float degrees(float a) { return a * 57.29577951f; }
HERE float radians(float a) { return a * .01745329252f; }
#define EACH1(f) HERE vec2 f(vec2 a) { return vec2(f(a.x), f(a.y)); } HERE vec3 f(vec3 a) { return vec3(f(a.x), f(a.y), f(a.z)); } HERE vec4 f(vec4 a) { return vec4(f(a.x), f(a.y), f(a.z), f(a.w)); }
EACH1(fract) EACH1(floor) EACH1(abs) EACH1(sqrt) EACH1(exp) EACH1(sign) EACH1(sin) EACH1(cos)
#define EACH2(f) HERE vec2 f(vec2 a, vec2 b) { return vec2(f(a.x, b.x), f(a.y, b.y)); } HERE vec3 f(vec3 a, vec3 b) { return vec3(f(a.x, b.x), f(a.y, b.y), f(a.z, b.z)); } HERE vec4 f(vec4 a, vec4 b) { return vec4(f(a.x, b.x), f(a.y, b.y), f(a.z, b.z), f(a.w, b.w)); }
EACH2(min) EACH2(max) EACH2(pow) EACH2(mod) EACH2(step)
HERE vec3 min(vec3 a, float b) { return min(a, vec3(b)); } HERE vec3 max(vec3 a, float b) { return max(a, vec3(b)); } HERE vec2 min(vec2 a, float b) { return min(a, vec2(b)); } HERE vec2 max(vec2 a, float b) { return max(a, vec2(b)); }
HERE vec2 clamp(vec2 a, float l, float h) { return vec2(clamp(a.x, l, h), clamp(a.y, l, h)); } HERE vec3 clamp(vec3 a, float l, float h) { return vec3(clamp(a.x, l, h), clamp(a.y, l, h), clamp(a.z, l, h)); } HERE vec4 clamp(vec4 a, float l, float h) { return vec4(clamp(a.x, l, h), clamp(a.y, l, h), clamp(a.z, l, h), clamp(a.w, l, h)); }
HERE vec2 mix(vec2 a, vec2 b, float t) { return a + (b - a) * t; } HERE vec3 mix(vec3 a, vec3 b, float t) { return a + (b - a) * t; } HERE vec3 mix(vec3 a, vec3 b, vec3 t) { return a + (b - a) * t; } HERE vec4 mix(vec4 a, vec4 b, float t) { return a + (b - a) * t; }
HERE float dot(vec2 a, vec2 b) { return a.x * b.x + a.y * b.y; } HERE float dot(vec3 a, vec3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; } HERE float dot(vec4 a, vec4 b) { return a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w; }
HERE float length(vec2 a) { return sqrtf(dot(a, a)); } HERE float length(vec3 a) { return sqrtf(dot(a, a)); } HERE float length(float a) { return fabsf(a); }
HERE float distance(vec2 a, vec2 b) { return length(a - b); } HERE float distance(vec3 a, vec3 b) { return length(a - b); }
HERE vec2 normalize(vec2 a) { return a * (1.f / sqrtf(dot(a, a))); } HERE vec3 normalize(vec3 a) { return a * (1.f / sqrtf(dot(a, a))); }
HERE vec3 cross(vec3 a, vec3 b) { return vec3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
HERE vec3 reflect(vec3 i, vec3 n) { return i - n * (2.f * dot(n, i)); }
struct mat2 { float a, b, c, d; mat2(float p, float q, float r, float s) : a(p), b(q), c(r), d(s) {} };
HERE vec2 operator*(mat2 m, vec2 v) { return vec2(m.a * v.x + m.c * v.y, m.b * v.x + m.d * v.y); }
HERE uint floatBitsToUint(float f) { uint u; memcpy(&u, &f, 4); return u; }
