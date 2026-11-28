import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { HorizontalBlurShader } from 'three/examples/jsm/shaders/HorizontalBlurShader.js';
import { VerticalBlurShader } from 'three/examples/jsm/shaders/VerticalBlurShader.js';
/** How bright the backdrop behind menus stays, so everything in front stands apart from it. */
const BACKDROP = 0.97;

/** Soft contact shading plus glow around lamps. Both optional: they cost frame time. */
export function createGlow(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2 });
  const composer = new EffectComposer(renderer, target);
  const pass = new RenderPass(scene, camera);
  // The threshold sits above sunlit paint, so only emissive surfaces bloom.
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.28, 0.4, 1.3);
  const output = new OutputPass();
  // Ambient occlusion: the soft darkening in corners and where things meet.
  const occlusion = new GTAOPass(scene, camera, 1, 1);
  occlusion.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.5, thickness: 1.2, scale: 1.1, samples: 16 });
  occlusion.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 8, rings: 3, samples: 16 });
  occlusion.blendIntensity = 0.62;
  // Glows, light pools and other see-through effects have no surface, so occlusion must ignore them.
  // Without this each one is shaded as a solid card and leaves a dark rectangle.
  const computeOcclusion = occlusion.render.bind(occlusion);
  occlusion.render = (...args: Parameters<GTAOPass['render']>) => {
    const hidden: THREE.Object3D[] = [];
    scene.traverseVisible((node) => {
      const material = (node as THREE.Mesh).material as THREE.Material | undefined;
      if ((node as THREE.Sprite).isSprite || (material && !Array.isArray(material) && material.transparent)) hidden.push(node);
    });
    for (const node of hidden) node.visible = false;
    computeOcclusion(...args);
    for (const node of hidden) node.visible = true;
  };
  // Final grade: a little more colour and contrast, with softly darkened corners.
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, light: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float light; varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 1.14);
        c = mix(c, c * c * (3.0 - 2.0 * c), 0.07);
        c *= 1.0 - 0.11 * smoothstep(0.5, 0.95, distance(vUv, vec2(0.5)));
        // A dimmed backdrop also leans cool, so warm menu colours pop.
        c *= light * mix(vec3(0.97, 0.98, 1.02), vec3(1.0), step(0.999, light));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  composer.addPass(pass);
  composer.addPass(occlusion);
  composer.addPass(bloom);
  // A gentle depth-of-field look for the home screen.
  const blur = [new ShaderPass(HorizontalBlurShader), new ShaderPass(VerticalBlurShader)] as const;
  for (const step of blur) {
    step.enabled = false;
    composer.addPass(step);
  }
  composer.addPass(output);
  composer.addPass(grade);
  return {
    setGlow(on: boolean) {
      bloom.enabled = on;
    },
    resize(width: number, height: number) {
      // Post effects run at one pixel per screen point; multisampling keeps edges smooth.
      composer.setPixelRatio(1);
      composer.setSize(width, height);
      // The glow is blurry by nature, so compute it at half resolution.
      // The glow is blurry and occlusion low-frequency, so both can be computed small.
      bloom.setSize(width / 4, height / 4);
      blur[0].uniforms.h!.value = 0.85 / width;
      blur[1].uniforms.v!.value = 0.85 / height;
      occlusion.setSize(width / 2, height / 2);
    },
    render(view: THREE.Camera, shading = true, backdrop = false, soft = false) {
      for (const step of blur) step.enabled = soft;
      grade.uniforms.light!.value = backdrop ? BACKDROP : 1;
      pass.camera = view;
      occlusion.camera = view;
      // The flat top-down map view does not need it.
      occlusion.enabled = shading && view instanceof THREE.PerspectiveCamera;
      composer.render();
    },
    dispose() {
      bloom.dispose();
      occlusion.dispose();
      grade.dispose();
      for (const step of blur) step.dispose();
      output.dispose();
      composer.dispose();
    },
  };
}
