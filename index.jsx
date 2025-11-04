import React, { useState, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { GoogleGenerativeAI } from '@google/generative-ai';

const MoleculeStudio = () => {
  const [moleculeName, setMoleculeName] = useState('');
  const [moleculeData, setMoleculeData] = useState(null);
  const [reactionData, setReactionData] = useState(null);
  const [isReactionMode, setIsReactionMode] = useState(false);
  const [animationProgress, setAnimationProgress] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [autoRotate, setAutoRotate] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [debugMode, setDebugMode] = useState(false);
  const [debugJson, setDebugJson] = useState('');
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const rendererRef = useRef(null);
  const cameraRef = useRef(null);
  const frameId = useRef(null);
  const rotationSpeed = useRef(0.01);

  // Suggested molecules and reactions
  const suggestedMolecules = [
    { name: 'water', formula: 'H₂O' },
    { name: 'ammonia', formula: 'NH₃' },
    { name: 'methane', formula: 'CH₄' },
    { name: 'ethylene', formula: 'C₂H₄' },
    { name: 'carbon dioxide', formula: 'CO₂' }
  ];

  const suggestedReactions = [
    { name: 'combustion of methane', equation: 'CH₄ + 2O₂ → CO₂ + 2H₂O' },
    { name: 'photosynthesis', equation: '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂' },
    { name: 'water electrolysis', equation: '2H₂O → 2H₂ + O₂' },
    { name: 'ammonia synthesis', equation: 'N₂ + 3H₂ → 2NH₃' },
    { name: 'acid-base neutralization', equation: 'HCl + NaOH → NaCl + H₂O' }
  ];

  const currentSuggestions = isReactionMode ? suggestedReactions : suggestedMolecules;

  const initializeScene = () => {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf8f9fa);

    const camera = new THREE.PerspectiveCamera(
      75,
      mountRef.current.clientWidth / mountRef.current.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 0, 10);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Lighting setup
    const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 5, 5);
    directionalLight.castShadow = true;
    scene.add(directionalLight);

    mountRef.current.appendChild(renderer.domElement);

    sceneRef.current = scene;
    rendererRef.current = renderer;
    cameraRef.current = camera;

    // Mouse controls
    let mouseDown = false;
    let mouseX = 0;
    let mouseY = 0;

    const onMouseDown = (event) => {
      mouseDown = true;
      mouseX = event.clientX;
      mouseY = event.clientY;
      setAutoRotate(false); // Stop auto rotation when user starts dragging
    };

    const onMouseUp = () => {
      mouseDown = false;
    };

    const onMouseMove = (event) => {
      if (!mouseDown) return;

      const deltaX = event.clientX - mouseX;
      const deltaY = event.clientY - mouseY;

      if (sceneRef.current) {
        sceneRef.current.rotation.y += deltaX * 0.01;
        sceneRef.current.rotation.x += deltaY * 0.01;
      }

      mouseX = event.clientX;
      mouseY = event.clientY;
    };

    const onWheel = (event) => {
      camera.position.z += event.deltaY * 0.01;
      camera.position.z = Math.max(2, Math.min(50, camera.position.z));
    };

    renderer.domElement.addEventListener('mousedown', onMouseDown);
    renderer.domElement.addEventListener('mouseup', onMouseUp);
    renderer.domElement.addEventListener('mousemove', onMouseMove);
    renderer.domElement.addEventListener('wheel', onWheel);

    // Animation loop
    const animate = () => {
      frameId.current = requestAnimationFrame(animate);

      // Auto-rotate if enabled
      if (autoRotate && sceneRef.current) {
        sceneRef.current.rotation.y += rotationSpeed.current;
      }

      renderer.render(scene, camera);
    };
    animate();
  };

  const clearScene = () => {
    if (!sceneRef.current) return;

    // Remove all mesh objects (atoms and bonds)
    const objectsToRemove = [];
    sceneRef.current.traverse((child) => {
      if (child.isMesh && child.userData.isAtomOrBond) {
        objectsToRemove.push(child);
      }
    });

    objectsToRemove.forEach((obj) => {
      sceneRef.current.remove(obj);
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
  };

  const renderMolecule = (data) => {
    if (!sceneRef.current) return;

    clearScene();

    // Create a map of atom IDs to atom objects for bond lookup
    const atomMap = new Map();

    // Create atoms
    data.atoms.forEach((atom) => {
      const elementInfo = data.elements[atom.element];
      if (!elementInfo) {
        console.warn(`No element info found for ${atom.element}`);
        return;
      }

      const color = parseInt(elementInfo.color.replace('#', '0x'));
      const radius = elementInfo.radius;
      const [x, y, z] = atom.position;

      const geometry = new THREE.SphereGeometry(radius, 32, 32);
      const material = new THREE.MeshLambertMaterial({ color });
      const sphere = new THREE.Mesh(geometry, material);

      sphere.position.set(x, y, z);
      sphere.castShadow = true;
      sphere.receiveShadow = true;
      sphere.userData = { isAtomOrBond: true, atomId: atom.id, element: atom.element };

      sceneRef.current.add(sphere);
      atomMap.set(atom.id, atom);
    });

    // Create bonds
    data.bonds.forEach((bond) => {
      const atom1 = atomMap.get(bond.atom1);
      const atom2 = atomMap.get(bond.atom2);

      if (!atom1 || !atom2) {
        console.warn(`Bond references invalid atom IDs: ${bond.atom1}, ${bond.atom2}`);
        return;
      }

      const start = new THREE.Vector3(...atom1.position);
      const end = new THREE.Vector3(...atom2.position);
      const direction = new THREE.Vector3().subVectors(end, start);
      const distance = direction.length();

      // Create bond cylinders based on type
      if (bond.type === 'single') {
        // Single bond - one cylinder
        const geometry = new THREE.CylinderGeometry(0.05, 0.05, distance, 8);
        const material = new THREE.MeshLambertMaterial({ color: 0x666666 });
        const cylinder = new THREE.Mesh(geometry, material);

        cylinder.position.copy(start).add(end).divideScalar(2);
        cylinder.lookAt(end);
        cylinder.rotateX(Math.PI / 2);
        cylinder.userData = { isAtomOrBond: true };
        sceneRef.current.add(cylinder);

      } else if (bond.type === 'double') {
        // Double bond - two parallel cylinders
        const offset = 0.1;

        // Calculate a perpendicular vector
        let perpendicular;
        if (Math.abs(direction.y) < 0.9) {
          perpendicular = new THREE.Vector3(0, 1, 0).cross(direction).normalize();
        } else {
          perpendicular = new THREE.Vector3(1, 0, 0).cross(direction).normalize();
        }
        perpendicular.multiplyScalar(offset);

        // First cylinder
        const geometry1 = new THREE.CylinderGeometry(0.04, 0.04, distance, 8);
        const material1 = new THREE.MeshLambertMaterial({ color: 0x666666 });
        const cylinder1 = new THREE.Mesh(geometry1, material1);

        const midpoint = new THREE.Vector3().copy(start).add(end).divideScalar(2);
        cylinder1.position.copy(midpoint).add(perpendicular);
        cylinder1.lookAt(end);
        cylinder1.rotateX(Math.PI / 2);
        cylinder1.userData = { isAtomOrBond: true };
        sceneRef.current.add(cylinder1);

        // Second cylinder
        const geometry2 = new THREE.CylinderGeometry(0.04, 0.04, distance, 8);
        const material2 = new THREE.MeshLambertMaterial({ color: 0x666666 });
        const cylinder2 = new THREE.Mesh(geometry2, material2);

        cylinder2.position.copy(midpoint).sub(perpendicular);
        cylinder2.lookAt(end);
        cylinder2.rotateX(Math.PI / 2);
        cylinder2.userData = { isAtomOrBond: true };
        sceneRef.current.add(cylinder2);

      } else if (bond.type === 'triple') {
        // Triple bond - three cylinders
        const offset = 0.08;

        // Calculate perpendicular vectors
        let perpendicular1, perpendicular2;
        if (Math.abs(direction.y) < 0.9) {
          perpendicular1 = new THREE.Vector3(0, 1, 0).cross(direction).normalize();
        } else {
          perpendicular1 = new THREE.Vector3(1, 0, 0).cross(direction).normalize();
        }
        perpendicular2 = direction.clone().cross(perpendicular1).normalize();

        const midpoint = new THREE.Vector3().copy(start).add(end).divideScalar(2);

        // Center cylinder
        const geometry1 = new THREE.CylinderGeometry(0.04, 0.04, distance, 8);
        const material1 = new THREE.MeshLambertMaterial({ color: 0x666666 });
        const cylinder1 = new THREE.Mesh(geometry1, material1);

        cylinder1.position.copy(midpoint);
        cylinder1.lookAt(end);
        cylinder1.rotateX(Math.PI / 2);
        cylinder1.userData = { isAtomOrBond: true };
        sceneRef.current.add(cylinder1);

        // Second cylinder
        const geometry2 = new THREE.CylinderGeometry(0.04, 0.04, distance, 8);
        const material2 = new THREE.MeshLambertMaterial({ color: 0x666666 });
        const cylinder2 = new THREE.Mesh(geometry2, material2);

        cylinder2.position.copy(midpoint).add(perpendicular1.clone().multiplyScalar(offset));
        cylinder2.lookAt(end);
        cylinder2.rotateX(Math.PI / 2);
        cylinder2.userData = { isAtomOrBond: true };
        sceneRef.current.add(cylinder2);

        // Third cylinder
        const geometry3 = new THREE.CylinderGeometry(0.04, 0.04, distance, 8);
        const material3 = new THREE.MeshLambertMaterial({ color: 0x666666 });
        const cylinder3 = new THREE.Mesh(geometry3, material3);

        cylinder3.position.copy(midpoint).sub(perpendicular1.clone().multiplyScalar(offset));
        cylinder3.lookAt(end);
        cylinder3.rotateX(Math.PI / 2);
        cylinder3.userData = { isAtomOrBond: true };
        sceneRef.current.add(cylinder3);
      }
    });

    // Center the molecule and fit to view
    const box = new THREE.Box3().setFromObject(sceneRef.current);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());

    // Center the molecule
    sceneRef.current.position.sub(center);

    // Calculate optimal camera distance
    const maxDim = Math.max(size.x, size.y, size.z);
    const fov = cameraRef.current.fov * (Math.PI / 180);
    const distance = Math.abs(maxDim / (2 * Math.tan(fov / 2))) * 1.5; // Add 50% padding

    // Set camera position
    cameraRef.current.position.set(0, 0, Math.max(distance, 3)); // Ensure minimum distance
    cameraRef.current.lookAt(0, 0, 0);

    // Start auto-rotation
    setAutoRotate(true);
  };

  const renderReaction = (data) => {
    console.log('🔥 renderReaction called!', data);
    if (!sceneRef.current) return;

    // Clear existing objects
    const objectsToRemove = sceneRef.current.children.filter(child => child.userData.isAtomOrBond);
    objectsToRemove.forEach(obj => sceneRef.current.remove(obj));

    // Position reactants on the left
    data.reactants.forEach((molecule, molIndex) => {
      const xOffset = -6 - molIndex * 4; // Spread them further apart

      // Render atoms
      molecule.atoms.forEach(atom => {
        const geometry = new THREE.SphereGeometry(molecule.elements[atom.element].radius, 16, 16);
        const material = new THREE.MeshLambertMaterial({
          color: molecule.elements[atom.element].color
        });
        const sphere = new THREE.Mesh(geometry, material);
        sphere.position.set(
          atom.position[0] + xOffset,
          atom.position[1],
          atom.position[2]
        );
        sphere.userData = { isAtomOrBond: true, type: 'reactant', molIndex, atomId: atom.id };
        sceneRef.current.add(sphere);
      });

      // Render bonds
      molecule.bonds.forEach(bond => {
        const atom1 = molecule.atoms.find(a => a.id === bond.atom1);
        const atom2 = molecule.atoms.find(a => a.id === bond.atom2);
        if (!atom1 || !atom2) return;

        const start = new THREE.Vector3(
          atom1.position[0] + xOffset,
          atom1.position[1],
          atom1.position[2]
        );
        const end = new THREE.Vector3(
          atom2.position[0] + xOffset,
          atom2.position[1],
          atom2.position[2]
        );
        const distance = start.distanceTo(end);
        const midpoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);

        const geometry = new THREE.CylinderGeometry(0.04, 0.04, distance, 8);
        const material = new THREE.MeshLambertMaterial({ color: 0x666666 });
        const cylinder = new THREE.Mesh(geometry, material);

        cylinder.position.copy(midpoint);
        cylinder.lookAt(end);
        cylinder.rotateX(Math.PI / 2);
        cylinder.userData = { isAtomOrBond: true, type: 'reactant' };
        sceneRef.current.add(cylinder);
      });
    });

    // Position products on the right
    data.products.forEach((molecule, molIndex) => {
      const xOffset = 6 + molIndex * 4; // Spread them further apart

      // Render atoms
      molecule.atoms.forEach(atom => {
        const geometry = new THREE.SphereGeometry(molecule.elements[atom.element].radius, 16, 16);
        const material = new THREE.MeshLambertMaterial({
          color: molecule.elements[atom.element].color
        });
        const sphere = new THREE.Mesh(geometry, material);
        sphere.position.set(
          atom.position[0] + xOffset,
          atom.position[1],
          atom.position[2]
        );
        sphere.userData = { isAtomOrBond: true, type: 'product', molIndex, atomId: atom.id };
        sceneRef.current.add(sphere);
      });

      // Render bonds
      molecule.bonds.forEach(bond => {
        const atom1 = molecule.atoms.find(a => a.id === bond.atom1);
        const atom2 = molecule.atoms.find(a => a.id === bond.atom2);
        if (!atom1 || !atom2) return;

        const start = new THREE.Vector3(
          atom1.position[0] + xOffset,
          atom1.position[1],
          atom1.position[2]
        );
        const end = new THREE.Vector3(
          atom2.position[0] + xOffset,
          atom2.position[1],
          atom2.position[2]
        );
        const distance = start.distanceTo(end);
        const midpoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);

        const geometry = new THREE.CylinderGeometry(0.04, 0.04, distance, 8);
        const material = new THREE.MeshLambertMaterial({ color: 0x666666 });
        const cylinder = new THREE.Mesh(geometry, material);

        cylinder.position.copy(midpoint);
        cylinder.lookAt(end);
        cylinder.rotateX(Math.PI / 2);
        cylinder.userData = { isAtomOrBond: true, type: 'product' };
        sceneRef.current.add(cylinder);
      });
    });

    // Add energy visualization in the center
    const energyColor = data.type === 'exothermic' ? 0xff4444 : 0x4444ff;
    const energyGeometry = new THREE.SphereGeometry(0.3, 16, 16);
    const energyMaterial = new THREE.MeshLambertMaterial({
      color: energyColor,
      transparent: true,
      opacity: 0.7
    });
    const energySphere = new THREE.Mesh(energyGeometry, energyMaterial);
    energySphere.position.set(0, 3, 0);
    energySphere.userData = { isAtomOrBond: true, type: 'energy' };
    sceneRef.current.add(energySphere);

    // Set camera position for better view
    cameraRef.current.position.set(0, 2, 15);
    cameraRef.current.lookAt(0, 0, 0);

    // Start animation
    animateReaction();
  };

  const animateReaction = () => {
    let progress = 0;
    const animate = () => {
      progress += 0.01;
      if (progress > 1) progress = 0;

      // Animate energy sphere only
      sceneRef.current.children.forEach(child => {
        if (child.userData.type === 'energy') {
          child.position.y = 3 + Math.sin(progress * Math.PI * 4) * 0.5;
          child.scale.setScalar(1 + Math.sin(progress * Math.PI * 8) * 0.2);
        }
      });

      setAnimationProgress(progress);
      requestAnimationFrame(animate);
    };
    animate();
  };

  const fetchMoleculeData = async (name) => {
    setLoading(true);
    setError('');

    // Get API key from environment variable
    const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

    if (!API_KEY) {
      setError('Please set VITE_GEMINI_API_KEY in your .env file');
      setLoading(false);
      return;
    }

    const prompt = isReactionMode ?
      `You are a chemical reaction provider. When given a reaction name, respond ONLY with valid JSON in the following format:

{
  "reactionName": "reaction name",
  "equation": "chemical equation",
  "type": "exothermic" | "endothermic",
  "energyChange": "energy change in kJ/mol",
  "description": "brief description",
  "reactants": [
    {
      "name": "molecule name",
      "formula": "chemical formula",
      "commonUses": "where it's commonly found/used",
      "elements": {"ELEMENT": {"radius": 0.5, "color": "#hex"}},
      "atoms": [{"id": "id", "element": "symbol", "position": [x,y,z]}],
      "bonds": [{"atom1": "id1", "atom2": "id2", "type": "single"}]
    }
  ],
  "products": [
    {
      "name": "molecule name", 
      "formula": "chemical formula",
      "commonUses": "where it's commonly found/used",
      "elements": {"ELEMENT": {"radius": 0.5, "color": "#hex"}},
      "atoms": [{"id": "id", "element": "symbol", "position": [x,y,z]}],
      "bonds": [{"atom1": "id1", "atom2": "id2", "type": "single"}]
    }
  ]
}

Reaction name: ${name}
- DO NOT OUTPUT ANYTHING OTHER THAN VALID JSON
- Your entire response must be a single, valid JSON object` :
      `You are a molecular data provider. When given a molecule name, respond ONLY with valid JSON in the following format:

{
  "name": "molecule name",
  "formula": "chemical formula",
  "molarMass": "molecular weight in g/mol",
  "description": "brief description of the molecule",
  "properties": {
    "state": "solid/liquid/gas at room temperature",
    "boilingPoint": "boiling point in °C",
    "meltingPoint": "melting point in °C",
    "density": "density in g/cm³",
    "solubility": "water solubility description"
  },
  "elements": {
    "ELEMENT_SYMBOL": {
      "radius": number_between_0_and_1,
      "color": "#hexcolor"
    }
  },
  "atoms": [
    {
      "id": "element-number",
      "element": "element symbol",
      "position": [x, y, z]
    }
  ],
  "bonds": [
    {
      "atom1": "atom_id",
      "atom2": "atom_id",
      "type": "single" | "double" | "triple"
    }
  ]
}

Molecule: ${name}

IMPORTANT: 
- Each atom must have a unique ID in format "ELEMENT-NUMBER" (e.g., "O-1", "H-1", "H-2", "C-1")
- Use realistic 3D coordinates (Angstroms) in position array [x, y, z]
- Bonds reference atom IDs, not indices
- Elements object contains radius (0-1) and color for each element type in the molecule
- Use standard CPK coloring scheme for elements
- DO NOT OUTPUT ANYTHING OTHER THAN VALID JSON
- Your entire response must be a single, valid JSON object`;

    try {
      const genAI = new GoogleGenerativeAI(API_KEY);
      const modelName = import.meta.env.VITE_GEMINI_MODEL || "gemini-pro";
      const model = genAI.getGenerativeModel({ model: modelName });

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      // Clean the response to extract JSON
      let jsonText = text.trim();
      if (jsonText.startsWith('```json')) {
        jsonText = jsonText.replace(/```json\n?/, '').replace(/\n?```$/, '');
      } else if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/```\n?/, '').replace(/\n?```$/, '');
      }

      const jsonResponse = JSON.parse(jsonText);

      if (isReactionMode) {
        if (!jsonResponse.reactants || !jsonResponse.products) {
          throw new Error('Invalid reaction data structure');
        }
        setReactionData(jsonResponse);
        renderReaction(jsonResponse);
      } else {
        if (!jsonResponse.formula || !jsonResponse.elements || !jsonResponse.atoms || !jsonResponse.bonds) {
          throw new Error('Invalid molecular data structure');
        }

        // Validate that atoms have required properties
        const hasValidAtoms = jsonResponse.atoms.every(atom =>
          atom.id && atom.element && Array.isArray(atom.position) && atom.position.length === 3
        );

        if (!hasValidAtoms) {
          throw new Error('Invalid atom data structure');
        }

        // Validate that elements object contains required properties
        const hasValidElements = Object.values(jsonResponse.elements).every(element =>
          typeof element.radius === 'number' && element.color
        );

        if (!hasValidElements) {
          throw new Error('Invalid elements data structure');
        }

        // Validate that bonds reference valid atom IDs
        const atomIds = new Set(jsonResponse.atoms.map(atom => atom.id));
        const hasValidBonds = jsonResponse.bonds.every(bond =>
          atomIds.has(bond.atom1) && atomIds.has(bond.atom2)
        );

        if (!hasValidBonds) {
          throw new Error('Invalid bond data - bonds must reference valid atom IDs');
        }

        setMoleculeData(jsonResponse);
        renderMolecule(jsonResponse);
      }
    } catch (error) {
      setError('Unable to generate the visualization right now. Please try again in a moment.');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (moleculeName.trim()) {
      fetchMoleculeData(moleculeName.trim());
      setShowSuggestions(false);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    setMoleculeName(suggestion.name);
    setShowSuggestions(false);
    fetchMoleculeData(suggestion.name);
  };

  const handleInputFocus = () => {
    setShowSuggestions(true);
  };

  const handleInputBlur = () => {
    // Delay hiding suggestions to allow click events
    setTimeout(() => setShowSuggestions(false), 200);
  };

  const handleDebugSubmit = () => {
    try {
      const parsedData = JSON.parse(debugJson);

      // Basic validation
      if (!parsedData.formula || !parsedData.elements || !parsedData.atoms || !parsedData.bonds) {
        throw new Error('Invalid molecular data structure');
      }

      setMoleculeData(parsedData);
      renderMolecule(parsedData);
      setError('');
    } catch (error) {
      setError(`Debug JSON Error: ${error.message}`);
    }
  };

  const toggleDebugMode = () => {
    setDebugMode(!debugMode);
    setError('');
    if (!debugMode) {
      // Set example JSON when entering debug mode
      setDebugJson(`{
  "formula": "H2O",
  "elements": {
    "H": {
      "radius": 0.3,
      "color": "#FFFFFF"
    },
    "O": {
      "radius": 0.6,
      "color": "#FF0D0D"
    }
  },
  "atoms": [
    {
      "id": "O-1",
      "element": "O",
      "position": [0.0, 0.0, 0.0]
    },
    {
      "id": "H-1",
      "element": "H",
      "position": [0.757, 0.586, 0.0]
    },
    {
      "id": "H-2",
      "element": "H",
      "position": [-0.757, 0.586, 0.0]
    }
  ],
  "bonds": [
    {
      "atom1": "O-1",
      "atom2": "H-1",
      "type": "single"
    },
    {
      "atom1": "O-1",
      "atom2": "H-2",
      "type": "single"
    }
  ]
}`);
    }
  };

  useEffect(() => {
    initializeScene();

    return () => {
      if (frameId.current) {
        cancelAnimationFrame(frameId.current);
      }
      if (rendererRef.current && mountRef.current) {
        mountRef.current.removeChild(rendererRef.current.domElement);
      }
    };
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (rendererRef.current && cameraRef.current && mountRef.current) {
        const width = mountRef.current.clientWidth;
        const height = mountRef.current.clientHeight;

        rendererRef.current.setSize(width, height);
        cameraRef.current.aspect = width / height;
        cameraRef.current.updateProjectionMatrix();
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="w-full h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-light text-gray-900">Molecule Studio</h1>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsReactionMode(!isReactionMode)}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${isReactionMode
                    ? 'bg-purple-100 text-purple-700 border border-purple-300'
                    : 'bg-blue-100 text-blue-700 border border-blue-300'
                  }`}
              >
                {isReactionMode ? '⚛️ Molecule Mode' : '🔥 Reaction Mode'}
              </button>
              <button
                onClick={toggleDebugMode}
                className={`px-3 py-1 text-sm rounded-md transition-colors opacity-0 pointer-events-none ${debugMode
                    ? 'bg-orange-100 text-orange-700 border border-orange-300'
                    : 'bg-gray-100 text-gray-600 border border-gray-300'
                  }`}
                style={{ visibility: 'hidden' }}
              >
                {debugMode ? '🐛 Debug Mode' : '🔧 Debug'}
              </button>
            </div>
          </div>


          {!debugMode ? (
            <div className="relative">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={moleculeName}
                  onChange={(e) => setMoleculeName(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSubmit(e)}
                  onFocus={handleInputFocus}
                  onBlur={handleInputBlur}
                  placeholder={isReactionMode ? "Enter reaction name (e.g., combustion of methane, photosynthesis)" : "Enter molecule name (e.g., water, caffeine, aspirin)"}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  disabled={loading}
                />
                <button
                  onClick={handleSubmit}
                  disabled={loading || !moleculeName.trim()}
                  className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  {loading ? 'Loading...' : 'Visualize'}
                </button>
              </div>

              {/* Suggestions dropdown */}
              {showSuggestions && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-10">
                  <div className="p-2 text-xs text-gray-500 border-b border-gray-100">
                    {isReactionMode ? 'Suggested reactions:' : 'Suggested molecules:'}
                  </div>
                  {currentSuggestions.map((item) => (
                    <button
                      key={item.name}
                      onClick={() => handleSuggestionClick(item)}
                      className="w-full text-left px-4 py-2 hover:bg-gray-50 transition-colors flex justify-between items-center"
                    >
                      <span className="capitalize text-gray-900">{item.name}</span>
                      <span className="text-xs text-gray-500">{item.formula || item.equation}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm text-orange-700">
                <span className="font-medium">Debug Mode:</span>
                <span>Enter raw molecular JSON data below</span>
              </div>
              <textarea
                value={debugJson}
                onChange={(e) => setDebugJson(e.target.value)}
                placeholder="Enter molecular JSON data..."
                className="w-full h-48 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent font-mono text-sm"
                style={{ resize: 'vertical' }}
              />
              <div className="flex gap-3">
                <button
                  onClick={handleDebugSubmit}
                  disabled={!debugJson.trim()}
                  className="px-6 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  Render JSON
                </button>
                <button
                  onClick={() => setDebugJson('')}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
              {error}
            </div>
          )}
        </div>
      </div>

      {/* 3D Viewer */}
      <div className="flex-1 relative">
        <div ref={mountRef} className="w-full h-full" />

        {!moleculeData && !loading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center text-gray-500">
              <div className="text-6xl mb-4">⚛️</div>
              <p className="text-xl font-light">Enter a molecule name to begin</p>
              <p className="text-sm mt-2">Try: water, methane, caffeine, aspirin, glucose</p>
            </div>
          </div>
        )}

        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-50 bg-opacity-75">
            <div className="text-center">
              <div className="animate-spin text-4xl mb-4">⚛️</div>
              <p className="text-lg text-gray-600">Generating molecular structure...</p>
            </div>
          </div>
        )}

        {moleculeData && (
          <div className="absolute top-4 right-4 bg-white bg-opacity-90 rounded-lg p-3 text-sm text-gray-600">
            <p className="font-medium mb-1">Controls:</p>
            <p>• Drag to rotate</p>
            <p>• Scroll to zoom</p>
          </div>
        )}

        {/* Molecule Details Panel */}
        {(moleculeData || reactionData) && (
          <div className="absolute top-4 left-4 bottom-4 w-72 bg-white bg-opacity-95 rounded-lg p-4 overflow-y-auto shadow-lg">
            <div className="space-y-4">
              {reactionData ? (
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-1">
                    {reactionData.reactionName || 'Chemical Reaction'}
                  </h3>
                  <p className="text-sm font-mono text-purple-600 mb-2">{reactionData.equation}</p>
                  {reactionData.description && (
                    <p className="text-xs text-gray-600">{reactionData.description}</p>
                  )}
                  <div className="mt-3">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-2 py-1 text-xs rounded ${reactionData.type === 'exothermic'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-blue-100 text-blue-700'
                        }`}>
                        {reactionData.type === 'exothermic' ? '🔥 Exothermic' : '❄️ Endothermic'}
                      </span>
                    </div>
                    {reactionData.energyChange && (
                      <p className="text-xs text-gray-600">Energy: {reactionData.energyChange}</p>
                    )}
                  </div>
                </div>
              ) : (
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-1">
                    {moleculeData.name || 'Molecule'}
                  </h3>
                  <p className="text-xl font-mono text-blue-600 mb-2">{moleculeData.formula}</p>
                  {moleculeData.description && (
                    <p className="text-xs text-gray-600">{moleculeData.description}</p>
                  )}
                </div>
              )}

              {moleculeData && moleculeData.molarMass && (
                <div>
                  <h4 className="font-medium text-gray-700 mb-1">Molecular Weight</h4>
                  <p className="text-sm text-gray-800">{moleculeData.molarMass}</p>
                </div>
              )}

              {moleculeData && moleculeData.properties && (
                <div>
                  <h4 className="font-medium text-gray-700 mb-2">Properties</h4>
                  <div className="space-y-1 text-xs">
                    {moleculeData.properties.state && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">State:</span>
                        <span className="text-gray-800">{moleculeData.properties.state}</span>
                      </div>
                    )}
                    {moleculeData.properties.boilingPoint && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Boiling Point:</span>
                        <span className="text-gray-800">{moleculeData.properties.boilingPoint}</span>
                      </div>
                    )}
                    {moleculeData.properties.meltingPoint && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Melting Point:</span>
                        <span className="text-gray-800">{moleculeData.properties.meltingPoint}</span>
                      </div>
                    )}
                    {moleculeData.properties.density && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Density:</span>
                        <span className="text-gray-800">{moleculeData.properties.density}</span>
                      </div>
                    )}
                    {moleculeData.properties.solubility && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Solubility:</span>
                        <span className="text-gray-800">{moleculeData.properties.solubility}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {moleculeData && (
                <div>
                  <h4 className="font-medium text-gray-700 mb-2">Structure</h4>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Atoms:</span>
                      <span className="text-gray-800">{moleculeData.atoms.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Bonds:</span>
                      <span className="text-gray-800">{moleculeData.bonds.length}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer with Creator Info */}
        <div className="absolute bottom-4 right-4 bg-white bg-opacity-90 rounded-lg p-3 text-xs text-gray-600 max-w-xs">
          <div className="font-medium text-gray-800 mb-2">Created by FNMALIC</div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span>🐙</span>
              <a 
                href="https://github.com/FNMALIC" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-800 transition-colors"
              >
                GitHub
              </a>
            </div>
            <div className="flex items-center gap-2">
              <span>💼</span>
              <a 
                href="https://www.linkedin.com/in/fonkou-nixon-832925229/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-800 transition-colors"
              >
                LinkedIn
              </a>
            </div>
            <div className="flex items-center gap-2">
              <span>📱</span>
              <a 
                href="https://wa.me/237697122421" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-green-600 hover:text-green-800 transition-colors"
              >
                WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MoleculeStudio;
