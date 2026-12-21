import * as T from "three";

function lathe(profile: number[][], sides = 48) {
  return new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    sides,
  );
}

function jelly() {
  const g = new T.SphereGeometry(0.412, 60, 32);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    const scale = 1 + 0.11 * Math.cos(6 * Math.atan2(z, x));
    p.setXYZ(i, x * scale, p.getY(i) * 0.84, z * scale);
  }
  g.computeVertexNormals();
  return g;
}

export const forms = [
  lathe([
    [0, -0.37],
    [0.29, -0.37],
    [0.38, -0.34],
    [0.41, -0.27],
    [0.41, -0.21],
    [0.448, -0.13],
    [0.45, -0.04],
    [0.425, 0.065],
    [0.37, 0.154],
    [0.28, 0.225],
    [0.18, 0.264],
    [0.09, 0.28],
    [0, 0.285],
  ]),
  jelly(),
  new T.SphereGeometry(0.354, 48, 32),
  lathe(
    [
      [0, -0.36],
      [0.34, -0.36],
      [0.434, -0.29],
      [0.434, -0.18],
      [0.45, -0.145],
      [0.45, 0.024],
      [0.31, 0.227],
      [0.24, 0.265],
      [0, 0.265],
    ],
    10,
  ).toNonIndexed(),
];
// Flat normals keep the cut faces distinct.
forms[3].computeVertexNormals();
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
   float key=dot(n,normalize(vec3(-.46,.76,.52)));
   float edge=1.-clamp(n.z,0.,1.);
   float shade=.12+1.4*smoothstep(-.65,.95,key);
   if(theme==2){
     float t=local.y*37.+local.x*13.+sin(local.z*12.);
     shade*=.87+.16*sin(t)+.09*sin(2.2*t);
   }
   if(theme==3) shade+=.45*sin(5.*atan(n.x,n.y+.00001));
   vec3 col=pigment*max(.09,shade);
   col+=sqrt(pigment)*(.06+.46*pow(edge,3.));
   vec2 uv=mat2(.8,-.6,.6,.8)*n.xy;
   vec2 d=(uv-vec2(0.,.66))*vec2(3.4,8.);
   float glint=1.-smoothstep(.45,1.1,length(d));
   col+=vec3(1.,.97,.87)*(.78*glint+.11*pow(max(key,0.),8.));
   col+=.52*(1.-smoothstep(.025,.11,length(uv-vec2(.39,.57))));
   col+=sqrt(pigment)*.65*smoothstep(.74,.99,-uv.y);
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
