import React, { useRef } from 'react';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

// (No marker conversion util needed)

const GlobeMesh: React.FC = () => {
  const group = useRef<THREE.Group>(null);
  // Load Earth textures from three.js repo (planets textures)
  const [diffuse, normal, spec] = useLoader(THREE.TextureLoader, [
    'https://raw.githubusercontent.com/mrdoob/three.js/r146/examples/textures/planets/earth_atmos_2048.jpg',
    'https://raw.githubusercontent.com/mrdoob/three.js/r146/examples/textures/planets/earth_normal_2048.jpg',
    'https://raw.githubusercontent.com/mrdoob/three.js/r146/examples/textures/planets/earth_specular_2048.jpg',
  ]);
  const cloudsTex = useLoader(
    THREE.TextureLoader,
    'https://raw.githubusercontent.com/mrdoob/three.js/r146/examples/textures/planets/earth_clouds_1024.png'
  );

  // Simple animated rotation (also rotate clouds a bit faster)
  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.15; // slow spin
  });

  // No markers requested

  const radius = 1.25;

  return (
    <group ref={group} scale={0.9}>

      {/* Main Earth sphere with textures (fallback to plain material if unavailable) */}
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[radius, 64, 64]} />
        {/* Use Phong to support specularMap for shiny oceans */}
        {diffuse && normal && spec ? (
          <meshStandardMaterial
            map={diffuse}
            normalMap={normal}
            color={new THREE.Color('#d0ffd6')} // brighter land tint
            roughness={0.6} // a bit glossier so reflections are visible
            metalness={0.0}
          />
        ) : (
          <meshStandardMaterial color={new THREE.Color('#9effad')} roughness={0.6} metalness={0.0} />
        )}
      </mesh>

      {/* Cloud layer */}
      <mesh>
        <sphereGeometry args={[radius * 1.018, 64, 64]} />
        {cloudsTex ? (
          <meshPhongMaterial map={cloudsTex} transparent opacity={0.08} depthWrite={false} />
        ) : (
          <meshBasicMaterial transparent opacity={0} />
        )}
      </mesh>

      {/* No atmospheric ring per request */}

      {/* Grid lines removed per request (no equator/lat-long rings) */}

      {/* No markers to render */}
    </group>
  );
};

const CivicThreeGlobe: React.FC = () => {
  return (
    <div className={'absolute right-0 sm:right-0 lg:right-0 top-1/2 -translate-y-[58%] w-[480px] h-[480px] md:w-[560px] md:h-[560px] lg:w-[640px] lg:h-[640px] pointer-events-auto'}>
      <div
        className="w-full h-full rounded-full overflow-hidden"
      >
        <Canvas
          shadows
          camera={{ position: [0, 0, 3.2], fov: 45 }}
          gl={{ alpha: true, antialias: true }}
          style={{ background: 'transparent' }}
          className="bg-transparent"
          onCreated={({ gl }) => {
            // Use numeric color instead of string 'transparent' to avoid THREE.Color errors
            gl.setClearColor(0x000000, 0);
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            // @ts-ignore - exposure property exists on WebGLRenderer
            gl.toneMappingExposure = 1.9;
          }}
        >
        {/* Lights - even daylight (soft, warm) */}
        <hemisphereLight args={['#fff2cc', '#ffe6b3', 1.1]} />
        <ambientLight color={'#fff3e0'} intensity={0.7} />
        {/* Softer sun from the right to avoid hard hotspot */}
        <directionalLight color={'#ffb347'} position={[24, 2.8, 1]} intensity={2.0} castShadow />

        {/* Region greenening spotlights (soft, wide, low intensity) */}
        {/* Helper positions computed approximately for region normals */}
        {/* North America */}
        <spotLight
          color={'#7CFF8A'}
          intensity={0.7}
          position={[-2.0, 2.8, 1.0]}
          angle={0.9}
          penumbra={0.9}
          distance={8}
          target-position={[-0.5, 0.8, 0.1] as unknown as any}
        />
        {/* South America */}
        <spotLight
          color={'#7CFF8A'}
          intensity={0.6}
          position={[-1.5, 1.2, 0.6]}
          angle={0.9}
          penumbra={0.9}
          distance={8}
        />
        {/* South Africa */}
        <spotLight
          color={'#7CFF8A'}
          intensity={0.65}
          position={[0.2, -0.2, 2.0]}
          angle={0.8}
          penumbra={0.9}
          distance={8}
        />
        {/* Australia */}
        <spotLight
          color={'#7CFF8A'}
          intensity={0.7}
          position={[2.0, -1.2, 1.6]}
          angle={0.85}
          penumbra={0.9}
          distance={8}
        />

        {/* Globe */}
        <GlobeMesh />

        {/* Interactions */}
        <OrbitControls enablePan={false} enableZoom zoomSpeed={0.7} rotateSpeed={0.5} minDistance={2.0} maxDistance={8} />
        </Canvas>
      </div>
    </div>
  );
};

export default CivicThreeGlobe;
