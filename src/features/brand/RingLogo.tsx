import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

import type { ThemePalette } from '@/theme/colors';

type RingLogoProps = {
  palette: ThemePalette;
  size?: number;
};

const RING_3D_HTML = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: transparent; }
    #canvas-container { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
    canvas { display: block; width: 100% !important; height: 100% !important; }
  </style>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
</head>
<body>
  <div id="canvas-container"></div>
  <script>
    (function() {
      var container = document.getElementById('canvas-container');
      var w = window.innerWidth || 150;
      var h = window.innerHeight || 150;

      var scene = new THREE.Scene();
      var camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 100);
      camera.position.set(0, 0, 4.85);
      camera.lookAt(0, 0, 0);

      var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.25;
      renderer.outputEncoding = THREE.sRGBEncoding;
      container.appendChild(renderer.domElement);

      // Studio Environment Map
      var envCanvas = document.createElement('canvas');
      envCanvas.width = 1024; envCanvas.height = 512;
      var ctx = envCanvas.getContext('2d');
      var bgGrad = ctx.createLinearGradient(0, 0, 0, 512);
      bgGrad.addColorStop(0, '#08090b'); bgGrad.addColorStop(0.5, '#14171d'); bgGrad.addColorStop(1, '#050608');
      ctx.fillStyle = bgGrad; ctx.fillRect(0, 0, 1024, 512);

      var keyGrad = ctx.createRadialGradient(260, 110, 0, 260, 110, 240);
      keyGrad.addColorStop(0, 'rgba(255, 252, 246, 1.0)');
      keyGrad.addColorStop(0.3, 'rgba(240, 226, 205, 0.65)');
      keyGrad.addColorStop(0.7, 'rgba(180, 155, 125, 0.2)');
      keyGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = keyGrad; ctx.beginPath(); ctx.arc(260, 110, 240, 0, Math.PI * 2); ctx.fill();

      var fillGrad = ctx.createRadialGradient(820, 360, 0, 820, 360, 280);
      fillGrad.addColorStop(0, 'rgba(205, 218, 235, 0.75)');
      fillGrad.addColorStop(0.4, 'rgba(145, 160, 185, 0.35)');
      fillGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = fillGrad; ctx.beginPath(); ctx.arc(820, 360, 280, 0, Math.PI * 2); ctx.fill();

      var rimGrad = ctx.createLinearGradient(0, 0, 1024, 0);
      rimGrad.addColorStop(0, 'rgba(0,0,0,0)'); rimGrad.addColorStop(0.35, 'rgba(255, 245, 230, 0.5)');
      rimGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.95)');
      rimGrad.addColorStop(0.65, 'rgba(255, 245, 230, 0.5)');
      rimGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rimGrad; ctx.fillRect(0, 20, 1024, 45);

      var goldGrad = ctx.createLinearGradient(0, 0, 1024, 0);
      goldGrad.addColorStop(0, 'rgba(0,0,0,0)'); goldGrad.addColorStop(0.2, 'rgba(212, 175, 130, 0.25)');
      goldGrad.addColorStop(0.5, 'rgba(235, 205, 165, 0.6)');
      goldGrad.addColorStop(0.8, 'rgba(212, 175, 130, 0.25)');
      goldGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = goldGrad; ctx.fillRect(0, 240, 1024, 35);

      var envTexture = new THREE.CanvasTexture(envCanvas);
      envTexture.mapping = THREE.EquirectangularReflectionMapping;
      scene.environment = envTexture;

      // Brushed Texture
      var bCanvas = document.createElement('canvas');
      bCanvas.width = 512; bCanvas.height = 512;
      var bCtx = bCanvas.getContext('2d');
      bCtx.fillStyle = '#808080'; bCtx.fillRect(0, 0, 512, 512);
      for (var i = 0; i < 3000; i++) {
        var y = Math.random() * 512;
        var bh = 1 + Math.random() * 1.5;
        var a = 0.04 + Math.random() * 0.08;
        bCtx.fillStyle = Math.random() > 0.5 ? ('rgba(255,255,255,' + a + ')') : ('rgba(0,0,0,' + a + ')');
        bCtx.fillRect(0, y, 512, bh);
      }
      var brushedTexture = new THREE.CanvasTexture(bCanvas);
      brushedTexture.wrapS = THREE.RepeatWrapping; brushedTexture.wrapT = THREE.RepeatWrapping;

      var material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(0x848a94),
        metalness: 0.98,
        roughness: 0.32,
        roughnessMap: brushedTexture,
        bumpMap: brushedTexture,
        bumpScale: 0.014,
        clearcoat: 0.3,
        clearcoatRoughness: 0.2,
        envMap: envTexture,
        envMapIntensity: 2.2,
        side: THREE.DoubleSide
      });

      var tiltGroup = new THREE.Group();
      scene.add(tiltGroup);
      var spinGroup = new THREE.Group();
      tiltGroup.add(spinGroup);

      // Torus Geometry with exact proportion matching web fallbacks / Mobius look
      var geometry = new THREE.TorusGeometry(1.05, 0.28, 48, 140);
      geometry.computeBoundingBox();
      if (geometry.boundingBox) {
        var center = new THREE.Vector3();
        geometry.boundingBox.getCenter(center);
        geometry.translate(-center.x, -center.y, -center.z);
      }
      var mesh = new THREE.Mesh(geometry, material);
      spinGroup.add(mesh);

      // Web OzicRing3D exact rotation physics and speed
      var autoRotateSpeed = 0.5;
      var idleVelocity = autoRotateSpeed > 0 ? autoRotateSpeed * 0.025 : 0;
      var currentRot = 0;
      var rotationVelocity = idleVelocity;

      // Base tilt from web OzicRing3D
      tiltGroup.rotation.x = 0.15;
      tiltGroup.rotation.y = -0.12;
      tiltGroup.rotation.z = 0.05;

      function animate() {
        requestAnimationFrame(animate);
        currentRot += rotationVelocity;
        spinGroup.rotation.y = currentRot;
        renderer.render(scene, camera);
      }
      animate();
    })();
  </script>
</body>
</html>`;

export function RingLogo({ palette, size = 120 }: RingLogoProps) {
  const webViewRef = useRef<any>(null);
  const glow = size * 1.5;

  const WebViewComponent = WebView as unknown as React.ComponentType<any>;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="OZic AI 3D 로고"
      style={[styles.wrap, { width: glow, height: glow }]}
    >
      {/* 웹과 동일한 황금빛 오라 글로우 */}
      <View
        style={[
          styles.glow,
          {
            width: glow,
            height: glow,
            borderRadius: glow / 2,
            backgroundColor: palette.accent,
            shadowColor: palette.accent,
            shadowRadius: size * 0.5,
          },
        ]}
      />
      <View style={{ width: size, height: size, overflow: 'hidden' }}>
        <WebViewComponent
          ref={webViewRef}
          originWhitelist={['*']}
          source={{ html: RING_3D_HTML }}
          style={styles.webview}
          scrollEnabled={false}
          bounces={false}
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          androidLayerType="hardware"
          pointerEvents="none"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  glow: {
    position: 'absolute',
    opacity: 0.18,
    shadowOpacity: 0.95,
    shadowOffset: { width: 0, height: 0 },
  },
  webview: {
    backgroundColor: 'transparent',
    width: '100%',
    height: '100%',
  },
});
