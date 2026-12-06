"use strict";

// SharpView's WebGL 2 port of AMD FSR 1, commit 16853f2fa92499141a8fde3f65dd1a9fff22e328.
// https://github.com/skateddu/sharpview-fsr-video-upscaler
// See fsr1-LICENSE.txt for both MIT notices. Game framebuffers share the same Y origin.
const FSR1_VERTEX = `#version 300 es
// A triangle covering the whole viewport, without a vertex buffer.
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;
const FSR1_HEADER = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D u_in;
uniform vec2 u_outSize;
out vec4 fragColor;

vec2 outPos() { return gl_FragCoord.xy; }
float luma(vec3 c) { return c.b * 0.5 + (c.r * 0.5 + c.g); }

`;
const FSR1_EASU = FSR1_HEADER + `/*
 * FSR 1 EASU (Edge Adaptive Spatial Upsampling).
 * Port of the fp32 path of ffx_fsr1.h (AMD, MIT license, see fsr1-LICENSE.txt),
 * using texelFetch instead of textureGather, which WebGL2 lacks.
 */

uniform vec2 u_inSize;    // source size in pixels

vec3 fetch(ivec2 p) {
  p = clamp(p, ivec2(0), ivec2(u_inSize) - 1);
  return clamp(texelFetch(u_in, p, 0).rgb, 0.0, 1.0);
}

// Replaces the APrxLoRcp approximations; the max avoids 0 * inf = NaN on flat areas.
float rcpSafe(float x) {
  return 1.0 / max(x, 1.0e-8);
}

/* Accumulates edge direction and length for one of the 4 center texels.
   lA up, lB left, lC center, lD right, lE down; w bilinear weight. */
void easuSet(inout vec2 dir, inout float len, float w,
             float lA, float lB, float lC, float lD, float lE) {
  float dc = lD - lC;
  float cb = lC - lB;
  float lenX = rcpSafe(max(abs(dc), abs(cb)));
  float dirX = lD - lB;
  dir.x += dirX * w;
  lenX = clamp(abs(dirX) * lenX, 0.0, 1.0);
  lenX *= lenX;
  len += lenX * w;

  float ec = lE - lC;
  float ca = lC - lA;
  float lenY = rcpSafe(max(abs(ec), abs(ca)));
  float dirY = lE - lA;
  dir.y += dirY * w;
  lenY = clamp(abs(dirY) * lenY, 0.0, 1.0);
  lenY *= lenY;
  len += lenY * w;
}

// One tap of the approximate Lanczos-2 filter, rotated and stretched along the edge.
void easuTap(inout vec3 aC, inout float aW, vec2 off, vec2 dir, vec2 len2,
             float lob, float clp, vec3 c) {
  vec2 v = vec2(off.x * dir.x + off.y * dir.y, off.x * -dir.y + off.y * dir.x);
  v *= len2;
  float d2 = min(dot(v, v), clp);
  float wB = 2.0 / 5.0 * d2 - 1.0;
  float wA = lob * d2 - 1.0;
  wB *= wB;
  wA *= wA;
  wB = 25.0 / 16.0 * wB - (25.0 / 16.0 - 1.0);
  float w = wB * wA;
  aC += c * w;
  aW += w;
}

void main() {
  vec2 p = outPos();

  vec2 pp = p * (u_inSize / u_outSize) - 0.5;
  vec2 fp = floor(pp);
  pp -= fp;
  ivec2 o = ivec2(fp);

  /* 12-tap footprint:
        b c
      e f g h
      i j k l
        n o    */
  vec3 bC = fetch(o + ivec2( 0, -1));
  vec3 cC = fetch(o + ivec2( 1, -1));
  vec3 eC = fetch(o + ivec2(-1,  0));
  vec3 fC = fetch(o + ivec2( 0,  0));
  vec3 gC = fetch(o + ivec2( 1,  0));
  vec3 hC = fetch(o + ivec2( 2,  0));
  vec3 iC = fetch(o + ivec2(-1,  1));
  vec3 jC = fetch(o + ivec2( 0,  1));
  vec3 kC = fetch(o + ivec2( 1,  1));
  vec3 lC = fetch(o + ivec2( 2,  1));
  vec3 nC = fetch(o + ivec2( 0,  2));
  vec3 oC = fetch(o + ivec2( 1,  2));

  float bL = luma(bC), cL = luma(cC), eL = luma(eC), fL = luma(fC);
  float gL = luma(gC), hL = luma(hC), iL = luma(iC), jL = luma(jC);
  float kL = luma(kC), lL = luma(lC), nL = luma(nC), oL = luma(oC);

  vec2 dir = vec2(0.0);
  float len = 0.0;
  easuSet(dir, len, (1.0 - pp.x) * (1.0 - pp.y), bL, eL, fL, gL, jL);
  easuSet(dir, len, pp.x * (1.0 - pp.y),         cL, fL, gL, hL, kL);
  easuSet(dir, len, (1.0 - pp.x) * pp.y,         fL, iL, jL, kL, nL);
  easuSet(dir, len, pp.x * pp.y,                 gL, jL, kL, lL, oL);

  // Normalize the direction; with no gradient use (1, 0).
  vec2 dir2 = dir * dir;
  float dirR = dir2.x + dir2.y;
  bool zro = dirR < 1.0 / 32768.0;
  dirR = zro ? 1.0 : inversesqrt(dirR);
  dir.x = zro ? 1.0 : dir.x;
  dir *= dirR;

  // Kernel shape: more stretched, with a smaller negative lobe, on sharp edges.
  len = len * 0.5;
  len *= len;
  float stretch = dot(dir, dir) / max(abs(dir.x), abs(dir.y));
  vec2 len2 = vec2(1.0 + (stretch - 1.0) * len, 1.0 - 0.5 * len);
  float lob = 0.5 + ((1.0 / 4.0 - 0.04) - 0.5) * len;
  float clp = 1.0 / lob;

  vec3 aC = vec3(0.0);
  float aW = 0.0;
  easuTap(aC, aW, vec2( 0.0, -1.0) - pp, dir, len2, lob, clp, bC);
  easuTap(aC, aW, vec2( 1.0, -1.0) - pp, dir, len2, lob, clp, cC);
  easuTap(aC, aW, vec2(-1.0,  1.0) - pp, dir, len2, lob, clp, iC);
  easuTap(aC, aW, vec2( 0.0,  1.0) - pp, dir, len2, lob, clp, jC);
  easuTap(aC, aW, vec2( 0.0,  0.0) - pp, dir, len2, lob, clp, fC);
  easuTap(aC, aW, vec2(-1.0,  0.0) - pp, dir, len2, lob, clp, eC);
  easuTap(aC, aW, vec2( 1.0,  1.0) - pp, dir, len2, lob, clp, kC);
  easuTap(aC, aW, vec2( 2.0,  1.0) - pp, dir, len2, lob, clp, lC);
  easuTap(aC, aW, vec2( 2.0,  0.0) - pp, dir, len2, lob, clp, hC);
  easuTap(aC, aW, vec2( 1.0,  0.0) - pp, dir, len2, lob, clp, gC);
  easuTap(aC, aW, vec2( 1.0,  2.0) - pp, dir, len2, lob, clp, oC);
  easuTap(aC, aW, vec2( 0.0,  2.0) - pp, dir, len2, lob, clp, nC);

  // Deringing: clamp to the range of the 4 nearest texels.
  vec3 mn = min(min(fC, gC), min(jC, kC));
  vec3 mx = max(max(fC, gC), max(jC, kC));
  vec3 bilinear = mix(mix(fC, gC, pp.x), mix(jC, kC, pp.x), pp.y);
  fragColor = vec4(clamp(aW > 1.0e-5 ? aC / aW : bilinear, mn, mx), 1.0);
}
`;
const FSR1_RCAS = FSR1_HEADER + `/*
 * FSR 1 RCAS (Robust Contrast Adaptive Sharpening).
 * Port of the fp32 path of ffx_fsr1.h (AMD, MIT license, see fsr1-LICENSE.txt).
 * Works 1:1: u_in has the same size as the output.
 */

uniform float u_sharpness;  // 0..1: 1.0 = maximum sharpening (exp2(-stops) in the AMD original)
uniform bool u_denoise;     // less sharpening on noise (useful on compressed video)

#define FSR_RCAS_LIMIT (0.25 - (1.0 / 16.0))

vec3 fetch(ivec2 p) {
  p = clamp(p, ivec2(0), ivec2(u_outSize) - 1);
  // RCAS produces NaN with negative input: clamp to [0, 1].
  return clamp(texelFetch(u_in, p, 0).rgb, 0.0, 1.0);
}

void main() {
  vec2 p = outPos();
  ivec2 sp = ivec2(p);

  /*   b
     d e f
       h   */
  vec3 b = fetch(sp + ivec2( 0, -1));
  vec3 d = fetch(sp + ivec2(-1,  0));
  vec3 e = fetch(sp);
  vec3 f = fetch(sp + ivec2( 1,  0));
  vec3 h = fetch(sp + ivec2( 0,  1));

  vec3 mn4 = min(min(b, d), min(f, h));
  vec3 mx4 = max(max(b, d), max(f, h));

  // Largest lobe that keeps the result within [0, 1].
  vec2 peakC = vec2(1.0, -4.0);
  vec3 hitMin = min(mn4, e) / max(4.0 * mx4, 1.0e-5);
  vec3 hitMax = (peakC.x - max(mx4, e)) / min(4.0 * mn4 + peakC.y, -1.0e-5);
  vec3 lobeRGB = max(-hitMin, hitMax);
  float lobe = max(-FSR_RCAS_LIMIT, min(max(lobeRGB.r, max(lobeRGB.g, lobeRGB.b)), 0.0)) * u_sharpness;

  if (u_denoise) {
    float bL = luma(b), dL = luma(d), eL = luma(e), fL = luma(f), hL = luma(h);
    float nz = 0.25 * bL + 0.25 * dL + 0.25 * fL + 0.25 * hL - eL;
    float range = max(max(max(bL, dL), max(eL, fL)), hL) - min(min(min(bL, dL), min(eL, fL)), hL);
    nz = clamp(abs(nz) / max(range, 1.0e-5), 0.0, 1.0);
    lobe *= -0.5 * nz + 1.0;
  }

  vec3 c = (lobe * (b + d + f + h) + e) / (4.0 * lobe + 1.0);
  fragColor = vec4(c, 1.0);
}
`;

class Fsr1Pass {
  constructor(gl){
    this.gl=gl;
    const vertex=compile(gl,gl.VERTEX_SHADER,FSR1_VERTEX);
    try{
      this.easu=this.link(vertex,FSR1_EASU);
      this.rcas=this.link(vertex,FSR1_RCAS);
    }catch(error){
      if(this.easu)gl.deleteProgram(this.easu.program);
      throw error;
    }finally{
      gl.deleteShader(vertex);
    }
  }
  link(vertex,source){
    const gl=this.gl;
    const fragment=compile(gl,gl.FRAGMENT_SHADER,source);
    const program=gl.createProgram();
    try{
      gl.attachShader(program,vertex);
      gl.attachShader(program,fragment);
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
      return {
        program,
        input:gl.getUniformLocation(program,"u_in"),
        inputSize:gl.getUniformLocation(program,"u_inSize"),
        outputSize:gl.getUniformLocation(program,"u_outSize"),
        sharpness:gl.getUniformLocation(program,"u_sharpness"),
        denoise:gl.getUniformLocation(program,"u_denoise")
      };
    }catch(error){
      gl.deleteProgram(program);
      throw error;
    }finally{
      gl.deleteShader(fragment);
    }
  }
  prepare(width,height){
    if(this.width===width&&this.height===height)return;
    const gl=this.gl;
    this.texture??=gl.createTexture();
    this.target??=gl.createFramebuffer();
    if(!this.texture||!this.target)throw new Error("Unable to allocate the FSR 1 output");
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,this.texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.texture,0);
    const complete=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    if(!complete)throw new Error("FSR 1 output framebuffer is incomplete");
    this.width=width;
    this.height=height;
  }
  releaseTarget(){
    if(!this.texture&&!this.target)return;
    const gl=this.gl;
    gl.deleteTexture(this.texture);
    gl.deleteFramebuffer(this.target);
    this.texture=this.target=null;
    this.width=this.height=0;
  }
  release(){
    this.releaseTarget();
    this.gl.deleteProgram(this.easu.program);
    this.gl.deleteProgram(this.rcas.program);
  }
  draw(pass,texture,target){
    const gl=this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);
    gl.useProgram(pass.program);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.uniform1i(pass.input,0);
    gl.uniform2f(pass.outputSize,this.width,this.height);
  }
  present(texture,sceneWidth,sceneHeight,sharpness){
    const gl=this.gl;
    gl.viewport(0,0,this.width,this.height);
    gl.disable(gl.DEPTH_TEST);
    gl.activeTexture(gl.TEXTURE0);
    this.draw(this.easu,texture,this.target);
    gl.uniform2f(this.easu.inputSize,sceneWidth,sceneHeight);
    gl.drawArrays(gl.TRIANGLES,0,3);
    this.draw(this.rcas,this.texture,null);
    gl.uniform1f(this.rcas.sharpness,sharpness);
    gl.uniform1i(this.rcas.denoise,1);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DEPTH_TEST);
  }
}
