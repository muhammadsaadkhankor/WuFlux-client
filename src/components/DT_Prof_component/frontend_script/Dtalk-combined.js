 AFRAME.registerComponent("dtalk-skeleton-debug", {
  init() {
    this.el.addEventListener("model-loaded", this.analyzeSkeleton.bind(this));
  },
  
  analyzeSkeleton(e) {
    const model = e.detail.model;
    console.log("Analyzing skeleton structure...");
    this.printHierarchy(model);
  },
  
  printHierarchy(node, level = 0) {
    const prefix = '  '.repeat(level);
    console.log(`${prefix}${node.name} [${node.type}]`);
    
    if (node.isBone) {
      console.log(`${prefix}└─ Bone Info:`);
      console.log(`${prefix}   Position:`, node.position.toArray());
      console.log(`${prefix}   Rotation:`, node.rotation.toArray());
    }
  
    if (node.children) {
      node.children.forEach(child => this.printHierarchy(child, level + 1));
    }
  }
  });
  
  // Main animation component
  AFRAME.registerComponent("dtalk-hub-animation", {
  schema: {
    avatarSrc: { type: "string", default: "#dtalk-avatar-model" },
    animationSrc: { type: "string", default: "#dtalk-animations" },
    defaultAnimation: { type: "string", default: "Idle" },
    debug: { type: "boolean", default: true }
  },
  
  init() {
    this.mixer = null;
    this.currentAction = null;
    this.animations = null;
    this.bones = {};
    
    // Wait for model to load
    this.el.addEventListener("model-loaded", this.onAvatarLoaded.bind(this));
  
    // Create animations entity
    this.animationsEntity = document.createElement('a-entity');
    this.animationsEntity.setAttribute('gltf-model-plus', {
      src: this.data.animationSrc,
      inflate: true
    });
    this.animationsEntity.addEventListener('model-loaded', this.onAnimationsLoaded.bind(this));
    this.el.sceneEl.appendChild(this.animationsEntity);
  },
  
  onAvatarLoaded(e) {
    const model = e.detail.model;
    console.log("Avatar model loaded");
    this.avatar = model;
  
    // Find and store important bones
    model.traverse(node => {
      if (node.isBone) {
        this.bones[node.name] = node;
        
        // Debug bone info
        if (this.data.debug) {
          console.log(`Found bone: ${node.name}`, {
            position: node.position.toArray(),
            rotation: node.quaternion.toArray()
          });
        }
      }
    });
    this.avatar = model;
    this.trySetupAnimations();
  
    // Ensure avatar is grounded
    if (this.bones["Hips"]) {
      const hips = this.bones["Hips"];
      // Adjust height to ensure feet are on ground
      const hipHeight = 1.0; // Typical hip height in meters
      hips.position.y = hipHeight;
    }
  
    this.trySetupAnimations();
  },
  
  onAnimationsLoaded(e) {
    console.log("Animations loaded", e.detail.model.animations);
    this.animations = e.detail.model.animations;
    
    // Debug available animations
    if (this.data.debug) {
      console.log("Available animations:", 
        this.animations.map(a => ({
          name: a.name,
          duration: a.duration,
          tracks: a.tracks.length
        }))
      );
    }
    
    this.trySetupAnimations();
  },
  
  trySetupAnimations() {
    if (!this.avatar || !this.animations) return;
  
    console.log("Setting up animations");
    
    // Create animation mixer
    this.mixer = new THREE.AnimationMixer(this.avatar);
  
    // Find idle animation - make case insensitive comparison
    const idleClip = this.animations.find(a => 
      a.name.toLowerCase() === this.data.defaultAnimation.toLowerCase()
    );
  
    // Debug available animations
    console.log("Available animations:", this.animations.map(a => a.name));
  
    if (idleClip) {
      // Stop any existing actions
      if (this.currentAction) {
        this.currentAction.stop();
      }
      
      // Create new action
      const action = this.mixer.clipAction(idleClip);
      
      // Reset and configure action
      action.reset();
      action.clampWhenFinished = false;
      action.setEffectiveWeight(1);
      action.setLoop(THREE.LoopRepeat, Infinity);
      
      // Update bone matrices before playing
      if (this.bones["Hips"]) {
        this.bones["Hips"].updateMatrix();
        this.bones["Hips"].updateMatrixWorld(true);
      }
      
      // Play the animation
      action.play();
      this.currentAction = action;
      
      console.log("Playing idle animation:", idleClip.name);
    } else {
      console.warn(`Idle animation "${this.data.defaultAnimation}" not found`);
    }
  },
  
  tick(t, dt) {
    if (this.mixer) {
      this.mixer.update(dt / 1000);
      
      // Ensure avatar stays grounded
      if (this.bones["Hips"]) {
        const hips = this.bones["Hips"];
        const targetY = 1.0; // Desired hip height
        hips.position.y = THREE.MathUtils.lerp(hips.position.y, targetY, 0.1);
      }
    }
  },
  
  remove() {
    if (this.mixer) {
      this.mixer.stopAllAction();
      this.mixer = null;
    }
    if (this.animationsEntity && this.animationsEntity.parentNode) {
      this.animationsEntity.parentNode.removeChild(this.animationsEntity);
    }
  }
  });
  // Facial expression mappings from dtalk
  const FACIAL_EXPRESSIONS = {
    default: {},
    smile: {
        browInnerUp: 0.17,
        eyeSquintLeft: 0.4,
        eyeSquintRight: 0.44,
        noseSneerLeft: 0.1700000727403593,
        noseSneerRight: 0.14000002836874015,
        mouthPressLeft: 0.61,
        mouthPressRight: 0.41000000000000003,
    },
    funnyFace: {
        jawLeft: 0.63,
        mouthPucker: 0.53,
        noseSneerLeft: 1,
        noseSneerRight: 0.39,
        mouthLeft: 1,
        eyeLookUpLeft: 1,
        eyeLookUpRight: 1,
        cheekPuff: 0.9999924982764238,
        mouthDimpleLeft: 0.414743888682652,
        mouthRollLower: 0.32,
        mouthSmileLeft: 0.35499733688813034,
        mouthSmileRight: 0.35499733688813034,
    },
    sad: {
        mouthFrownLeft: 1,
        mouthFrownRight: 1,
        mouthShrugLower: 0.78341,
        browInnerUp: 0.452,
        eyeSquintLeft: 0.72,
        eyeSquintRight: 0.75,
        eyeLookDownLeft: 0.5,
        eyeLookDownRight: 0.5,
        jawForward: 1,
    },
    surprised: {
        eyeWideLeft: 0.5,
        eyeWideRight: 0.5,
        jawOpen: 0,
        mouthFunnel: 0.2,
        browInnerUp: 1,
    },
    angry: {
        browDownLeft: 1,
        browDownRight: 1,
        eyeSquintLeft: 1,
        eyeSquintRight: 1,
        jawForward: 1,
        jawLeft: 1,
        mouthShrugLower: 1,
        noseSneerLeft: 1,
        noseSneerRight: 0.42,
        eyeLookDownLeft: 0.16,
        eyeLookDownRight: 0.16,
        cheekSquintLeft: 1,
        cheekSquintRight: 1,
        mouthClose: 0.23,
        mouthFunnel: 0.63,
        mouthDimpleRight: 1,
    }
  };
  
  // Viseme mappings for lip sync
  const VISEMES = {
    sil: "viseme_sil",
    PP: "viseme_PP",
    FF: "viseme_FF",
    TH: "viseme_TH",
    DD: "viseme_DD",
    kk: "viseme_kk",
    CH: "viseme_CH",
    SS: "viseme_SS",
    nn: "viseme_nn",
    RR: "viseme_RR",
    aa: "viseme_aa",
    E: "viseme_E",
    I: "viseme_I",
    O: "viseme_O",
    U: "viseme_U"
  };
  // All supported morph targets
  const MORPH_TARGETS = [
    "mouthOpen",
    "viseme_sil",
    "viseme_PP",
    "viseme_FF",
    "viseme_TH",
    "viseme_DD",
    "viseme_kk",
    "viseme_CH",
    "viseme_SS",
    "viseme_nn",
    "viseme_RR",
    "viseme_aa",
    "viseme_E",
    "viseme_I",
    "viseme_O",
    "viseme_U",
    "mouthSmile",
    "browDownLeft",
    "browDownRight",
    "browInnerUp",
    "browOuterUpLeft",
    "browOuterUpRight",
    "eyeSquintLeft",
    "eyeSquintRight",
    "eyeWideLeft",
    "eyeWideRight",
    "jawForward",
    "jawLeft",
    "jawRight",
    "mouthFrownLeft",
    "mouthFrownRight",
    "mouthPucker",
    "mouthShrugLower",
    "mouthShrugUpper",
    "noseSneerLeft",
    "noseSneerRight",
    "mouthLowerDownLeft",
    "mouthLowerDownRight",
    "mouthLeft",
    "mouthRight",
    "eyeLookDownLeft",
    "eyeLookDownRight",
    "eyeLookUpLeft",
    "eyeLookUpRight",
    "eyeLookInLeft",
    "eyeLookInRight",
    "eyeLookOutLeft",
    "eyeLookOutRight",
    "cheekPuff",
    "cheekSquintLeft",
    "cheekSquintRight",
    "jawOpen",
    "mouthClose",
    "mouthFunnel",
    "mouthDimpleLeft",
    "mouthDimpleRight",
    "mouthStretchLeft",
    "mouthStretchRight",
    "mouthRollLower",
    "mouthRollUpper",
    "mouthPressLeft",
    "mouthPressRight",
    "mouthUpperUpLeft",
    "mouthUpperUpRight",
    "mouthSmileLeft",
    "mouthSmileRight",
    "tongueOut",
    "eyeBlinkLeft",
    "eyeBlinkRight"
  ];
  
  AFRAME.registerComponent("dtalk-facial", {
    schema: {
        defaultExpression: { type: "string", default: "default" },
        enableBlink: { type: "boolean", default: true },
        blinkInterval: { type: "number", default: 5000 },
        blinkDuration: { type: "number", default: 200 },
        morphSpeed: { type: "number", default: 0.3 },
        enableLipSync: { type: "boolean", default: true },
        debug: { type: "boolean", default: true }
    },
  
    init() {
        this.morphTargets = null;
        this.currentExpression = this.data.defaultExpression;
        this.blinkState = false;
        this.visemeState = null;
        this.lipsyncQueue = [];
        this.currentAudio = null;
        this.lastVisemeTime = 0;
        this.activeMorphs = new Set();
  
        // Bind methods
        this.setMorphTarget = this.setMorphTarget.bind(this);
        this.setExpression = this.setExpression.bind(this);
        this.setViseme = this.setViseme.bind(this);
        this.handleLipsync = this.handleLipsync.bind(this);
        this.updateLipsync = this.updateLipsync.bind(this);
        this.resetLipSync = this.resetLipSync.bind(this);
  
        // Wait for model to load
        this.el.addEventListener('model-loaded', (evt) => {
            if (this.data.debug) console.log("Facial: Model loaded, setting up morphs");
            this.setupMorphTargets(evt.detail.model);
        });
  
        if (this.data.enableBlink) {
            this.startBlinking();
        }
    },
  
    setupMorphTargets(model) {
        this.morphTargets = {};
        let foundMorphs = false;
        
        model.traverse((node) => {
            if (node.morphTargetDictionary && node.morphTargetInfluences) {
                foundMorphs = true;
                this.morphTargets[node.uuid] = {
                    node,
                    dictionary: node.morphTargetDictionary,
                    influences: node.morphTargetInfluences
                };
  
                if (this.data.debug) {
                    console.log("Found morph targets on node:", {
                        name: node.name,
                        morphs: Object.keys(node.morphTargetDictionary)
                    });
                }
            }
        });
  
        if (!foundMorphs && this.data.debug) {
            console.warn("No morph targets found in the model");
        }
    },
  
    startBlinking() {
        const blink = () => {
            if (!this.morphTargets) return;
            
            const now = performance.now();
            if (now - this.lastBlinkTime < 200) return; // Prevent rapid blinking
            
            this.setBlinkState(true);
            this.lastBlinkTime = now;
            
            setTimeout(() => {
                this.setBlinkState(false);
            }, this.data.blinkDuration);
        };
  
        this.blinkInterval = setInterval(() => {
            const randomDelay = Math.random() * 4000 + 1000;
            setTimeout(blink, randomDelay);
        }, this.data.blinkInterval);
    },
  
    setMorphTarget(targetName, value, speed = this.data.morphSpeed) {
        if (!this.morphTargets) return;
        let appliedSuccessfully = false;
  
        Object.values(this.morphTargets).forEach(({ node, dictionary, influences }) => {
            const index = dictionary[targetName];
            if (typeof index !== 'undefined') {
                influences[index] = THREE.MathUtils.lerp(
                    influences[index],
                    value,
                    speed
                );
                appliedSuccessfully = true;
                
                if (value > 0) {
                    this.activeMorphs.add(targetName);
                } else {
                    this.activeMorphs.delete(targetName);
                }
            }
        });
  
        if (this.data.debug && !appliedSuccessfully) {
            console.warn(`Failed to find morph target: ${targetName}`);
        }
    },
  
    updateLipsync() {
        if (!this.currentAudio || !this.lipsyncQueue.length) return;
        
        const currentTime = this.currentAudio.currentTime;
        let appliedViseme = false;
        let nextVisemeTime = null;
  
        // Find current and next viseme timings
        for (let i = 0; i < this.lipsyncQueue.length; i++) {
            const cue = this.lipsyncQueue[i];
            const nextCue = this.lipsyncQueue[i + 1];
            
            // Expand the time range slightly to avoid gaps
            const startTime = cue.start - 0.02;
            const endTime = nextCue ? nextCue.start : cue.end + 0.02;
  
            if (currentTime >= startTime && currentTime <= endTime) {
                // Calculate how far we are through this viseme
                const progress = (currentTime - startTime) / (endTime - startTime);
                
                // Smooth the intensity using a bell curve
                const intensity = Math.sin(progress * Math.PI);
                
                // Apply the viseme
                if (VISEMES[cue.value]) {
                    this.setViseme(cue.value, intensity);
                    appliedViseme = true;
                    
                    if (this.data.debug) {
                        console.log(`Applying viseme ${cue.value} at time ${currentTime.toFixed(3)} (${startTime.toFixed(2)} - ${endTime.toFixed(2)}), intensity: ${intensity.toFixed(2)}`);
                    }
                    break;
                }
            }
            
            // Keep track of next viseme time for smooth transitions
            if (currentTime < cue.start && (!nextVisemeTime || cue.start < nextVisemeTime)) {
                nextVisemeTime = cue.start;
            }
        }
  
        // If no viseme is currently active but we're approaching the next one,
        // start transitioning to a neutral position
        if (!appliedViseme && nextVisemeTime) {
            const timeToNext = nextVisemeTime - currentTime;
            if (timeToNext < 0.1) {
                this.setViseme('sil', 0.5);
            } else {
                this.resetViseme();
            }
        }
  
        // If nothing is applying, ensure we go to neutral
        if (!appliedViseme && !nextVisemeTime) {
            this.resetViseme();
        }
    },
  
    setViseme(visemeKey, intensity = 1.0) {
        if (!this.morphTargets || !VISEMES[visemeKey]) return;
  
        // Always maintain some minimal mouth movement
        const baseIntensity = 0.2;
        const finalIntensity = baseIntensity + (intensity * (1 - baseIntensity));
  
        // Apply the viseme with the calculated intensity
        const morphTarget = VISEMES[visemeKey];
        this.setMorphTarget(morphTarget, finalIntensity, 0.2);
        
        // Keep slight mouth opening for more natural look
        this.setMorphTarget('mouthOpen', finalIntensity * 0.3, 0.2);
        
        this.visemeState = visemeKey;
        this.currentIntensity = finalIntensity;
    },
  
    handleLipsync(lipsyncData, audio) {
        if (!this.data.enableLipSync) return;
        if (!lipsyncData || !lipsyncData.mouthCues) {
            console.warn("Invalid lipsync data received");
            return;
        }
  
        // Pre-process lipsync data to ensure continuous coverage
        this.lipsyncQueue = [];
        let lastEnd = 0;
  
        lipsyncData.mouthCues.forEach((cue, index) => {
            const start = parseFloat(cue.start);
            const end = parseFloat(cue.end);
  
            // Fill any gaps with neutral viseme
            if (start > lastEnd + 0.02) {
                this.lipsyncQueue.push({
                    start: lastEnd,
                    end: start,
                    value: 'sil',
                    duration: start - lastEnd
                });
            }
  
            this.lipsyncQueue.push({
                start,
                end,
                value: cue.value,
                duration: end - start
            });
  
            lastEnd = end;
        });
  
        this.currentAudio = audio;
        this.lastVisemeTime = 0;
  
        if (this.data.debug) {
            console.log("Processed lipsync data:", {
                totalCues: this.lipsyncQueue.length,
                duration: audio.duration,
                coverage: this.lipsyncQueue.reduce((acc, cue) => acc + cue.duration, 0)
            });
        }
    },
  
    setBlinkState(isBlinking) {
        this.blinkState = isBlinking;
        this.setMorphTarget('eyeBlinkLeft', isBlinking ? 1 : 0, 0.5);
        this.setMorphTarget('eyeBlinkRight', isBlinking ? 1 : 0, 0.5);
    },
  
    resetViseme() {
        Object.values(VISEMES).forEach(viseme => {
            this.setMorphTarget(viseme, 0, 0.2);
        });
        this.setMorphTarget('mouthOpen', 0, 0.2);
        this.visemeState = null;
    },
  
    resetAllMorphTargets() {
        if (!this.morphTargets) return;
        this.activeMorphs.forEach(target => {
            this.setMorphTarget(target, 0, 1);
        });
        this.activeMorphs.clear();
    },
  
    resetLipSync() {
        this.lipsyncQueue = [];
        this.currentAudio = null;
        this.visemeState = null;
        this.lastVisemeTime = 0;
        this.resetViseme();
    },
  
    setExpression(expressionName) {
        if (!this.morphTargets) return;
  
        const expression = FACIAL_EXPRESSIONS[expressionName] || FACIAL_EXPRESSIONS.default;
        
        if (this.currentExpression !== expressionName) {
            const currentExp = FACIAL_EXPRESSIONS[this.currentExpression];
            Object.entries(currentExp || {}).forEach(([target, _]) => {
                this.setMorphTarget(target, 0);
            });
        }
  
        Object.entries(expression).forEach(([target, value]) => {
            this.setMorphTarget(target, value);
        });
  
        this.currentExpression = expressionName;
    },
  
    tick() {
        if (this.currentAudio && this.lipsyncQueue.length) {
            this.updateLipsync();
        }
    },
  
    remove() {
        if (this.blinkInterval) {
            clearInterval(this.blinkInterval);
        }
        this.resetAllMorphTargets();
        this.resetLipSync();
    }
  });
  // Export for use in other components
  if (typeof AFRAME !== 'undefined') {
      AFRAME.MORPH_TARGETS = MORPH_TARGETS;
      AFRAME.FACIAL_EXPRESSIONS = FACIAL_EXPRESSIONS;
      AFRAME.VISEMES = VISEMES;
  }