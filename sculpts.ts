import * as T from "three";

function lathe(profile: number[][], sides = 48) {
  return new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    sides,
  );
}

// Dimensions are relative to one grid interval. The anchor sits 0.4 above the board.
export const headHeight = 0.69;
function pawn(theme: number) {
  const profile = [
    [0, -0.39],
    [0.335, -0.39],
    [0.36, -0.38],
    [0.37, -0.355],
    [0.37, -0.316],
    [0.36, -0.303],
    [0.344, -0.298],
    [0.36, -0.29],
    [0.368, -0.275],
    [0.368, -0.21],
    [0.362, -0.196],
    [0.344, -0.184],
    [0.292, -0.164],
    [0.276, -0.15],
    [0.276, -0.094],
    [0.288, -0.073],
    [0.284, -0.052],
    [0.272, -0.04],
    [0.22, -0.03],
    [0.198, -0.016],
    [0.166, 0.062],
    [0.144, 0.16],
    [0.135, 0.256],
    [0.14, 0.322],
    [0.16, 0.35],
    [0.219, 0.363],
    [0.233, 0.375],
    [0.233, 0.409],
    [0.22, 0.424],
    [0.155, 0.433],
    [0.141, 0.451],
    [0.145, 0.48],
  ];
  for (let i = 0; i <= 24; i++) {
    const a = -Math.PI / 3 + (i * 5 * Math.PI) / 72;
    profile.push([0.246 * Math.cos(a), headHeight + 0.246 * Math.sin(a)]);
  }
  const g = lathe(profile, theme === 3 ? 12 : 48);
  if (theme === 1) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i);
      const scale =
        1 +
        0.08 *
          Math.cos(6 * Math.atan2(z, x)) *
          Math.min(1, Math.hypot(x, z) * 5);
      p.setXYZ(i, x * scale, p.getY(i), z * scale);
    }
    g.computeVertexNormals();
  }
  if (theme !== 3) return g;
  const cut = g.toNonIndexed();
  cut.computeVertexNormals();
  return cut;
}
export const forms = [0, 1, 2, 3].map(pawn);
export const finish = new T.ShaderMaterial({
  uniforms: { theme: { value: 0 } },
  vertexShader: `
 varying vec3 N, pigment, local;
 void main(){
   N=normalMatrix*mat3(instanceMatrix)*normal;
   pigment=instanceColor;
   local=position;
   gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`,
  fragmentShader: `
 uniform int theme;
 varying vec3 N, pigment, local;
 void main(){
   vec3 n=normalize(N);
   float key=dot(n,normalize(vec3(.58,.68,.52)));
   float edge=1.-clamp(n.z,0.,1.);
   float shade=.12+1.4*smoothstep(-.65,.95,key);
   if(theme==2){
     float t=local.y*37.+local.x*13.+sin(local.z*12.);
     shade*=.87+.16*sin(t)+.09*sin(2.2*t);
   }
   if(theme==3) shade+=.45*sin(5.*atan(n.x,n.y+.00001));
   vec3 col=pigment*max(.09,shade);
   col+=sqrt(pigment)*(.025+.19*pow(edge,3.));
   vec2 uv=mat2(.8,.6,-.6,.8)*n.xy;
   vec2 d=(uv-vec2(0.,.66))*vec2(5.,5.);
   float glint=1.-smoothstep(.45,1.1,length(d));
   col+=vec3(1.,.97,.87)*(.38*glint+.17*pow(max(key,0.),8.));
   col*=.52+.48*smoothstep(.0,.13,abs(local.y-.34));
   col*=.55+.45*smoothstep(.0,.07,abs(local.y-.45));
   col*=.6+.4*smoothstep(.0,.024,abs(local.y+.3));
   col+=sqrt(pigment)*.19*smoothstep(.74,.99,-uv.y);
   if(theme==3){
     float facet=dot(n,normalize(vec3(-.54,.45,.71)));
     col+=.43*pow(max(facet,0.),16.);
     col+=.33*(1.-smoothstep(.0,.045,abs(local.x+local.z*.44+.13)));
   }
   col*=1.-.52*smoothstep(.62,.99,edge);
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
 }`,
});
